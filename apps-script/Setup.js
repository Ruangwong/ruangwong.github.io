/**
 * ขั้นที่ 1: รันฟังก์ชันนี้ครั้งเดียว
 * สร้างชีต "US Stock Scanner" ใน Google Drive และตั้งเวลาให้สแกนทุกเช้า
 */
function setup() {
  var ss = getSpreadsheet_();
  installDailyTrigger_();
  Logger.log('✅ พร้อมใช้งาน');
  Logger.log('ชีต: %s', ss.getUrl());
  Logger.log('ระบบจะสแกนทุกวันเวลาประมาณ %s:00 น. (เวลาไทย)', SETTINGS.triggerHour);
}

function installDailyTrigger_() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'runDailyScan') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('runDailyScan').timeBased().everyDays(1).atHour(SETTINGS.triggerHour).create();
}
