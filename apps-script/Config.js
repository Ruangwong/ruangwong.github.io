/**
 * การตั้งค่าหลักของระบบสแกนหุ้นอเมริกา
 */

// ดัชนีอ้างอิง
var BENCHMARK = 'SPY';

// ETF รายกลุ่มอุตสาหกรรม ใช้ดู Sector Rotation
var SECTOR_ETFS = {
  XLK: 'เทคโนโลยี',
  XLC: 'สื่อสาร',
  XLY: 'สินค้าฟุ่มเฟือย',
  XLP: 'สินค้าจำเป็น',
  XLF: 'การเงิน',
  XLV: 'สุขภาพ',
  XLI: 'อุตสาหกรรม',
  XLE: 'พลังงาน',
  XLU: 'สาธารณูปโภค',
  XLRE: 'อสังหาฯ',
  XLB: 'วัตถุดิบ'
};

// รายชื่อหุ้นตั้งต้น (ใช้ตอน setup ครั้งแรกเท่านั้น หลังจากนั้นแก้ในชีต "Watchlist" ได้เลย)
var DEFAULT_WATCHLIST = {
  XLK: ['AAPL', 'MSFT', 'NVDA', 'AVGO', 'ORCL', 'CRM', 'ADBE', 'AMD', 'CSCO', 'ACN', 'IBM', 'INTU',
        'NOW', 'QCOM', 'TXN', 'AMAT', 'MU', 'LRCX', 'KLAC', 'ADI', 'PANW', 'ANET', 'CRWD', 'PLTR'],
  XLC: ['GOOGL', 'META', 'NFLX', 'DIS', 'TMUS', 'VZ', 'T', 'CMCSA'],
  XLY: ['AMZN', 'TSLA', 'HD', 'MCD', 'LOW', 'BKNG', 'TJX', 'SBUX', 'NKE', 'CMG', 'ABNB'],
  XLP: ['WMT', 'COST', 'PG', 'KO', 'PEP', 'PM', 'MDLZ', 'CL'],
  XLF: ['BRK-B', 'JPM', 'V', 'MA', 'BAC', 'WFC', 'GS', 'MS', 'AXP', 'BLK', 'SCHW', 'C', 'SPGI', 'PGR'],
  XLV: ['LLY', 'UNH', 'JNJ', 'ABBV', 'MRK', 'TMO', 'ABT', 'ISRG', 'AMGN', 'DHR', 'PFE', 'VRTX', 'BSX', 'GILD'],
  XLI: ['GE', 'CAT', 'RTX', 'HON', 'UNP', 'BA', 'DE', 'LMT', 'UBER', 'ETN', 'GEV'],
  XLE: ['XOM', 'CVX', 'COP', 'EOG', 'SLB'],
  XLU: ['NEE', 'SO', 'DUK', 'CEG'],
  XLRE: ['PLD', 'AMT', 'EQIX', 'WELL'],
  XLB: ['LIN', 'SHW', 'FCX', 'NEM', 'APD']
};

// ค่าตั้งของอินดิเคเตอร์และเงื่อนไข
var SETTINGS = {
  historyRange: '2y',      // ดึงข้อมูลย้อนหลังกี่ปี (ต้องพอสำหรับ EMA200)
  minBars: 220,            // จำนวนวันขั้นต่ำที่ต้องมีจึงจะคำนวณ
  breakoutLookback: 55,    // เบรกจุดสูงสุดกี่วัน
  breakoutVolRatio: 1.5,   // วอลุ่มต้องมากกว่าค่าเฉลี่ย 20 วันกี่เท่า
  pullbackRsiMin: 40,
  pullbackRsiMax: 55,
  oversoldRsi: 35,
  macdCmfMin: 0.05,
  triggerHour: 6           // เวลาที่สแกนทุกวัน (เวลาไทย) หลังตลาดอเมริกาปิด
};
