/**
 * مسار — نظام إدارة سنتر تعليمي (الخلفية)
 * ------------------------------------------------------------
 * ده الكود اللي بيتلزق في Apps Script المرتبط بشيت السنتر الخاص.
 * - الباسورد بيتأكد هنا، مش في الصفحة. فيه تلات أدوار:
 *   المالك (كل حاجة) · الموظف (تشغيل وتحصيل، من غير أرباح ولا تقارير مالية)
 *   · المدرس (مجموعاته هو بس).
 * - الصفحة بتاخد توكن بعد الدخول، ومفيش أي بيانات بتوصل قبل التوكن.
 * - الشيت يفضل خاص على حساب صاحب السنتر، والسكريبت هو اللي بيقرا ويكتب فيه.
 * - مفيش باسورد مكتوب في الملف: بيتخزن هاش بس في Script Properties.
 * ------------------------------------------------------------
 * التشغيل مرة واحدة:
 *   ١) Extensions ← Apps Script، الزق الملف ده كله.
 *   ٢) اختار الدالة setup وشغّلها، ووافق على الصلاحيات.
 *   ٣) Deploy ← New deployment ← Web app
 *      Execute as: Me   |   Who has access: Anyone
 *   ٤) خد رابط الـ /exec وحطه في assets/config.js عند apiUrl.
 * التفاصيل في apps-script/SETUP.md
 */

/* ================== التبويبات ================== */
var TABLES = {
  students: {
    name: "طلاب",
    keys: ["name", "guardian", "phone", "grade", "subject", "group", "plan", "fee", "joined", "note"],
    heads: ["الطالب", "ولي الأمر", "الرقم", "الصف", "المادة", "المجموعة", "الاشتراك", "قيمة الاشتراك", "تاريخ التسجيل", "ملاحظات"],
    nums: ["fee"], dates: ["joined"]
  },
  teachers: {
    name: "مدرسون",
    keys: ["name", "subject", "phone", "groups", "times", "dues", "rate"],
    heads: ["المدرس", "المادة", "الرقم", "المجموعات", "المواعيد", "المستحقات", "سعر الحصة"],
    nums: ["dues", "rate"], dates: []
  },
  groups: {
    name: "مجموعات",
    keys: ["name", "subject", "teacher", "room", "times", "capacity", "level"],
    heads: ["المجموعة", "المادة", "المدرس", "القاعة", "المواعيد", "السعة", "الصف"],
    nums: ["capacity"], dates: []
  },
  attendance: {
    name: "حضور",
    keys: ["date", "group", "student", "status", "by"],
    heads: ["التاريخ", "المجموعة", "الطالب", "الحالة", "سجّلها"],
    nums: [], dates: ["date"]
  },
  money: {
    name: "حسابات",
    keys: ["date", "dir", "amount", "reason", "student", "kind"],
    heads: ["التاريخ", "داخل/خارج", "المبلغ", "البيان", "الطالب", "النوع"],
    nums: ["amount"], dates: ["date"]
  },
  exams: {
    name: "امتحانات",
    keys: ["title", "date", "group", "student", "score", "max"],
    heads: ["الامتحان", "التاريخ", "المجموعة", "الطالب", "الدرجة", "من"],
    nums: ["score", "max"], dates: ["date"]
  },
  schedule: {
    name: "جدول",
    keys: ["day", "group", "from", "to", "room"],
    heads: ["اليوم", "المجموعة", "من", "إلى", "القاعة"],
    nums: [], dates: []
  },
  parents: {
    name: "أولياء أمور",
    keys: ["name", "phone", "students", "note", "lastContact"],
    heads: ["ولي الأمر", "الرقم", "أبناؤه", "ملاحظات", "آخر تواصل"],
    nums: [], dates: ["lastContact"]
  },
  contacts: {
    name: "سجل التواصل",
    keys: ["date", "parent", "type", "note"],
    heads: ["التاريخ", "ولي الأمر", "النوع", "الملاحظة"],
    nums: [], dates: ["date"]
  },
  settings: {
    name: "إعدادات",
    keys: ["key", "value"],
    heads: ["الإعداد", "القيمة"],
    nums: [], dates: []
  }
};

var ID_HEAD = "ID";
var CODE_HEAD = "CODE_HASH";
var P_OWNER = "OWNER_PASS_HASH";
var P_STAFF = "STAFF_PASS_HASH";
var P_LOCK = "LOCK_UNTIL";
var P_SHEET = "SPREADSHEET_ID";
var TOKEN_HOURS = 6;
var MAX_TRIES = 6;
var LOCK_MINUTES = 15;

/**
 * الصلاحيات: بتتطبق هنا في السيرفر، مش في الصفحة.
 * المدرس بيشوف مجموعاته هو بس — الفلترة في readAll_ وفي guardWrite_.
 */
var PERM = {
  owner: {
    read: ["students", "teachers", "groups", "attendance", "money", "exams", "schedule", "parents", "contacts", "settings"],
    write: ["students", "teachers", "groups", "attendance", "money", "exams", "schedule", "parents", "contacts", "settings"],
    del: ["students", "teachers", "groups", "attendance", "money", "exams", "schedule", "parents", "contacts"]
  },
  staff: {
    read: ["students", "teachers", "groups", "attendance", "money", "exams", "schedule", "parents", "contacts", "settings"],
    write: ["students", "attendance", "money", "exams", "schedule", "parents", "contacts"],
    del: ["attendance", "contacts"]
  },
  teacher: {
    read: ["students", "teachers", "groups", "attendance", "exams", "schedule"],
    write: ["attendance", "exams"],
    del: []
  }
};

/* ================== الدخول ================== */
function doGet(e) { return handle_(e); }
function doPost(e) { return handle_(e); }

function handle_(e) {
  var p = (e && e.parameter) ? e.parameter : {};
  var action = String(p.action || "");
  var out;
  try {
    if (action === "login") {
      out = login_(String(p.role || ""), String(p.pw || ""));
    } else if (action === "ping") {
      out = { ok: true, version: 1 };
    } else {
      var g = guard_(p.token);
      if (g.error) {
        out = g;
      } else if (action === "data") {
        out = { ok: true, role: g.role, teacher: g.teacher || "", rows: readAll_(g.role, g.teacher) };
      } else if (action === "save") {
        out = save_(g, String(p.tab || ""), String(p.id || ""), String(p.data || "{}"));
      } else if (action === "del") {
        out = del_(g, String(p.tab || ""), String(p.id || ""));
      } else if (action === "logout") {
        out = logout_(p.token);
      } else {
        out = { ok: false, error: "action" };
      }
    }
  } catch (err) {
    out = { ok: false, error: "server", message: String(err && err.message ? err.message : err) };
  }
  return out_(out, p.callback);
}

function out_(obj, callback) {
  var json = JSON.stringify(obj);
  if (callback) {
    return ContentService.createTextOutput(callback + "(" + json + ");")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

function login_(role, pw) {
  var props = PropertiesService.getScriptProperties();
  var lockUntil = Number(props.getProperty(P_LOCK) || 0);
  if (lockUntil && Date.now() < lockUntil) {
    return { ok: false, error: "locked", retry: Math.ceil((lockUntil - Date.now()) / 60000) };
  }
  if (!pw) { return { ok: false, error: "wrong" }; }

  var ownerHash = String(props.getProperty(P_OWNER) || "");
  var staffHash = String(props.getProperty(P_STAFF) || "");
  if (!ownerHash && !staffHash) {
    return { ok: false, error: "setup", message: "لسه مفيش باسورد متسجل. شغّل setOwnerPassword من Apps Script." };
  }

  var got = sha256_(pw), who = "", teacherName = "";

  if (ownerHash && got === ownerHash) { who = "owner"; }
  else if (staffHash && got === staffHash) { who = "staff"; }
  else if (role === "teacher") {
    teacherName = teacherByCode_(pw);
    if (teacherName) { who = "teacher"; }
  }

  if (!who) {
    var cache = CacheService.getScriptCache();
    var fails = Number(cache.get("fails") || 0) + 1;
    if (fails >= MAX_TRIES) {
      cache.remove("fails");
      props.setProperty(P_LOCK, String(Date.now() + LOCK_MINUTES * 60000));
      return { ok: false, error: "locked", retry: LOCK_MINUTES };
    }
    cache.put("fails", String(fails), 900);
    return { ok: false, error: "wrong" };
  }

  CacheService.getScriptCache().remove("fails");
  props.deleteProperty(P_LOCK);
  var token = makeToken_();
  CacheService.getScriptCache().put("tok:" + token, JSON.stringify({ role: who, teacher: teacherName }), TOKEN_HOURS * 3600);
  return { ok: true, token: token, role: who, teacher: teacherName, hours: TOKEN_HOURS };
}

/* كود المدرس: بيتخزن هاش في عمود مخفي في تبويب المدرسين */
function teacherByCode_(code) {
  var conf = TABLES.teachers;
  var sh = sheetOf_("teachers");
  if (!sh) { return ""; }
  var width = conf.heads.length + 2; /* + ID + CODE_HASH */
  var last = sh.getLastRow();
  if (last < 2) { return ""; }
  var values = sh.getRange(2, 1, last - 1, width).getValues();
  var want = sha256_(String(code));
  for (var i = 0; i < values.length; i++) {
    var hash = String(values[i][width - 1] || "").trim();
    if (hash && hash === want) { return String(values[i][0] || "").trim(); }
  }
  return "";
}

function guard_(token) {
  var t = String(token || "");
  if (!t) { return { ok: false, error: "auth" }; }
  var raw = CacheService.getScriptCache().get("tok:" + t);
  if (!raw) { return { ok: false, error: "auth" }; }
  var info;
  try { info = JSON.parse(raw); } catch (err) { info = null; }
  if (!info || !PERM[info.role]) { return { ok: false, error: "auth" }; }
  return { role: info.role, teacher: info.teacher || "" };
}

function logout_(token) {
  CacheService.getScriptCache().remove("tok:" + String(token || ""));
  return { ok: true };
}

function makeToken_() {
  var bytes = [];
  for (var i = 0; i < 24; i++) { bytes.push(Math.floor(Math.random() * 256)); }
  return sha256_(Utilities.getUuid() + Utilities.base64EncodeWebSafe(bytes)).slice(0, 40);
}

function sha256_(text) {
  var d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(text), Utilities.Charset.UTF_8);
  return d.map(function (b) { return ((b < 0 ? b + 256 : b) + 0x100).toString(16).slice(1); }).join("");
}

/* ================== قراءة ================== */
function ss_() {
  var id = PropertiesService.getScriptProperties().getProperty(P_SHEET);
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}

function sheetOf_(key) {
  var conf = TABLES[key];
  if (!conf) { return null; }
  var ss = ss_();
  var sh = ss.getSheetByName(conf.name);
  if (!sh) { sh = createSheet_(ss, key); }
  return sh;
}

function readAll_(role, teacher) {
  var allowed = (PERM[role] && PERM[role].read) || [];
  var out = {};
  Object.keys(TABLES).forEach(function (key) {
    out[key] = allowed.indexOf(key) === -1 ? [] : readTable_(key);
  });

  /* الموظف: بيشوف التحصيل بس — المصروفات والأرباح للمالك */
  if (role === "staff" && out.money) {
    out.money = out.money.filter(function (r) { return String(r.dir) === "داخل"; });
  }

  /* المدرس: مجموعاته هو بس، وطلابها وحضورها وامتحاناتها */
  if (role === "teacher") {
    out.groups = out.groups.filter(function (g) { return String(g.teacher) === String(teacher); });
    var mine = {};
    out.groups.forEach(function (g) { mine[String(g.name)] = true; });
    out.students = out.students.filter(function (s) { return mine[String(s.group)]; });
    out.attendance = out.attendance.filter(function (a) { return mine[String(a.group)]; });
    out.exams = out.exams.filter(function (e) { return mine[String(e.group)]; });
    out.schedule = out.schedule.filter(function (s) { return mine[String(s.group)]; });
    out.teachers = out.teachers.filter(function (t) { return String(t.name) === String(teacher); });
  }
  return out;
}

function readTable_(key) {
  var conf = TABLES[key];
  var sh = sheetOf_(key);
  if (!sh) { return []; }
  var width = conf.heads.length + 1;
  var last = sh.getLastRow();
  if (last < 2) { return []; }
  var values = sh.getRange(2, 1, last - 1, width).getValues();
  var rows = [];
  values.forEach(function (r) {
    var obj = { id: String(r[conf.heads.length] || "").trim() };
    var empty = true;
    conf.keys.forEach(function (k, i) {
      var v = r[i];
      if (v instanceof Date) { v = iso_(v); }
      if (v !== "" && v !== null && typeof v !== "undefined") { empty = false; }
      obj[k] = v;
    });
    if (!empty) { rows.push(obj); }
  });
  return rows;
}

/* ================== كتابة ================== */
function guardWrite_(g, tab) {
  if (!TABLES[tab]) { return { ok: false, error: "tab" }; }
  if (!PERM[g.role] || PERM[g.role].write.indexOf(tab) === -1) {
    return { ok: false, error: "forbidden" };
  }
  return null;
}

/* المدرس مالوش غير مجموعاته */
function teacherOwnsGroup_(teacher, groupName) {
  if (!groupName) { return false; }
  var gs = readTable_("groups");
  for (var i = 0; i < gs.length; i++) {
    if (String(gs[i].name) === String(groupName)) { return String(gs[i].teacher) === String(teacher); }
  }
  return false;
}

function save_(g, tab, id, dataJson) {
  var bad = guardWrite_(g, tab);
  if (bad) { return bad; }

  var data;
  try { data = JSON.parse(dataJson || "{}"); } catch (e) { return { ok: false, error: "json" }; }

  if (g.role === "teacher") {
    var grp = String(data.group || "");
    if ((tab === "attendance" || tab === "exams") && !teacherOwnsGroup_(g.teacher, grp)) {
      return { ok: false, error: "forbidden" };
    }
  }

  var conf = TABLES[tab];
  var sh = sheetOf_(tab);
  if (!sh) { return { ok: false, error: "sheet" }; }
  var width = conf.heads.length + 1;
  var row = conf.keys.map(function (k) { return cell_(conf, k, data[k]); });

  var ids = idColumn_(sh, width);
  var target = -1;
  if (id) {
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i]) === String(id)) { target = i + 2; break; }
    }
  }
  if (target > 0) {
    sh.getRange(target, 1, 1, width).setValues([row.concat([id])]);
    return { ok: true, id: id };
  }
  var newId = id || ("r" + Date.now().toString(36) + Math.floor(Math.random() * 900 + 100));
  sh.appendRow(row.concat([newId]));
  return { ok: true, id: newId };
}

function del_(g, tab, id) {
  if (!TABLES[tab]) { return { ok: false, error: "tab" }; }
  if (!PERM[g.role] || PERM[g.role].del.indexOf(tab) === -1) {
    return { ok: false, error: "forbidden" };
  }
  var sh = sheetOf_(tab);
  if (!sh) { return { ok: false, error: "sheet" }; }
  var ids = idColumn_(sh, TABLES[tab].heads.length + 1);
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i]) === String(id)) {
      sh.deleteRow(i + 2);
      return { ok: true };
    }
  }
  return { ok: false, error: "notfound" };
}

function idColumn_(sh, width) {
  var last = sh.getLastRow();
  if (last < 2) { return []; }
  return sh.getRange(2, width, last - 1, 1).getValues().map(function (r) { return String(r[0] || "").trim(); });
}

function cell_(conf, key, v) {
  if (conf.nums && conf.nums.indexOf(key) !== -1) {
    var n = Number(v);
    return isFinite(n) ? String(n) : "0";
  }
  if (conf.dates && conf.dates.indexOf(key) !== -1) { return String(v || "").slice(0, 10); }
  return String(v == null ? "" : v);
}

function iso_(d) {
  return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
}

/* ================== التجهيز (مرة واحدة) ================== */
function setup() {
  var ss = ss_();
  Object.keys(TABLES).forEach(function (key) { createSheet_(ss, key); });
  return "تم تجهيز التبويبات: " + Object.keys(TABLES).map(function (k) { return TABLES[k].name; }).join(" · ");
}

function createSheet_(ss, key) {
  var conf = TABLES[key];
  var sh = ss.getSheetByName(conf.name);
  if (!sh) { sh = ss.insertSheet(conf.name); }

  var width = conf.heads.length + 1;
  sh.getRange(1, 1, 1, width).setValues([conf.heads.concat([ID_HEAD])]);
  sh.getRange(1, 1, 1, width)
    .setBackground("#1b1712").setFontColor("#fdf6ec").setFontWeight("bold")
    .setVerticalAlignment("middle").setHorizontalAlignment("right");
  sh.setRowHeight(1, 34);
  sh.setFrozenRows(1);

  conf.heads.forEach(function (h, i) {
    var col = i + 1;
    var k = conf.keys[i];
    if (conf.dates && conf.dates.indexOf(k) !== -1) {
      sh.getRange(2, col, Math.max(sh.getMaxRows() - 1, 1), 1).setNumberFormat("@");
    }
    if (conf.nums && conf.nums.indexOf(k) !== -1) {
      sh.getRange(2, col, Math.max(sh.getMaxRows() - 1, 1), 1).setNumberFormat("0");
    }
  });
  sh.getRange(1, width).setValue(ID_HEAD);
  sh.hideColumns(width);

  /* عمود كود المدرس (هاش) — في تبويب المدرسين بس */
  if (key === "teachers") {
    sh.getRange(1, width + 1).setValue(CODE_HEAD);
    sh.getRange(1, width + 1).setBackground("#1b1712").setFontColor("#fdf6ec").setFontWeight("bold");
    sh.hideColumns(width + 1);
  }
  return sh;
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu("مسار")
    .addItem("تجهيز الشيت (كل التبويبات)", "setup")
    .addItem("تغيير باسورد المالك", "setOwnerPassword")
    .addItem("تحديد باسورد الموظف", "setStaffPassword")
    .addItem("تحديد كود مدرس", "setTeacherCode")
    .addToUi();
}

function promptHash_(title, propName) {
  var ui = SpreadsheetApp.getUi();
  var res = ui.prompt(title, "اكتب الباسورد (8 حروف على الأقل). سيب الخانة فاضية عشان تقفل الباب ده:", ui.ButtonSet.OK_CANCEL);
  if (res.getSelectedButton() !== ui.Button.OK) { return; }
  var pw = String(res.getResponseText() || "");
  var props = PropertiesService.getScriptProperties();
  if (!pw) {
    props.deleteProperty(propName);
    ui.alert("تم", "الباب ده اتقفل.", ui.ButtonSet.OK);
    return;
  }
  if (pw.length < 8) {
    ui.alert("الباسورد قصير", "خليه 8 حروف على الأقل.", ui.ButtonSet.OK);
    return;
  }
  props.setProperty(propName, sha256_(pw));
  CacheService.getScriptCache().remove("fails");
  props.deleteProperty(P_LOCK);
  ui.alert("تم", "الباسورد اتسجل (هاش بس — مفيش أي نسخة منه في الشيت ولا في الصفحة).", ui.ButtonSet.OK);
}

function setOwnerPassword() { promptHash_("باسورد المالك", P_OWNER); }
function setStaffPassword() { promptHash_("باسورد الموظف", P_STAFF); }

/**
 * كود المدرس: بيتكتب هاش في عمود مخفي في تبويب المدرسين،
 * والمدرس بيدخل بكوده من باب المدرس. كل مدرس كوده لوحده.
 */
function setTeacherCode() {
  var ui = SpreadsheetApp.getUi();
  var ask = ui.prompt("كود مدرس", "اكتب اسم المدرس زي ما هو مكتوب في تبويب «مدرسون» بالظبط:", ui.ButtonSet.OK_CANCEL);
  if (ask.getSelectedButton() !== ui.Button.OK) { return; }
  var name = String(ask.getResponseText() || "").trim();
  var sh = sheetOf_("teachers");
  var last = sh.getLastRow();
  if (last < 2) { ui.alert("مفيش مدرسين", "ضيف المدرسين الأول.", ui.ButtonSet.OK); return; }
  var names = sh.getRange(2, 1, last - 1, 1).getValues();
  var rowIdx = -1;
  for (var i = 0; i < names.length; i++) {
    if (String(names[i][0]).trim() === name) { rowIdx = i + 2; break; }
  }
  if (rowIdx < 0) { ui.alert("مش لاقي المدرس", "اتأكد من الاسم زي ما هو في الشيت.", ui.ButtonSet.OK); return; }

  var res = ui.prompt("كود المدرس", "اكتب الكود اللي المدرس هيدخل بيه (4 أرقام أو أكتر):", ui.ButtonSet.OK_CANCEL);
  if (res.getSelectedButton() !== ui.Button.OK) { return; }
  var code = String(res.getResponseText() || "").trim();
  if (code.length < 4) { ui.alert("كود قصير", "خليه 4 أرقام على الأقل.", ui.ButtonSet.OK); return; }
  var width = TABLES.teachers.heads.length + 2;
  sh.getRange(rowIdx, width).setValue(sha256_(code));
  ui.alert("تم", "كود " + name + " اتسجل. المدرس بيدخل بكوده من باب المدرس.", ui.ButtonSet.OK);
}
