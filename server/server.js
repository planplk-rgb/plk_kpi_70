#!/usr/bin/env node
/* PLK KPI — self-hosted server (Node.js 22.13+).
   Database: SQLite file (default) or the organisation's central MySQL/MariaDB — see server/db.js and README.
   Environment (or .env in the project folder, see .env.example):
     PORT=8080                 port to listen on
     DB_CLIENT=sqlite|mysql    which database to use (default sqlite)
     DATA_DIR=./data           SQLite only: where plk-kpi.db is kept
     DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, DB_SSL   MySQL only
     ADMIN_USERNAME=admin      first administrator, created on first start only
     ADMIN_PASSWORD=...        if unset on first start, a random password is printed to the log
     PUBLIC_READ=1             1 = anyone on the network can view the dashboard without logging in
     ALLOW_REGISTER=1          1 = staff can create their own account (an admin still grants permissions)
     COOKIE_SECURE=0           set 1 when the site is served over HTTPS
     TRUST_PROXY=0             set 1 behind nginx/Apache so the client IP comes from X-Forwarded-For
*/
"use strict";
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const Rules = require("../public/rules.js");
const DB = require("./db.js");

const ROOT = path.resolve(__dirname, "..");
const PUBLIC = path.join(ROOT, "public");
// this machine's settings; variables already set in the environment take precedence over .env
try { process.loadEnvFile(path.join(ROOT, ".env")); } catch (e) { if (e.code !== "ENOENT") throw e; }
const ENV = process.env;
const PORT = +(ENV.PORT || 8080);
const DATA_DIR = path.resolve(ENV.DATA_DIR || path.join(ROOT, "data"));
const PUBLIC_READ = (ENV.PUBLIC_READ ?? "1") === "1";
const ALLOW_REGISTER = (ENV.ALLOW_REGISTER ?? "1") === "1";
const COOKIE_SECURE = ENV.COOKIE_SECURE === "1";
const TRUST_PROXY = ENV.TRUST_PROXY === "1";
const SESSION_DAYS = 14;

const now = () => new Date().toISOString();
const newId = () => "u_" + crypto.randomBytes(12).toString("base64url");
const hashPw = (pw, salt) => crypto.scryptSync(String(pw), salt, 64).toString("hex");
const samePw = (pw, a) => crypto.timingSafeEqual(Buffer.from(hashPw(pw || "", a.salt), "hex"), Buffer.from(a.hash, "hex"));
let db;

async function makeAccount(a) {
  const salt = crypto.randomBytes(16).toString("hex"); const id = newId();
  await db.insertAccount({ ...a, id, username: String(a.username).toLowerCase(), name: a.name || a.username, role: a.role || "user", status: a.status || "active", salt, hash: hashPw(a.password, salt), created_at: now() });
  return id;
}
async function adminPerms() { const c = await db.getDoc("config/roles"); return c && Array.isArray(c.data.adminPerms) ? c.data.adminPerms : Rules.DEFAULT_ADMIN_PERMS; }
const pubAccount = (a) => a && { id: a.id, username: a.username, name: a.name, email: a.email, role: a.role, status: a.status, position: a.position || "", phone: a.phone || "", depts: a.depts || [], note: a.note || "", created_at: a.created_at, approved_by: a.approved_by || null, approved_at: a.approved_at || null };
const audit = (by, op, p, data) => db.audit(now(), by, op, p, data).catch((e) => console.error("[plk-kpi] audit", e.message));

/* Loads the documents the access rules need for one write, so rules.js can stay synchronous. */
async function ruleStore(user, p) {
  const m = new Map(); const [c, id] = p.split("/");
  if (c === "results" && user) {
    const k = await db.getDoc("kpis/" + id.split("~")[0]); if (k) { m.set("kpis/" + id.split("~")[0], k.data); if (k.data.parent) { const par = await db.getDoc("kpis/" + k.data.parent); if (par) m.set("kpis/" + k.data.parent, par.data); } }
  }
  return { get: (x) => m.get(x) || null };
}

/* ---------------- sessions ---------------- */
function parseCookies(req) { const o = {}; for (const c of (req.headers.cookie || "").split(";")) { const i = c.indexOf("="); if (i > 0) o[c.slice(0, i).trim()] = decodeURIComponent(c.slice(i + 1).trim()); } return o; }
async function currentUser(req) {
  const t = parseCookies(req).plk_sid; if (!t) return null;
  const s = await db.session(t); if (!s || s.expires_at < Date.now()) return null;
  const a = await db.accountById(s.account_id);
  if (!a || a.status !== "active") return null;
  return { id: a.id, username: a.username, name: a.name, email: a.email, role: a.role, status: a.status, position: a.position || "", phone: a.phone || "", depts: a.depts || [], perms: Rules.permsFor(a.role, await adminPerms()) };
}
async function setSession(res, accountId) {
  const token = crypto.randomBytes(32).toString("base64url");
  await db.addSession(token, accountId, Date.now() + SESSION_DAYS * 864e5);
  res.setHeader("Set-Cookie", `plk_sid=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${COOKIE_SECURE ? "; Secure" : ""}`);
}
const fails = new Map();
const ipOf = (req) => (TRUST_PROXY && String(req.headers["x-forwarded-for"] || "").split(",")[0].trim()) || req.socket.remoteAddress || "?";
function tooMany(ip) { const t = (fails.get(ip) || []).filter((x) => x > Date.now() - 10 * 60e3); fails.set(ip, t); return t.length >= 8; }

/* ---------------- realtime (Server-Sent Events) ---------------- */
const clients = new Set();
function broadcast(p) { const msg = `data: ${JSON.stringify({ path: p })}\n\n`; for (const r of clients) r.write(msg); }

/* ---------------- http helpers ---------------- */
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8", ".woff2": "font/woff2" };
function send(res, code, body, type) {
  res.writeHead(code, { "content-type": type || "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "same-origin" });
  res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let n = 0; const chunks = [];
    req.on("data", (c) => { n += c.length; if (n > limit) { reject(Object.assign(new Error("too large"), { status: 413 })); req.destroy(); } else chunks.push(c); });
    req.on("end", () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {}); } catch (e) { reject(Object.assign(new Error("bad json"), { status: 400 })); } });
    req.on("error", reject);
  });
}
const deny = (res, msg, code) => send(res, code || 403, { error: msg || "not allowed" });
function mergeDeep(a, b) { const o = { ...(a || {}) }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && o[k] && typeof o[k] === "object" && !Array.isArray(o[k]) ? mergeDeep(o[k], v) : v; return o; }
function matchWhere(d, filters) {
  return filters.every(([f, op, v]) => { const x = d ? d[f] : undefined;
    switch (op) { case "==": return x === v; case "!=": return x !== v; case "in": return Array.isArray(v) && v.includes(x); case "not-in": return Array.isArray(v) && !v.includes(x);
      case "array-contains": return Array.isArray(x) && x.includes(v); case "<": return x < v; case "<=": return x <= v; case ">": return x > v; case ">=": return x >= v; default: return false; } });
}
const newPw = async (id, pw) => { const salt = crypto.randomBytes(16).toString("hex"); await db.updateAccount(id, { salt, hash: hashPw(pw, salt) }); };

/* ---------------- API ---------------- */
async function api(req, res, url, user) {
  const p = url.pathname.replace(/^\/api\//, "");

  if (p === "session") return send(res, 200, { user, publicRead: PUBLIC_READ, allowRegister: ALLOW_REGISTER });
  if (p === "health") return send(res, 200, { ok: true, db: db.kind });

  if (p === "login" && req.method === "POST") {
    const ip = ipOf(req); if (tooMany(ip)) return deny(res, "ลองเข้าสู่ระบบผิดหลายครั้ง กรุณารอ 10 นาที", 429);
    const b = await readBody(req, 10e3);
    const a = await db.accountByUsername(String(b.username || "").trim().toLowerCase());
    if (!(a && samePw(b.password, a))) { fails.get(ip).push(Date.now()); return deny(res, "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง", 401); }
    if (a.status === "pending") return deny(res, "บัญชีนี้รอผู้ดูแลระบบอนุมัติ เมื่ออนุมัติแล้วจึงเข้าสู่ระบบได้", 403);
    if (a.status === "rejected") return deny(res, "คำขอลงทะเบียนไม่ได้รับอนุมัติ ติดต่อผู้ดูแลระบบ" + (a.note ? " (" + a.note + ")" : ""), 403);
    if (a.status !== "active") return deny(res, "บัญชีนี้ถูกระงับ ติดต่อผู้ดูแลระบบ", 403);
    await setSession(res, a.id); audit(a.id, "login", "accounts/" + a.id); return send(res, 200, { ok: true });
  }
  if (p === "register" && req.method === "POST") {
    if (!ALLOW_REGISTER) return deny(res, "ปิดการสมัครใช้งาน ติดต่อผู้ดูแลระบบ");
    const ip = ipOf(req); if (tooMany(ip)) return deny(res, "ส่งคำขอบ่อยเกินไป กรุณารอ 10 นาที", 429);
    const b = await readBody(req, 20e3); const chk = Rules.checkRegistration(b);
    if (!chk.ok) return deny(res, chk.reason, 400);
    if (await db.accountByUsername(chk.fields.username)) return deny(res, "ชื่อผู้ใช้นี้มีผู้ใช้แล้ว", 409);
    if (await db.accountByEmail(chk.fields.email)) return deny(res, "อีเมลนี้ลงทะเบียนแล้ว", 409);
    (fails.get(ip) || fails.set(ip, []).get(ip)).push(Date.now() - 9 * 60e3); // registrations count lightly toward the rate limit
    const id = await makeAccount({ ...chk.fields, password: b.password, role: "user", status: "pending" });
    audit(id, "register", "accounts/" + id, { ...chk.fields }); return send(res, 200, { ok: true, pending: true });
  }
  if (p === "logout" && req.method === "POST") {
    const t = parseCookies(req).plk_sid; if (t) await db.dropSession(t);
    res.setHeader("Set-Cookie", "plk_sid=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax"); return send(res, 200, { ok: true });
  }
  if (p === "me/password" && req.method === "POST") {
    if (!user) return deny(res, "login required", 401);
    const b = await readBody(req, 10e3); const a = await db.accountById(user.id);
    if (!samePw(b.oldPassword, a)) return deny(res, "รหัสผ่านเดิมไม่ถูกต้อง", 400);
    if (String(b.newPassword || "").length < 8) return deny(res, "รหัสผ่านใหม่ต้องยาวอย่างน้อย 8 ตัวอักษร", 400);
    await newPw(user.id, b.newPassword); await db.dropSessionsOf(user.id, parseCookies(req).plk_sid);
    audit(user.id, "password", "accounts/" + user.id); return send(res, 200, { ok: true });
  }
  if (p === "me/profile" && req.method === "POST") {
    if (!user) return deny(res, "login required", 401);
    const b = await readBody(req, 10e3); const cur = await db.accountById(user.id);
    const chk = Rules.checkRegistration({ ...cur, ...b, username: cur.username, password: "xxxxxxxx", depts: ["-"] });
    if (!chk.ok) return deny(res, chk.reason, 400);
    const other = await db.accountByEmail(chk.fields.email); if (other && other.id !== user.id) return deny(res, "อีเมลนี้มีผู้ใช้แล้ว", 409);
    const f = { name: chk.fields.name, position: chk.fields.position, phone: chk.fields.phone, email: chk.fields.email };
    await db.updateAccount(user.id, f); audit(user.id, "profile", "accounts/" + user.id, f); return send(res, 200, { ok: true });
  }
  if (p === "events") {
    res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store", connection: "keep-alive", "x-accel-buffering": "no" });
    res.write(": hello\n\n"); clients.add(res); req.on("close", () => clients.delete(res)); return;
  }
  if (p === "doc") {
    const dp = url.searchParams.get("path") || "";
    try { if (!Rules.canRead(user, dp, PUBLIC_READ)) return send(res, 200, { exists: false }); } catch (e) { return deny(res, "bad path", 400); }
    const r = await db.getDoc(dp); return send(res, 200, r ? { exists: true, data: r.data, version: r.version } : { exists: false });
  }
  if (p === "query") {
    const coll = url.searchParams.get("coll") || ""; let where = [];
    try { where = JSON.parse(url.searchParams.get("where") || "[]"); Rules.split(coll); } catch (e) { return deny(res, "bad query", 400); }
    const depth = coll.split("/").length + 1; const out = [];
    for (const r of await db.listColl(coll.split("/")[0])) {
      if (r.path.split("/").length !== depth || !r.path.startsWith(coll + "/")) continue;
      if (!Rules.canRead(user, r.path, PUBLIC_READ)) continue; if (matchWhere(r.data, where)) out.push({ id: r.path.split("/").pop(), data: r.data });
    }
    return send(res, 200, out);
  }
  if (p === "write" && req.method === "POST") {
    const b = await readBody(req, 2e6); const { op, path: dp } = b;
    if (!["set", "update", "delete"].includes(op)) return deny(res, "bad op", 400);
    try { Rules.split(dp); } catch (e) { return deny(res, "bad path", 400); }
    if (dp.length > 255) return deny(res, "path too long", 400);
    const prevRow = await db.getDoc(dp); const prev = prevRow && prevRow.data;
    if (op === "update" && !prev) return deny(res, "document does not exist", 400);
    const body = op === "update" ? mergeDeep(prev, b.data) : b.data;
    if (op !== "delete" && (!body || typeof body !== "object" || Array.isArray(body))) return deny(res, "bad data", 400);
    const chk = Rules.checkWrite(user, dp, body, op, await ruleStore(user, dp));
    if (!chk.ok) return deny(res, chk.reason, user ? 403 : 401);
    if (op === "delete") await db.deleteDoc(dp); else await db.putDoc(dp, chk.data, user.id, now());
    audit(user.id, op, dp, op === "delete" ? prev : chk.data); broadcast(dp); return send(res, 200, { ok: true });
  }
  if (p === "profiles") {
    const ids = (url.searchParams.get("ids") || "").split(",").filter(Boolean).slice(0, 200); const out = {};
    const rows = user || PUBLIC_READ ? await db.accountNames(ids) : [];
    for (const id of ids) { const a = rows.find((r) => r.id === id); out[id] = { name: a ? a.name : "" }; }
    return send(res, 200, out);
  }
  if (p === "search") { if (!user) return send(res, 200, []); return send(res, 200, await db.searchAccounts(String(url.searchParams.get("q") || "").toLowerCase())); }

  /* ---- permissioned ---- */
  if (!user) return deny(res, "login required", 401);
  if (p === "accounts" && req.method === "GET") { if (!Rules.can(user, "users")) return deny(res, "ไม่มีสิทธิ์จัดการผู้ใช้"); return send(res, 200, (await db.listAccounts()).map(pubAccount)); }
  if (p.startsWith("accounts/") && req.method === "POST") {
    const id = decodeURIComponent(p.slice(9)); const b = await readBody(req, 10e3);
    const a = await db.accountById(id); if (!a) return deny(res, "no account", 404);
    const chk = Rules.checkAccountPatch(user, a, b, await db.countActive("super"));
    if (!chk.ok) return deny(res, chk.reason, 400);
    const f = chk.fields;
    if (f.email) { const o = await db.accountByEmail(f.email.toLowerCase()); if (o && o.id !== id) return deny(res, "อีเมลนี้มีผู้ใช้แล้ว", 409); f.email = f.email.toLowerCase(); }
    if (f.status === "active" && a.status !== "active") { f.approved_by = user.id; f.approved_at = now(); }
    await db.updateAccount(id, f);
    if (b.password) await newPw(id, b.password);
    if (b.password || (f.status && f.status !== "active") || f.role) await db.dropSessionsOf(id, "");
    const op = f.status === "active" && a.status === "pending" ? "approve" : f.status === "rejected" ? "reject" : "account";
    audit(user.id, op, "accounts/" + id, { ...b, password: b.password ? "***" : undefined }); return send(res, 200, { ok: true });
  }
  if (p === "audit") { if (!Rules.can(user, "audit")) return deny(res, "ไม่มีสิทธิ์ดูประวัติ"); return send(res, 200, await db.auditList(+(url.searchParams.get("limit") || 200))); }
  if (!Rules.isSuper(user)) return deny(res, "เฉพาะผู้ดูแลระบบ");
  if (p === "backup") {
    // scope=config: KPIs, settings and role settings only (no results, HDC data or accounts) — for moving a tested setup to the production server
    const cfgOnly = url.searchParams.get("scope") === "config"; const CFG_COLLS = ["kpis", "settings", "config"];
    const docs = {}; for (const r of await db.allDocs()) if (!cfgOnly || CFG_COLLS.includes(r.path.split("/")[0])) docs[r.path] = r.data;
    audit(user.id, "backup", cfgOnly ? "config" : "*");
    return send(res, 200, { version: 1, scope: cfgOnly ? "config" : "full", exportedAt: now(), db: db.kind, docs, ...(cfgOnly ? {} : { accounts: await db.exportAccounts() }) });
  }
  if (p === "restore" && req.method === "POST") {
    const b = await readBody(req, 200e6); if (!b || typeof b.docs !== "object") return deny(res, "bad backup", 400);
    try { for (const dp of Object.keys(b.docs)) { Rules.split(dp); if (dp.length > 255) throw new Error("path too long: " + dp); } } catch (e) { return deny(res, "restore failed: " + e.message, 400); }
    const accts = Array.isArray(b.accounts) && b.accounts.some((a) => (a.role === "super" || a.role === "admin") && a.status === "active")
      ? b.accounts.map((a) => (b.accounts.some((x) => x.role === "super") || a.role !== "admin" ? a : { ...a, role: "super" })) : null;
    if (b.scope === "config") { // keep results, HDC data and accounts already on this server; replace KPIs and settings only
      const keep = {}; for (const r of await db.allDocs()) if (!["kpis", "settings", "config"].includes(r.path.split("/")[0])) keep[r.path] = r.data;
      b.docs = { ...keep, ...b.docs };
    }
    try { await db.replaceAll(b.docs, b.scope === "config" ? null : accts, user.id, now()); } catch (e) { return deny(res, "restore failed: " + e.message, 400); }
    await migrateMembers();
    audit(user.id, "restore", "*", { docs: Object.keys(b.docs).length, accounts: accts ? accts.length : 0 }); broadcast("*"); return send(res, 200, { ok: true });
  }
  return deny(res, "not found", 404);
}

function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === "/") rel = "/index.html";
  if (rel === "/config.js") return send(res, 200, `window.PLK_CONFIG={mode:"server",publicRead:${PUBLIC_READ},allowRegister:${ALLOW_REGISTER}};`, MIME[".js"]);
  const fp = path.normalize(path.join(PUBLIC, rel));
  if (!fp.startsWith(PUBLIC + path.sep) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) return send(res, 404, "Not found", MIME[".txt"]);
  res.writeHead(200, { "content-type": MIME[path.extname(fp)] || "application/octet-stream", "cache-control": rel.startsWith("/vendor/") ? "public, max-age=604800" : "no-cache", "x-content-type-options": "nosniff" });
  fs.createReadStream(fp).pipe(res);
}

/* Releases before 1.1.0 kept a user's groups in members/{id} and pending requests in requests/{id}.
   Move them onto the accounts once, then remove those documents (they stay in older backups). */
async function migrateMembers() {
  const mem = await db.listColl("members"), req = await db.listColl("requests");
  if (!mem.length && !req.length) return;
  const byId = (p) => p.split("/")[1];
  const rq = Object.fromEntries(req.map((r) => [byId(r.path), r.data || {}]));
  let n = 0;
  for (const m of mem) {
    const id = byId(m.path), a = await db.accountById(id), d = m.data || {};
    if (a && a.role === "user" && !(a.depts || []).length) {
      await db.updateAccount(id, { depts: d.depts || [], status: d.status === "approved" ? a.status : "disabled", approved_by: d.approvedBy || null, approved_at: d.approvedAt || null }); n++;
    }
    await db.deleteDoc(m.path);
  }
  for (const r of req) {
    const id = byId(r.path), a = await db.accountById(id), q = r.data || {};
    if (a && a.role === "user" && !(a.depts || []).length && q.status === "pending") {
      await db.updateAccount(id, { status: "pending", depts: q.depts || [], position: q.position || a.position || "", phone: q.phone || a.phone || "", note: q.note || "" }); n++;
    }
    await db.deleteDoc(r.path);
  }
  console.log(`[plk-kpi] moved group permissions of ${n} account(s) from members/requests onto accounts`);
}

async function main() {
  db = await DB.open(ENV, DATA_DIR);
  if (!(await db.countDocs())) {
    const seedFile = path.join(PUBLIC, "seed.json");
    if (fs.existsSync(seedFile)) { const seed = JSON.parse(fs.readFileSync(seedFile, "utf8")); await db.seed(seed.docs || {}, now()); console.log(`[plk-kpi] loaded ${Object.keys(seed.docs || {}).length} documents from seed.json`); }
  }
  if (!(await db.countActive("super"))) await db.promoteLegacyAdmins(); // first release had only "admin"; those become super users
  if (!(await db.countActive("super"))) {
    const username = ENV.ADMIN_USERNAME || "admin"; const password = ENV.ADMIN_PASSWORD || crypto.randomBytes(9).toString("base64url");
    if (await db.accountByUsername(username)) { const a = await db.accountByUsername(username); await db.updateAccount(a.id, { role: "super", status: "active" }); await newPw(a.id, password); }
    else await makeAccount({ username, password, name: "ผู้ดูแลระบบ", role: "super", status: "active", position: "ผู้ดูแลระบบ" });
    console.log(`[plk-kpi] administrator "${username}" ready${ENV.ADMIN_PASSWORD ? "" : ` with password: ${password}  (change it after logging in)`}`);
  }
  await migrateMembers();
  setInterval(() => db.purgeSessions(Date.now()).catch(() => {}), 3600e3).unref();
  setInterval(() => { for (const r of clients) r.write(": ping\n\n"); }, 25e3).unref();

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    try {
      if (url.pathname.startsWith("/api/")) {
        if (req.method === "POST" && req.headers.origin && req.headers.host && !req.headers.origin.endsWith("//" + req.headers.host)) return deny(res, "cross-site request blocked");
        return await api(req, res, url, await currentUser(req));
      }
      serveStatic(req, res, url);
    } catch (e) { console.error(e); if (!res.headersSent) send(res, e.status || 500, { error: e.status ? e.message : "server error" }); }
  });
  server.listen(PORT, () => console.log(`[plk-kpi] listening on http://localhost:${PORT}  (database: ${db.kind} ${db.where}, public read: ${PUBLIC_READ})`));
  const stop = () => { server.close(); for (const r of clients) r.end(); db.close().finally(() => process.exit(0)); setTimeout(() => process.exit(0), 3000).unref(); };
  process.on("SIGTERM", stop); process.on("SIGINT", stop);
}
main().catch((e) => { console.error("[plk-kpi] cannot start:", e.message); process.exit(1); });
