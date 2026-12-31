/* ============================================================
   مسار — نظام إدارة سنتر تعليمي
   الجزء الأول: الأساسيات (سكيما، أدوات، صلاحيات، تخزين، API، راوتر)
   ============================================================ */
(function () {
  "use strict";

  var CFG = window.CENTER_CONFIG || {};
  var CUR = CFG.currency || "ج.م";

  /* ---------- سكيما الشيت: نفس ترتيب الأعمدة بالظبط ---------- */
  var SCHEMA = {
    students:   { sheet: "طلاب",         cols: ["name", "guardian", "phone", "grade", "subject", "group", "plan", "fee", "joined", "note"] },
    teachers:   { sheet: "مدرسون",       cols: ["name", "subject", "phone", "groups", "times", "dues", "rate"] },
    groups:     { sheet: "مجموعات",      cols: ["name", "subject", "teacher", "room", "times", "capacity", "level"] },
    attendance: { sheet: "حضور",         cols: ["date", "group", "student", "status", "by"] },
    money:      { sheet: "حسابات",       cols: ["date", "dir", "amount", "reason", "student", "kind"] },
    exams:      { sheet: "امتحانات",     cols: ["title", "date", "group", "student", "score", "max"] },
    schedule:   { sheet: "جدول",         cols: ["day", "group", "from", "to", "room"] },
    parents:    { sheet: "أولياء أمور",  cols: ["name", "phone", "students", "note", "lastContact"] },
    contacts:   { sheet: "سجل التواصل",  cols: ["date", "parent", "type", "note"] },
    settings:   { sheet: "إعدادات",      cols: ["key", "value"] }
  };
  var TABLES = Object.keys(SCHEMA);

  var DAYS = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
  var GRADES = ["أولى إعدادي", "تانية إعدادي", "تالتة إعدادي", "أولى ثانوي", "تانية ثانوي", "تالتة ثانوي"];
  var SUBJECTS = ["رياضيات", "فيزياء", "كيمياء", "أحياء", "علوم", "إنجليزي", "عربي", "دراسات"];
  var PLANS = ["شهري", "حصة", "ترم"];
  var ATT_STATUS = ["حاضر", "غايب", "متأخر"];
  var MONEY_KINDS = ["اشتراك", "تجديد", "حجز", "مرتب مدرس", "إيجار", "كهربا ومياه", "طباعة", "إنترنت", "صيانة", "غير كده"];
  var CONTACT_TYPES = ["مكالمة", "واتساب", "زيارة", "رسالة", "اجتماع"];
  var ROOMS = ["قاعة 1", "قاعة 2", "قاعة 3", "قاعة 4"];

  /**
   * نفس الصلاحيات اللي في Apps Script.
   * دي عشان نخفي اللي مالوش لازمة في الواجهة، والبيانات نفسها بتتفلتر قبل ما توصل الشاشة.
   * الرفض الحقيقي في وضع الشيت بيحصل في السيرفر: الموظف مش بيوصله غير اللي مسموح له.
   */
  var PERMS = {
    owner: {
      label: "مالك", who: "مالك السنتر", cls: "accent",
      tabs: ["home", "students", "teachers", "groups", "attendance", "accounts", "exams", "schedule", "parents", "reports", "roles"],
      write: ["students", "teachers", "groups", "attendance", "money", "exams", "schedule", "parents", "contacts"],
      profit: true, cash: true, reports: "full"
    },
    staff: {
      label: "موظف", who: "موظف استقبال", cls: "ok",
      tabs: ["home", "students", "teachers", "groups", "attendance", "accounts", "exams", "schedule", "parents", "reports"],
      write: ["students", "attendance", "money", "exams", "schedule", "parents", "contacts"],
      profit: false, cash: true, reports: "ops"
    },
    teacher: {
      label: "مدرس", who: "مدرس", cls: "violet",
      tabs: ["home", "students", "groups", "attendance", "exams", "schedule"],
      write: ["attendance", "exams"],
      profit: false, cash: false, reports: "none"
    }
  };
  function perms(role) { return PERMS[role] || PERMS.owner; }
  function can(what, key) {
    var p = perms(S.role);
    if (what === "tab") { return p.tabs.indexOf(key) !== -1; }
    if (what === "write") { return !key || p.write.indexOf(key) !== -1; }
    if (what === "profit") { return !!p.profit; }
    if (what === "money") { return !!p.cash; }
    return true;
  }

  /* ---------- الحالة ---------- */
  var S = {
    token: "", role: "", teacher: "", demo: false,
    rows: {}, view: {},
    screen: "home",
    studentsQ: "", studentsF: "all",
    attGroup: "", attDate: "", attDraft: {},
    accMonth: "", examSel: "", parentsQ: "",
    reportRange: "6"
  };

  /* ---------- أدوات ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var AR_D = "٠١٢٣٤٥٦٧٨٩", LAT_D = "0123456789";
  function lat(v) {
    return String(v == null ? "" : v).replace(/[٠-٩]/g, function (c) { return LAT_D.charAt(AR_D.indexOf(c)); });
  }
  function esc(v) {
    return lat(String(v == null ? "" : v)).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function ltr(v) { return '<span class="ltr">' + esc(v) + "</span>"; }
  function num(v) {
    var n = Number(String(v == null ? "" : lat(v)).replace(/[^\d.\-]/g, ""));
    return isFinite(n) ? n : 0;
  }
  function n(v) { return num(v).toLocaleString("en-US"); }
  function money(v) { return n(v) + " " + CUR; }
  function pct(part, whole) {
    if (!whole) { return 0; }
    return Math.round((num(part) / num(whole)) * 100);
  }
  function pad(x) { return (x < 10 ? "0" : "") + x; }
  function toISO(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function todayISO() { return toISO(new Date()); }
  function fromISO(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(lat(s || ""));
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
  }
  function addDays(iso, k) {
    var d = fromISO(iso) || new Date();
    d.setDate(d.getDate() + k);
    return toISO(d);
  }
  function monthKey(iso) { return lat(iso || "").slice(0, 7); }
  function thisMonth() { return todayISO().slice(0, 7); }
  function addMonths(ym, k) {
    var p = String(ym || thisMonth()).split("-");
    var d = new Date(Number(p[0]), Number(p[1]) - 1 + k, 1);
    return d.getFullYear() + "-" + pad(d.getMonth() + 1);
  }
  var MONTH_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  function monthLabel(ym) {
    var p = String(ym || "").split("-");
    if (p.length < 2) { return ""; }
    return MONTH_AR[Number(p[1]) - 1] + " " + p[0];
  }
  function fmtDate(iso) {
    var d = fromISO(iso);
    if (!d) { return ""; }
    return d.getDate() + " " + MONTH_AR[d.getMonth()];
  }
  function fmtDateFull(iso) {
    var d = fromISO(iso);
    if (!d) { return ""; }
    return DAYS[(d.getDay() + 1) % 7] + " " + d.getDate() + " " + MONTH_AR[d.getMonth()] + " " + d.getFullYear();
  }
  function dayName(iso) {
    var d = fromISO(iso);
    if (!d) { return ""; }
    return DAYS[(d.getDay() + 1) % 7];
  }
  function todayName() { return dayName(todayISO()); }
  function uid() { return "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function isTrue(v) {
    var s = String(v == null ? "" : v).trim().toLowerCase();
    return v === true || v === 1 || s === "true" || s === "1" || s === "نعم" || s === "تم";
  }
  function initials(name) {
    var parts = String(name || "").replace(/^أ\.\s*/, "").trim().split(/\s+/);
    return (parts[0] || "").charAt(0) + (parts[1] ? parts[1].charAt(0) : "");
  }
  var toastT = null;
  function toast(msg) {
    var t = $("#toast");
    if (!t) { return; }
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(function () { t.hidden = true; }, 2400);
  }

  /* ---------- الوصول للبيانات (مفلترة بالدور) ---------- */
  function rows(tab) { return S.view[tab] || []; }
  function all(tab) { return S.rows[tab] || []; }

  function scopeData() {
    var out = {};
    TABLES.forEach(function (k) { out[k] = (S.rows[k] || []).slice(); });
    var role = S.role || "owner";
    if (role === "teacher") {
      var me = S.teacher;
      out.teachers = out.teachers.filter(function (t) { return String(t.name) === String(me); });
      out.groups = out.groups.filter(function (g) { return String(g.teacher) === String(me); });
      var gs = out.groups.map(function (g) { return g.name; });
      function inG(x) { return gs.indexOf(x) !== -1; }
      out.students = out.students.filter(function (s) { return inG(s.group); });
      out.attendance = out.attendance.filter(function (a) { return inG(a.group); });
      out.exams = out.exams.filter(function (e) { return inG(e.group); });
      out.schedule = out.schedule.filter(function (s) { return inG(s.group); });
      out.money = []; out.parents = []; out.contacts = [];
    } else if (role === "staff") {
      out.money = out.money.filter(function (m) { return String(m.dir) === "داخل"; });
    }
    S.view = out;
    PAY_IDX = null;
    ATT_IDX = null;
    return out;
  }

  /* ---------- حسابات ---------- */
  var PAY_IDX = null, ATT_IDX = null;
  function payIndex() {
    if (!PAY_IDX) {
      PAY_IDX = {};
      rows("money").forEach(function (m) {
        if (String(m.dir) !== "داخل") { return; }
        var k = String(m.student) + "|" + monthKey(m.date);
        PAY_IDX[k] = (PAY_IDX[k] || 0) + num(m.amount);
      });
    }
    return PAY_IDX;
  }
  function attIndex() {
    if (!ATT_IDX) {
      ATT_IDX = {};
      rows("attendance").forEach(function (a) {
        var k = String(a.student);
        if (!ATT_IDX[k]) { ATT_IDX[k] = { total: 0, ok: 0 }; }
        ATT_IDX[k].total++;
        if (a.status === "حاضر" || a.status === "متأخر") { ATT_IDX[k].ok++; }
      });
    }
    return ATT_IDX;
  }
  function paymentsOf(student, ym) {
    var m = ym || thisMonth();
    return rows("money").filter(function (r) {
      return String(r.dir) === "داخل" && String(r.student) === String(student) && monthKey(r.date) === m;
    });
  }
  function paidOf(student, ym) {
    return payIndex()[String(student) + "|" + (ym || thisMonth())] || 0;
  }
  function dueOf(st, ym) {
    var d = num(st.fee) - paidOf(st.name, ym);
    return d > 0 ? d : 0;
  }
  function statusOf(st, ym) {
    var paid = paidOf(st.name, ym), fee = num(st.fee);
    if (fee <= 0) { return { t: "بدون اشتراك", c: "line" }; }
    if (paid >= fee) { return { t: "مدفوع", c: "ok" }; }
    if (paid > 0) { return { t: "جزئي", c: "warn" }; }
    return { t: "متأخر", c: "bad" };
  }
  function studentsOf(group) {
    return rows("students").filter(function (s) { return String(s.group) === String(group); });
  }
  function attOf(date, group) {
    return rows("attendance").filter(function (a) {
      return String(a.date) === String(date) && (!group || String(a.group) === String(group));
    });
  }
  function attPct(student) {
    var x = attIndex()[String(student)];
    if (!x || !x.total) { return null; }
    return pct(x.ok, x.total);
  }
  function monthIn(ym) {
    return rows("money").filter(function (m) { return String(m.dir) === "داخل" && monthKey(m.date) === ym; })
      .reduce(function (a, m) { return a + num(m.amount); }, 0);
  }
  function monthOut(ym) {
    return all("money").filter(function (m) { return String(m.dir) === "خارج" && monthKey(m.date) === ym; })
      .reduce(function (a, m) { return a + num(m.amount); }, 0);
  }
  function last7() {
    var out = [];
    for (var i = 6; i >= 0; i--) {
      var d = addDays(todayISO(), -i);
      var list = attOf(d);
      var p = list.filter(function (a) { return a.status === "حاضر"; }).length;
      var l = list.filter(function (a) { return a.status === "متأخر"; }).length;
      var g = list.filter(function (a) { return a.status === "غايب"; }).length;
      out.push({ date: d, day: dayName(d), present: p, late: l, absent: g, total: list.length });
    }
    return out;
  }
  function last6() {
    var out = [];
    for (var i = 5; i >= 0; i--) {
      var ym = addMonths(thisMonth(), -i);
      out.push({ ym: ym, label: MONTH_AR[Number(ym.split("-")[1]) - 1], in: monthIn(ym), out: monthOut(ym) });
    }
    return out;
  }
  function todaySessions() {
    var d = todayName();
    return rows("schedule").filter(function (s) { return String(s.day) === d; })
      .sort(function (a, b) { return String(a.from) < String(b.from) ? -1 : 1; });
  }
  function lateStudents(ym) {
    return rows("students").map(function (s) { return { s: s, due: dueOf(s, ym) }; })
      .filter(function (x) { return x.due > 0; })
      .sort(function (a, b) { return b.due - a.due; });
  }
  function examRows(title, date, group) {
    return rows("exams").filter(function (e) {
      return String(e.title) === String(title) && String(e.date) === String(date) && String(e.group) === String(group);
    });
  }
  function examList() {
    var seen = {}, out = [];
    rows("exams").forEach(function (e) {
      var k = e.title + "|" + e.date + "|" + e.group;
      if (!seen[k]) { seen[k] = true; out.push({ title: e.title, date: e.date, group: e.group, max: num(e.max) }); }
    });
    return out.sort(function (a, b) { return String(b.date) < String(a.date) ? -1 : 1; });
  }
  function examStats(title, date, group) {
    var list = examRows(title, date, group).map(function (e) { return { student: e.student, score: num(e.score), max: num(e.max) }; })
      .sort(function (a, b) { return b.score - a.score; });
    var max = list.length ? list[0].score : 0;
    var total = list.reduce(function (a, x) { return a + x.score; }, 0);
    var mx = list.length ? Math.max.apply(null, list.map(function (x) { return x.max; })) : 0;
    return { list: list, top: max, avg: list.length ? Math.round((total / list.length) * 10) / 10 : 0, max: mx };
  }
  function roomClashes() {
    var out = [];
    rows("schedule").forEach(function (a, i) {
      rows("schedule").forEach(function (b, j) {
        if (j <= i) { return; }
        if (a.day === b.day && a.room === b.room && String(a.from) < String(b.to) && String(b.from) < String(a.to)) {
          out.push([a, b]);
        }
      });
    });
    return out;
  }
  function notifications() {
    var list = [], ym = thisMonth();
    var late = can("money") ? lateStudents(ym) : [];
    if (late.length) {
      list.push({ k: "bad", t: late.length + " طالب متأخرين في الدفع", s: "إجمالي المتأخرات " + money(late.reduce(function (a, x) { return a + x.due; }, 0)), tab: "students" });
    }
    var today = todaySessions();
    var unmarked = today.filter(function (s) { return attOf(todayISO(), s.group).length === 0; });
    if (unmarked.length) {
      list.push({ k: "warn", t: unmarked.length + " حصة النهاردة لسه ماتسجلش حضورها", s: unmarked.map(function (x) { return x.group; }).join(" · "), tab: "attendance" });
    }
    var clashes = roomClashes();
    if (clashes.length) {
      list.push({ k: "bad", t: clashes.length + " تعارض في القاعات", s: clashes[0][0].day + " · " + clashes[0][0].room + " · " + clashes[0][0].from, tab: "schedule" });
    }
    rows("groups").forEach(function (g) {
      var c = studentsOf(g.name).length, cap = num(g.capacity);
      if (cap && c >= Math.ceil(cap * 0.85)) {
        list.push({
          k: "warn",
          t: c >= cap ? ("مجموعة " + g.name + " مكتملة") : ("مجموعة " + g.name + " قربت تمتلي"),
          s: c + " من " + cap + " طالب", tab: "groups"
        });
      }
    });
    if (can("profit")) {
      var net = monthIn(ym) - monthOut(ym);
      list.push({ k: net >= 0 ? "ok" : "bad", t: "صافي " + monthLabel(ym) + ": " + money(net), s: "داخل " + money(monthIn(ym)) + " · خارج " + money(monthOut(ym)), tab: "accounts" });
    }
    return list;
  }

  /* ---------- التخزين ---------- */
  var LS_KEY = "masar_center_demo_v1";
  function demoLoad() {
    var raw = null;
    try { raw = localStorage.getItem(LS_KEY); } catch (e) { raw = null; }
    if (raw) {
      try {
        var d = JSON.parse(raw);
        if (d && d.students) { return d; }
      } catch (e) { /* بيانات قديمة تالفة — نبدأ من الأول */ }
    }
    var fresh = window.MASAR_SEED();
    demoSave(fresh);
    return fresh;
  }
  function demoSave(data) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(data || S.rows)); } catch (e) { /* التخزين ممتلئ أو مقفول */ }
  }
  function demoReset() {
    try { localStorage.removeItem(LS_KEY); } catch (e) { /* ignore */ }
    S.rows = window.MASAR_SEED();
    demoSave();
    scopeData();
  }

  /* ---------- API (Apps Script) ---------- */
  function apiOn() { return !!(CFG.apiUrl && /^https?:\/\//.test(String(CFG.apiUrl))); }
  var seq = 0;
  function jsonp(params) {
    return new Promise(function (resolve) {
      if (!apiOn()) { resolve(null); return; }
      var cb = "mcrCb" + (++seq) + "_" + Date.now();
      var q = Object.keys(params).map(function (k) {
        return encodeURIComponent(k) + "=" + encodeURIComponent(params[k] == null ? "" : params[k]);
      }).join("&");
      var sc = document.createElement("script");
      var done = false;
      var timer = setTimeout(function () { finish(null); }, 20000);
      function finish(data) {
        if (done) { return; }
        done = true;
        clearTimeout(timer);
        try { delete window[cb]; } catch (e) { window[cb] = undefined; }
        if (sc.parentNode) { sc.parentNode.removeChild(sc); }
        resolve(data || null);
      }
      window[cb] = function (d) { finish(d); };
      sc.onerror = function () { finish(null); };
      sc.src = CFG.apiUrl + (CFG.apiUrl.indexOf("?") >= 0 ? "&" : "?") + q + "&callback=" + cb;
      document.head.appendChild(sc);
    });
  }
  function apiLogin(role, pw) { return jsonp({ action: "login", role: role, pw: pw }); }
  function apiData() { return jsonp({ action: "data", token: S.token }); }
  function apiSave(tab, id, data) {
    return jsonp({ action: "save", token: S.token, tab: tab, id: id || "", data: JSON.stringify(data) });
  }
  function apiDel(tab, id) { return jsonp({ action: "del", token: S.token, tab: tab, id: id }); }

  function loadAll() {
    if (S.demo) {
      S.rows = demoLoad();
      var seed = null;
      TABLES.forEach(function (k) {
        if (!Array.isArray(S.rows[k])) {
          if (!seed) { seed = window.MASAR_SEED(); }
          S.rows[k] = seed[k] || [];
        }
      });
      demoSave();
      scopeData();
      return Promise.resolve(true);
    }
    return apiData().then(function (res) {
      if (!res || !res.ok) {
        if (res && res.error === "auth") { lockOut(); }
        throw new Error((res && res.error) || "net");
      }
      if (res.role) { S.role = res.role; }
      if (res.teacher) { S.teacher = res.teacher; }
      S.rows = res.rows || {};
      TABLES.forEach(function (k) { if (!Array.isArray(S.rows[k])) { S.rows[k] = []; } });
      scopeData();
      return true;
    });
  }

  function saveRow(tab, id, data) {
    if (S.demo) { return Promise.resolve({ ok: true, id: id || uid() }); }
    return apiSave(tab, id, data).then(function (res) {
      if (!res || !res.ok) { throw new Error((res && res.error) || "net"); }
      return res;
    });
  }
  function deleteRow(tab, id) {
    if (S.demo) {
      S.rows[tab] = (S.rows[tab] || []).filter(function (r) { return String(r.id) !== String(id); });
      demoSave();
      scopeData();
      return Promise.resolve({ ok: true });
    }
    return apiDel(tab, id).then(function (res) {
      if (!res || !res.ok) { throw new Error((res && res.error) || "net"); }
      return res;
    });
  }
  /* إضافة أو تعديل صف محليًا، وبعدين حفظه */
  function upsert(tab, row) {
    row = row || {};
    if (!row.id) { row.id = uid(); }
    var list = S.rows[tab] || (S.rows[tab] = []);
    var found = -1;
    for (var i = 0; i < list.length; i++) { if (String(list[i].id) === String(row.id)) { found = i; break; } }
    if (found >= 0) { list[found] = row; } else { list.push(row); }
    return saveRow(tab, row.id, row).then(function () {
      demoSave();
      scopeData();
      return row;
    });
  }

  /* ---------- الراوتر ---------- */
  var TITLES = {
    home: ["الرئيسية", "حصص النهاردة، الحضور، والمتأخرات في نظرة واحدة."],
    students: ["الطلاب", "كل طالب وولي أمره ومجموعته وحالة دفعه ونسبة حضوره."],
    teachers: ["المدرسون", "مواد المدرسين ومجموعاتهم ومواعيدهم ومستحقاتهم."],
    groups: ["المجموعات", "اسم المجموعة والمادة والمدرس والقاعة والمواعيد وعدد الطلاب."],
    attendance: ["الحضور", "تسجيل بضغطة لكل طالب في الحصة، وتقرير حضور."],
    accounts: ["الحسابات والاشتراكات", "الاشتراك الشهري والدفعات والمتبقي والمصروفات وصافي الشهر."],
    exams: ["الامتحانات", "امتحانات المجموعات ودرجات الطلاب وترتيبهم ومتوسط المجموعة."],
    schedule: ["الجدول والقاعات", "الجدول الأسبوعي، وتعارض القاعات بيبان بوضوح."],
    parents: ["أولياء الأمور", "بيانات ولي الأمر وأبناؤه ومتابعته وسجل التواصل."],
    reports: ["التقارير", "الحضور والمدفوعات وأداء المجموعات وآخر 6 شهور."],
    roles: ["الصلاحيات", "تلات أدوار: مالك وموظف ومدرس، وكل دور بيشوف اللي يخصه بس."]
  };
  function go(screen) {
    if (!can("tab", screen)) { screen = "home"; }
    S.screen = screen;
    $$(".screen").forEach(function (el) { el.hidden = el.getAttribute("data-screen") !== screen; });
    $$("#tabs a").forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-tab") === screen); });
    var t = TITLES[screen] || TITLES.home;
    $("#pageTitle").textContent = t[0];
    $("#pageSub").textContent = t[1];
    window.renderScreen(screen);
    if (window.scrollY > 0) { window.scrollTo(0, 0); }
  }
  function routeFromHash() {
    var h = lat((location.hash || "#home")).replace("#", "");
    if (!TITLES[h]) { h = "home"; }
    go(h);
  }

  /* ---------- شيت الإدخال ---------- */
  function openSheet(html) {
    $("#sheetBox").innerHTML = html;
    $("#sheet").hidden = false;
  }
  function closeSheet() { $("#sheet").hidden = true; $("#sheetBox").innerHTML = ""; }
  function field(label, input, hint) {
    return '<div class="field"><label>' + esc(label) + "</label>" + input +
      (hint ? '<div class="hint">' + esc(hint) + "</div>" : "") + "</div>";
  }
  function inp(id, value, type, extra) {
    return '<input id="' + id + '" type="' + (type || "text") + '" value="' + esc(value == null ? "" : value) + '"' + (extra ? " " + extra : "") + ">";
  }
  function sel(id, opts, value) {
    return '<select id="' + id + '">' + opts.map(function (o) {
      var v = typeof o === "string" ? o : o.v, l = typeof o === "string" ? o : o.l;
      return '<option value="' + esc(v) + '"' + (String(v) === String(value) ? " selected" : "") + ">" + esc(l) + "</option>";
    }).join("") + "</select>";
  }

  /* ---------- تصدير ---------- */
  window.APP = {
    CFG: CFG, CUR: CUR, SCHEMA: SCHEMA, TABLES: TABLES, S: S, PERMS: PERMS, LS_KEY: LS_KEY,
    DAYS: DAYS, GRADES: GRADES, SUBJECTS: SUBJECTS, PLANS: PLANS, ATT_STATUS: ATT_STATUS,
    MONEY_KINDS: MONEY_KINDS, CONTACT_TYPES: CONTACT_TYPES, ROOMS: ROOMS, MONTH_AR: MONTH_AR,
    $: $, $$: $$, lat: lat, esc: esc, ltr: ltr, num: num, n: n, money: money, pct: pct,
    toISO: toISO, todayISO: todayISO, fromISO: fromISO, addDays: addDays, monthKey: monthKey,
    thisMonth: thisMonth, addMonths: addMonths, monthLabel: monthLabel, fmtDate: fmtDate,
    fmtDateFull: fmtDateFull, dayName: dayName, todayName: todayName, uid: uid, isTrue: isTrue,
    initials: initials, toast: toast,
    rows: rows, all: all, scopeData: scopeData,
    paymentsOf: paymentsOf, paidOf: paidOf, dueOf: dueOf, statusOf: statusOf, studentsOf: studentsOf,
    attOf: attOf, attPct: attPct, monthIn: monthIn, monthOut: monthOut, last7: last7, last6: last6,
    todaySessions: todaySessions, lateStudents: lateStudents, examRows: examRows, examList: examList,
    examStats: examStats, roomClashes: roomClashes, notifications: notifications,
    apiOn: apiOn, apiLogin: apiLogin, loadAll: loadAll, saveRow: saveRow, deleteRow: deleteRow,
    upsert: upsert, demoReset: demoReset, demoSave: demoSave,
    perms: perms, can: can, go: go, routeFromHash: routeFromHash,
    openSheet: openSheet, closeSheet: closeSheet, field: field, inp: inp, sel: sel
  };
})();
