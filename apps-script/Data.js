/**
 * ทดสอบว่าเซิร์ฟเวอร์ Google ดึงข้อมูลจาก Yahoo ได้ไหม
 * วิธีใช้: เลือกฟังก์ชันนี้ในเมนูด้านบนของ editor แล้วกด "เรียกใช้" (Run)
 */
function testDataSource() {
  var symbols = ['AAPL', 'MSFT', 'NVDA', 'SPY', 'XLK'];
  var results = fetchDailyMany(symbols, '2y');
  symbols.forEach(function (s) {
    var d = results[s];
    if (d.error) { Logger.log('❌ %s: %s', s, d.error); return; }
    var n = d.close.length;
    Logger.log('✅ %s: %s วัน, ล่าสุด %s ปิด %s วอลุ่ม %s',
      s, n, Utilities.formatDate(d.dates[n - 1], 'Asia/Bangkok', 'yyyy-MM-dd'),
      d.close[n - 1].toFixed(2), d.volume[n - 1]);
  });
}

function yahooUrl_(symbol, range) {
  return 'https://query1.finance.yahoo.com/v8/finance/chart/' +
    encodeURIComponent(symbol) + '?range=' + (range || '1y') + '&interval=1d';
}

/** แปลงคำตอบของ Yahoo เป็นข้อมูล OHLCV */
function parseYahoo_(symbol, text) {
  var json = JSON.parse(text);
  var r = json.chart && json.chart.result && json.chart.result[0];
  if (!r || !r.timestamp) throw new Error('ไม่มีข้อมูลราคา');
  var q = r.indicators.quote[0];
  var out = { symbol: symbol, dates: [], open: [], high: [], low: [], close: [], volume: [] };
  for (var i = 0; i < r.timestamp.length; i++) {
    if (q.close[i] == null || q.high[i] == null || q.low[i] == null) continue; // ข้ามวันที่ข้อมูลไม่ครบ
    out.dates.push(new Date(r.timestamp[i] * 1000));
    out.open.push(q.open[i]);
    out.high.push(q.high[i]);
    out.low.push(q.low[i]);
    out.close.push(q.close[i]);
    out.volume.push(q.volume[i] || 0);
  }
  return out;
}

/**
 * ดึงข้อมูลราคา OHLCV รายวันของหุ้นตัวเดียว
 * @param {string} symbol เช่น 'AAPL', 'SPY', 'XLK'
 * @param {string} range เช่น '1mo', '6mo', '1y', '2y', '5y'
 */
function fetchDaily(symbol, range) {
  if (!symbol) {
    throw new Error('fetchDaily ต้องระบุชื่อหุ้น ถ้าจะทดสอบให้เลือกฟังก์ชัน testDataSource แทน');
  }
  var res = UrlFetchApp.fetch(yahooUrl_(symbol, range), {
    muteHttpExceptions: true, headers: { 'User-Agent': 'Mozilla/5.0' }
  });
  if (res.getResponseCode() !== 200) {
    throw new Error('Yahoo ตอบกลับ HTTP ' + res.getResponseCode() + ' สำหรับ ' + symbol);
  }
  return parseYahoo_(symbol, res.getContentText());
}

/**
 * ดึงข้อมูลหลายตัวพร้อมกัน ครั้งละ 20 ตัว ตัวที่ล้มเหลวจะลองใหม่อีก 1 รอบ
 * @return {Object} map symbol -> ข้อมูล หรือ {error: '...'}
 */
function fetchDailyMany(symbols, range) {
  var results = {};
  var pending = symbols.slice();
  for (var attempt = 0; attempt < 2 && pending.length; attempt++) {
    if (attempt > 0) Utilities.sleep(2000);
    var failed = [];
    for (var b = 0; b < pending.length; b += 20) {
      var batch = pending.slice(b, b + 20);
      var reqs = batch.map(function (s) {
        return { url: yahooUrl_(s, range), muteHttpExceptions: true, headers: { 'User-Agent': 'Mozilla/5.0' } };
      });
      var responses = UrlFetchApp.fetchAll(reqs);
      responses.forEach(function (res, i) {
        var s = batch[i];
        try {
          if (res.getResponseCode() !== 200) throw new Error('HTTP ' + res.getResponseCode());
          results[s] = parseYahoo_(s, res.getContentText());
        } catch (e) {
          results[s] = { error: e.message };
          failed.push(s);
        }
      });
      Utilities.sleep(300);
    }
    pending = failed;
  }
  return results;
}
