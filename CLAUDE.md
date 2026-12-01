# กฏของโปรเจค PLK KPI 2570

## ฐานข้อมูลคือ MySQL
- ระบบใช้ MySQL/MariaDB (`DB_CLIENT=mysql`) ทั้งบนเครื่องทดสอบและเซิร์ฟเวอร์จริง
- ทุกการเปลี่ยนแปลงต้องทดสอบกับ MySQL ก่อนจึงถือว่าเสร็จ ผลที่ผ่านบน SQLite ไม่นับว่าใช้ได้บน MySQL
- ถ้าเปลี่ยนโครงสร้างตาราง ให้แก้ `SCHEMA.mysql` และ `EXTRA_COLS` ใน `server/db.js` คู่กับ `server/schema.mysql.sql` เพราะ DBA ใช้ไฟล์นี้เมื่อตั้ง `DB_SKIP_SCHEMA=1`
- ค่าตั้งค่าของแต่ละเครื่อง (รวมค่าเชื่อมต่อฐานข้อมูล) อยู่ใน `.env` ที่โฟลเดอร์โปรเจค ซึ่งไม่อยู่ใน git ตัวอย่างอยู่ใน `.env.example` ห้ามใส่รหัสผ่านจริงในไฟล์ที่ commit และห้ามกลับไปใช้ไฟล์ .bat เก็บค่า
- `server/server.js` และ `scripts/import-backup.js` โหลด `.env` เอง ตัวแปรที่ตั้งใน environment อยู่แล้วมีผลเหนือค่าใน `.env`
- เครื่องพัฒนานี้ (DESKTOP-SI3E36I) ใช้ MariaDB ที่ 127.0.0.1:3306 ฐานข้อมูล `kpi_db` เซิร์ฟเวอร์พอร์ต 8090 รันเป็น scheduled task "PLK KPI 2570" แบบที่ 1 ใน README (เริ่มเมื่อผู้ใช้ Admin ล็อกอิน ไม่มีหน้าต่าง log ที่ `data\server.log`) จึงไม่ต้องเปิดเซิร์ฟเวอร์จาก `.claude/launch.json` (จะชนพอร์ต) ให้เปิดหน้าเว็บที่ http://localhost:8090 ได้เลย และถ้าทดสอบต้องแยกฐานข้อมูล ให้รันอีกตัวที่พอร์ตอื่นด้วย `PORT` และ `DB_NAME` ของตัวเอง
- แก้ `public/` มีผลทันทีเมื่อรีเฟรช แต่แก้ `server/` หรือ `.env` ต้องเริ่ม task ใหม่ด้วยคำสั่ง restart ใน README (task เป็นของผู้ใช้เอง ไม่ต้องใช้ administrator) `Stop-ScheduledTask` อย่างเดียวไม่หยุด node
- ไฟร์วอลล์และการเปลี่ยนเป็นแบบที่ 2 (SYSTEM) เป็นการตั้งค่าระบบ ให้ผู้ใช้รันเองแบบ administrator

## GitHub ใช้เก็บโค้ดเท่านั้น
- remote `origin` คือ https://github.com/planplk-rgb/plk_kpi_70 (push ด้วยบัญชี planplk-rgb) commit และ push เมื่อผู้ใช้สั่งเท่านั้น
- ห้าม commit `.env` หรือไฟล์ใน `data/` เพราะมีรหัสผ่านและฐานข้อมูล
- เลิกใช้เวอร์ชันทดลองบน GitHub Pages (`docs/` และ `npm run build:demo`) เพราะเก็บข้อมูลในเบราว์เซอร์ ไม่ได้ใช้ฐานข้อมูลกลาง MySQL แก้ `public/` แล้วไม่ต้องอัปเดต `docs/`
- หัวข้อเกี่ยวกับ GitHub Pages ใน README เป็นของเดิม ห้ามทำตาม
- นำขึ้นเซิร์ฟเวอร์จริงตาม `DEPLOY.md` (git clone/pull หรือ zip → `npm ci --omit=dev` → service แบบ Task Scheduler SYSTEM, Docker หรือ systemd) ถ้าเปลี่ยนวิธีติดตั้ง ค่าตั้งค่า หรือคำสั่ง ให้แก้ `DEPLOY.md` และ README ให้ตรงกัน

## ไม่มีสคริปต์ .bat
- ลบโฟลเดอร์ `windows/` (สคริปต์เปิดระบบ อัปเดต ย้ายข้อมูล และเปิดไฟร์วอลล์) แล้ว ไม่สร้างสคริปต์ .bat ขึ้นมาใหม่ ให้ใช้คำสั่ง `npm` และ `node scripts/...` ตามที่เขียนไว้ใน README
