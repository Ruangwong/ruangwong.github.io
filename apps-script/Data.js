/**
 * ทดสอบว่าเซิร์ฟเวอร์ Google ดึงข้อมูลจาก Yahoo ได้ไหม
 * วิธีใช้: เลือกฟังก์ชันนี้ในเมนูด้านบนของ editor แล้วกด "เรียกใช้" (Run)
 */
function testDataSource() {
  var symbols = ['AAPL', 'MSFT', 'NVDA', 'SPY', 'XLK'];
  symbols.forEach(function (s) {
    try {
      var d = fetchDaily(s, '2y');
      var n = d.close.length;
      Logger.log('✅ %s: %s วัน, ล่าสุด %s ปิด %s วอลุ่ม %s',
        s, n, Utilities.formatDate(d.dates[n - 1], 'Asia/Bangkok', 'yyyy-MM-dd'),
        d.close[n - 1].toFixed(2), d.volume[n - 1]);
    } catch (e) {
      Logger.log('❌ %s: %s', s, e.message);
    }
    Utilities.sleep(300);
  });
}

/**
 * ดึงข้อมูลราคา OHLCV รายวันจาก Yahoo Finance
 * @param {string} symbol เช่น 'AAPL', 'SPY', 'XLK'
 * @param {string} range เช่น '1mo', '6mo', '1y', '2y', '5y'
 * @return {{symbol:string, dates:Date[], open:number[], high:number[], low:number[], close:number[], volume:number[]}}
 */
function fetchDaily(symbol, range) {
  if (!symbol) {
    throw new Error('fetchDaily ต้องระบุชื่อหุ้น ถ้าจะทดสอบให้เลือกฟังก์ชัน testDataSource แทน');
  }
  range = range || '1y';
  var url = 'https://query1.finance.yahoo.com/v8/finance/chart/' +
    encodeURIComponent(symbol) + '?range=' + range + '&interval=1d';
  var res = UrlFetchApp.fetch(url, {
    muteHttpExceptions: true,
    headers: { 'User-Agent': 'Mozilla/5.0' }
  });
  var code = res.getResponseCode();
  if (code !== 200) {
    throw new Error('Yahoo ตอบกลับ HTTP ' + code + ' สำหรับ ' + symbol);
  }
  var json = JSON.parse(res.getContentText());
  var r = json.chart && json.chart.result && json.chart.result[0];
  if (!r || !r.timestamp) {
    throw new Error('ไม่มีข้อมูลราคาสำหรับ ' + symbol);
  }
  var q = r.indicators.quote[0];
  var out = { symbol: symbol, dates: [], open: [], high: [], low: [], close: [], volume: [] };
  for (var i = 0; i < r.timestamp.length; i++) {
    if (q.close[i] == null) continue; // ข้ามวันที่ข้อมูลไม่ครบ
    out.dates.push(new Date(r.timestamp[i] * 1000));
    out.open.push(q.open[i]);
    out.high.push(q.high[i]);
    out.low.push(q.low[i]);
    out.close.push(q.close[i]);
    out.volume.push(q.volume[i]);
  }
  return out;
}
