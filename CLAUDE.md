# CLAUDE.md

## โปรเจกต์นี้คืออะไร

repo นี้มี 2 ส่วน:

1. **Google Apps Script** อยู่ในโฟลเดอร์ `apps-script/` และเชื่อมกับ Apps Script ผ่าน [clasp](https://github.com/google/clasp)
   - ตั้งค่าไว้ใน `.clasp.json` ที่รากของ repo (`rootDir: apps-script`)
   - Script ID: `1mnfNaTkCBdJV2KgtbYZSsL0RQuAg8omJRyPdikQG651VQrbixnNkI152`
   - เปิดในเบราว์เซอร์: https://script.google.com/d/1mnfNaTkCBdJV2KgtbYZSsL0RQuAg8omJRyPdikQG651VQrbixnNkI152/edit
2. **เว็บไซต์ GitHub Pages** คือไฟล์อื่นทั้งหมดที่อยู่นอก `apps-script/` เช่น `index.html`, `otis/`, `faces/` และ `ed518-supervision/` clasp จะไม่ยุ่งกับไฟล์กลุ่มนี้

## กฎการแก้โค้ด Apps Script (ต้องทำทุกครั้ง)

1. **ก่อนแก้โค้ด** ต้องรัน `clasp pull` ที่รากของ repo ก่อนเสมอ เพื่อดึงเวอร์ชันล่าสุดจาก Apps Script
   เพราะอาจมีคนแก้โค้ดในเว็บ editor ไว้ ถ้าไม่ pull ก่อน การ push จะเขียนทับงานนั้นจนหายไป
2. **แก้เสร็จแล้ว** ต้องรัน `clasp push` ทุกครั้ง เพื่อส่งโค้ดขึ้น Apps Script
   ถ้ามีคำถามให้ยืนยันว่าจะเขียนทับ manifest (`appsscript.json`) ใช้ `clasp push --force` เฉพาะเมื่อแน่ใจว่าตั้งใจแก้ manifest จริงๆ
3. ไฟล์โค้ดทั้งหมดต้องอยู่ใน `apps-script/` เท่านั้น (`.js`/`.gs`, `.html`, `appsscript.json`)

## หมายเหตุ

- ต้อง login ก่อนใช้ clasp: `clasp login` (บนเครื่องคลาวด์ใช้ `clasp login --no-localhost`) แล้วคัดลอก URL `localhost:8888/...` ที่ได้หลังกดอนุญาตกลับมาวาง
- ไฟล์ login คือ `~/.clasprc.json` ซึ่งมี token อยู่ **ห้าม commit เด็ดขาด** (ไฟล์นี้อยู่นอก repo อยู่แล้ว)
- บัญชี Google ต้องเปิด "Google Apps Script API" ไว้ที่ https://script.google.com/home/usersettings
- ต้องใช้ Node.js 22 ขึ้นไป ติดตั้ง clasp ด้วย `npm install -g @google/clasp`
- อธิบาย error ให้ผู้ใช้เป็นภาษาไทยแบบเข้าใจง่าย
