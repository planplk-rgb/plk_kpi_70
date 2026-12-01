# คู่มือนำ PLK KPI 2570 ขึ้นเซิร์ฟเวอร์จริง (Deploy)

สำหรับเจ้าหน้าที่ IT ที่ติดตั้งและดูแลระบบบนเซิร์ฟเวอร์ของ สสจ.พิษณุโลก · ใช้กับรุ่น 1.5.0 ขึ้นไป · ค่าตั้งค่าทั้งหมดดูได้ใน [README หัวข้อค่าตั้งค่า](README.md#ค่าตั้งค่า-environment-variables)

## ภาพรวม

```
เบราว์เซอร์ผู้ใช้ ──HTTP(S)──▶ PLK KPI (Node.js, พอร์ต 8090) ──▶ MySQL / MariaDB (ฐานข้อมูล plk_kpi)
```

- โปรแกรมเป็น Node.js ไม่มี build step ไฟล์หน้าเว็บอยู่ใน `public/` ฝั่งเซิร์ฟเวอร์อยู่ใน `server/`
- ข้อมูลทั้งหมดอยู่ใน MySQL/MariaDB ระบบสร้างตารางเองเมื่อเริ่มครั้งแรก
- ค่าตั้งค่าของแต่ละเครื่องอยู่ในไฟล์ `.env` ที่โฟลเดอร์โปรแกรม ไฟล์นี้ไม่อยู่ใน git และไม่ถูกทับเมื่ออัปเดต
- เลือกวิธีรันได้ 2 แบบ: **A. Windows** (Node.js + Task Scheduler) หรือ **B. Linux** (Docker หรือ systemd)

## ข้อมูลที่ต้องเตรียมก่อนเริ่ม

| รายการ | ตัวอย่าง | หมายเหตุ |
|---|---|---|
| เซิร์ฟเวอร์ | Windows Server / Windows 10–11 / Linux | เปิดตลอดเวลา ไม่ตั้ง sleep |
| **IP คงที่ หรือชื่อเครื่อง** | `10.0.0.25` หรือ `kpi2570.plkhealth.go.th` | ถ้าใช้ Wi-Fi หรือ DHCP ทั่วไป IP จะเปลี่ยนและลิงก์จะเสีย |
| Node.js | 24 LTS (ขั้นต่ำ 22.13) | เฉพาะแบบ A และแบบ B ที่ใช้ systemd |
| MySQL / MariaDB | MySQL 5.7+ หรือ MariaDB 10.3+ | ทำงานเป็น service เริ่มเองเมื่อเปิดเครื่อง |
| ผู้ใช้ฐานข้อมูลของระบบ | `plk_kpi` | **ไม่ใช้ root** บนเซิร์ฟเวอร์จริง |
| พอร์ตของเว็บ | 8090 | ต้องเปิดไฟร์วอลล์ให้เครื่องในเครือข่าย |
| ชื่อและรหัสผ่านผู้ดูแลระบบคนแรก | `admin` | ใช้ตอนเริ่มระบบครั้งแรกเท่านั้น |
| ที่เก็บไฟล์สำรอง | `D:\backup\plk-kpi` | แยกดิสก์หรือแยกเครื่องได้ยิ่งดี |
| ใบรับรอง SSL (ถ้าเปิด HTTPS) | | ใช้กับ nginx ในขั้นที่ 7 |

## ขั้นที่ 1 เตรียมฐานข้อมูล

ผู้ดูแลฐานข้อมูลเปิดไฟล์ `server/schema.mysql.sql` แก้รหัสผ่านในบรรทัด `CREATE USER` และแก้ host จาก `'%'` เป็น IP ของเซิร์ฟเวอร์ที่รันโปรแกรม (ถ้าอยู่เครื่องเดียวกันใช้ `'localhost'`) ทั้งในบรรทัด `CREATE USER` และ `GRANT` แล้วรัน

```bash
mysql -u root -p < server/schema.mysql.sql
```

ไฟล์นี้สร้างฐานข้อมูล `plk_kpi` (ชุดอักขระ utf8mb4 เพื่อให้ภาษาไทยถูกต้อง), 4 ตาราง และผู้ใช้ `plk_kpi` ที่มีสิทธิ์เฉพาะฐานข้อมูลนี้ จากนั้นทดสอบจากเครื่องที่จะรันโปรแกรม

```bash
mysql -h <IP ของ MySQL> -u plk_kpi -p plk_kpi -e "SELECT 1"
```

ถ้าไม่ต้องการให้โปรแกรมมีสิทธิ์ CREATE/ALTER ให้ตัดสิทธิ์ทั้งสองหลังสร้างตารางแล้ว และตั้ง `DB_SKIP_SCHEMA=1` ใน `.env` (เมื่ออัปเดตรุ่นที่เพิ่มคอลัมน์ DBA ต้องรันคำสั่ง ALTER ในไฟล์เดียวกันเอง)

## ขั้นที่ 2 นำโปรแกรมลงเซิร์ฟเวอร์

**ทางที่แนะนำ: git** อัปเดตครั้งต่อไปได้ด้วยคำสั่งเดียว

```bash
git clone https://github.com/planplk-rgb/plk_kpi_70.git C:\plk-kpi
```

(บน Linux ใช้ `/opt/plk-kpi`) ถ้า repository เป็นแบบ Private เซิร์ฟเวอร์ต้องล็อกอิน GitHub ด้วยบัญชีที่มีสิทธิ์ หรือใช้ทางที่สอง

**ทางที่สอง: ไฟล์ zip** ที่หน้า repository บน GitHub กด Code → Download ZIP แล้วแตกไฟล์ไว้ที่ `C:\plk-kpi`

ตัวอย่างในคู่มือนี้ใช้โฟลเดอร์ `C:\plk-kpi` ถ้าใช้โฟลเดอร์อื่นให้แก้ตามจริงทุกจุด

## ขั้นที่ 3 ตั้งค่า `.env`

คัดลอก `.env.example` เป็น `.env` แล้วแก้ค่า (Windows: `copy .env.example .env` แล้ว `notepad .env`)

```ini
DB_CLIENT=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=plk_kpi
DB_PASSWORD="รหัสผ่านของผู้ใช้ plk_kpi"
DB_NAME=plk_kpi
PORT=8090
ADMIN_USERNAME=admin
ADMIN_PASSWORD="รหัสผ่านผู้ดูแลระบบคนแรก อย่างน้อย 8 ตัว"
PUBLIC_READ=1
ALLOW_REGISTER=1
```

- ค่าที่มี `#` หรือช่องว่างต้องใส่ในเครื่องหมายคำพูด
- `DB_PORT` ใน `.env.example` เป็น 3307 (ของ CAMPP บนเครื่องทดสอบ) เซิร์ฟเวอร์ MySQL ทั่วไปใช้ **3306**
- **`ADMIN_PASSWORD` ใช้แค่ตอนระบบยังไม่มีผู้ดูแลระบบเลย** หลังจากนั้นแก้ค่านี้ก็ไม่เปลี่ยนรหัสผ่าน ให้เปลี่ยนในหน้าเว็บ “บัญชีของฉัน”
- เปิดผ่าน HTTPS หลัง nginx ให้เพิ่ม `COOKIE_SECURE=1` และ `TRUST_PROXY=1`
- จำกัดสิทธิ์อ่านไฟล์ `.env` ให้เฉพาะผู้ดูแลเครื่อง เพราะมีรหัสผ่านฐานข้อมูล

## ขั้นที่ 4 ติดตั้งแพ็กเกจและทดลองเริ่มระบบ

ที่โฟลเดอร์โปรแกรม (ต้องต่ออินเทอร์เน็ตครั้งแรก)

```bash
npm ci --omit=dev
npm start
```

ใน log ต้องเห็น

```
[plk-kpi] administrator "admin" ready
[plk-kpi] listening on http://localhost:8090  (database: mysql plk_kpi@127.0.0.1:3306/plk_kpi, public read: true)
```

เปิด `http://localhost:8090/api/health` ต้องได้ `{"ok":true,"db":"mysql"}` แล้วกด Ctrl+C เพื่อหยุด ก่อนไปขั้นที่ 5

> PowerShell ที่ขึ้น `npm.ps1 cannot be loaded because running scripts is disabled` ให้ใช้ `npm.cmd ci --omit=dev` และ `npm.cmd start` แทน หรือรันใน Command Prompt

## ขั้นที่ 5 ให้ระบบทำงานตลอดเวลา

ห้ามรันค้างไว้ในหน้าต่าง Command Prompt หรือในโปรแกรมอื่น เพราะปิดหน้าต่าง ออกจากระบบ หรือรีสตาร์ทเครื่องแล้วระบบจะหยุด

### แบบ A: Windows (Task Scheduler บัญชี SYSTEM)

เริ่มเองหลังเปิดเครื่อง 1 นาที (รอ MySQL) ไม่ต้องมีคนล็อกอิน ไม่มีเวลาหมดอายุ log อยู่ที่ `data\server.log` เปิด PowerShell แบบ **Run as administrator** แล้วรัน

```powershell
$dir  = "C:\plk-kpi"
$node = (Get-Command node).Source
$action    = New-ScheduledTaskAction -Execute "cmd.exe" -Argument "/c `"`"$node`" --disable-warning=ExperimentalWarning server\server.js >> data\server.log 2>&1`"" -WorkingDirectory $dir
$trigger   = New-ScheduledTaskTrigger -AtStartup; $trigger.Delay = "PT1M"
$settings  = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)
$principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest
New-Item -ItemType Directory -Force "$dir\data" | Out-Null
Register-ScheduledTask -TaskName "PLK KPI 2570" -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Force
Start-ScheduledTask -TaskName "PLK KPI 2570"
```

ตรวจว่าทำงาน: `Get-ScheduledTask -TaskName "PLK KPI 2570"` ต้องได้ State เป็น `Running` และ `Get-Content C:\plk-kpi\data\server.log -Tail 5` ต้องเห็นบรรทัด `listening on`

**เริ่มระบบใหม่** (หลังอัปเดตหรือแก้ `.env`) `Stop-ScheduledTask` อย่างเดียวไม่หยุดโปรแกรมที่ยังถือพอร์ตอยู่ ใช้คำสั่งนี้ (administrator)

```powershell
Stop-ScheduledTask -TaskName "PLK KPI 2570"; Get-NetTCPConnection -LocalPort 8090 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }; Start-ScheduledTask -TaskName "PLK KPI 2570"
```

### แบบ B1: Linux ด้วย Docker

แก้ค่า `DB_*` และ `ADMIN_PASSWORD` ใน `docker-compose.yml` (ไฟล์นี้ใช้แทน `.env`) แล้วรัน

```bash
docker compose up -d --build
docker compose logs -f
```

ค่าเริ่มต้นเปิดพอร์ต 8080 ถ้า MySQL อยู่เครื่องเดียวกับ Docker ใช้ `DB_HOST: host.docker.internal` และเปิดบรรทัด `extra_hosts` ในไฟล์ ผู้ใช้ `plk_kpi` ต้องอนุญาต host ของ Docker เช่น `'plk_kpi'@'172.%'` เริ่มใหม่หลังอัปเดตด้วย `docker compose up -d --build`

### แบบ B2: Linux ด้วย systemd

สร้างไฟล์ `/etc/systemd/system/plk-kpi.service` (โปรแกรมอ่าน `.env` จากโฟลเดอร์โปรแกรมเอง ตรวจที่อยู่ของ node ด้วย `which node` แล้วแก้ `ExecStart` ให้ตรง)

```ini
[Unit]
Description=PLK KPI 2570
After=network-online.target mariadb.service mysql.service

[Service]
WorkingDirectory=/opt/plk-kpi
ExecStart=/usr/bin/node --disable-warning=ExperimentalWarning server/server.js
Restart=always
RestartSec=5
User=plkkpi

[Install]
WantedBy=multi-user.target
```

```bash
sudo useradd --system --no-create-home plkkpi
sudo chown -R plkkpi /opt/plk-kpi
sudo systemctl daemon-reload
sudo systemctl enable --now plk-kpi
journalctl -u plk-kpi -f
```

เริ่มใหม่หลังอัปเดตด้วย `sudo systemctl restart plk-kpi`

## ขั้นที่ 6 เปิดให้เครื่องอื่นในเครือข่ายเข้าได้

Windows (PowerShell แบบ administrator)

```powershell
New-NetFirewallRule -DisplayName "PLK KPI 2570 (TCP 8090)" -Direction Inbound -Action Allow -Protocol TCP -LocalPort 8090
```

Linux (firewalld): `sudo firewall-cmd --permanent --add-port=8090/tcp && sudo firewall-cmd --reload` (แบบ Docker ใช้พอร์ต 8080 ตาม `docker-compose.yml`)

ทดสอบจากเครื่องอื่น: `http://<IP หรือชื่อเซิร์ฟเวอร์>:8090` ถ้าเซิร์ฟเวอร์เปิดได้แต่เครื่องอื่นเปิดไม่ได้ เกือบทุกครั้งเป็นเรื่องไฟร์วอลล์หรือ IP

## ขั้นที่ 7 (แนะนำ) เปิดผ่าน HTTPS

ตั้ง nginx เป็น reverse proxy ตามตัวอย่างใน [README หัวข้อ HTTPS](README.md#เปิดใช้ผ่าน-https-แนะนำเมื่อใช้งานจริง) โดยให้ `proxy_pass` ชี้ไปที่ `http://127.0.0.1:8090` และตั้ง `proxy_buffering off` (หน้าเว็บอัปเดตข้อมูลแบบเรียลไทม์) จากนั้นเพิ่ม `COOKIE_SECURE=1` และ `TRUST_PROXY=1` ใน `.env` แล้วเริ่มระบบใหม่ เมื่อใช้ HTTPS แล้วไม่ต้องเปิดพอร์ต 8090 ให้เครื่องอื่น เปิดเฉพาะ 443

## ขั้นที่ 8 ตั้งค่าครั้งแรกหลังติดตั้ง

1. เข้าสู่ระบบด้วย `admin` และรหัสจาก `ADMIN_PASSWORD` แล้วไปที่ “บัญชีของฉัน” เปลี่ยนรหัสผ่านทันที
2. **ย้ายตัวชี้วัดและการตั้งค่าจากเครื่องทดสอบ**
   - เครื่องทดสอบ: ผู้ดูแลระบบ → ประวัติและสำรองข้อมูล → “ดาวน์โหลดเฉพาะตัวชี้วัดและการตั้งค่า”
   - เซิร์ฟเวอร์: ผู้ดูแลระบบ → ประวัติและสำรองข้อมูล → กู้คืนจากไฟล์นั้น ระบบแทนที่เฉพาะตัวชี้วัด เกณฑ์ สูตร การตั้งค่า และสิทธิ์แอดมิน
   - **ห้ามกู้คืนไฟล์สำรองแบบเต็มของเครื่องทดสอบ** เพราะจะทับผลงานจริงและบัญชีผู้ใช้
3. ผู้ดูแลระบบ → ตั้งค่า: ตรวจรอบรายงาน วันที่ตัดข้อมูล กลุ่มงาน และรหัสหน่วยบริการนอกสังกัด
4. ผู้ดูแลระบบ → ตัวชี้วัด: ตรวจแหล่งข้อมูลหลัก (HDC หรือบันทึกเอง) และอำเภอที่ให้ PM จังหวัดบันทึกเอง
5. **ตั้งผู้ดูแลระบบสำรองอย่างน้อยอีก 1 คน** ถ้าผู้ดูแลระบบลืมรหัส อีกคนตั้งรหัสใหม่ให้ได้ที่ ผู้ใช้งานและสิทธิ์
6. แจ้งผู้รับผิดชอบตัวชี้วัดให้กด “ลงทะเบียน” แล้วอนุมัติที่ ผู้ใช้งานและสิทธิ์

## ขั้นที่ 9 ตรวจรับระบบ

- [ ] `http://<เซิร์ฟเวอร์>:8090/api/health` ได้ `{"ok":true,"db":"mysql"}`
- [ ] รีสตาร์ทเครื่องเซิร์ฟเวอร์ 1 ครั้ง แล้วระบบกลับมาเองภายใน 2 นาทีโดยไม่มีคนล็อกอิน
- [ ] เครื่องอื่นในเครือข่ายเปิดหน้าเว็บได้
- [ ] เข้าสู่ระบบด้วยบัญชีผู้ดูแลระบบ แอดมิน และผู้ใช้ระดับกลุ่มงาน
- [ ] ลงทะเบียนบัญชีใหม่ → อนุมัติ → ผู้ใช้บันทึกผลได้เฉพาะกลุ่มงานของตน
- [ ] บันทึกผล 1 ตัวชี้วัด แล้วแดชบอร์ด สีสถานะ และระยะห่างจากเกณฑ์ถูกต้อง
- [ ] นำเข้าไฟล์ HDC 1 ไฟล์ และหน้ารายละเอียดตัวชี้วัดแสดงตารางเปรียบเทียบ HDC กับบันทึกเอง
- [ ] ส่งออก PNG / PDF / Excel / Word จากแดชบอร์ด
- [ ] ภาษาไทยแสดงถูกต้องทั้งในหน้าเว็บและในฐานข้อมูล
- [ ] สำรองข้อมูลได้ตามขั้นที่ 10

## ขั้นที่ 10 สำรองข้อมูล

1. **ฐานข้อมูลทุกคืน** ใช้ระบบสำรองของฐานข้อมูลกลาง หรือ `mysqldump` ตั้งเวลาทุกคืน (เก็บรหัสผ่านในไฟล์ option แทนการพิมพ์ในคำสั่ง)

   ```bash
   mysqldump --defaults-extra-file=/root/plk-kpi.cnf --single-transaction plk_kpi > /backup/plk_kpi-$(date +%F).sql
   ```

   ไฟล์ `plk-kpi.cnf` มีเนื้อหา `[client]` ตามด้วย `user=...` และ `password=...` ตั้งสิทธิ์ให้อ่านได้เฉพาะผู้ดูแล บน Windows ใช้ `mysqldump.exe` ในโฟลเดอร์ `bin` ของ MySQL/MariaDB กับ Task Scheduler แบบรายวัน
2. **ไฟล์สำรองจากหน้าเว็บ** ผู้ดูแลระบบ → ประวัติและสำรองข้อมูล → ดาวน์โหลดไฟล์สำรอง (.json) ทำก่อนอัปเดตทุกครั้ง ไฟล์นี้กู้คืนข้ามเครื่องได้
3. เก็บไฟล์สำรองในที่ปลอดภัย เพราะมีข้อมูลบัญชีผู้ใช้ (รหัสผ่านเข้ารหัสแบบ scrypt) และสำรอง `.env` ของเซิร์ฟเวอร์แยกไว้ด้วย
4. ทดลองกู้คืนบนเครื่องทดสอบอย่างน้อยปีละครั้ง

## อัปเดตรุ่นใหม่

ทดสอบรุ่นใหม่บนเครื่องทดสอบให้ผ่านก่อนเสมอ แล้วทำบนเซิร์ฟเวอร์ตามลำดับนี้

1. ดาวน์โหลดไฟล์สำรอง (.json) จากหน้าเว็บ และให้แน่ใจว่ามี dump ฐานข้อมูลล่าสุด
2. ดึงโปรแกรมรุ่นใหม่
   - ติดตั้งด้วย git: `git pull` ที่โฟลเดอร์โปรแกรม (`.env` และ `data/` ไม่ถูกแตะ)
   - ติดตั้งด้วย zip: แตกไฟล์รุ่นใหม่ทับโฟลเดอร์เดิม
3. `npm ci --omit=dev` (Docker ข้ามขั้นนี้)
4. เริ่มระบบใหม่ตามแบบที่ใช้ (คำสั่ง restart ในขั้นที่ 5) ระบบปรับโครงสร้างตารางให้เองถ้าจำเป็น
5. ตรวจ `/api/health` ดู log และทดสอบตามขั้นที่ 9 แบบย่อ

**ย้อนกลับรุ่นก่อน (rollback)** ดูรุ่นจาก `git log --oneline` (ข้อความ commit มีเลขรุ่นในวงเล็บ) แล้ว `git checkout <รหัส commit>` → `npm ci --omit=dev` → เริ่มระบบใหม่ ถ้าข้อมูลเสียหาย ให้กู้คืนฐานข้อมูลจาก dump ด้วย `mysql plk_kpi < ไฟล์.sql` เมื่อแก้ปัญหาแล้วกลับมารุ่นล่าสุดด้วย `git checkout main`

## แก้ปัญหาที่พบบ่อย

| อาการ | สาเหตุที่พบบ่อย | วิธีแก้ |
|---|---|---|
| เปิดลิงก์ไม่ได้ | ระบบไม่ได้ทำงาน หรือรันค้างในหน้าต่างที่ถูกปิดไป | ตั้งเป็น service ตามขั้นที่ 5 แล้วตรวจ `/api/health` บนเซิร์ฟเวอร์ |
| เซิร์ฟเวอร์เปิดได้ แต่เครื่องอื่นเปิดไม่ได้ | ไฟร์วอลล์ปิดพอร์ต หรือ IP ของเซิร์ฟเวอร์เปลี่ยน | เปิดไฟร์วอลล์ตามขั้นที่ 6 และขอ IP คงที่ |
| log ขึ้น `EADDRINUSE` | มีโปรแกรมอื่นหรือตัวเก่ายังใช้พอร์ต 8090 | ใช้คำสั่ง restart ในขั้นที่ 5 ซึ่งหยุดตัวที่ถือพอร์ตก่อน |
| log ขึ้น `Access denied for user` | รหัสผ่านหรือ host ของผู้ใช้ MySQL ไม่ตรง | ตรวจ `DB_USER`/`DB_PASSWORD` ใน `.env` และ host ใน `CREATE USER` |
| log ขึ้น `ECONNREFUSED` หรือ `waiting for MySQL` | MySQL ไม่ได้ทำงาน หรือ `DB_HOST`/`DB_PORT` ผิด | เริ่ม service ของ MySQL และตรวจพอร์ต (3306 ปกติ, 3307 CAMPP) |
| แก้ `ADMIN_PASSWORD` แล้วยังเข้าสู่ระบบไม่ได้ | ค่านี้ใช้ตอนสร้างผู้ดูแลระบบคนแรกเท่านั้น | ให้ผู้ดูแลระบบอีกคนตั้งรหัสใหม่ที่ ผู้ใช้งานและสิทธิ์ |
| “ลองเข้าสู่ระบบผิดหลายครั้ง กรุณารอ 10 นาที” | กรอกผิด 8 ครั้งใน 10 นาทีจาก IP เดียว | รอ 10 นาที หรือเริ่มระบบใหม่ |
| `npm.ps1 cannot be loaded` | นโยบายของ PowerShell ไม่ให้รันสคริปต์ | ใช้ `npm.cmd` หรือ Command Prompt |
| ภาษาไทยเป็น `???` | ฐานข้อมูลไม่ได้สร้างเป็น utf8mb4 | สร้างฐานข้อมูลด้วย `server/schema.mysql.sql` |
| กดเข้าสู่ระบบแล้วหน้าเว็บยังเหมือนไม่ได้ล็อกอิน | ตั้ง `COOKIE_SECURE=1` แต่เปิดผ่าน `http://` เบราว์เซอร์จึงไม่เก็บ cookie | เปิดผ่าน `https://` หรือตั้ง `COOKIE_SECURE=0` เมื่อใช้ HTTP ธรรมดา |

## ข้อควรระวังด้านความปลอดภัย

- เปลี่ยนรหัสผ่านตั้งต้นทั้งหมด และใช้ผู้ใช้ฐานข้อมูล `plk_kpi` ที่จำกัด host ไม่ใช้ root
- ห้าม commit หรือส่งไฟล์ `.env` และโฟลเดอร์ `data/` ขึ้น GitHub
- เปิดไฟร์วอลล์เฉพาะพอร์ตที่ใช้ และใช้ HTTPS เมื่อเปิดให้ใช้นอกเครือข่ายภายใน
- ยังไม่ได้กำหนดสัญญาอนุญาต (license) ของโค้ด ควรตั้ง repository เป็น Private จนกว่าหน่วยงานจะตกลง
