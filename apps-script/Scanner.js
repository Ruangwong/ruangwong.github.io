/**
 * ระบบสแกนหุ้น: คำนวณอินดิเคเตอร์ คัดหุ้นตามเงื่อนไข ดู Sector Rotation
 * แล้วบันทึกลงชีตและส่งสรุปเข้า Telegram
 *
 * ระบบแค่คัดหุ้นที่เข้าเงื่อนไขมาให้ดู ไม่ได้บอกให้ซื้อหรือขาย
 */

// ชื่อเงื่อนไข (Setup) ที่ใช้คัดหุ้น
var SETUPS = {
  PULLBACK: 'ย่อในขาขึ้น',
  BREAKOUT: 'เบรกจุดสูงสุด + วอลุ่ม',
  MACD_FLOW: 'MACD ตัดขึ้น + เงินไหลเข้า',
  OVERSOLD: 'RSI ต่ำในขาขึ้น'
};

/** ใช้กับตัวตั้งเวลา: ข้ามถ้าไม่มีข้อมูลวันใหม่ (เช่น เสาร์-อาทิตย์ หรือวันหยุดตลาด) */
function runDailyScan() {
  runScan_(false);
}

/** กดรันเองได้ทุกเมื่อ จะสแกนและส่ง Telegram แม้ข้อมูลไม่ใช่วันใหม่ */
function runScanNow() {
  runScan_(true);
}

function runScan_(force) {
  var props = PropertiesService.getScriptProperties();
  var watch = readWatchlist_();
  var sectorSyms = Object.keys(SECTOR_ETFS);
  var all = [BENCHMARK].concat(sectorSyms, watch.map(function (w) { return w.symbol; }));
  all = all.filter(function (s, i) { return all.indexOf(s) === i; });

  var data = fetchDailyMany(all, SETTINGS.historyRange);
  var spy = data[BENCHMARK];
  if (!spy || spy.error) throw new Error('ดึงข้อมูล ' + BENCHMARK + ' ไม่ได้: ' + (spy && spy.error));

  var dataDate = fmtDate_(spy.dates[spy.dates.length - 1]);
  if (!force && props.getProperty('LAST_DATA_DATE') === dataDate) {
    Logger.log('ข้อมูลล่าสุดยังเป็นวันที่ %s ซึ่งสแกนไปแล้ว จึงข้ามรอบนี้', dataDate);
    return;
  }

  var market = analyzeMarket_(spy);
  var sectors = sectorSyms.map(function (s) { return analyzeSector_(s, data[s], spy); })
    .filter(function (x) { return x; })
    .sort(function (a, b) { return b.score - a.score; });

  var sectorMap = {};
  sectors.forEach(function (s) { sectorMap[s.symbol] = s; });

  var rows = [], errors = [];
  watch.forEach(function (w) {
    var d = data[w.symbol];
    if (!d || d.error) { errors.push(w.symbol + ' (' + (d ? d.error : 'ไม่มีข้อมูล') + ')'); return; }
    var a = analyzeStock_(d, spy);
    if (!a) { errors.push(w.symbol + ' (ข้อมูลย้อนหลังไม่พอ)'); return; }
    a.sector = w.sector;
    a.sectorName = SECTOR_ETFS[w.sector] || w.sector;
    a.sectorPhase = sectorMap[w.sector] ? sectorMap[w.sector].phase : '';
    rows.push(a);
  });

  writeScanSheet_(rows, dataDate);
  writeSectorSheet_(sectors, dataDate);
  logSignals_(rows, dataDate);

  sendTelegram(buildReport_(dataDate, market, sectors, rows, errors));
  props.setProperty('LAST_DATA_DATE', dataDate);
  Logger.log('สแกนเสร็จ: ข้อมูลวันที่ %s, หุ้น %s ตัว, เข้าเงื่อนไข %s ตัว, ดึงไม่ได้ %s ตัว',
    dataDate, rows.length, rows.filter(function (r) { return r.setups.length; }).length, errors.length);
}

/** วิเคราะห์หุ้นหนึ่งตัว ณ วันล่าสุด */
function analyzeStock_(d, spy) {
  var n = d.close.length;
  if (n < SETTINGS.minBars) return null;
  var i = n - 1;
  var c = d.close, h = d.high, l = d.low, v = d.volume;

  var e20 = ema(c, 20), e50 = ema(c, 50), e200 = ema(c, 200);
  var r = rsi(c, 14), m = macd(c), at = atr(h, l, c, 14);
  var mf = mfi(h, l, c, v, 14), cf = cmf(h, l, c, v, 20);
  var vAvg = sma(v, 20);

  var x = {
    symbol: d.symbol,
    date: d.dates[i],
    close: c[i],
    chg1d: (c[i] / c[i - 1] - 1) * 100,
    ema20: e20[i], ema50: e50[i], ema200: e200[i],
    rsi: r[i],
    macdHist: m.hist[i],
    atrPct: at[i] / c[i] * 100,
    mfi: mf[i],
    cmf: cf[i],
    volRatio: vAvg[i - 1] ? v[i] / vAvg[i - 1] : null,
    rs20: pctChange(c, 20) - pctChange(spy.close, 20),
    rs60: pctChange(c, 60) - pctChange(spy.close, 60),
    fromHigh52: (c[i] / Math.max.apply(null, h.slice(-252)) - 1) * 100,
    setups: []
  };

  var trendUp = c[i] > e200[i] && e50[i] > e200[i];
  x.trend = trendUp ? 'ขาขึ้น' : (c[i] < e200[i] && e50[i] < e200[i] ? 'ขาลง' : 'ไม่ชัด');

  // 1) ย่อในขาขึ้น: แนวโน้มขึ้น ราคาย่อมาแตะ EMA20 ใน 3 วัน แล้วเด้งขึ้น และเงินยังไหลเข้า
  var minLow3 = Math.min(l[i], l[i - 1], l[i - 2]);
  if (trendUp && x.rsi >= SETTINGS.pullbackRsiMin && x.rsi <= SETTINGS.pullbackRsiMax &&
      c[i] > c[i - 1] && minLow3 <= e20[i] && x.cmf > 0) {
    x.setups.push(SETUPS.PULLBACK);
  }
  // 2) เบรกจุดสูงสุดในรอบ N วัน พร้อมวอลุ่มสูงกว่าปกติ และเงินไหลเข้า
  if (c[i] > priorHigh(h, SETTINGS.breakoutLookback) && x.volRatio >= SETTINGS.breakoutVolRatio && x.cmf > 0) {
    x.setups.push(SETUPS.BREAKOUT);
  }
  // 3) MACD histogram เพิ่งกลับเป็นบวกวันนี้ เหนือ EMA200 และเงินไหลเข้าชัด
  if (c[i] > e200[i] && m.hist[i] > 0 && m.hist[i - 1] <= 0 && x.cmf >= SETTINGS.macdCmfMin) {
    x.setups.push(SETUPS.MACD_FLOW);
  }
  // 4) RSI ต่ำผิดปกติ ทั้งที่ยังอยู่เหนือ EMA200
  if (c[i] > e200[i] && x.rsi < SETTINGS.oversoldRsi) {
    x.setups.push(SETUPS.OVERSOLD);
  }
  return x;
}

/** ภาพรวมตลาดจาก SPY */
function analyzeMarket_(spy) {
  var c = spy.close, i = c.length - 1;
  var e50 = ema(c, 50), e200 = ema(c, 200);
  var state;
  if (c[i] > e200[i] && e50[i] > e200[i]) state = '✅ ขาขึ้น';
  else if (c[i] < e200[i] && e50[i] < e200[i]) state = '🔻 ขาลง (ระวัง)';
  else state = '⚠️ ไม่ชัดเจน';
  return { close: c[i], chg1d: (c[i] / c[i - 1] - 1) * 100, state: state };
}

/**
 * วิเคราะห์ ETF รายกลุ่มเทียบ SPY แบ่ง 4 ช่วงตามแนวคิด Relative Rotation
 * rs60 = แรงระยะกลาง, rs20 = แรงระยะสั้น
 */
function analyzeSector_(sym, d, spy) {
  if (!d || d.error || d.close.length < 70) return null;
  var c = d.close, i = c.length - 1;
  var rs20 = pctChange(c, 20) - pctChange(spy.close, 20);
  var rs60 = pctChange(c, 60) - pctChange(spy.close, 60);
  var phase;
  if (rs60 >= 0 && rs20 >= 0) phase = '🟢 นำตลาด';
  else if (rs60 < 0 && rs20 >= 0) phase = '🟡 กำลังฟื้น';
  else if (rs60 >= 0 && rs20 < 0) phase = '🟠 เริ่มอ่อน';
  else phase = '🔴 อ่อนแอ';
  return {
    symbol: sym, name: SECTOR_ETFS[sym], rs20: rs20, rs60: rs60,
    cmf: cmf(d.high, d.low, c, d.volume, 20)[i],
    mfi: mfi(d.high, d.low, c, d.volume, 14)[i],
    score: rs20 * 0.6 + rs60 * 0.4,
    phase: phase
  };
}

/** สร้างข้อความสรุปสำหรับ Telegram (HTML) */
function buildReport_(dataDate, market, sectors, rows, errors) {
  var L = [];
  L.push('<b>📊 สแกนหุ้นอเมริกา</b> ข้อมูลวันที่ ' + dataDate);
  L.push('ตลาด (SPY): ' + market.close.toFixed(2) + ' (' + sign_(market.chg1d) + '%) ' + market.state);
  L.push('');
  L.push('<b>🔄 Sector Rotation</b> (แรงเทียบ SPY 20 วัน / 60 วัน)');
  sectors.forEach(function (s) {
    L.push(s.phase + ' ' + s.symbol + ' ' + s.name + ': ' + sign_(s.rs20) + '% / ' + sign_(s.rs60) +
      '% · CMF ' + sign_(s.cmf, 2));
  });
  L.push('');

  var hits = rows.filter(function (r) { return r.setups.length; });
  L.push('<b>🎯 หุ้นเข้าเงื่อนไข ' + hits.length + ' ตัว</b> จาก ' + rows.length + ' ตัว');
  Object.keys(SETUPS).forEach(function (k) {
    var name = SETUPS[k];
    var list = hits.filter(function (r) { return r.setups.indexOf(name) >= 0; })
      .sort(function (a, b) { return b.rs20 - a.rs20; });
    if (!list.length) return;
    L.push('');
    L.push('<b>▸ ' + name + '</b> (' + list.length + ')');
    list.slice(0, 10).forEach(function (r) {
      L.push('• <a href="https://www.tradingview.com/chart/?symbol=' + encodeURIComponent(r.symbol.replace('-', '.')) +
        '">' + r.symbol + '</a> $' + r.close.toFixed(2) + ' (' + sign_(r.chg1d) + '%) ' +
        'RSI ' + r.rsi.toFixed(0) + ' · CMF ' + sign_(r.cmf, 2) + ' · RS ' + sign_(r.rs20) + '% · ATR ' +
        r.atrPct.toFixed(1) + '% · ' + r.sectorPhase.split(' ')[0] + r.sector);
    });
    if (list.length > 10) L.push('…และอีก ' + (list.length - 10) + ' ตัว (ดูในชีต Scan)');
  });
  if (!hits.length) L.push('วันนี้ไม่มีหุ้นเข้าเงื่อนไข');

  if (errors.length) {
    L.push('');
    L.push('⚠️ ดึงข้อมูลไม่ได้ ' + errors.length + ' ตัว: ' + errors.slice(0, 10).join(', '));
  }
  L.push('');
  L.push('<i>ระบบแค่คัดหุ้นมาให้ดูกราฟต่อ ไม่ใช่คำแนะนำซื้อขาย</i>');
  var url = getSpreadsheet_().getUrl();
  L.push('<a href="' + url + '">เปิดชีต</a>');
  return L.join('\n');
}

function sign_(v, digits) {
  if (v == null || isNaN(v)) return '-';
  digits = digits == null ? 1 : digits;
  return (v >= 0 ? '+' : '') + v.toFixed(digits);
}

function fmtDate_(d) {
  // วันที่ซื้อขายตามเวลานิวยอร์ก
  return Utilities.formatDate(d, 'America/New_York', 'yyyy-MM-dd');
}
