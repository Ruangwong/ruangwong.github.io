/**
 * อินดิเคเตอร์ทางเทคนิค ทุกฟังก์ชันคืนค่าเป็น array ยาวเท่าข้อมูลเดิม
 * ช่วงต้นที่ยังคำนวณไม่ได้จะเป็น null
 */

function sma(values, period) {
  var out = [], sum = 0;
  for (var i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    out.push(i >= period - 1 ? sum / period : null);
  }
  return out;
}

function ema(values, period) {
  var out = [], k = 2 / (period + 1), prev = null, sum = 0;
  for (var i = 0; i < values.length; i++) {
    var v = values[i];
    if (v == null) { out.push(prev); continue; }
    if (prev === null) {
      sum += v;
      if (i === period - 1) prev = sum / period;
      out.push(prev);
    } else {
      prev = v * k + prev * (1 - k);
      out.push(prev);
    }
  }
  return out;
}

/** RSI แบบ Wilder */
function rsi(close, period) {
  period = period || 14;
  var out = [null], gain = 0, loss = 0, avgG = null, avgL = null;
  for (var i = 1; i < close.length; i++) {
    var ch = close[i] - close[i - 1];
    var g = ch > 0 ? ch : 0, l = ch < 0 ? -ch : 0;
    if (i <= period) {
      gain += g; loss += l;
      if (i === period) { avgG = gain / period; avgL = loss / period; }
    } else {
      avgG = (avgG * (period - 1) + g) / period;
      avgL = (avgL * (period - 1) + l) / period;
    }
    if (avgG === null) { out.push(null); continue; }
    out.push(avgL === 0 ? 100 : 100 - 100 / (1 + avgG / avgL));
  }
  return out;
}

/** MACD (12, 26, 9) คืน {macd, signal, hist} */
function macd(close, fast, slow, sig) {
  fast = fast || 12; slow = slow || 26; sig = sig || 9;
  var ef = ema(close, fast), es = ema(close, slow);
  var line = close.map(function (_, i) {
    return ef[i] != null && es[i] != null ? ef[i] - es[i] : null;
  });
  var firstIdx = line.findIndex(function (v) { return v != null; });
  var sigPart = ema(line.slice(firstIdx), sig);
  var signal = line.map(function (_, i) { return i < firstIdx ? null : sigPart[i - firstIdx]; });
  var hist = line.map(function (v, i) { return v != null && signal[i] != null ? v - signal[i] : null; });
  return { macd: line, signal: signal, hist: hist };
}

/** ATR แบบ Wilder */
function atr(high, low, close, period) {
  period = period || 14;
  var out = [null], sum = 0, prev = null;
  for (var i = 1; i < close.length; i++) {
    var tr = Math.max(high[i] - low[i], Math.abs(high[i] - close[i - 1]), Math.abs(low[i] - close[i - 1]));
    if (i <= period) {
      sum += tr;
      if (i === period) prev = sum / period;
    } else {
      prev = (prev * (period - 1) + tr) / period;
    }
    out.push(prev);
  }
  return out;
}

/** Money Flow Index: RSI ที่ถ่วงด้วยวอลุ่ม ดูแรงเงินไหลเข้าออก (0-100) */
function mfi(high, low, close, volume, period) {
  period = period || 14;
  var tp = close.map(function (c, i) { return (high[i] + low[i] + c) / 3; });
  var out = [];
  for (var i = 0; i < close.length; i++) {
    if (i < period) { out.push(null); continue; }
    var pos = 0, neg = 0;
    for (var j = i - period + 1; j <= i; j++) {
      var flow = tp[j] * volume[j];
      if (tp[j] > tp[j - 1]) pos += flow;
      else if (tp[j] < tp[j - 1]) neg += flow;
    }
    out.push(neg === 0 ? 100 : 100 - 100 / (1 + pos / neg));
  }
  return out;
}

/** Chaikin Money Flow: บวก = เงินไหลเข้า ลบ = เงินไหลออก (ประมาณ -1 ถึง 1) */
function cmf(high, low, close, volume, period) {
  period = period || 20;
  var mfv = close.map(function (c, i) {
    var range = high[i] - low[i];
    var mult = range === 0 ? 0 : ((c - low[i]) - (high[i] - c)) / range;
    return mult * volume[i];
  });
  var out = [];
  for (var i = 0; i < close.length; i++) {
    if (i < period - 1) { out.push(null); continue; }
    var sv = 0, sm = 0;
    for (var j = i - period + 1; j <= i; j++) { sv += volume[j]; sm += mfv[j]; }
    out.push(sv === 0 ? 0 : sm / sv);
  }
  return out;
}

/** ผลตอบแทน (%) ย้อนหลัง n วัน ณ วันสุดท้าย */
function pctChange(values, n) {
  var i = values.length - 1;
  if (i - n < 0) return null;
  return (values[i] / values[i - n] - 1) * 100;
}

/** ค่าสูงสุดของ high ในช่วง n วันก่อนหน้า (ไม่รวมวันล่าสุด) */
function priorHigh(high, n) {
  var end = high.length - 1;
  return Math.max.apply(null, high.slice(Math.max(0, end - n), end));
}
