/* PLK KPI — runtime adapter.
   The app (index.html) talks to `window.claude.use("db" | "user" | "downloads")`.
   This file provides that interface on top of either:
     - mode "server": the Node.js server in server/server.js (REST + Server-Sent Events), or
     - mode "demo":   the browser's localStorage, for the GitHub Pages demo.
   window.PLK_CONFIG is set by config.js before this file loads. */
(function () {
  const CFG = window.PLK_CONFIG || { mode: "demo" };
  window.PLK_LIBS = window.PLK_LIBS || { h2c: "vendor/html2canvas.min.js", pdf: "vendor/jspdf.umd.min.js", xlsx: "vendor/xlsx.full.min.js", docx: "vendor/docx.umd.js" };
  const MODE = CFG.mode === "server" ? "server" : "demo";
  const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  const err = (code, message) => Object.assign(new Error(message || code), { code });
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clone = (x) => (x == null ? x : JSON.parse(JSON.stringify(x)));
  const matchWhere = (d, filters) => filters.every(([f, op, v]) => {
    const x = d ? d[f] : undefined;
    if (op === "==") return x === v; if (op === "!=") return x !== v;
    if (op === "in") return Array.isArray(v) && v.includes(x); if (op === "not-in") return Array.isArray(v) && !v.includes(x);
    if (op === "array-contains") return Array.isArray(x) && x.includes(v);
    if (op === "<") return x < v; if (op === "<=") return x <= v; if (op === ">") return x > v; if (op === ">=") return x >= v;
    return false;
  });
  const merge = (a, b) => { const o = { ...(a || {}) }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && o[k] && typeof o[k] === "object" && !Array.isArray(o[k]) ? merge(o[k], v) : v; return o; };

  /* ---------- avatars ---------- */
  function colorOf(id) { let h = 0; for (const c of String(id || "x")) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `hsl(${h % 360} 45% 42%)`; }
  function avatar(name, id) {
    const t = (String(name || "?").trim()[0] || "?").toUpperCase();
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" rx="32" fill="${colorOf(id)}"/><text x="32" y="41" font-size="28" text-anchor="middle" fill="#fff" font-family="sans-serif">${esc(t)}</text></svg>`;
    return "data:image/svg+xml," + encodeURIComponent(svg);
  }

  /* ================= BACKENDS ================= */
  function serverBackend() {
    const j = async (url, opt) => {
      const r = await fetch(url, { credentials: "same-origin", headers: { "content-type": "application/json" }, ...(opt || {}) });
      if (!r.ok) { const b = await r.json().catch(() => ({})); throw err(r.status >= 500 ? "unavailable" : "invalid_argument", b.error || (r.status === 401 || r.status === 403 ? "not allowed" : "HTTP " + r.status)); }
      return r.json();
    };
    const listeners = new Set();
    let es = null;
    function connect() {
      try {
        es = new EventSource("api/events");
        es.onmessage = (e) => { try { const m = JSON.parse(e.data); listeners.forEach((f) => f(m.path)); } catch (x) {} };
        es.onerror = () => {};
      } catch (x) {}
      setInterval(() => listeners.forEach((f) => f("*")), 60000);
    }
    return {
      session: () => j("api/session"),
      getDoc: (p) => j("api/doc?path=" + encodeURIComponent(p)),
      query: (c, w) => j("api/query?coll=" + encodeURIComponent(c) + "&where=" + encodeURIComponent(JSON.stringify(w || []))),
      write: (op, path, data) => j("api/write", { method: "POST", body: JSON.stringify({ op, path, data }) }),
      onChange(f) { listeners.add(f); if (!es) connect(); },
      profiles: (ids) => j("api/profiles?ids=" + encodeURIComponent(ids.join(","))),
      search: (q) => j("api/search?q=" + encodeURIComponent(q)),
      login: (u, p) => j("api/login", { method: "POST", body: JSON.stringify({ username: u, password: p }) }),
      register: (b) => j("api/register", { method: "POST", body: JSON.stringify(b) }),
      logout: () => j("api/logout", { method: "POST", body: "{}" }),
      changePassword: (o, n) => j("api/me/password", { method: "POST", body: JSON.stringify({ oldPassword: o, newPassword: n }) }),
      saveProfile: (b) => j("api/me/profile", { method: "POST", body: JSON.stringify(b) }),
      accounts: () => j("api/accounts"),
      updateAccount: (id, patch) => j("api/accounts/" + encodeURIComponent(id), { method: "POST", body: JSON.stringify(patch) }),
      audit: (n) => j("api/audit?limit=" + (n || 200)),
      backup: (scope) => j("api/backup" + (scope ? "?scope=" + scope : "")),
      restore: (data) => j("api/restore", { method: "POST", body: JSON.stringify(data) }),
    };
  }

  function demoBackend() {
    const KEY = "plk-kpi-demo-v2", RKEY = "plk-kpi-demo-role";
    const R = window.PLKRules;
    const T = new Date().toISOString();
    const ACCOUNTS0 = [
      { id: "u_demo_super", username: "superadmin", name: "ผู้ดูแลระบบ (ทดลอง)", role: "super", status: "active", position: "นักวิชาการสาธารณสุข", phone: "055-000000", email: "super@example.go.th", depts: [], created_at: T },
      { id: "u_demo_admin", username: "admin", name: "แอดมิน (ทดลอง)", role: "admin", status: "active", position: "นักวิชาการสาธารณสุข", phone: "055-000001", email: "admin@example.go.th", depts: [], created_at: T },
      { id: "u_demo_resp", username: "resp", name: "ผู้รับผิดชอบ กลุ่มงานส่งเสริมสุขภาพ (ทดลอง)", role: "user", status: "active", position: "นักวิชาการสาธารณสุข", phone: "055-000002", email: "resp@example.go.th", depts: ["กลุ่มงานส่งเสริมสุขภาพ"], created_at: T, approved_by: "u_demo_super", approved_at: T },
      { id: "u_demo_new", username: "newncd", name: "ผู้ลงทะเบียนใหม่ กลุ่มงาน NCD (ทดลอง)", role: "user", status: "pending", position: "พยาบาลวิชาชีพ", phone: "081-0000000", email: "ncd@example.go.th", depts: ["กลุ่มงานควบคุมโรคไม่ติดต่อสุขภาพจิตและยาเสพติด"], note: "รับผิดชอบตัวชี้วัด DM/HT", created_at: T },
    ];
    let st = null;
    const load = () => { try { st = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { st = null; } };
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
    let ready = null;
    async function init() {
      load();
      if (st && st.docs) return;
      let seed = { docs: {} };
      try { seed = await (await fetch("seed.json")).json(); } catch (e) {}
      st = { docs: seed.docs || {}, accounts: clone(ACCOUNTS0), audit: [] };
      save();
    }
    const role = () => { try { return localStorage.getItem(RKEY) || "super"; } catch (e) { return "super"; } };
    const ROLE_ID = { super: "u_demo_super", admin: "u_demo_admin", resp: "u_demo_resp" };
    const adminPerms = () => (st.docs["config/roles"] && st.docs["config/roles"].adminPerms) || R.DEFAULT_ADMIN_PERMS;
    const me = () => { const a = st.accounts.find((x) => x.id === ROLE_ID[role()]); return a && a.status === "active" ? { ...a, perms: R.permsFor(a.role, adminPerms()) } : null; };
    const store = { get: (p) => (st.docs[p] ? st.docs[p] : null) };
    const listeners = new Set();
    window.addEventListener("storage", (e) => { if (e.key === KEY) { load(); listeners.forEach((f) => f("*")); } });
    const w = (f) => async (...a) => { await (ready = ready || init()); return f(...a); };
    const log = (op, path) => { const u = me(); st.audit.unshift({ at: new Date().toISOString(), by: u && u.id, op, path }); st.audit = st.audit.slice(0, 300); };
    const pub = (a) => { const { salt, hash, password, ...x } = a; return clone(x); };
    return {
      demo: true, role, setRole(r) { try { localStorage.setItem(RKEY, r); } catch (e) {} },
      reset() { try { localStorage.removeItem(KEY); } catch (e) {} },
      session: w(async () => ({ user: me() && pub(me()), publicRead: true })),
      getDoc: w(async (p) => { if (!R.canRead(me(), p, true)) return { exists: false }; const d = st.docs[p]; return d ? { exists: true, data: clone(d) } : { exists: false }; }),
      query: w(async (c, filters) => Object.entries(st.docs).filter(([p, d]) => p.startsWith(c + "/") && p.split("/").length === 2 && R.canRead(me(), p, true) && matchWhere(d, filters || [])).map(([p, d]) => ({ id: p.split("/")[1], data: clone(d) }))),
      write: w(async (op, path, data) => {
        const u = me(); const prev = st.docs[path];
        if (op === "update" && !prev) throw err("invalid_argument", "document does not exist");
        const body = op === "update" ? merge(prev, data) : data;
        const chk = R.checkWrite(u, path, body, op, store);
        if (!chk.ok) throw err("invalid_argument", chk.reason);
        if (op === "delete") delete st.docs[path]; else st.docs[path] = clone(chk.data);
        log(op, path); save(); listeners.forEach((f) => f(path)); return { ok: true };
      }),
      onChange(f) { listeners.add(f); },
      profiles: w(async (ids) => Object.fromEntries(ids.map((id) => { const a = st.accounts.find((x) => x.id === id); return [id, { name: a ? a.name : "" }]; }))),
      search: w(async (q) => { if (!me()) return []; q = String(q || "").toLowerCase(); return st.accounts.filter((a) => a.status === "active" && (!q || a.name.toLowerCase().includes(q) || a.username.includes(q))).slice(0, 8).map((a) => ({ id: a.id, name: a.name, email: a.email })); }),
      register: w(async (b) => {
        const chk = R.checkRegistration(b); if (!chk.ok) throw err("invalid_argument", chk.reason);
        if (st.accounts.some((a) => a.username === chk.fields.username)) throw err("invalid_argument", "ชื่อผู้ใช้นี้มีผู้ใช้แล้ว");
        if (st.accounts.some((a) => a.email === chk.fields.email)) throw err("invalid_argument", "อีเมลนี้ลงทะเบียนแล้ว");
        const id = "u_" + rid(); st.accounts.push({ ...chk.fields, id, role: "user", status: "pending", created_at: new Date().toISOString() }); log("register", "accounts/" + id); save(); return { ok: true, pending: true };
      }),
      accounts: w(async () => { if (!R.can(me(), "users")) throw err("invalid_argument", "ไม่มีสิทธิ์จัดการผู้ใช้"); return st.accounts.map(pub); }),
      updateAccount: w(async (id, patch) => {
        const a = st.accounts.find((x) => x.id === id); if (!a) throw err("invalid_argument", "no account");
        const chk = R.checkAccountPatch(me(), a, patch, st.accounts.filter((x) => x.role === "super" && x.status === "active").length);
        if (!chk.ok) throw err("invalid_argument", chk.reason);
        if (chk.fields.status === "active" && a.status !== "active") { a.approved_by = me().id; a.approved_at = new Date().toISOString(); }
        Object.assign(a, chk.fields); log(chk.fields.status === "active" ? "approve" : chk.fields.status === "rejected" ? "reject" : "account", "accounts/" + id); save(); listeners.forEach((f) => f("*")); return { ok: true };
      }),
      saveProfile: w(async (b) => { const u = me(); if (!u) throw err("invalid_argument", "login required"); const a = st.accounts.find((x) => x.id === u.id); const chk = R.checkRegistration({ ...a, ...b, password: "xxxxxxxx", depts: ["-"] }); if (!chk.ok) throw err("invalid_argument", chk.reason); Object.assign(a, { name: chk.fields.name, position: chk.fields.position, phone: chk.fields.phone, email: chk.fields.email }); save(); return { ok: true }; }),
      changePassword: async () => { throw err("invalid_argument", "โหมดทดลองไม่มีรหัสผ่าน ใช้ช่อง “บทบาท” สลับผู้ใช้"); },
      audit: w(async () => { if (!R.can(me(), "audit")) throw err("invalid_argument", "ไม่มีสิทธิ์ดูประวัติ"); return st.audit; }),
      backup: w(async (scope) => { if (!R.isSuper(me())) throw err("invalid_argument", "เฉพาะผู้ดูแลระบบ"); const docs = scope === "config" ? Object.fromEntries(Object.entries(st.docs).filter(([p]) => ["kpis", "settings", "config"].includes(p.split("/")[0]))) : st.docs; return { version: 1, scope: scope || "full", docs }; }),
      restore: w(async (data) => { if (!R.isSuper(me())) throw err("invalid_argument", "เฉพาะผู้ดูแลระบบ"); if (!data || !data.docs) throw err("invalid_argument", "bad backup"); st.docs = data.scope === "config" ? { ...Object.fromEntries(Object.entries(st.docs).filter(([p]) => !["kpis", "settings", "config"].includes(p.split("/")[0]))), ...data.docs } : data.docs; save(); listeners.forEach((f) => f("*")); return { ok: true }; }),
    };
  }

  const B = MODE === "server" ? serverBackend() : demoBackend();

  /* ================= db namespace ================= */
  function makeDb() {
    const subs = new Set();
    B.onChange((path) => { for (const s of subs) if (path === "*" || s.match(path)) s.schedule(); });
    const snapDoc = (path, r) => ({ id: path.split("/").pop(), exists: !!(r && r.exists), data: () => (r && r.exists ? r.data : undefined), metadata: { fromCache: false, hasPendingWrites: false } });
    const snapQ = (rows) => { const docs = rows.map((x) => ({ id: x.id, exists: true, data: () => x.data, metadata: { fromCache: false, hasPendingWrites: false } })); return { docs, size: docs.length, empty: !docs.length, docChanges: () => docs.map((d, i) => ({ type: "added", doc: d, oldIndex: -1, newIndex: i })), metadata: { fromCache: false, hasPendingWrites: false } }; };
    function sub(match, fetcher, next, onErr) {
      let t = null, alive = true;
      const s = { match, schedule() { if (t) return; t = setTimeout(async () => { t = null; if (!alive) return; try { next(await fetcher()); } catch (e) { onErr && onErr(e); } }, 40); } };
      subs.add(s); s.schedule();
      return () => { alive = false; subs.delete(s); };
    }
    const write = async (op, path, data) => { await B.write(op, path, data); };
    function docRef(path) {
      return {
        id: path.split("/").pop(), path,
        get: async () => snapDoc(path, await B.getDoc(path)),
        set: (d) => write("set", path, d), update: (d) => write("update", path, d), delete: () => write("delete", path),
        onSnapshot: (next, onErr) => sub((p) => p === path, async () => snapDoc(path, await B.getDoc(path)), next, onErr),
        collection: (c) => collRef(path + "/" + c),
        acquire: async () => ({ acquired: true }),
      };
    }
    function collRef(c, filters) {
      filters = filters || [];
      const depth = c.split("/").length + 1;
      const q = {
        path: c,
        where: (f, op, v) => collRef(c, [...filters, [f, op, v]]),
        orderBy: () => q, limit: () => q,
        get: async () => snapQ(await B.query(c, filters)),
        onSnapshot: (next, onErr) => sub((p) => p.startsWith(c + "/") && p.split("/").length === depth, async () => snapQ(await B.query(c, filters)), next, onErr),
        doc: (id) => docRef(c + "/" + (id || rid())),
        add: async (d) => { const r = docRef(c + "/" + rid()); await r.set(d); return r; },
      };
      return q;
    }
    return Object.freeze({ doc: docRef, collection: (c) => collRef(c) });
  }

  /* ================= user namespace ================= */
  let sessionP = null;
  const session = () => (sessionP = sessionP || B.session().catch(() => ({ user: null, publicRead: false })));
  function makeUser() {
    const meObj = async () => { const s = await session(); const u = s.user; return { id: u ? u.id : null, name: u ? u.name : "", avatarUrl: avatar(u ? u.name : "?", u ? u.id : "anon"), color: colorOf(u && u.id), email: u ? u.email || null : null, isOwner: !!(u && u.role === "super"), canEdit: !!(u && (u.role === "super" || u.role === "admin")) }; };
    return Object.freeze({
      me: meObj,
      id: async () => (await meObj()).id,
      name: async () => (await meObj()).name,
      isOwner: async () => (await meObj()).isOwner,
      canEdit: async () => (await meObj()).canEdit,
      can: async (cap) => { const m = await meObj(); if (cap === "data.write") return !!m.id; if (cap === "files.write") return m.canEdit; return false; },
      profiles: async (ids) => { ids = [...new Set([].concat(ids || []))]; let r = {}; try { r = await B.profiles(ids); } catch (e) {} const myId = (await meObj()).id; return Object.fromEntries(ids.map((id) => { const n = (r[id] && r[id].name) || ""; return [id, { id, name: n, avatarUrl: avatar(n || "?", id), color: colorOf(id), email: null, isMe: id === myId, guest: false }]; })); },
      search: async (q) => { let r = []; try { r = await B.search(q || ""); } catch (e) {} return r.map((h) => ({ id: h.id, name: h.name, avatarUrl: avatar(h.name, h.id), color: colorOf(h.id), email: h.email || null, isMe: false, guest: false })); },
    });
  }

  /* ================= downloads ================= */
  const downloads = Object.freeze({
    save: async ({ filename, data }) => {
      const blob = data instanceof Blob ? data : new Blob([data]);
      const url = URL.createObjectURL(blob); const a = document.createElement("a");
      a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000); return { status: "saved" };
    },
  });

  const DB = makeDb(), USER = makeUser();
  window.claude = Object.freeze({ use: async (name) => (name === "db" ? DB : name === "user" ? USER : name === "downloads" ? downloads : null) });

  /* ================= host features for the admin pages ================= */
  window.PLK_HOST = {
    mode: MODE,
    /** The signed-in account with role, status, depts and effective perms (null for a visitor). */
    me: async () => (await session()).user || null,
    accounts: () => B.accounts(), updateAccount: (id, p) => B.updateAccount(id, p),
    audit: (n) => B.audit(n), backup: (scope) => B.backup(scope), restore: (d) => B.restore(d),
  };

  /* ================= login / role UI ================= */
  function modal(html, onMount) {
    const bg = document.createElement("div");
    bg.className = "drawer-bg"; bg.style.zIndex = 70;
    const box = document.createElement("div");
    box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
    box.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:71;background:var(--surface);color:var(--fg);border:1px solid var(--line);border-radius:14px;padding:22px;width:min(420px,calc(100% - 32px));box-shadow:0 20px 60px rgba(0,0,0,.25)";
    box.innerHTML = html; document.body.append(bg, box);
    const close = () => { bg.remove(); box.remove(); };
    bg.onclick = close; box.querySelectorAll("[data-x]").forEach((b) => (b.onclick = close));
    onMount && onMount(box, close); const f = box.querySelector("input"); f && f.focus();
    return close;
  }
  async function deptList() { try { const d = await B.getDoc("settings/main"); if (d && d.exists && Array.isArray(d.data.depts) && d.data.depts.length) return d.data.depts; } catch (e) {} return window.DEPTS || []; }
  function loginDialog(tab) {
    if (tab === "reg") return registerDialog();
    modal(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><h2 style="font-size:19px;margin:0">เข้าสู่ระบบ</h2><button class="btn small" data-x>ปิด</button></div>
      <form id="authF" class="form" style="grid-template-columns:1fr">
        <label class="f"><span>ชื่อผู้ใช้</span><input id="aU" autocomplete="username" required></label>
        <label class="f"><span>รหัสผ่าน</span><input id="aP" type="password" autocomplete="current-password" required></label>
        <p class="note" id="aMsg" style="margin:0;color:var(--fail)"></p>
        <div class="save-row"><button type="button" class="btn small" id="aSw">ผู้รับผิดชอบตัวชี้วัด ลงทะเบียนที่นี่</button><button class="btn primary" type="submit">เข้าสู่ระบบ</button></div>
        <p class="note" style="margin:0">ลืมรหัสผ่าน ติดต่อผู้ดูแลระบบเพื่อตั้งรหัสผ่านใหม่</p>
      </form>`, (box, close) => {
      box.querySelector("#aSw").onclick = () => { close(); registerDialog(); };
      box.querySelector("#authF").onsubmit = async (e) => {
        e.preventDefault(); const m = box.querySelector("#aMsg");
        try { await B.login(box.querySelector("#aU").value.trim(), box.querySelector("#aP").value); location.reload(); }
        catch (x) { m.textContent = x.message === "not allowed" ? "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" : x.message; }
      };
    });
  }
  async function registerDialog() {
    if (MODE === "server" && CFG.allowRegister === false) { modal(`<h2 style="font-size:19px;margin:0 0 8px">ลงทะเบียน</h2><p>ระบบปิดการลงทะเบียนด้วยตนเอง กรุณาติดต่อผู้ดูแลระบบ</p><div class="save-row"><button class="btn" data-x>ปิด</button></div>`); return; }
    const depts = await deptList();
    const close0 = modal(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><h2 style="font-size:19px;margin:0">ลงทะเบียนผู้รับผิดชอบตัวชี้วัด</h2><button class="btn small" data-x>ปิด</button></div>
      <p class="note" style="margin:0 0 10px">ตั้งชื่อผู้ใช้และรหัสผ่านเอง เมื่อผู้ดูแลระบบอนุมัติแล้วจึงเข้าสู่ระบบได้ ช่องที่มี * ต้องกรอก</p>
      <form id="regF" class="form" novalidate>
        <label class="f"><span>ชื่อผู้ใช้ *</span><input id="rU" autocomplete="username" placeholder="a-z 0-9 . _ - อย่างน้อย 3 ตัว" required></label>
        <label class="f"><span>ชื่อ-สกุล *</span><input id="rN" autocomplete="name" required></label>
        <label class="f"><span>รหัสผ่าน * (อย่างน้อย 8 ตัวอักษร)</span><input id="rP" type="password" autocomplete="new-password" required></label>
        <label class="f"><span>ยืนยันรหัสผ่าน *</span><input id="rP2" type="password" autocomplete="new-password" required></label>
        <label class="f"><span>ตำแหน่ง *</span><input id="rPos" placeholder="เช่น นักวิชาการสาธารณสุขชำนาญการ" required></label>
        <label class="f"><span>เบอร์โทรศัพท์ *</span><input id="rTel" type="tel" inputmode="tel" autocomplete="tel" required></label>
        <label class="f full"><span>อีเมล *</span><input id="rE" type="email" autocomplete="email" required></label>
        <div class="f full"><span>กลุ่มงานที่รับผิดชอบตัวชี้วัด * (เลือกได้มากกว่า 1)</span><div class="checks" style="max-height:160px;overflow:auto;border:1px solid var(--line);border-radius:8px;padding:8px">${depts.map((d) => `<label><input type="checkbox" class="rD" value="${esc(d)}"> ${esc(d)}</label>`).join("") || '<span class="meta">ยังไม่มีรายชื่อกลุ่มงาน</span>'}</div></div>
        <label class="f full"><span>ตัวชี้วัดที่รับผิดชอบ / หมายเหตุถึงผู้ดูแลระบบ</span><textarea id="rNote" rows="2"></textarea></label>
        <p class="note full" id="rMsg" style="margin:0;color:var(--fail)"></p>
        <div class="save-row full"><button type="button" class="btn small" id="rSw">มีบัญชีแล้ว เข้าสู่ระบบ</button><button class="btn primary" type="submit">ส่งคำขอลงทะเบียน</button></div>
      </form>`, (box, close) => {
      box.style.width = "min(640px,calc(100% - 32px))"; box.style.maxHeight = "calc(100% - 32px)"; box.style.overflowY = "auto";
      box.querySelector("#rSw").onclick = () => { close(); loginDialog("login"); };
      box.querySelector("#regF").onsubmit = async (e) => {
        e.preventDefault(); const m = box.querySelector("#rMsg"); const v = (id) => box.querySelector(id).value;
        if (v("#rP") !== v("#rP2")) { m.textContent = "ยืนยันรหัสผ่านไม่ตรงกัน"; return; }
        const b = { username: v("#rU").trim(), password: v("#rP"), name: v("#rN").trim(), position: v("#rPos").trim(), phone: v("#rTel").trim(), email: v("#rE").trim(), note: v("#rNote").trim(), depts: [...box.querySelectorAll(".rD")].filter((c) => c.checked).map((c) => c.value) };
        const chk = window.PLKRules.checkRegistration(b); if (!chk.ok) { m.textContent = chk.reason; return; }
        const btn = box.querySelector("[type=submit]"); btn.disabled = true;
        try { await B.register(b); close(); modal(`<h2 style="font-size:19px;margin:0 0 8px">ส่งคำขอลงทะเบียนแล้ว</h2><p style="margin:0 0 6px">ชื่อผู้ใช้ <b>${esc(chk.fields.username)}</b> รอผู้ดูแลระบบอนุมัติและกำหนดสิทธิ์ เมื่อได้รับอนุมัติแล้วเข้าสู่ระบบด้วยชื่อผู้ใช้และรหัสผ่านที่ตั้งไว้</p><p class="note" style="margin:0">หากต้องการเร่งการอนุมัติ ติดต่อผู้ดูแลระบบ กลุ่มงานพัฒนายุทธศาสตร์สาธารณสุข</p><div class="save-row" style="margin-top:12px"><button class="btn primary" data-x>ตกลง</button></div>`); }
        catch (x) { btn.disabled = false; m.textContent = x.message; }
      };
    });
    return close0;
  }
  async function accountDialog() {
    const u = (await session()).user || {};
    modal(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><h2 style="font-size:19px;margin:0">บัญชีของฉัน</h2><button class="btn small" data-x>ปิด</button></div>
      <p class="note" style="margin:0 0 8px">ชื่อผู้ใช้ <b>${esc(u.username || "")}</b> · ${esc((window.PLKRules.ROLES || {})[u.role] || "")}${(u.depts || []).length ? " · " + esc(u.depts.join(", ")) : ""}</p>
      <form id="pfF" class="form"><label class="f"><span>ชื่อ-สกุล</span><input id="fN" value="${esc(u.name || "")}"></label><label class="f"><span>ตำแหน่ง</span><input id="fPos" value="${esc(u.position || "")}"></label>
      <label class="f"><span>เบอร์โทรศัพท์</span><input id="fTel" value="${esc(u.phone || "")}"></label><label class="f"><span>อีเมล</span><input id="fE" type="email" value="${esc(u.email || "")}"></label>
      <div class="save-row full"><span class="note" id="fMsg"></span><button class="btn primary" type="submit">บันทึกข้อมูลติดต่อ</button></div></form>
      <h3 style="font-size:16px;margin:14px 0 6px">เปลี่ยนรหัสผ่าน</h3>
      <form id="pwF" class="form"><label class="f"><span>รหัสผ่านเดิม</span><input id="pO" type="password" autocomplete="current-password" required></label>
      <label class="f"><span>รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)</span><input id="pN" type="password" autocomplete="new-password" required></label>
      <div class="save-row full"><span class="note" id="pMsg"></span><button class="btn" type="submit">เปลี่ยนรหัสผ่าน</button></div></form>`, (box) => {
      box.style.width = "min(600px,calc(100% - 32px))";
      box.querySelector("#pfF").onsubmit = async (e) => { e.preventDefault(); const m = box.querySelector("#fMsg"); try { await B.saveProfile({ name: box.querySelector("#fN").value, position: box.querySelector("#fPos").value, phone: box.querySelector("#fTel").value, email: box.querySelector("#fE").value }); m.textContent = "บันทึกแล้ว"; sessionP = null; } catch (x) { m.textContent = x.message; } };
      box.querySelector("#pwF").onsubmit = async (e) => { e.preventDefault(); const m = box.querySelector("#pMsg"); try { await B.changePassword(box.querySelector("#pO").value, box.querySelector("#pN").value); m.textContent = "เปลี่ยนรหัสผ่านแล้ว"; } catch (x) { m.textContent = x.message; } };
    });
  }
  window.PLK_AUTH = {
    /** HTML for the header; the app calls this after it knows who is viewing. */
    button(me) {
      if (MODE === "demo") {
        const r = B.role(); const o = (v, t) => `<option value="${v}" ${r === v ? "selected" : ""}>${t}</option>`;
        return `<label class="demo-role" title="โหมดทดลอง: สลับบทบาทเพื่อดูแต่ละส่วน">บทบาท <select id="demoRole">${o("super", "ผู้ดูแลระบบ")}${o("admin", "แอดมิน")}${o("resp", "ผู้ใช้ระดับกลุ่มงาน")}${o("guest", "ผู้เยี่ยมชม (ไม่ล็อกอิน)")}</select></label>
          ${r === "guest" ? '<button class="btn small" id="regBtn">ลงทะเบียน</button>' : ""}<button class="btn small" id="demoReset" title="ล้างข้อมูลที่ทดลองบันทึกในเบราว์เซอร์นี้">ล้างข้อมูลทดลอง</button>`;
      }
      return me && me.id ? `<button class="btn small" id="acctBtn">บัญชีของฉัน</button><button class="btn small" id="logoutBtn">ออกจากระบบ</button>` : `${CFG.allowRegister === false ? "" : '<button class="btn small" id="regBtn">ลงทะเบียน</button>'}<button class="btn small primary" id="loginBtn">เข้าสู่ระบบ</button>`;
    },
  };
  document.addEventListener("click", (e) => {
    const t = e.target.closest("button,select"); if (!t) return;
    if (t.id === "loginBtn") loginDialog("login");
    if (t.id === "logoutBtn") B.logout().finally(() => location.reload());
    if (t.id === "acctBtn") accountDialog();
    if (t.id === "regBtn") registerDialog();
    if (t.id === "demoReset") { B.reset(); location.reload(); }
  });
  document.addEventListener("change", (e) => { if (e.target.id === "demoRole") { B.setRole(e.target.value); location.reload(); } });
})();
