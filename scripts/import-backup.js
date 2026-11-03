#!/usr/bin/env node
/* Imports a PLK KPI backup file (.json) into the database configured by the same environment variables (or .env) as the server.
   Usage: node scripts/import-backup.js <file.json> [--force]
   - Creates the database (if allowed) and tables first.
   - A file without "accounts" keeps the accounts already in the database.
   - Refuses to overwrite a database that already has results unless --force is given. */
const fs = require("fs"), path = require("path");
const DB = require("../server/db.js");
try { process.loadEnvFile(path.join(__dirname, "..", ".env")); } catch (e) { if (e.code !== "ENOENT") throw e; }
(async () => {
  const file = process.argv[2], force = process.argv.includes("--force");
  if (!file || !fs.existsSync(file)) { console.error("usage: node scripts/import-backup.js <backup.json> [--force]"); process.exit(2); }
  const b = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!b || typeof b.docs !== "object") throw new Error("not a PLK KPI backup file");
  const db = await DB.open(process.env, process.env.DATA_DIR || path.join(__dirname, "..", "data"));
  const existing = await db.allDocs();
  const results = existing.filter((r) => /^(results|hdc)\//.test(r.path)).length;
  if (results && !force && b.scope !== "config") { console.error(`[import] database ${db.where} already has ${results} result/HDC rows. Re-run with --force to replace everything.`); process.exit(3); }
  let docs = b.docs;
  if (b.scope === "config") { const keep = {}; for (const r of existing) if (!["kpis", "settings", "config"].includes(r.path.split("/")[0])) keep[r.path] = r.data; docs = { ...keep, ...b.docs }; }
  const accts = Array.isArray(b.accounts) && b.accounts.length ? b.accounts : null;
  await db.replaceAll(docs, accts, "import", new Date().toISOString());
  const n = (c) => Object.keys(docs).filter((p) => p.startsWith(c + "/")).length;
  console.log(`[import] ${db.where}: KPIs ${n("kpis")}, results ${n("results")}, HDC ${n("hdc")}, settings ${n("settings")}${accts ? `, accounts ${accts.length}` : " (accounts kept)"}`);
  await db.close(); process.exit(0);
})().catch((e) => { console.error("[import] failed:", e.message); process.exit(1); });
