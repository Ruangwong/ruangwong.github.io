/**
 * ส่งข้อความเข้า Telegram
 *
 * token ของบอทเก็บใน Script Properties ชื่อ TELEGRAM_BOT_TOKEN
 * (⚙️ การตั้งค่าโปรเจกต์ > คุณสมบัติของสคริปต์) ห้ามใส่ไว้ในโค้ด
 */

function telegramToken_() {
  var t = PropertiesService.getScriptProperties().getProperty('TELEGRAM_BOT_TOKEN');
  if (!t) throw new Error('ยังไม่ได้ตั้ง TELEGRAM_BOT_TOKEN ใน คุณสมบัติของสคริปต์ (Script Properties)');
  return t.trim();
}

/**
 * ขั้นที่ 2 ของการตั้ง Telegram: ส่งข้อความอะไรก็ได้หาบอทก่อน แล้วรันฟังก์ชันนี้
 * ระบบจะจำ chat id ของคุณไว้ และส่งข้อความทดสอบกลับไป
 */
function connectTelegram() {
  var res = UrlFetchApp.fetch('https://api.telegram.org/bot' + telegramToken_() + '/getUpdates',
    { muteHttpExceptions: true });
  var json = JSON.parse(res.getContentText());
  if (!json.ok) throw new Error('Telegram ตอบกลับว่า: ' + json.description + ' (เช็กว่า token ถูกต้อง)');
  var msgs = json.result.filter(function (u) { return u.message && u.message.chat; });
  if (!msgs.length) {
    throw new Error('ยังไม่เจอข้อความ ให้เปิดแชตกับบอทใน Telegram แล้วพิมพ์อะไรก็ได้ส่งไปก่อน แล้วรันใหม่');
  }
  var chat = msgs[msgs.length - 1].message.chat;
  PropertiesService.getScriptProperties().setProperty('TELEGRAM_CHAT_ID', String(chat.id));
  sendTelegram('✅ เชื่อมต่อสำเร็จ! ระบบสแกนหุ้นจะส่งสรุปมาที่แชตนี้');
  Logger.log('เชื่อมต่อ Telegram สำเร็จ (แชตของ %s)', chat.first_name || chat.title || chat.id);
}

/** ส่งข้อความ (HTML) ถ้ายาวเกินจะแบ่งส่งหลายข้อความ */
function sendTelegram(text) {
  var chatId = PropertiesService.getScriptProperties().getProperty('TELEGRAM_CHAT_ID');
  if (!chatId) throw new Error('ยังไม่ได้เชื่อม Telegram ให้รันฟังก์ชัน connectTelegram ก่อน');
  splitMessage_(text, 3800).forEach(function (part) {
    var res = UrlFetchApp.fetch('https://api.telegram.org/bot' + telegramToken_() + '/sendMessage', {
      method: 'post',
      contentType: 'application/json',
      muteHttpExceptions: true,
      payload: JSON.stringify({
        chat_id: chatId, text: part, parse_mode: 'HTML', disable_web_page_preview: true
      })
    });
    var json = JSON.parse(res.getContentText());
    if (!json.ok) throw new Error('ส่ง Telegram ไม่สำเร็จ: ' + json.description);
  });
}

function splitMessage_(text, max) {
  var parts = [], cur = '';
  text.split('\n').forEach(function (line) {
    if ((cur + line).length + 1 > max && cur) { parts.push(cur); cur = ''; }
    cur += (cur ? '\n' : '') + line;
  });
  if (cur) parts.push(cur);
  return parts;
}
