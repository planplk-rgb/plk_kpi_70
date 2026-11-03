/* PLK KPI — roles, permissions and access rules.
   Shared by the server (server/server.js) and the GitHub Pages demo (public/shim.js), so both enforce the same thing.

   Roles (3 levels):
     super  ผู้ดูแลระบบ        everything, including roles, the admin permission set, backup and restore
     admin  แอดมิน            the permissions the super user switches on for admins (config/roles → adminPerms)
     user   ผู้ใช้ระดับกลุ่มงาน  records results for the KPIs of the groups (depts) approved for them, and KPIs naming them as owner

   Account status: pending (registered, waiting for approval) | active | rejected | disabled.
   A "user" object here is {id, role, status, depts:[...], perms:[...]} or null for an anonymous visitor. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PLKRules = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const ROLES = {
    super: "ผู้ดูแลระบบ",
    admin: "แอดมิน",
    user: "ผู้ใช้ระดับกลุ่มงาน",
  };
  const STATUSES = { pending: "รออนุมัติ", active: "ใช้งาน", rejected: "ไม่อนุมัติ", disabled: "ระงับ" };
  /** Permissions an admin can be given. The super user always has all of them plus the super-only actions. */
  const PERMS = {
    kpi: "เพิ่ม/แก้ไขตัวชี้วัด สูตร และเกณฑ์",
    entryAll: "บันทึก/แก้ไขผลงานได้ทุกกลุ่มงาน",
    hdc: "นำเข้าและลบข้อมูล HDC",
    users: "อนุมัติ/ระงับผู้ใช้ระดับกลุ่มงาน และกำหนดกลุ่มงาน",
    settings: "ตั้งค่ารอบรายงาน ประเภทตัวชี้วัด กลุ่มงาน หน่วยบริการ",
    audit: "ดูประวัติการแก้ไข",
  };
  const DEFAULT_ADMIN_PERMS = ["kpi", "entryAll", "hdc", "users", "audit"];
  const PUBLIC_COLLS = ["kpis", "settings", "results", "hdc"];
  const SEG = /^[A-Za-z0-9_\-.~:@+]{1,200}$/;

  function split(path) {
    const s = String(path || "").split("/");
    if (!s.length || s.some((x) => !SEG.test(x) || x === "." || x === "..")) throw new Error("bad path");
    return s;
  }
  const isActive = (u) => !!u && u.status === "active";
  const isSuper = (u) => isActive(u) && u.role === "super";
  /** Effective permission list for a role, given the super user's admin permission set. */
  function permsFor(role, adminPerms) {
    if (role === "super") return Object.keys(PERMS).concat(["roles", "backup"]);
    if (role === "admin") return (Array.isArray(adminPerms) ? adminPerms : DEFAULT_ADMIN_PERMS).filter((p) => PERMS[p]);
    return [];
  }
  const can = (u, perm) => isActive(u) && (u.role === "super" || (u.perms || []).includes(perm));

  /** Can this user edit results of this KPI? */
  function canEnterKpi(u, kpiId, store) {
    if (!isActive(u)) return false;
    if (can(u, "entryAll")) return true;
    const k = store.get("kpis/" + kpiId);
    if (!k) return false;
    const par = k.parent ? store.get("kpis/" + k.parent) : null;
    if ((k.owners || []).includes(u.id) || (par && (par.owners || []).includes(u.id))) return true;
    const d = u.depts || [];
    return d.includes(k.dept) || !!(par && d.includes(par.dept));
  }

  function canRead(u, path, publicRead) {
    const [c] = split(path);
    if (PUBLIC_COLLS.includes(c)) return publicRead || isActive(u);
    if (c === "config") return isActive(u);
    return isSuper(u);
  }

  /** Returns {ok:true, data} with server-controlled fields applied, or {ok:false, reason}. op is "set" | "update" | "delete". */
  function checkWrite(u, path, data, op, store) {
    const s = split(path);
    if (s.length !== 2) return { ok: false, reason: "path must be collection/document" };
    const [c, id] = s;
    if (!isActive(u)) return { ok: false, reason: "login required" };
    const need = { kpis: "kpi", settings: "settings", hdc: "hdc" }[c];
    if (need) return can(u, need) ? { ok: true, data } : { ok: false, reason: "ไม่มีสิทธิ์: " + PERMS[need] };
    if (c === "config") return isSuper(u) ? { ok: true, data } : { ok: false, reason: "เฉพาะผู้ดูแลระบบ" };
    if (c === "results") {
      if (!canEnterKpi(u, id.split("~")[0], store)) return { ok: false, reason: "ไม่มีสิทธิ์บันทึกตัวชี้วัดนี้" };
      if (op === "delete") return { ok: true, data };
      return { ok: true, data: { ...(data || {}), updatedBy: u.id, updatedAt: new Date().toISOString() } };
    }
    return isSuper(u) ? { ok: true, data } : { ok: false, reason: "เฉพาะผู้ดูแลระบบ" };
  }

  /** Account changes. actor = user doing it; target = stored account; patch = {status, role, depts, name, position, phone, email, password, note}.
      superCount = number of active super users. Returns {ok, reason, fields}. */
  function checkAccountPatch(actor, target, patch, superCount) {
    if (!can(actor, "users")) return { ok: false, reason: "ไม่มีสิทธิ์จัดการผู้ใช้" };
    const sup = isSuper(actor);
    if (!sup && target.role !== "user") return { ok: false, reason: "แอดมินจัดการได้เฉพาะผู้ใช้ระดับกลุ่มงาน" };
    if (patch.role != null && patch.role !== target.role) {
      if (!sup) return { ok: false, reason: "เฉพาะผู้ดูแลระบบเปลี่ยนระดับสิทธิ์ได้" };
      if (!ROLES[patch.role]) return { ok: false, reason: "ระดับสิทธิ์ไม่ถูกต้อง" };
    }
    if (patch.status != null && !STATUSES[patch.status]) return { ok: false, reason: "สถานะไม่ถูกต้อง" };
    const losesSuper = target.role === "super" && target.status === "active" && ((patch.role && patch.role !== "super") || (patch.status && patch.status !== "active"));
    if (losesSuper && superCount <= 1) return { ok: false, reason: "ต้องมีผู้ดูแลระบบอย่างน้อย 1 คน" };
    if (actor.id === target.id && (patch.status && patch.status !== "active")) return { ok: false, reason: "ระงับบัญชีของตัวเองไม่ได้" };
    const f = {};
    for (const k of ["status", "role", "name", "position", "phone", "email", "note"]) if (patch[k] != null) f[k] = String(patch[k]).slice(0, k === "note" ? 500 : 200);
    if (patch.depts != null) f.depts = (Array.isArray(patch.depts) ? patch.depts : []).map((x) => String(x).slice(0, 120)).slice(0, 30);
    if (patch.password != null && String(patch.password).length < 8) return { ok: false, reason: "รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร" };
    return { ok: true, fields: f };
  }

  /** Validates a self-registration. Returns {ok, reason, fields}. */
  function checkRegistration(b) {
    const username = String(b.username || "").trim().toLowerCase();
    const t = (x, n) => String(x || "").trim().slice(0, n);
    if (!/^[a-z0-9._-]{3,40}$/.test(username)) return { ok: false, reason: "ชื่อผู้ใช้ใช้ได้เฉพาะ a-z 0-9 . _ - ยาว 3–40 ตัว" };
    if (String(b.password || "").length < 8) return { ok: false, reason: "รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร" };
    const f = { username, name: t(b.name, 120), position: t(b.position, 120), phone: t(b.phone, 40), email: t(b.email, 200).toLowerCase(), note: t(b.note, 500),
      depts: (Array.isArray(b.depts) ? b.depts : []).map((x) => t(x, 120)).filter(Boolean).slice(0, 30) };
    if (!f.name) return { ok: false, reason: "กรอกชื่อ-สกุล" };
    if (!f.position) return { ok: false, reason: "กรอกตำแหน่ง" };
    if (!/^[0-9+\-\s()]{9,20}$/.test(f.phone)) return { ok: false, reason: "กรอกเบอร์โทรศัพท์ให้ถูกต้อง" };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return { ok: false, reason: "กรอกอีเมลให้ถูกต้อง" };
    if (!f.depts.length) return { ok: false, reason: "เลือกกลุ่มงานอย่างน้อย 1 กลุ่ม" };
    return { ok: true, fields: f };
  }

  return { ROLES, STATUSES, PERMS, DEFAULT_ADMIN_PERMS, permsFor, can, canRead, checkWrite, canEnterKpi, checkAccountPatch, checkRegistration, split, isSuper };
});
