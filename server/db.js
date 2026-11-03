/* PLK KPI — database layer.
   DB_CLIENT=sqlite (default): file DATA_DIR/plk-kpi.db, built into Node.js 22+.
   DB_CLIENT=mysql: central MySQL 5.7+/8.x or MariaDB 10.3+ (DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME).
   Both expose the same async API, so server.js does not care which one runs. */
"use strict";
const path = require("node:path");
const fs = require("node:fs");

const EXTRA_COLS = { position: "VARCHAR(200)", phone: "VARCHAR(40)", depts: "TEXT", note: "VARCHAR(500)", approved_by: "VARCHAR(64)", approved_at: "VARCHAR(32)" };
const SCHEMA = {
  sqlite: [
    `CREATE TABLE IF NOT EXISTS kpi_docs(path TEXT PRIMARY KEY, coll TEXT NOT NULL, data TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1, updated_at TEXT, updated_by TEXT)`,
    `CREATE INDEX IF NOT EXISTS kpi_docs_coll ON kpi_docs(coll)`,
    `CREATE TABLE IF NOT EXISTS kpi_accounts(id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL, name TEXT, email TEXT, role TEXT NOT NULL DEFAULT 'user', status TEXT NOT NULL DEFAULT 'active', salt TEXT NOT NULL, hash TEXT NOT NULL, created_at TEXT, position TEXT, phone TEXT, depts TEXT, note TEXT, approved_by TEXT, approved_at TEXT)`,
    `CREATE TABLE IF NOT EXISTS kpi_sessions(token TEXT PRIMARY KEY, account_id TEXT NOT NULL, expires_at INTEGER NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS kpi_audit(id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT, by_id TEXT, op TEXT, path TEXT, data TEXT)`,
  ],
  mysql: [
    `CREATE TABLE IF NOT EXISTS kpi_docs(path VARCHAR(255) NOT NULL PRIMARY KEY, coll VARCHAR(64) NOT NULL, data LONGTEXT NOT NULL, version INT NOT NULL DEFAULT 1, updated_at VARCHAR(32), updated_by VARCHAR(64), INDEX kpi_docs_coll(coll)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS kpi_accounts(id VARCHAR(64) NOT NULL PRIMARY KEY, username VARCHAR(64) NOT NULL UNIQUE, name VARCHAR(200), email VARCHAR(200), role VARCHAR(16) NOT NULL DEFAULT 'user', status VARCHAR(16) NOT NULL DEFAULT 'active', salt VARCHAR(64) NOT NULL, hash VARCHAR(256) NOT NULL, created_at VARCHAR(32), position VARCHAR(200), phone VARCHAR(40), depts TEXT, note VARCHAR(500), approved_by VARCHAR(64), approved_at VARCHAR(32)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS kpi_sessions(token VARCHAR(64) NOT NULL PRIMARY KEY, account_id VARCHAR(64) NOT NULL, expires_at BIGINT NOT NULL, INDEX kpi_sessions_acc(account_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS kpi_audit(id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY, at VARCHAR(32), by_id VARCHAR(64), op VARCHAR(32), path VARCHAR(255), data MEDIUMTEXT) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  ],
};

/* Each driver provides: all(sql, params) → rows, run(sql, params), tx(async fn(t)) with t.all/t.run, close(). */
async function sqliteDriver(dataDir) {
  const { DatabaseSync } = require("node:sqlite");
  fs.mkdirSync(dataDir, { recursive: true });
  const db = new DatabaseSync(path.join(dataDir, "plk-kpi.db"));
  db.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;");
  const all = async (sql, p) => db.prepare(sql).all(...(p || []));
  const run = async (sql, p) => { db.prepare(sql).run(...(p || [])); };
  return {
    kind: "sqlite", where: path.join(dataDir, "plk-kpi.db"), all, run,
    async tx(fn) { db.exec("BEGIN"); try { const r = await fn({ all, run }); db.exec("COMMIT"); return r; } catch (e) { db.exec("ROLLBACK"); throw e; } },
    upsertSql: `INSERT INTO kpi_docs(path,coll,data,version,updated_at,updated_by) VALUES(?,?,?,1,?,?)
      ON CONFLICT(path) DO UPDATE SET coll=excluded.coll, data=excluded.data, version=kpi_docs.version+1, updated_at=excluded.updated_at, updated_by=excluded.updated_by`,
    close: async () => db.close(),
  };
}

async function mysqlDriver(env) {
  const mysql = require("mysql2/promise");
  const cfg = {
    host: env.DB_HOST || "127.0.0.1", port: +(env.DB_PORT || 3306), user: env.DB_USER || "plk_kpi", password: env.DB_PASSWORD || "",
    database: env.DB_NAME || "plk_kpi", charset: "utf8mb4", connectionLimit: +(env.DB_POOL || 10), waitForConnections: true,
    timezone: "Z", supportBigNumbers: true, bigNumberStrings: false,
    ssl: env.DB_SSL === "1" ? { rejectUnauthorized: env.DB_SSL_VERIFY !== "0" } : undefined,
  };
  // create the database when it does not exist yet and this account may do so (e.g. root on a test machine)
  if (env.DB_SKIP_SCHEMA !== "1" && /^[A-Za-z0-9_]{1,64}$/.test(cfg.database)) {
    try {
      const c = await mysql.createConnection({ ...cfg, database: undefined, connectionLimit: undefined, waitForConnections: undefined });
      await c.query(`CREATE DATABASE IF NOT EXISTS \`${cfg.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`); await c.end();
    } catch (e) { /* no CREATE privilege or server not up yet: the connect loop below reports it */ }
  }
  const pool = mysql.createPool(cfg);
  const wrap = (c) => ({ all: async (sql, p) => (await c.query(sql, p || []))[0], run: async (sql, p) => { await c.query(sql, p || []); } });
  const base = wrap(pool);
  // fail fast with a readable message
  for (let i = 1; ; i++) {
    try { await base.all("SELECT 1"); break; } catch (e) {
      if (i >= 10) throw new Error(`cannot connect to MySQL ${cfg.user}@${cfg.host}:${cfg.port}/${cfg.database}: ${e.message}`);
      console.log(`[plk-kpi] waiting for MySQL (${e.code || e.message}) … ${i}/10`); await new Promise((r) => setTimeout(r, 3000));
    }
  }
  return {
    kind: "mysql", where: `${cfg.user}@${cfg.host}:${cfg.port}/${cfg.database}`, ...base,
    async tx(fn) { const c = await pool.getConnection(); try { await c.beginTransaction(); const r = await fn(wrap(c)); await c.commit(); return r; } catch (e) { await c.rollback(); throw e; } finally { c.release(); } },
    upsertSql: `INSERT INTO kpi_docs(path,coll,data,version,updated_at,updated_by) VALUES(?,?,?,1,?,?)
      ON DUPLICATE KEY UPDATE coll=VALUES(coll), data=VALUES(data), version=version+1, updated_at=VALUES(updated_at), updated_by=VALUES(updated_by)`,
    close: () => pool.end(),
  };
}

async function open(env, dataDir) {
  const client = (env.DB_CLIENT || "sqlite").toLowerCase();
  const d = client === "mysql" || client === "mariadb" ? await mysqlDriver(env) : await sqliteDriver(dataDir);
  if (env.DB_SKIP_SCHEMA !== "1") {
    for (const s of SCHEMA[d.kind]) await d.run(s);
    // columns added after the first release: add them to existing tables
    const have = d.kind === "sqlite" ? (await d.all("PRAGMA table_info(kpi_accounts)")).map((c) => c.name)
      : (await d.all("SELECT COLUMN_NAME AS name FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='kpi_accounts'")).map((c) => c.name);
    for (const [c, t] of Object.entries(EXTRA_COLS)) if (!have.includes(c)) await d.run(`ALTER TABLE kpi_accounts ADD COLUMN ${c} ${d.kind === "sqlite" ? "TEXT" : t}`);
  }
  const J = (r) => (r ? JSON.parse(r.data) : null);
  const A = (a) => { if (!a) return null; let dp = []; try { dp = JSON.parse(a.depts || "[]"); } catch (e) {} return { ...a, depts: Array.isArray(dp) ? dp : [] }; };
  const ACOLS = ["id", "username", "name", "email", "role", "status", "salt", "hash", "created_at", "position", "phone", "depts", "note", "approved_by", "approved_at"];
  const aVals = (a, now) => ACOLS.map((c) => (c === "depts" ? JSON.stringify(a.depts || []) : c === "created_at" ? a.created_at || now : a[c] == null ? (c === "email" ? "" : null) : a[c]));
  const aIns = `INSERT INTO kpi_accounts(${ACOLS.join(",")}) VALUES(${ACOLS.map(() => "?").join(",")})`;
  return {
    kind: d.kind, where: d.where, close: d.close,
    /* documents */
    async getDoc(p) { const r = (await d.all("SELECT data, version FROM kpi_docs WHERE path=?", [p]))[0]; return r ? { data: J(r), version: Number(r.version) } : null; },
    async listColl(coll) { return (await d.all("SELECT path, data FROM kpi_docs WHERE coll=?", [coll])).map((r) => ({ path: r.path, data: J(r) })); },
    async countDocs() { return Number((await d.all("SELECT COUNT(*) AS n FROM kpi_docs"))[0].n); },
    async putDoc(p, data, by, now) { await d.run(d.upsertSql, [p, p.split("/")[0], JSON.stringify(data), now, by || null]); },
    async deleteDoc(p) { await d.run("DELETE FROM kpi_docs WHERE path=?", [p]); },
    async allDocs() { return (await d.all("SELECT path, data FROM kpi_docs")).map((r) => ({ path: r.path, data: J(r) })); },
    /* accounts */
    async accountByUsername(u) { return A((await d.all("SELECT * FROM kpi_accounts WHERE username=?", [u]))[0]); },
    async accountByEmail(e) { return A((await d.all("SELECT * FROM kpi_accounts WHERE LOWER(email)=? AND email<>''", [e]))[0]); },
    async accountById(id) { return A((await d.all("SELECT * FROM kpi_accounts WHERE id=?", [id]))[0]); },
    async insertAccount(a) { await d.run(aIns, aVals(a)); },
    async updateAccount(id, fields) { const k = Object.keys(fields).filter((x) => ACOLS.includes(x) && x !== "id"); if (!k.length) return; await d.run(`UPDATE kpi_accounts SET ${k.map((x) => x + "=?").join(", ")} WHERE id=?`, [...k.map((x) => (x === "depts" ? JSON.stringify(fields[x] || []) : fields[x])), id]); },
    async countActive(role) { return Number((await d.all("SELECT COUNT(*) AS n FROM kpi_accounts WHERE role=? AND status='active'", [role]))[0].n); },
    async promoteLegacyAdmins() { await d.run("UPDATE kpi_accounts SET role='super' WHERE role='admin'"); },
    async listAccounts() { return (await d.all("SELECT id, username, name, email, role, status, created_at, position, phone, depts, note, approved_by, approved_at FROM kpi_accounts ORDER BY created_at")).map(A); },
    async searchAccounts(q) { const s = "%" + q + "%"; return d.all("SELECT id, name, email FROM kpi_accounts WHERE status='active' AND (LOWER(name) LIKE ? OR username LIKE ? OR LOWER(email) LIKE ?) ORDER BY name LIMIT 8", [s, s, s]); },
    async accountNames(ids) { if (!ids.length) return []; return d.all(`SELECT id, name FROM kpi_accounts WHERE id IN (${ids.map(() => "?").join(",")})`, ids); },
    async exportAccounts() { return (await d.all("SELECT * FROM kpi_accounts")).map(A); },
    /* sessions */
    async addSession(token, accountId, exp) { await d.run("INSERT INTO kpi_sessions(token,account_id,expires_at) VALUES(?,?,?)", [token, accountId, exp]); },
    async session(token) { const r = (await d.all("SELECT account_id, expires_at FROM kpi_sessions WHERE token=?", [token]))[0]; return r ? { account_id: r.account_id, expires_at: Number(r.expires_at) } : null; },
    async dropSession(token) { await d.run("DELETE FROM kpi_sessions WHERE token=?", [token]); },
    async dropSessionsOf(accountId, keepToken) { await d.run("DELETE FROM kpi_sessions WHERE account_id=? AND token<>?", [accountId, keepToken || ""]); },
    async purgeSessions(now) { await d.run("DELETE FROM kpi_sessions WHERE expires_at<?", [now]); },
    /* audit */
    async audit(at, by, op, p, data) { await d.run("INSERT INTO kpi_audit(at,by_id,op,path,data) VALUES(?,?,?,?,?)", [at, by || null, op, p, data == null ? null : JSON.stringify(data).slice(0, 4000)]); },
    async auditList(n) { return d.all(`SELECT at, by_id AS \`by\`, op, path FROM kpi_audit ORDER BY id DESC LIMIT ${Math.max(1, Math.min(1000, n | 0))}`.replace(/`/g, d.kind === "sqlite" ? '"' : "`")); },
    /* bulk */
    async replaceAll(docs, accounts, by, now) {
      await d.tx(async (t) => {
        await t.run("DELETE FROM kpi_docs");
        for (const [p, data] of Object.entries(docs)) await t.run("INSERT INTO kpi_docs(path,coll,data,version,updated_at,updated_by) VALUES(?,?,?,1,?,?)", [p, p.split("/")[0], JSON.stringify(data), now, by || null]);
        if (accounts) {
          await t.run("DELETE FROM kpi_accounts");
          for (const a of accounts) { let dp = a.depts; if (typeof dp === "string") { try { dp = JSON.parse(dp); } catch (e) { dp = []; } } await t.run(aIns, aVals({ ...a, depts: dp || [] }, now)); }
        }
      });
    },
    async seed(docs, now) { await d.tx(async (t) => { for (const [p, data] of Object.entries(docs)) await t.run("INSERT INTO kpi_docs(path,coll,data,version,updated_at,updated_by) VALUES(?,?,?,1,?,NULL)", [p, p.split("/")[0], JSON.stringify(data), now]); }); },
  };
}

module.exports = { open, SCHEMA, EXTRA_COLS };
