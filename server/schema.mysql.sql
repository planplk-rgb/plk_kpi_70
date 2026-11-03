-- PLK KPI: ตารางสำหรับ MySQL 5.7+/8.x หรือ MariaDB 10.3+
-- ผู้ดูแลฐานข้อมูลรันไฟล์นี้ครั้งเดียว (ระบบสร้างตารางเองได้ถ้าผู้ใช้ฐานข้อมูลมีสิทธิ์ CREATE)

CREATE DATABASE IF NOT EXISTS plk_kpi CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE plk_kpi;

CREATE TABLE IF NOT EXISTS kpi_docs(path VARCHAR(255) NOT NULL PRIMARY KEY, coll VARCHAR(64) NOT NULL, data LONGTEXT NOT NULL, version INT NOT NULL DEFAULT 1, updated_at VARCHAR(32), updated_by VARCHAR(64), INDEX kpi_docs_coll(coll)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS kpi_accounts(id VARCHAR(64) NOT NULL PRIMARY KEY, username VARCHAR(64) NOT NULL UNIQUE, name VARCHAR(200), email VARCHAR(200), role VARCHAR(16) NOT NULL DEFAULT 'user', status VARCHAR(16) NOT NULL DEFAULT 'active', salt VARCHAR(64) NOT NULL, hash VARCHAR(256) NOT NULL, created_at VARCHAR(32), position VARCHAR(200), phone VARCHAR(40), depts TEXT, note VARCHAR(500), approved_by VARCHAR(64), approved_at VARCHAR(32)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS kpi_sessions(token VARCHAR(64) NOT NULL PRIMARY KEY, account_id VARCHAR(64) NOT NULL, expires_at BIGINT NOT NULL, INDEX kpi_sessions_acc(account_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS kpi_audit(id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY, at VARCHAR(32), by_id VARCHAR(64), op VARCHAR(32), path VARCHAR(255), data MEDIUMTEXT) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- อัปเกรดจากเวอร์ชันก่อน 1.1.0 เมื่อใช้ DB_SKIP_SCHEMA=1 (ระบบไม่มีสิทธิ์ ALTER): เอา -- ออกแล้วรันบรรทัดต่อไปนี้ครั้งเดียว
-- ALTER TABLE kpi_accounts ADD COLUMN position VARCHAR(200);
-- ALTER TABLE kpi_accounts ADD COLUMN phone VARCHAR(40);
-- ALTER TABLE kpi_accounts ADD COLUMN depts TEXT;
-- ALTER TABLE kpi_accounts ADD COLUMN note VARCHAR(500);
-- ALTER TABLE kpi_accounts ADD COLUMN approved_by VARCHAR(64);
-- ALTER TABLE kpi_accounts ADD COLUMN approved_at VARCHAR(32);


-- ผู้ใช้ฐานข้อมูลสำหรับระบบ (เปลี่ยนรหัสผ่านและ host ตามนโยบาย สสจ.)
-- '%' = เชื่อมจากเครื่องใดก็ได้ ควรระบุ IP ของเซิร์ฟเวอร์ที่รันระบบแทน เช่น 'plk_kpi'@'10.0.0.25'
CREATE USER IF NOT EXISTS 'plk_kpi'@'%' IDENTIFIED BY 'เปลี่ยนรหัสผ่านนี้';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX ON plk_kpi.* TO 'plk_kpi'@'%';
FLUSH PRIVILEGES;
