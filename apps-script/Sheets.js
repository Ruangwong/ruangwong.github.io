/**
 * จัดการ Google Sheets ที่ใช้เก็บรายชื่อหุ้นและผลสแกน
 */

var SHEET_NAMES = {
  WATCHLIST: 'Watchlist',
  SCAN: 'Scan',
  SECTORS: 'Sectors',
  SIGNALS: 'Signals'
};

/** เปิดชีตของระบบ ถ้ายังไม่มีจะสร้างใหม่ใน Google Drive */
function getSpreadsheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  if (id) {
    try { return SpreadsheetApp.openById(id); } catch (e) { /* ชีตถูกลบ ให้สร้างใหม่ */ }
  }
  var ss = SpreadsheetApp.create('US Stock Scanner');
  props.setProperty('SHEET_ID', ss.getId());
  setupSheets_(ss);
  return ss;
}

function setupSheets_(ss) {
  var w = ss.getSheets()[0];
  w.setName(SHEET_NAMES.WATCHLIST);
  var rows = [['หุ้น', 'กลุ่ม (ETF)', 'ชื่อกลุ่ม', 'ใช้งาน']];
  Object.keys(DEFAULT_WATCHLIST).forEach(function (etf) {
    DEFAULT_WATCHLIST[etf].forEach(function (s) {
      rows.push([s, etf, SECTOR_ETFS[etf], true]);
    });
  });
  w.getRange(1, 1, rows.length, 4).setValues(rows);
  w.getRange(2, 4, rows.length - 1, 1).insertCheckboxes();
  styleHeader_(w, 4);

  var sig = ss.insertSheet(SHEET_NAMES.SIGNALS);
  sig.getRange(1, 1, 1, 13).setValues([[
    'วันที่ข้อมูล', 'หุ้น', 'กลุ่ม', 'Setup', 'ราคาปิด', 'RSI', 'CMF', 'RS 20 วัน %', 'ATR %',
    '+5 วัน %', '+10 วัน %', '+20 วัน %', 'หมายเหตุ'
  ]]);
  styleHeader_(sig, 13);

  ss.insertSheet(SHEET_NAMES.SCAN);
  ss.insertSheet(SHEET_NAMES.SECTORS);
}

function styleHeader_(sheet, cols) {
  sheet.getRange(1, 1, 1, cols).setFontWeight('bold').setBackground('#1f2937').setFontColor('#ffffff');
  sheet.setFrozenRows(1);
}

/** อ่านรายชื่อหุ้นที่ติ๊ก "ใช้งาน" จากชีต Watchlist */
function readWatchlist_() {
  var sh = getSpreadsheet_().getSheetByName(SHEET_NAMES.WATCHLIST);
  var vals = sh.getDataRange().getValues().slice(1);
  return vals.filter(function (r) { return r[0] && r[3] !== false; })
    .map(function (r) { return { symbol: String(r[0]).trim().toUpperCase(), sector: String(r[1]).trim().toUpperCase() }; });
}

/** ตารางค่าล่าสุดของหุ้นทุกตัว เรียงตัวที่เข้าเงื่อนไขขึ้นก่อน */
function writeScanSheet_(rows, dataDate) {
  var sh = getSpreadsheet_().getSheetByName(SHEET_NAMES.SCAN);
  sh.clear();
  var header = ['หุ้น', 'กลุ่ม', 'ช่วงของกลุ่ม', 'Setup ที่เข้า', 'ราคาปิด', 'เปลี่ยน %', 'แนวโน้ม',
    'RSI', 'MFI', 'CMF', 'วอลุ่ม/เฉลี่ย', 'RS 20 วัน %', 'RS 60 วัน %', 'ห่างจุดสูงสุด 52 สัปดาห์ %',
    'ATR %', 'EMA20', 'EMA50', 'EMA200'];
  var sorted = rows.slice().sort(function (a, b) {
    return (b.setups.length - a.setups.length) || (b.rs20 - a.rs20);
  });
  var out = [header].concat(sorted.map(function (r) {
    return [r.symbol, r.sector, r.sectorPhase, r.setups.join(', '), r.close, r.chg1d, r.trend,
      r.rsi, r.mfi, r.cmf, r.volRatio, r.rs20, r.rs60, r.fromHigh52, r.atrPct, r.ema20, r.ema50, r.ema200];
  }));
  sh.getRange(1, 1, out.length, header.length).setValues(out);
  styleHeader_(sh, header.length);
  if (out.length > 1) {
    sh.getRange(2, 5, out.length - 1, 14).setNumberFormat('0.00');
    sh.getRange(2, 10, out.length - 1, 1).setNumberFormat('+0.000;-0.000');
  }
  sh.getRange(out.length + 2, 1).setValue('ข้อมูลวันที่ ' + dataDate + ' · อัปเดต ' +
    Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd HH:mm') + ' (เวลาไทย)');
}

function writeSectorSheet_(sectors, dataDate) {
  var sh = getSpreadsheet_().getSheetByName(SHEET_NAMES.SECTORS);
  sh.clear();
  var header = ['อันดับ', 'ETF', 'กลุ่ม', 'ช่วง', 'RS 20 วัน %', 'RS 60 วัน %', 'CMF', 'MFI', 'คะแนน'];
  var out = [header].concat(sectors.map(function (s, i) {
    return [i + 1, s.symbol, s.name, s.phase, s.rs20, s.rs60, s.cmf, s.mfi, s.score];
  }));
  sh.getRange(1, 1, out.length, header.length).setValues(out);
  styleHeader_(sh, header.length);
  sh.getRange(2, 5, out.length - 1, 5).setNumberFormat('0.00');
  sh.getRange(out.length + 2, 1).setValue('ข้อมูลวันที่ ' + dataDate +
    ' · นำตลาด = แรงกว่า SPY ทั้งสั้นและกลาง · กำลังฟื้น = สั้นแรงขึ้นแต่กลางยังอ่อน · เริ่มอ่อน = กลางแรงแต่สั้นเริ่มแผ่ว · อ่อนแอ = แพ้ SPY ทั้งคู่');
}

/** บันทึกทุกสัญญาณไว้ เพื่อใช้วัดผลภายหลัง (ไม่บันทึกซ้ำถ้าวันที่ข้อมูลเดิมถูกบันทึกแล้ว) */
function logSignals_(rows, dataDate) {
  var sh = getSpreadsheet_().getSheetByName(SHEET_NAMES.SIGNALS);
  var last = sh.getLastRow();
  if (last > 1) {
    var dates = sh.getRange(2, 1, last - 1, 1).getDisplayValues().map(function (r) { return r[0]; });
    if (dates.indexOf(dataDate) >= 0) return;
  }
  var out = [];
  rows.forEach(function (r) {
    r.setups.forEach(function (s) {
      out.push([dataDate, r.symbol, r.sector, s, r.close, r.rsi, r.cmf, r.rs20, r.atrPct, '', '', '', '']);
    });
  });
  if (!out.length) return;
  sh.getRange(last + 1, 1, out.length, out[0].length).setValues(out);
  sh.getRange(last + 1, 1, out.length, 1).setNumberFormat('@');
}
