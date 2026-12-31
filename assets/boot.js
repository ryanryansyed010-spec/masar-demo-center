/* ============================================================
   مسار — البوابة، الراوتر، الأحداث، التشغيل
   ============================================================ */
(function () {
  "use strict";
  var A = window.APP, UI = window.UI, UI2 = window.UI2;
  var CFG = A.CFG, S = A.S, $ = A.$, $$ = A.$$, esc = A.esc;

  var TOK_KEY = "masar_center_token";
  var ROLE_KEY = "masar_center_role";
  var TEACHER_KEY = "masar_center_teacher";

  /* ---------- الشاشات ---------- */
  function renderScreen(screen) {
    if (screen === "home") { UI.renderHome(); }
    else if (screen === "students") { UI.renderStudents(); }
    else if (screen === "teachers") { UI.renderTeachers(); }
    else if (screen === "groups") { UI.renderGroups(); }
    else if (screen === "attendance") { UI.renderAttendance(); }
    else if (screen === "accounts") { UI2.renderAccounts(); }
    else if (screen === "exams") { UI2.renderExams(); }
    else if (screen === "schedule") { UI2.renderSchedule(); }
    else if (screen === "parents") { UI2.renderParents(); }
    else if (screen === "reports") { UI2.renderReports(); }
    else if (screen === "roles") { UI2.renderRoles(); }
    renderBadges();
  }
  window.renderScreen = renderScreen;

  function renderBadges() {
    var late = A.lateStudents(A.thisMonth()).length;
    var el = $("#nStudents");
    el.textContent = A.lat(A.n(late));
    el.hidden = !late;
    var un = A.todaySessions().filter(function (s) { return A.attOf(A.todayISO(), s.group).length === 0; }).length;
    var el2 = $("#nAtt");
    el2.textContent = A.lat(A.n(un));
    el2.hidden = !un;
  }

  /* ---------- الدور ---------- */
  function applyRole() {
    var p = A.perms(S.role);
    var chip = $("#roleChip");
    chip.textContent = p.label;
    chip.className = "chip " + p.cls;
    $("#brandSub").textContent = p.who;
    var av = $("#avatar");
    av.className = "avatar" + (S.role === "staff" ? " staff" : (S.role === "teacher" ? " teacher" : ""));
    av.textContent = S.role === "teacher" ? A.initials(S.teacher) : (S.role === "staff" ? "و" : "م");
    $("#whoName").textContent = S.role === "teacher" ? S.teacher : (S.role === "staff" ? "موظف الاستقبال" : "المالك");
    $("#whoRole").textContent = p.who;
    $$("#tabs a").forEach(function (a) { a.hidden = !A.can("tab", a.getAttribute("data-tab")); });
    if (!A.can("tab", S.screen)) { S.screen = "home"; }
  }

  /* ---------- الشيت ---------- */
  function closeSheet() { A.closeSheet(); }

  /* ---------- أفعال ---------- */
  function findByName(tab, name, key) {
    var out = null;
    A.all(tab).forEach(function (r) { if (String(r[key || "name"]) === String(name)) { out = r; } });
    return out;
  }

  function saveStudent(oldName) {
    var name = ($("#fName") || {}).value || "";
    name = name.trim();
    if (!name) { A.toast("اكتب اسم الطالب الأول"); return; }
    var fee = A.num(($("#fFee") || {}).value);
    var row = findByName("students", oldName);
    var isNew = !row;
    row = row || { id: A.uid() };
    var prevName = row.name;
    row.name = name;
    row.guardian = ($("#fGuardian") || {}).value || "";
    row.phone = ($("#fPhone") || {}).value || "";
    row.plan = ($("#fPlan") || {}).value || "شهري";
    row.grade = ($("#fGrade") || {}).value || "";
    row.subject = ($("#fSubject") || {}).value || "";
    row.group = ($("#fGroup") || {}).value || "";
    row.fee = fee;
    row.joined = ($("#fJoined") || {}).value || A.todayISO();
    row.note = row.note || "";

    if (!isNew && prevName && prevName !== name) {
      ["money", "attendance", "exams"].forEach(function (tab) {
        A.all(tab).forEach(function (r) { if (r.student === prevName) { r.student = name; } });
      });
    }
    A.upsert("students", row).then(function () {
      A.demoSave();
      closeSheet();
      if (isNew) { S.studentsQ = name; S.studentsF = "all"; }
      A.toast(isNew ? "الطالب اتضاف" : "البيانات اتحدثت");
      renderScreen(S.screen);
    }).catch(function () { A.toast("مش قدرنا نحفظ. جرّب تاني."); });
  }

  function delStudent(name) {
    var row = findByName("students", name);
    if (!row) { return; }
    A.deleteRow("students", row.id).then(function () {
      A.demoSave();
      closeSheet();
      A.toast("الطالب اتمسح");
      renderScreen(S.screen);
    }).catch(function () { A.toast("مش قدرنا نمسح. جرّب تاني."); });
  }

  function saveTeacher(oldName) {
    var name = (($("#fTName") || {}).value || "").trim();
    if (!name) { A.toast("اكتب اسم المدرس"); return; }
    var row = findByName("teachers", oldName);
    var isNew = !row;
    row = row || { id: A.uid(), groups: "", times: "" };
    var prev = row.name;
    row.name = name;
    row.subject = ($("#fTSubject") || {}).value || "";
    row.phone = ($("#fTPhone") || {}).value || "";
    row.dues = A.num(($("#fTDues") || {}).value);
    row.rate = A.num(($("#fTRate") || {}).value);
    if (!isNew && prev && prev !== name) {
      A.all("groups").forEach(function (g) { if (g.teacher === prev) { g.teacher = name; } });
    }
    A.upsert("teachers", row).then(function () {
      A.demoSave();
      closeSheet();
      A.toast(isNew ? "المدرس اتضاف" : "بيانات المدرس اتحدثت");
      renderScreen(S.screen);
    }).catch(function () { A.toast("مش قدرنا نحفظ. جرّب تاني."); });
  }

  function savePay() {
    var st = ($("#fPayStudent") || {}).value || "";
    var amount = A.num(($("#fPayAmount") || {}).value);
    var date = ($("#fPayDate") || {}).value || A.todayISO();
    var kind = ($("#fPayKind") || {}).value || "اشتراك";
    var note = (($("#fPayNote") || {}).value || "").trim();
    if (!st) { A.toast("اختار الطالب"); return; }
    if (amount <= 0) { A.toast("اكتب مبلغ أكبر من صفر"); return; }
    var row = {
      id: A.uid(), date: date, dir: "داخل", amount: amount,
      reason: kind + (note ? " — " + note : " — دفعة " + A.fmtDate(date)),
      student: st, kind: kind
    };
    A.upsert("money", row).then(function () {
      A.demoSave();
      closeSheet();
      A.toast("الدفعة اتسجلت: " + A.money(amount));
      renderScreen(S.screen);
    }).catch(function () { A.toast("مش قدرنا نحفظ الدفعة. جرّب تاني."); });
  }

  function saveExpense() {
    var kind = ($("#fExpKind") || {}).value || "غير كده";
    var amount = A.num(($("#fExpAmount") || {}).value);
    var date = ($("#fExpDate") || {}).value || A.todayISO();
    var note = (($("#fExpNote") || {}).value || "").trim();
    if (amount <= 0) { A.toast("اكتب مبلغ أكبر من صفر"); return; }
    A.upsert("money", { id: A.uid(), date: date, dir: "خارج", amount: amount, reason: note || kind, student: "", kind: kind })
      .then(function () {
        A.demoSave();
        closeSheet();
        A.toast("المصروف اتسجل: " + A.money(amount));
        renderScreen(S.screen);
      }).catch(function () { A.toast("مش قدرنا نحفظ المصروف. جرّب تاني."); });
  }

  function saveExam() {
    var title = (($("#fExTitle") || {}).value || "").trim();
    var date = ($("#fExDate") || {}).value || A.todayISO();
    var max = A.num(($("#fExMax") || {}).value);
    var group = ($("#fExGroup") || {}).value || "";
    if (!title) { A.toast("اكتب اسم الامتحان"); return; }
    if (max <= 0) { A.toast("الدرجة النهائية لازم تكون أكبر من صفر"); return; }
    if (!group) { A.toast("اختار المجموعة"); return; }
    UI2.scoresSheet(title, date, group, max);
  }

  function saveScores(title, date, group, max) {
    var sts = A.studentsOf(group);
    var saved = 0, ops = [];
    var existing = {};
    A.examRows(title, date, group).forEach(function (e) { existing[e.student] = e; });
    sts.forEach(function (s, i) {
      var el = $("#sc" + i);
      if (!el) { return; }
      var v = String(el.value || "").trim();
      if (v === "") { return; }
      var score = A.num(v);
      if (score > max) { score = max; }
      var row = existing[s.name] || { id: A.uid() };
      row.title = title; row.date = date; row.group = group; row.student = s.name;
      row.score = score; row.max = max;
      ops.push(A.upsert("exams", row));
      saved++;
    });
    Promise.all(ops).then(function () {
      A.demoSave();
      closeSheet();
      A.toast(saved ? ("اتسجلت " + A.lat(A.n(saved)) + " درجة") : "مفيش درجات اتسجلت");
      renderScreen(S.screen);
    }).catch(function () { A.toast("مش قدرنا نحفظ الدرجات. جرّب تاني."); });
  }

  function saveSlot() {
    var group = ($("#fSlGroup") || {}).value || "";
    var day = ($("#fSlDay") || {}).value || "";
    var room = ($("#fSlRoom") || {}).value || "";
    var from = ($("#fSlFrom") || {}).value || "";
    var to = ($("#fSlTo") || {}).value || "";
    if (!group || !day || !from || !to) { A.toast("كمّل بيانات الحصة"); return; }
    if (String(from) >= String(to)) { A.toast("وقت النهاية لازم يكون بعد البداية"); return; }
    var clash = A.all("schedule").some(function (s) {
      return s.day === day && s.room === room && String(s.from) < String(to) && String(from) < String(s.to);
    });
    A.upsert("schedule", { id: A.uid(), day: day, group: group, from: from, to: to, room: room }).then(function () {
      A.demoSave();
      closeSheet();
      A.toast(clash ? "اتحفظت — وفيها تعارض مع حصة تانية في نفس القاعة" : "الحصة اتضافت للجدول");
      renderScreen(S.screen);
    }).catch(function () { A.toast("مش قدرنا نحفظ. جرّب تاني."); });
  }

  function saveContact() {
    var parent = ($("#fCoParent") || {}).value || "";
    var type = ($("#fCoType") || {}).value || "";
    var date = ($("#fCoDate") || {}).value || A.todayISO();
    var note = (($("#fCoNote") || {}).value || "").trim();
    if (!parent) { A.toast("اختار ولي الأمر"); return; }
    if (!note) { A.toast("اكتب ملاحظة المتابعة"); return; }
    A.upsert("contacts", { id: A.uid(), date: date, parent: parent, type: type, note: note }).then(function () {
      var p = findByName("parents", parent);
      if (p) { p.lastContact = date; A.demoSave(); A.scopeData(); }
      closeSheet();
      A.toast("المتابعة اتسجلت");
      renderScreen(S.screen);
      UI2.parentSheet(parent);
    }).catch(function () { A.toast("مش قدرنا نحفظ. جرّب تاني."); });
  }

  function saveAtt() {
    var group = S.attGroup, date = S.attDate;
    if (!group) { A.toast("اختار المجموعة"); return; }
    var sts = A.studentsOf(group);
    var existing = {};
    A.attOf(date, group).forEach(function (a) { existing[a.student] = a; });
    var ops = [], count = 0;
    sts.forEach(function (s) {
      var status = S.attDraft[s.name] || (existing[s.name] && existing[s.name].status) || "";
      if (!status) { return; }
      var row = existing[s.name] || { id: A.uid() };
      row.date = date; row.group = group; row.student = s.name; row.status = status;
      row.by = S.role === "teacher" ? "مدرس" : "موظف";
      ops.push(A.upsert("attendance", row));
      count++;
    });
    S.attDraft = {};
    Promise.all(ops).then(function () {
      A.demoSave();
      A.toast(count ? ("اتسجل حضور " + A.lat(A.n(count)) + " طالب") : "مفيش حالة اتحددت");
      renderScreen("attendance");
    }).catch(function () { A.toast("مش قدرنا نحفظ الحضور. جرّب تاني."); });
  }

  function markStatus(btn) {
    var name = btn.getAttribute("data-name");
    var status = btn.getAttribute("data-status");
    S.attDraft[name] = status;
    var row = btn.parentNode;
    $$("button", row).forEach(function (b) { b.classList.toggle("on", b === btn); });
  }

  /* ---------- الأحداث ---------- */
  var ACT = {
    closeSheet: function () { closeSheet(); },
    nav: function (el) { location.hash = "#" + el.getAttribute("data-tab"); },
    student: function (el) { UI.studentSheet(el.getAttribute("data-name")); },
    editStudent: function (el) { UI.studentForm(el.getAttribute("data-name")); },
    addStudent: function () { UI.studentForm(""); },
    saveStudent: function (el) { saveStudent(el.getAttribute("data-name")); },
    delStudent: function (el) { delStudent(el.getAttribute("data-name")); },
    pay: function (el) { UI2.paySheet(el.getAttribute("data-name") || ""); },
    savePay: function () { savePay(); },
    addExpense: function () { UI2.expenseSheet(); },
    saveExpense: function () { saveExpense(); },
    accPrev: function () { S.accMonth = A.addMonths(S.accMonth || A.thisMonth(), -1); renderScreen("accounts"); },
    accNext: function () { S.accMonth = A.addMonths(S.accMonth || A.thisMonth(), 1); renderScreen("accounts"); },
    accFilter: function (el) { S.accFilter = el.getAttribute("data-f"); renderScreen("accounts"); },
    teacher: function (el) { UI.teacherSheet(el.getAttribute("data-name")); },
    addTeacher: function () { UI.teacherForm(""); },
    saveTeacher: function (el) { saveTeacher(el.getAttribute("data-name")); },
    group: function (el) { UI.groupSheet(el.getAttribute("data-name")); },
    groupAtt: function (el) {
      S.attGroup = el.getAttribute("data-group") || S.attGroup;
      S.attDate = A.todayISO();
      S.attDraft = {};
      closeSheet();
      location.hash = "#attendance";
      if (S.screen === "attendance") { renderScreen("attendance"); }
    },
    groupStudents: function (el) {
      closeSheet();
      S.studentsQ = el.getAttribute("data-group");
      S.studentsF = "all";
      location.hash = "#students";
      if (S.screen === "students") { renderScreen("students"); }
    },
    allPresent: function () {
      A.studentsOf(S.attGroup).forEach(function (s) { S.attDraft[s.name] = "حاضر"; });
      renderScreen("attendance");
      A.toast("اتحدد الكل حاضر — عدّل الاستثناءات واحفظ");
    },
    attStatus: function (el) { markStatus(el); },
    saveAtt: function () { saveAtt(); },
    exam: function (el) { UI2.examSheet(el.getAttribute("data-key")); },
    addExam: function () { UI2.examForm(); },
    saveExam: function () { saveExam(); },
    examScores: function (el) {
      var p = el.getAttribute("data-key").split("|");
      UI2.scoresSheet(p[0], p[1], p[2], A.examStats(p[0], p[1], p[2]).max);
    },
    saveScores: function (el) {
      saveScores(el.getAttribute("data-title"), el.getAttribute("data-date"), el.getAttribute("data-group"), A.num(el.getAttribute("data-max")));
    },
    addSlot: function () { UI2.slotForm(); },
    saveSlot: function () { saveSlot(); },
    parent: function (el) { UI2.parentSheet(el.getAttribute("data-name")); },
    addContact: function (el) { UI2.contactForm(el.getAttribute("data-name") || ""); },
    saveContact: function () { saveContact(); }
  };

  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-act]");
    if (!el) { return; }
    var fn = ACT[el.getAttribute("data-act")];
    if (!fn) { return; }
    if (el.tagName === "A") { return; }
    e.preventDefault();
    e.stopPropagation();
    fn(el);
  });

  document.addEventListener("change", function (e) {
    var t = e.target;
    if (t.id === "attGroup") { S.attGroup = t.value; S.attDraft = {}; renderScreen("attendance"); }
    else if (t.id === "attDate") { S.attDate = t.value; S.attDraft = {}; renderScreen("attendance"); }
    else if (t.id === "fPayStudent") {
      var st = findByName("students", t.value);
      var box = $("#fPayAmount");
      if (st && box) { box.value = A.dueOf(st, A.thisMonth()) || st.fee; }
    }
  });

  var qT = null;
  document.addEventListener("input", function (e) {
    var t = e.target;
    if (t.id !== "stSearch" && t.id !== "paSearch") { return; }
    if (t.id === "stSearch") { S.studentsQ = t.value; }
    else { S.parentsQ = t.value; }
    clearTimeout(qT);
    qT = setTimeout(function () {
      renderScreen(S.screen);
      var box = $("#" + t.id);
      if (box) { box.focus(); var v = box.value; box.value = ""; box.value = v; }
    }, 180);
  });

  $("#sheet").addEventListener("click", function (e) {
    if (e.target.id === "sheet") { closeSheet(); }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !$("#sheet").hidden) { closeSheet(); }
  });

  /* ---------- البوابة ---------- */
  var DOORS = {
    owner: { pw: "#pwOwner", btn: "#btnOwner", err: "#errOwner", label: "المالك" },
    staff: { pw: "#pwStaff", btn: "#btnStaff", err: "#errStaff", label: "الموظف" },
    teacher: { pw: "#pwTeacher", btn: "#btnTeacher", err: "#errTeacher", label: "المدرس" }
  };

  function showGate() {
    $("#app").hidden = true;
    $("#gate").hidden = false;
    var live = A.apiOn();
    Object.keys(DOORS).forEach(function (k) {
      var d = DOORS[k];
      $(d.pw).value = "";
      $(d.pw).disabled = false;
      $(d.err).textContent = "";
    });
    $("#pwOwner").disabled = !live;
    $("#pwOwner").placeholder = live ? "باسورد المالك" : "لسه بيتفعّل بعد الربط";
    $("#hintStaff").hidden = live;
    $("#hintTeacher").hidden = live;
    $("#gateNote").textContent = live
      ? "الباسورد بيتأكد جوه جوجل سكريبت مش في الصفحة، ومفيش أي بيانات بتوصل قبل الدخول."
      : "النظام لسه مش مربوط بجوجل شيت، فالأبواب بتفتح على بيانات تجريبية. أول ما الشيت يتوصل، كل باب هيبقى له باسورده الحقيقي.";
  }

  function lockOut() {
    try { sessionStorage.removeItem(TOK_KEY); sessionStorage.removeItem(ROLE_KEY); sessionStorage.removeItem(TEACHER_KEY); } catch (e) { /* ignore */ }
    S.token = ""; S.role = ""; S.teacher = ""; S.demo = false;
    showGate();
  }

  function enterApp() {
    $("#gate").hidden = true;
    $("#app").hidden = false;
    $("#brandName").textContent = CFG.brand || "مسار";
    $("#tbDate").textContent = A.fmtDateFull(A.todayISO());
    document.title = (CFG.brand || "مسار") + " · " + (CFG.sub || "إدارة سنتر تعليمي");
    applyRole();
    if (!location.hash) { location.hash = "#home"; }
    A.routeFromHash();
  }

  function startDemo(role) {
    S.demo = true;
    S.token = "";
    S.role = role;
    if (role === "teacher") {
      var first = A.all("teachers")[0];
      S.teacher = first ? first.name : "";
    } else {
      S.teacher = "";
    }
    A.loadAll().then(function () { enterApp(); });
  }

  function doorLogin(role) {
    var d = DOORS[role];
    if (!A.apiOn()) {
      if (role === "owner") { startDemo("owner"); return; }
      var code = String($(d.pw).value || "").trim();
      var want = role === "staff" ? String(CFG.demoStaffCode || "1001") : String(CFG.demoTeacherCode || "2002");
      if (code === want) { startDemo(role); return; }
      $(d.err).textContent = code ? ("الكود غلط. الكود التجريبي " + want + ".") : ("اكتب كود " + d.label + " التجريبي " + want + ".");
      return;
    }
    var pw = String($(d.pw).value || "");
    if (!pw) { $(d.err).textContent = "اكتب الباسورد الأول."; return; }
    $(d.err).textContent = "بنتأكد…";
    $(d.btn).disabled = true;
    A.apiLogin(role, pw).then(function (res) {
      $(d.btn).disabled = false;
      if (!res) { $(d.err).textContent = "الخدمة مش رادة دلوقتي. جرّب تاني بعد شوية."; return; }
      if (!res.ok) {
        if (res.error === "locked") { $(d.err).textContent = "محاولات كتير غلط. استنى " + A.lat(res.retry || 15) + " دقيقة وجرّب تاني."; }
        else if (res.error === "wrong") { $(d.err).textContent = "الباسورد غلط."; }
        else if (res.error === "setup") { $(d.err).textContent = "السكربت لسه مش متظبط: " + (res.message || "حدّد الباسورد من Apps Script."); }
        else { $(d.err).textContent = "مش قادرين ندخّلك دلوقتي. جرّب تاني."; }
        return;
      }
      var got = res.role || "owner";
      if (got !== role) { $(d.err).textContent = "ده باسورد " + (got === "owner" ? "المالك" : (got === "staff" ? "موظف" : "مدرس")) + ". ادخل من بابه."; return; }
      S.token = res.token || "";
      S.role = got;
      S.teacher = res.teacher || "";
      try {
        sessionStorage.setItem(TOK_KEY, S.token);
        sessionStorage.setItem(ROLE_KEY, S.role);
        sessionStorage.setItem(TEACHER_KEY, S.teacher);
      } catch (e) { /* ignore */ }
      S.demo = false;
      A.loadAll().then(function () { enterApp(); }).catch(function () { $(d.err).textContent = "دخلت، بس البيانات مش راضية تنزل. جرّب تحديث."; });
    });
  }

  function switchRole() {
    if (S.demo) { lockOut(); return; }
    lockOut();
  }

  function init() {
    Object.keys(DOORS).forEach(function (k) {
      var d = DOORS[k];
      $(d.btn).addEventListener("click", function () { doorLogin(k); });
      $(d.pw).addEventListener("keydown", function (e) { if (e.key === "Enter") { doorLogin(k); } });
    });
    $("#switchRoleSide").addEventListener("click", switchRole);
    $("#switchRoleTop").addEventListener("click", switchRole);
    $("#refreshBtn").addEventListener("click", function () {
      A.loadAll().then(function () {
        renderScreen(S.screen);
        A.toast("اتحدّث");
      }).catch(function () { A.toast("مش راضي يجيب البيانات دلوقتي."); });
    });
    $("#demoResetBtn").addEventListener("click", function () {
      A.demoReset();
      if (!$("#app").hidden) { renderScreen(S.screen); }
      A.toast("رجعت البيانات التجريبية");
    });
    /* أي تعديل من باب الطالب أو باب المدرس في تاب تاني بيظهر هنا على طول */
    window.addEventListener("storage", function (e) {
      if (!S.demo || !e || e.key !== A.LS_KEY) { return; }
      if ($("#app").hidden) { return; }
      A.loadAll().then(function () {
        renderScreen(S.screen);
        A.toast("البيانات اتحدّثت من باب تاني");
      }).catch(function () { /* ignore */ });
    });

    window.addEventListener("hashchange", function () {
      var h = A.lat(location.hash || "").replace("#", "");
      if (h === S.screen) { return; }
      A.routeFromHash();
    });

    if (!A.apiOn()) { showGate(); return; }
    var saved = "";
    try {
      saved = sessionStorage.getItem(TOK_KEY) || "";
      S.role = sessionStorage.getItem(ROLE_KEY) || "owner";
      S.teacher = sessionStorage.getItem(TEACHER_KEY) || "";
    } catch (e) { /* ignore */ }
    if (saved) {
      S.token = saved;
      S.demo = false;
      A.loadAll().then(function () { enterApp(); }).catch(function () { showGate(); });
    } else {
      showGate();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
