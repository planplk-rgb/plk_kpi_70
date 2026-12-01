# PLK KPI 2570

ระบบติดตามตัวชี้วัดกระทรวงสาธารณสุข ปีงบประมาณ 2570 ของสำนักงานสาธารณสุขจังหวัดพิษณุโลก ระบบมี 3 ส่วน ได้แก่ แดชบอร์ดสำหรับผู้บริหารและผู้สนใจ หน้าบันทึกผลสำหรับผู้รับผิดชอบตัวชี้วัดของแต่ละกลุ่มงาน และหน้าผู้ดูแลระบบซึ่งจัดการได้ทุกส่วน

## ความสามารถหลัก

- ตัวชี้วัด 24 ตัว (34 รายการรวมตัวย่อย) ตามแผนงาน/โครงการ และตัวชี้วัด สธ. ปี 2570 พร้อมประเภทตัวชี้วัด (Health KPI, ตรวจราชการ, PA, 10 Flagship, 7 ONE) และเพิ่มประเภทได้
- สูตรคำนวณ: ร้อยละ, อัตราต่อพัน/หมื่น/แสน, สัดส่วน, จำนวน, เพิ่มขึ้น/ลดลงจากปีก่อน, เพิ่มขึ้น/ลดลงจากค่าเฉลี่ยย้อนหลัง N ปี, กรอกค่าผลลัพธ์ และประเมินผ่าน/ไม่ผ่าน
- ตัวชี้วัดย่อย: เลือกการนับในสรุปผล และเงื่อนไขการผ่านของตัวหลักได้
- ระดับจังหวัดและอำเภอ (เลือกทุกอำเภอหรือบางอำเภอ) แยกข้อมูลในสังกัด/นอกสังกัด สป.สธ.
- แดชบอร์ด: กราฟร้อยละความสำเร็จรายอำเภอเรียงจากมากไปน้อยพร้อมเส้นค่าภาพรวมจังหวัด เลือกอำเภอที่ต้องการเปรียบเทียบได้ และเมื่อเลือกพื้นที่เป็นอำเภอ ทั้งหน้า (สรุป ตาราง รายละเอียดตัวชี้วัด และไฟล์ส่งออก) แสดงเฉพาะอำเภอนั้นเทียบกับจังหวัด
- สีสถานะ เขียว / เขียว*** เฝ้าระวัง / เหลือง / แดง / เทา และระยะห่างจากเกณฑ์เป็นจำนวนคน (หรือหน่วยของตัวชี้วัด)
- “ข้อมูล ณ วันที่” รายตัวชี้วัดและรายรอบ, นำเข้าไฟล์รายงาน HDC (Excel/CSV)
- แหล่งข้อมูล HIS (HDC) หรือบันทึกเอง: กำหนดแหล่งหลักรายตัวชี้วัด และระบุอำเภอที่เชื่อม HIS ไม่ได้ให้ PM จังหวัดบันทึกเองแทน ผู้บันทึกเปลี่ยนแหล่งรายพื้นที่ได้ ระบบเก็บค่าทั้งสองแหล่ง และหน้ารายละเอียดตัวชี้วัดมีตารางเปรียบเทียบ HDC กับบันทึกเองพร้อมส่วนต่าง
- ส่งออกทุกหน้าเป็น PNG, PDF, Excel (.xlsx) และ Word (.docx)
- ผู้รับผิดชอบตัวชี้วัดลงทะเบียนเอง (ชื่อผู้ใช้ รหัสผ่าน ชื่อ ตำแหน่ง เบอร์โทร อีเมล กลุ่มงาน) → ผู้ดูแลระบบอนุมัติและกำหนดระดับสิทธิ์ 3 ระดับ → บันทึกผลได้เฉพาะตัวชี้วัดของกลุ่มงานที่ได้รับสิทธิ์ (เซิร์ฟเวอร์ตรวจสิทธิ์ทุกครั้ง)
- บันทึกประวัติการแก้ไขทุกครั้ง และสำรอง/กู้คืนข้อมูลจากหน้าผู้ดูแลระบบ

## ทดลองใช้บน GitHub Pages (ไม่ต้องติดตั้ง)

โฟลเดอร์ `docs/` เป็นเวอร์ชันทดลองที่ทำงานในเบราว์เซอร์ทั้งหมด ข้อมูลที่ทดลองบันทึกเก็บในเบราว์เซอร์ของแต่ละคนเท่านั้น ไม่มีการส่งข้อมูลไปที่ใด

1. สร้าง repository ใหม่บน GitHub แล้วอัปโหลดไฟล์ทั้งหมดในโฟลเดอร์นี้ (หรือใช้คำสั่งในหัวข้อ “นำขึ้น GitHub” ด้านล่าง)
2. ไปที่ **Settings → Pages** เลือก **Source: Deploy from a branch**, **Branch: main**, โฟลเดอร์ **/docs** แล้วกด Save
3. รอประมาณ 1 นาที เปิดลิงก์ `https://<ชื่อบัญชี>.github.io/<ชื่อ repository>/`
4. ใช้ช่อง “บทบาท” มุมขวาบนสลับดูในฐานะ ผู้ดูแลระบบ / แอดมิน / ผู้ใช้ระดับกลุ่มงาน / ผู้เยี่ยมชม (เลือกผู้เยี่ยมชมแล้วกด “ลงทะเบียน” เพื่อลองส่งคำขอ) และกด “ล้างข้อมูลทดลอง” เพื่อเริ่มใหม่

> หมายเหตุ: GitHub Pages ของบัญชีฟรีต้องเป็น repository แบบ Public จึงจะเปิดได้ ไม่ควรใส่ข้อมูลจริงในเวอร์ชันทดลอง

## ติดตั้งบนเซิร์ฟเวอร์ของหน่วยงาน

> คู่มือ deploy เซิร์ฟเวอร์จริงทีละขั้น (เตรียมฐานข้อมูล ตั้งเป็น service ไฟร์วอลล์ HTTPS ตรวจรับ สำรองข้อมูล อัปเดต และแก้ปัญหา) อยู่ที่ [DEPLOY.md](DEPLOY.md)

ระบบเป็น Node.js 22 ใช้ฐานข้อมูลได้ 2 แบบ เลือกด้วยตัวแปร `DB_CLIENT`

| แบบ | ใช้เมื่อ | ไฟล์ docker compose |
|---|---|---|
| **MySQL / MariaDB กลาง** (`DB_CLIENT=mysql`) | ใช้งานจริงตามนโยบายฐานข้อมูลกลางของ สสจ. | `docker-compose.yml` |
| MariaDB ทดลองในเครื่องเดียว | ทดลองระบบก่อนต่อฐานข้อมูลกลาง | `docker-compose.mysql-test.yml` |
| SQLite ไฟล์เดียว (`DB_CLIENT=sqlite`) | ทดสอบหรือหน่วยงานที่ไม่มีฐานข้อมูลกลาง | `docker-compose.sqlite.yml` |

### ใช้ฐานข้อมูลกลาง MySQL / MariaDB (แนะนำสำหรับ สสจ.)

รองรับ MySQL 5.7 ขึ้นไป หรือ MariaDB 10.3 ขึ้นไป ใช้ชุดอักขระ utf8mb4

**ขั้นที่ 1: ผู้ดูแลฐานข้อมูลเตรียมฐานข้อมูล**

เปิดไฟล์ `server/schema.mysql.sql` แก้รหัสผ่านและ host ของผู้ใช้ `plk_kpi` ให้ตรงนโยบาย แล้วรันบน MySQL กลาง

```bash
mysql -u root -p < server/schema.mysql.sql
```

ไฟล์นี้สร้างฐานข้อมูล `plk_kpi`, 4 ตาราง (`kpi_docs`, `kpi_accounts`, `kpi_sessions`, `kpi_audit`) และผู้ใช้ `plk_kpi` ที่มีสิทธิ์เฉพาะฐานข้อมูลนี้ ถ้าไม่ต้องการให้ระบบมีสิทธิ์ CREATE ให้ตัดสิทธิ์ CREATE, ALTER, INDEX ออกหลังสร้างตารางแล้ว และตั้ง `DB_SKIP_SCHEMA=1`

ตรวจว่าเซิร์ฟเวอร์ Docker เชื่อมถึง MySQL ได้ (ไฟร์วอลล์พอร์ต 3306 ต้องเปิดจาก IP ของเซิร์ฟเวอร์ Docker):

```bash
mysql -h <IP ของ MySQL> -u plk_kpi -p plk_kpi -e "SELECT 1"
```

**ขั้นที่ 2: ตั้งค่าและเริ่มระบบ**

แก้ `docker-compose.yml`: `DB_HOST`, `DB_PASSWORD`, `ADMIN_PASSWORD` แล้วรัน

```bash
docker compose up -d --build
docker compose logs -f
```

ใน log ต้องเห็น `database: mysql plk_kpi@<host>:3306/plk_kpi` ถ้าเชื่อมไม่ได้ ระบบจะลองใหม่ 10 ครั้งแล้วแจ้งสาเหตุ เช่น `Access denied` (รหัสผ่าน/สิทธิ์ host ผิด) หรือ `ECONNREFUSED` (ไฟร์วอลล์/IP ผิด)

ถ้า MySQL อยู่บนเครื่องเดียวกับ Docker ให้ใช้ `DB_HOST: host.docker.internal` และเปิดบรรทัด `extra_hosts` ในไฟล์ และผู้ใช้ `plk_kpi` ต้องอนุญาต host ของ Docker (เช่น `'plk_kpi'@'172.%'`)

### ใช้ SQLite (ไม่มีฐานข้อมูลกลาง)

```bash
docker compose -f docker-compose.sqlite.yml up -d --build
```

ข้อมูลอยู่ที่ `./data/plk-kpi.db` ไฟล์เดียว

### Windows + CAMPP (เครื่องทดสอบ)

ใช้เมื่อเครื่อง host เป็น Windows ที่ติดตั้ง CAMPP ไว้ CAMPP ให้ MySQL 8.4 (พอร์ต 3307) ส่วนตัวระบบรันด้วย Node.js แยกต่างหาก ไม่ใช้ Caddy/PHP ของ CAMPP

1. CAMPP → Services → Start all
2. เปิดไฟล์ `server/schema.mysql.sql` แก้รหัสผ่านในบรรทัด `CREATE USER` แล้วนำเข้าที่ phpMyAdmin (`http://127.0.0.1:8080/phpmyadmin` → Import)
3. ติดตั้ง Node.js 24 LTS (Windows Installer .msi) จาก nodejs.org
4. แตกไฟล์ zip ไว้ที่ `C:\` (ได้ `C:\plk-kpi`) เปิด Command Prompt ที่โฟลเดอร์นั้น สร้าง `.env` แล้วตั้งรหัสผ่านฐานข้อมูลและผู้ดูแลระบบใน Notepad

   ```bat
   copy .env.example .env
   notepad .env
   ```

   ถ้าผู้ใช้ฐานข้อมูลมีสิทธิ์สร้างฐานข้อมูล (เช่น root บนเครื่องทดสอบ) ข้ามขั้นที่ 2 ได้ ระบบสร้างฐานข้อมูลและตารางเอง
5. ติดตั้งแพ็กเกจ (ต้องต่ออินเทอร์เน็ต) แล้วเริ่มระบบ หน้าต่างนี้ต้องเปิดค้างไว้ ปิดหน้าต่างหรือกด Ctrl+C คือหยุดระบบ

   ```bat
   npm ci --omit=dev
   npm start
   ```

   ย้ายข้อมูลเดิมจากเวอร์ชัน claude.ai: รัน `node scripts\import-backup.js migrate\plk-kpi-migrate-20261028.json` ครั้งเดียวก่อนเริ่มระบบ (ถ้าฐานข้อมูลมีผลงานอยู่แล้วจะไม่ทับ) ใช้กับไฟล์สำรอง .json อื่นได้เช่นกัน
6. เปิด `http://localhost:8090` ถ้าให้เครื่องอื่นในเครือข่ายเข้าที่ `http://<IP เครื่อง>:8090` ให้เปิด Command Prompt แบบ Run as administrator แล้วรัน

   ```bat
   netsh advfirewall firewall add rule name="PLK KPI 2570 (TCP 8090)" dir=in action=allow protocol=TCP localport=8090
   ```

`.env` ในโฟลเดอร์โปรแกรมเก็บค่าของแต่ละเครื่อง (รหัสผ่าน พอร์ต) ไฟล์นี้ไม่อยู่ใน zip จึงไม่ถูกเขียนทับเมื่ออัปเดต เครื่องที่เคยใช้รุ่นก่อน 1.3.0 จะเก็บค่าใน `windows\settings.bat` ให้สร้าง `.env` จาก `.env.example` แล้วคัดลอกค่าจากบรรทัด `set "ชื่อ=ค่า"` มาใส่เป็น `ชื่อ=ค่า` จากนั้นลบโฟลเดอร์ `windows\` ได้

## ลำดับงาน: เครื่องทดสอบ → เซิร์ฟเวอร์จริง

เครื่อง CAMPP เป็นเครื่องทดสอบ ทุกการเปลี่ยนแปลงทดสอบที่เครื่องนี้ก่อน แล้วจึงนำขึ้นเซิร์ฟเวอร์จริง ทั้งสองเครื่องมีฐานข้อมูลแยกกัน

**อัปเดตโปรแกรม (ทั้งเครื่องทดสอบและเซิร์ฟเวอร์)**
1. ผู้ดูแลระบบ → ประวัติและสำรองข้อมูล → ดาวน์โหลดไฟล์สำรอง (.json)
2. หยุดระบบ (Ctrl+C ในหน้าต่าง PLK KPI) แล้วแตกไฟล์ zip รุ่นใหม่ทับโฟลเดอร์เดิม `.env` และ `data/` ไม่อยู่ใน zip จึงไม่ถูกทับ
3. รัน `npm ci --omit=dev` แล้ว `npm start` ระบบปรับโครงสร้างตารางให้เองถ้าจำเป็น
4. ทดสอบตามรายการด้านล่างบนเครื่องทดสอบ ผ่านแล้วจึงทำขั้นที่ 1–3 บนเซิร์ฟเวอร์ (ถ้าเซิร์ฟเวอร์ใช้ Docker ใช้ `docker compose up -d --build` แทนขั้นที่ 2–3)

**ย้ายตัวชี้วัดและการตั้งค่าที่ทดสอบแล้วขึ้นเซิร์ฟเวอร์** (เช่น ใส่ค่าเป้าหมายจาก KPI Template ครบแล้ว)
- เครื่องทดสอบ: ผู้ดูแลระบบ → ประวัติและสำรองข้อมูล → “ดาวน์โหลดเฉพาะตัวชี้วัดและการตั้งค่า”
- เซิร์ฟเวอร์: กู้คืนจากไฟล์นั้น ระบบแทนที่เฉพาะตัวชี้วัด เกณฑ์ สูตร การตั้งค่า และสิทธิ์แอดมิน ผลงาน ข้อมูล HDC และบัญชีผู้ใช้บนเซิร์ฟเวอร์ไม่ถูกแตะต้อง ผลงานทดสอบและบัญชีทดสอบจึงไม่ติดขึ้นไป
- ห้ามกู้คืนไฟล์สำรองแบบเต็มของเครื่องทดสอบลงเซิร์ฟเวอร์ เพราะจะทับผลงานจริงและบัญชีผู้ใช้ทั้งหมด

**รายการทดสอบก่อนขึ้นเซิร์ฟเวอร์**
- เข้าสู่ระบบด้วยบัญชีผู้ดูแลระบบ แอดมิน และผู้ใช้ระดับกลุ่มงาน
- ลงทะเบียนบัญชีใหม่ → อนุมัติ → ผู้ใช้บันทึกผลได้เฉพาะกลุ่มงานของตน
- บันทึกผล 1 ตัวชี้วัดแบบมีตัวย่อย สีสถานะและระยะห่างจากเกณฑ์ถูกต้อง
- นำเข้าไฟล์ HDC หรือไฟล์ที่อำเภอส่ง 1 ไฟล์
- ส่งออก PNG / Excel / Word / PDF จากแดชบอร์ด
- ดาวน์โหลดไฟล์สำรอง และกู้คืนบนเครื่องทดสอบได้

ข้อควรรู้: CAMPP เป็นชุดเครื่องมือสำหรับพัฒนาบนเครื่อง (local dev stack) MySQL จะหยุดเมื่อปิด CAMPP ใช้เป็นเครื่องทดสอบได้ดี ส่วนเซิร์ฟเวอร์จริงควรใช้ MySQL ที่ทำงานเป็น service และสำรองฐานข้อมูลทุกคืน

### ไม่ใช้ Docker

ต้องมี Node.js 22.13 ขึ้นไป รัน `npm ci --omit=dev` ครั้งแรก คัดลอก `.env.example` เป็น `.env` แก้ค่าให้ตรงกับเครื่อง แล้วรัน

```bash
npm start
```

ให้ทำงานตลอดเวลาด้วย systemd หรือ pm2 (Linux) หรือ Task Scheduler (Windows ด้านล่าง)

### ให้ทำงานตลอดเวลาบน Windows (Task Scheduler)

ทั้งสองแบบใช้ชื่อ task เดียวกัน (`PLK KPI 2570`) ระบบทำงานเบื้องหลังโดยไม่มีหน้าต่าง ไม่มีเวลาหมดอายุ และเขียน log ที่ `data\server.log` แก้ `$dir` ให้ตรงกับโฟลเดอร์โปรแกรมก่อนรัน

**แบบที่ 1: เริ่มเมื่อผู้ใช้ล็อกอิน (ไม่ต้องใช้สิทธิ์ administrator)** ใช้บนเครื่องทดสอบ ระบบหยุดเมื่อออกจากระบบหรือปิดเครื่อง และเริ่มใหม่เมื่อล็อกอิน เปิด PowerShell ธรรมดาแล้วรัน

```powershell
$dir = "D:\Project AI\KPI"
$me  = "$env:USERDOMAIN\$env:USERNAME"
$action    = New-ScheduledTaskAction -Execute "conhost.exe" -Argument '--headless cmd.exe /c node --disable-warning=ExperimentalWarning server\server.js >> data\server.log 2>&1' -WorkingDirectory $dir
$trigger   = New-ScheduledTaskTrigger -AtLogOn -User $me
$settings  = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)
$principal = New-ScheduledTaskPrincipal -UserId $me -LogonType Interactive -RunLevel Limited
New-Item -ItemType Directory -Force "$dir\data" | Out-Null
Register-ScheduledTask -TaskName "PLK KPI 2570" -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Force
Start-ScheduledTask -TaskName "PLK KPI 2570"
```

**แบบที่ 2: เริ่มเองหลังเปิดเครื่อง 1 นาที ไม่ต้องล็อกอิน (ต้องใช้ PowerShell แบบ Run as administrator)** แนะนำสำหรับเซิร์ฟเวอร์จริง ทำงานในบัญชี SYSTEM และรอ MySQL 1 นาทีหลังเปิดเครื่อง

```powershell
$dir  = "D:\Project AI\KPI"
$node = (Get-Command node).Source
$action    = New-ScheduledTaskAction -Execute "cmd.exe" -Argument "/c `"`"$node`" --disable-warning=ExperimentalWarning server\server.js >> data\server.log 2>&1`"" -WorkingDirectory $dir
$trigger   = New-ScheduledTaskTrigger -AtStartup; $trigger.Delay = "PT1M"
$settings  = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)
$principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest
New-Item -ItemType Directory -Force "$dir\data" | Out-Null
Register-ScheduledTask -TaskName "PLK KPI 2570" -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Force
Start-ScheduledTask -TaskName "PLK KPI 2570"
```

**หลังแก้ไฟล์ใน `server\` หรือ `.env` ต้องเริ่มระบบใหม่** (แบบที่ 2 ต้องใช้ PowerShell แบบ administrator) คำสั่ง `Stop-ScheduledTask` อย่างเดียวไม่หยุด node ที่ยังถือพอร์ตอยู่ จึงต้องหยุด node บนพอร์ต 8090 ด้วย ส่วนไฟล์ใน `public\` มีผลทันทีเมื่อรีเฟรชหน้าเว็บ

```powershell
Stop-ScheduledTask -TaskName "PLK KPI 2570"; Get-NetTCPConnection -LocalPort 8090 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }; Start-ScheduledTask -TaskName "PLK KPI 2570"
```

- เครื่องอื่นในเครือข่ายเข้าได้เมื่อเปิดไฟร์วอลล์ (PowerShell แบบ administrator): `New-NetFirewallRule -DisplayName "PLK KPI 2570 (TCP 8090)" -Direction Inbound -Action Allow -Protocol TCP -LocalPort 8090`
- เลิกใช้: `Unregister-ScheduledTask -TaskName "PLK KPI 2570" -Confirm:$false` แล้วหยุด node บนพอร์ต 8090 ด้วยคำสั่งในบรรทัด restart ด้านบน
- ขณะ task ทำงาน `npm start` บนพอร์ตเดียวกันจะขึ้น `EADDRINUSE` เพราะพอร์ตถูกใช้อยู่แล้ว

### ค่าตั้งค่า (environment variables)

ใส่ในไฟล์ `.env` ที่โฟลเดอร์โปรแกรม หรือตั้งเป็น environment variable ซึ่งมีผลเหนือค่าใน `.env` (Docker ตั้งที่ `environment:` ในไฟล์ docker compose)

| ตัวแปร | ค่าเริ่มต้น | ความหมาย |
|---|---|---|
| `PORT` | 8080 | พอร์ตของเว็บ |
| `DB_CLIENT` | sqlite | `mysql` = ใช้ MySQL/MariaDB · `sqlite` = ไฟล์ในเครื่อง |
| `DB_HOST` / `DB_PORT` | 127.0.0.1 / 3306 | ที่อยู่ MySQL |
| `DB_NAME` / `DB_USER` / `DB_PASSWORD` | plk_kpi / plk_kpi / – | ฐานข้อมูลและผู้ใช้ |
| `DB_SSL` | 0 | 1 = เชื่อม MySQL แบบเข้ารหัส (`DB_SSL_VERIFY=0` ถ้าใช้ใบรับรองที่ออกเอง) |
| `DB_POOL` | 10 | จำนวนการเชื่อมต่อสูงสุด |
| `DB_SKIP_SCHEMA` | 0 | 1 = ไม่สร้างตารางเอง (เมื่อ DBA สร้างให้แล้ว) |
| `DATA_DIR` | `./data` | ที่เก็บไฟล์ SQLite (เฉพาะ SQLite) |
| `ADMIN_USERNAME` | admin | ผู้ดูแลระบบคนแรก (สร้างเมื่อยังไม่มีผู้ดูแลระบบ) |
| `ADMIN_PASSWORD` | สุ่ม | รหัสผ่านผู้ดูแลระบบคนแรก |
| `PUBLIC_READ` | 1 | 1 = ดูแดชบอร์ดได้โดยไม่ล็อกอิน · 0 = ต้องล็อกอินก่อน |
| `ALLOW_REGISTER` | 1 | 1 = ผู้รับผิดชอบตัวชี้วัดลงทะเบียนเองได้ (รออนุมัติ) · 0 = ปิดการลงทะเบียน |
| `COOKIE_SECURE` | 0 | ตั้ง 1 เมื่อเปิดใช้ผ่าน HTTPS |
| `TRUST_PROXY` | 0 | ตั้ง 1 เมื่ออยู่หลัง nginx/Apache |

### เปิดใช้ผ่าน HTTPS (แนะนำเมื่อใช้งานจริง)

ตั้ง nginx เป็น reverse proxy แล้วตั้ง `COOKIE_SECURE=1` และ `TRUST_PROXY=1`

```nginx
server {
  listen 443 ssl;
  server_name kpi2570.example.go.th;
  # ssl_certificate ... ; ssl_certificate_key ... ;
  location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_http_version 1.1;
    proxy_set_header Connection "";
    proxy_buffering off;          # สำหรับการอัปเดตข้อมูลแบบเรียลไทม์
  }
}
```

### การสำรองข้อมูล

- **MySQL:** ใช้ระบบสำรองของฐานข้อมูลกลางตามปกติ หรือ `mysqldump --single-transaction plk_kpi > plk_kpi-$(date +%F).sql`
- **SQLite:** สำรองโฟลเดอร์ `data/`
- **ทุกแบบ:** หน้าเว็บ ผู้ดูแลระบบ → ประวัติและสำรองข้อมูล → ดาวน์โหลดไฟล์สำรอง (.json) ไฟล์นี้กู้คืนข้ามฐานข้อมูลได้ เช่น จาก SQLite ไป MySQL
- ไฟล์สำรองมีข้อมูลบัญชีผู้ใช้ (รหัสผ่านเข้ารหัสแบบ scrypt) ควรเก็บในที่ปลอดภัย

### ย้ายจาก SQLite ไป MySQL

1. ในระบบเดิม: ผู้ดูแลระบบ → ประวัติและสำรองข้อมูล → ดาวน์โหลดไฟล์สำรอง
2. เริ่มระบบใหม่ด้วย MySQL แล้วเข้าสู่ระบบด้วย admin
3. ผู้ดูแลระบบ → ประวัติและสำรองข้อมูล → กู้คืนจากไฟล์สำรอง (ตัวชี้วัด ผลงาน และบัญชีผู้ใช้ย้ายมาครบ)

### อัปเดตเวอร์ชัน

แทนที่ไฟล์ในโฟลเดอร์ `public/` และ `server/` (และ `package.json`, `package-lock.json`) ด้วยเวอร์ชันใหม่ แล้วรัน `docker compose up -d --build` ข้อมูลในฐานข้อมูลไม่ถูกแตะต้อง

## การใช้งานครั้งแรก

1. เข้าสู่ระบบด้วยบัญชีผู้ดูแลระบบ แล้วกด “บัญชีของฉัน” เพื่อเปลี่ยนรหัสผ่านและกรอกข้อมูลติดต่อ
2. ผู้ดูแลระบบ → ตั้งค่า: ตรวจรอบรายงาน วันที่ตัดข้อมูล รายชื่อกลุ่มงาน และรหัสหน่วยบริการนอกสังกัด สป.สธ.
3. ผู้ดูแลระบบ → ตัวชี้วัด: ใส่ค่าเกณฑ์ตาม KPI Template ปี 2570
4. แจ้งผู้รับผิดชอบตัวชี้วัดของแต่ละกลุ่มงานให้กด “ลงทะเบียน” แล้วอนุมัติที่ ผู้ดูแลระบบ → ผู้ใช้งานและสิทธิ์
5. ตั้งผู้ดูแลระบบสำรองอย่างน้อยอีก 1 คน และกำหนดสิทธิ์ของแอดมินในส่วน “สิทธิ์ของแอดมิน”

## ระดับสิทธิ์และการลงทะเบียน

| ระดับ | ทำได้ |
|---|---|
| ผู้ดูแลระบบ | ทุกส่วน รวมถึงกำหนดระดับสิทธิ์ของผู้ใช้ กำหนดสิทธิ์ของแอดมิน สำรองและกู้คืนข้อมูล |
| แอดมิน | เฉพาะส่วนที่ผู้ดูแลระบบเปิดให้ (ค่าเริ่มต้น: แก้ไขตัวชี้วัด บันทึกผลได้ทุกกลุ่มงาน นำเข้า HDC อนุมัติผู้ใช้ระดับกลุ่มงาน ดูประวัติ; ไม่รวมการตั้งค่าระบบ) แอดมินจัดการได้เฉพาะบัญชีระดับผู้ใช้ |
| ผู้ใช้ระดับกลุ่มงาน | บันทึกผลเฉพาะตัวชี้วัดของกลุ่มงานที่ได้รับอนุมัติ และตัวชี้วัดที่ระบุชื่อเป็นผู้รับผิดชอบ |

ขั้นตอน: ผู้รับผิดชอบกด “ลงทะเบียน” กรอกชื่อผู้ใช้ รหัสผ่าน ชื่อ-สกุล ตำแหน่ง เบอร์โทรศัพท์ อีเมล และเลือกกลุ่มงาน → บัญชีอยู่ในสถานะ “รออนุมัติ” และยังเข้าสู่ระบบไม่ได้ → ผู้ดูแลระบบ (หรือแอดมินที่มีสิทธิ์) ตรวจข้อมูล เลือกกลุ่มงานและระดับสิทธิ์ แล้วกด “อนุมัติ” หรือ “ไม่อนุมัติ” → ผู้ใช้เข้าสู่ระบบได้ทันทีหลังอนุมัติ การระงับบัญชีหรือเปลี่ยนระดับสิทธิ์มีผลทันที (ระบบออกจากระบบให้อัตโนมัติ) ระบบต้องมีผู้ดูแลระบบที่ใช้งานอย่างน้อย 1 คนเสมอ

อัปเกรดจากเวอร์ชันก่อน: บัญชี “ผู้ดูแลระบบ” เดิมเป็นระดับผู้ดูแลระบบโดยอัตโนมัติ และสิทธิ์กลุ่มงานเดิมย้ายไปอยู่ในบัญชีผู้ใช้เมื่อเริ่มระบบครั้งแรก บน MySQL ระบบเพิ่มคอลัมน์ใหม่ในตาราง `kpi_accounts` เอง ผู้ใช้ฐานข้อมูลจึงต้องมีสิทธิ์ `ALTER` ถ้าตั้ง `DB_SKIP_SCHEMA=1` ไว้ ให้ DBA รันคำสั่ง `ALTER TABLE` ช่วงอัปเกรดใน `server/schema.mysql.sql` ก่อนอัปเดต

## โครงสร้างไฟล์

```
public/            หน้าเว็บ (ใช้ทั้งเซิร์ฟเวอร์และเวอร์ชันทดลอง)
  index.html       แอปทั้งหมด
  shim.js          ตัวเชื่อมแอปกับเซิร์ฟเวอร์ (หรือ localStorage ในโหมดทดลอง)
  rules.js         กติกาสิทธิ์การอ่าน/เขียน ใช้ร่วมกันระหว่างเซิร์ฟเวอร์และโหมดทดลอง
  seed.json        ตัวชี้วัด 34 รายการและค่าตั้งต้น ใช้ตอนเริ่มระบบครั้งแรก
  vendor/          ไลบรารีส่งออกไฟล์ (html2canvas, jsPDF, SheetJS, docx) ทำงานได้โดยไม่ต้องต่ออินเทอร์เน็ต
server/server.js   เซิร์ฟเวอร์ (Node.js 22+)
server/db.js       ชั้นฐานข้อมูล: SQLite หรือ MySQL/MariaDB
server/schema.mysql.sql  สคริปต์สร้างฐานข้อมูล ตาราง และผู้ใช้สำหรับ DBA
.env.example       ตัวอย่างค่าตั้งค่า คัดลอกเป็น .env ของแต่ละเครื่อง (.env ไม่อยู่ใน git)
docs/              เวอร์ชันทดลองสำหรับ GitHub Pages (สร้างใหม่ด้วย npm run build:demo)
```

ฟอนต์ภาษาไทยโหลดจาก Google Fonts ถ้าเซิร์ฟเวอร์ไม่มีอินเทอร์เน็ต หน้าเว็บจะใช้ฟอนต์ของเครื่องแทนโดยอัตโนมัติ

## นำขึ้น GitHub

```bash
cd plk-kpi
git init -b main            # ข้ามขั้นนี้ถ้ามีโฟลเดอร์ .git แล้ว
git add . && git commit -m "PLK KPI 2570"
git remote add origin https://github.com/<ชื่อบัญชี>/<ชื่อ repository>.git
git push -u origin main
```

หรืออัปโหลดผ่านหน้าเว็บ GitHub: สร้าง repository → Add file → Upload files → ลากไฟล์ทั้งหมดในโฟลเดอร์นี้ไปวาง (ยกเว้นโฟลเดอร์ `data/`, `node_modules/` และ `mysql-test-data/`)

## ข้อจำกัดที่ทราบ

- การดึงข้อมูลจาก HDC ผ่าน API ยังไม่ได้เปิดใช้ ใช้การนำเข้าไฟล์รายงาน HDC แทน (เซิร์ฟเวอร์ของหน่วยงานที่ออกอินเทอร์เน็ตได้สามารถเพิ่มการดึง API แบบตั้งเวลาได้ในเวอร์ชันถัดไป)
- สูตร ชื่อ A/B และหน่วยของแต่ละตัวชี้วัดใน `seed.json` เป็นค่าตั้งต้น ต้องตรวจกับ KPI Template ปี 2570
- ยังไม่ได้กำหนดสัญญาอนุญาต (license) ของโค้ด ควรตกลงกับหน่วยงานก่อนเปิดเป็น repository สาธารณะ ไลบรารีใน `public/vendor/` ใช้สัญญาอนุญาตตามไฟล์ LICENSE ในโฟลเดอร์เดียวกัน
