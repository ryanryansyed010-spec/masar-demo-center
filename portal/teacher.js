/* ============================================================
   مسار — باب المدرس
   بيسجل حضور ودرجات على نفس بيانات الإدارة (نفس المخزن)
   ============================================================ */
(function () {
  "use strict";

  var P = window.PORTAL, A = P.A;
  var esc = P.esc, n = P.n;
  var SKEY = "masar_portal_teacher";

  var S = {
    view: "home", code: "",
    attGroup: "", attDate: "", draft: {},
    gGroup: "", gExam: null, newExam: false
  };
  var me = null;

  function el(id) { return document.getElementById(id); }

  function setSession(code) { try { sessionStorage.setItem(SKEY, code); } catch (e) { /* ignore */ } }
  function getSession() { try { return sessionStorage.getItem(SKEY) || ""; } catch (e) { return ""; } }
  function clearSession() { try { sessionStorage.removeItem(SKEY); } catch (e) { /* ignore */ } }

  function myGroups() { return me ? P.groupsOf(me.name) : []; }
  function groupNames() { return myGroups().map(function (g) { return g.name; }); }
  function myStudents() {
    var gs = groupNames();
    return A.all("students").filter(function (s) { return gs.indexOf(String(s.group)) !== -1; });
  }
  function todaySessions() {
    var gs = groupNames(), d = P.todayName();
    return A.all("schedule")
      .filter(function (s) { return String(s.day) === d && gs.indexOf(String(s.group)) !== -1; })
      .sort(function (a, b) { return String(a.from) < String(b.from) ? -1 : 1; });
  }

  /* ---------- الدخول ---------- */
  function loadPerson(code) {
    var t = P.findTeacher(code);
    if (!t) { return false; }
    me = t; S.code = code;
    A.S.teacher = t.name;
    A.scopeData();
    var gs = myGroups();
    if (!S.attGroup || gs.map(function (g) { return g.name; }).indexOf(S.attGroup) === -1) {
      S.attGroup = gs.length ? gs[0].name : "";
    }
    if (!S.gGroup || gs.map(function (g) { return g.name; }).indexOf(S.gGroup) === -1) {
      S.gGroup = gs.length ? gs[0].name : "";
      S.gExam = null;
    }
    return true;
  }

  function showLogin(msg) {
    el("app").hidden = true;
    el("login").hidden = false;
    el("err").textContent = msg || "";
    el("code").value = "";
    setTimeout(function () { try { el("code").focus(); } catch (e) { /* ignore */ } }, 60);
  }

  function doLogin() {
    var code = String(el("code").value || "").trim();
    if (!code) { el("err").textContent = "اكتب كودك الأول."; return; }
    if (!loadPerson(code)) {
      el("err").textContent = "الكود ده مش موجود. اتأكد من آخر ٤ أرقام من تليفونك، أو اسأل الإدارة.";
      return;
    }
    setSession(code);
    enter();
  }

  function enter() {
    el("login").hidden = true;
    el("app").hidden = false;
    el("avatar").textContent = P.initials(me.name);
    el("whoName").textContent = me.name;
    el("whoSub").textContent = (me.subject || "مدرس") + " · " + P.ar(myGroups().length, "مجموعة واحدة", "مجموعتين", "مجموعات", "مجموعة") + " · " + P.ar(myStudents().length, "طالب واحد", "طالبين", "طالب", "طالب");
    if (!location.hash || !/^#(home|groups|schedule|att|grades)$/.test(location.hash)) { location.hash = "#" + S.view; }
    render();
  }

  function logout() {
    clearSession();
    me = null;
    S.draft = {}; S.gExam = null;
    showLogin("");
  }

  /* ---------- الرسم ---------- */
  var VIEWS = ["home", "groups", "schedule", "att", "grades"];

  function setView(v) {
    S.view = v;
    var links = document.querySelectorAll("#nav a");
    for (var i = 0; i < links.length; i++) {
      links[i].classList.toggle("on", links[i].getAttribute("data-v") === v);
    }
  }

  function render() {
    if (!me) { return; }
    setView(S.view);
    var body = el("view");
    if (S.view === "groups") { body.innerHTML = viewGroups(); }
    else if (S.view === "schedule") { body.innerHTML = viewSchedule(); }
    else if (S.view === "att") { body.innerHTML = viewAtt(); }
    else if (S.view === "grades") { body.innerHTML = viewGrades(); }
    else { body.innerHTML = viewHome(); }
  }

  function sessionRow(s, withBtn) {
    var marked = Object.keys(P.attOfSession(s.group, P.todayISO())).length;
    return '<div class="prow">' +
      '<div class="dbox"><b style="font-size:13px">' + esc(String(s.from)) + '</b><small>لـ ' + esc(String(s.to)) + "</small></div>" +
      '<div class="prow-main"><div class="prow-t">' + esc(s.group) + "</div>" +
      '<div class="prow-s">' + esc(s.room) + " · " + (marked ? n(marked) + " طالب متسجل" : "لسه ماتسجلش") + "</div></div>" +
      (withBtn ? '<div class="prow-end"><button class="btn btn-primary btn-sm" type="button" data-act="attFor" data-group="' + esc(s.group) + '">الحضور</button></div>' : "") +
      "</div>";
  }

  function viewHome() {
    var gs = myGroups(), sts = myStudents();
    var today = todaySessions();
    var weekSlots = A.all("schedule").filter(function (s) { return groupNames().indexOf(String(s.group)) !== -1; });
    var html = '<div class="tiles">' +
      '<div class="tile"><small>مجموعاتي</small><b>' + n(gs.length) + "</b><span>مجموعة</span></div>" +
      '<div class="tile"><small>طلابي</small><b>' + n(sts.length) + "</b><span>طالب</span></div>" +
      '<div class="tile"><small>حصص الأسبوع</small><b>' + n(weekSlots.length) + "</b><span>حصة</span></div>" +
      "</div>";

    var next = null;
    gs.forEach(function (g) {
      var list = P.nextSessions(g.name, 1);
      if (list.length && (!next || list[0].date < next.date)) { next = list[0]; }
    });

    if (today.length) {
      html += '<div class="p-sec"><div class="p-sec-t"><h2>حصص النهاردة</h2><span>' + esc(P.dayName(P.todayISO())) + " " + esc(P.fmtDate(P.todayISO())) + "</span></div>" +
        '<div class="card">' + today.map(function (s) { return sessionRow(s, true); }).join("") + "</div></div>";
    } else if (next) {
      /* يوم مفيهوش حصص: بنعرض أقرب حصة بدل كارت فاضي */
      html += '<div class="p-sec"><div class="p-sec-t"><h2>حصص النهاردة</h2><span>مفيش</span></div>' +
        '<div class="card"><div class="prow-s" style="padding:0 0 9px">مفيش حصص النهاردة — دي أقرب حصة:</div>' +
        '<div class="prow"><div class="dbox"><b>' + esc(P.fromISO(next.date) ? P.fromISO(next.date).getDate() : "") + "</b><small>" +
        esc(P.monthLabel(P.monthKey(next.date)).split(" ")[0]) + "</small></div>" +
        '<div class="prow-main"><div class="prow-t">' + esc(next.group) + " · " + esc(P.when(next.date)) + "</div>" +
        '<div class="prow-s">' + esc(next.day) + " · " + '<span class="ltr">' + esc(next.from) + " - " + esc(next.to) + "</span> · " + esc(next.room) + "</div></div>" +
        '<div class="prow-end"><button class="btn btn-primary btn-sm" type="button" data-act="attFor" data-group="' + esc(next.group) + '">الحضور</button></div></div></div></div>';
    } else {
      html += '<div class="p-sec"><div class="p-sec-t"><h2>حصص النهاردة</h2><span>مفيش</span></div>' +
        '<div class="card">' + P.empty("مفيش حصص مجدولة", "الإدارة هي اللي بتحدد مواعيد المجموعات") + "</div></div>";
    }

    html += '<div class="p-sec"><div class="card" style="background:var(--acc-soft);border-color:transparent">' +
      '<div class="note">اللي بتسجله هنا (حضور أو درجات) بيظهر على طول عند الموظف والمالك في لوحة الإدارة، والطالب بيشوفه في بابه.</div>' +
      "</div></div>";
    return html;
  }

  function viewGroups() {
    var gs = myGroups();
    if (!gs.length) {
      return '<div class="card">' + P.empty("مفيش مجموعات عليك", "الإدارة هي اللي بتحدد مجموعات كل مدرس") + "</div>";
    }
    return gs.map(function (g) {
      var sts = P.studentsOfGroup(g.name);
      var cap = P.num(g.capacity);
      return '<div class="card">' +
        '<div class="card-h"><h3>' + esc(g.name) + '</h3><span class="chip">' + esc(g.level || g.subject) + "</span></div>" +
        '<div class="prow"><div class="prow-main"><div class="prow-t">' + esc(g.subject) + " · " + esc(g.room) + "</div>" +
        '<div class="prow-s">' + esc((g.days || []).join(" و ")) + " · " + '<span class="ltr">' + esc(g.from) + " - " + esc(g.to) + "</span></div></div>" +
        '<div class="prow-end"><b>' + n(sts.length) + "</b><small>" + (cap ? "من " + n(cap) : "طالب") + "</small></div></div>" +
        '<div class="btn-row">' +
          '<button class="btn btn-primary btn-sm" type="button" data-act="attFor" data-group="' + esc(g.name) + '">تسجيل حضور</button>' +
          '<button class="btn btn-ghost btn-sm" type="button" data-act="gradeFor" data-group="' + esc(g.name) + '">الدرجات</button>' +
        "</div></div>";
    }).join("");
  }

  function viewSchedule() {
    var gs = groupNames();
    var slots = A.all("schedule").filter(function (s) { return gs.indexOf(String(s.group)) !== -1; });
    var html = '<div class="p-sec"><div class="p-sec-t"><h2>جدولي الأسبوعي</h2><span>' + P.ar(slots.length, "حصة واحدة", "حصتين", "حصص", "حصة") + "</span></div>" +
      '<div class="card">' + P.DAYS.map(function (day) {
        var list = slots.filter(function (s) { return String(s.day) === day; })
          .sort(function (a, b) { return String(a.from) < String(b.from) ? -1 : 1; });
        if (!list.length) {
          return '<div class="prow"><div class="prow-main"><div class="prow-t" style="color:var(--muted);font-weight:600">' + esc(day) + "</div></div>" +
            '<div class="prow-end"><small>مفيش حصة</small></div></div>';
        }
        return list.map(function (s) {
          return '<div class="prow"><div class="dbox" style="background:var(--acc-soft)"><b style="font-size:12px">' + esc(day.slice(0, 4)) + "</b><small>يوم</small></div>" +
            '<div class="prow-main"><div class="prow-t"><span class="ltr">' + esc(s.from) + " - " + esc(s.to) + "</span></div>" +
            '<div class="prow-s">' + esc(s.group) + " · " + esc(s.room) + "</div></div></div>";
        }).join("");
      }).join("") + "</div></div>";
    return html;
  }

  function viewAtt() {
    var gs = myGroups();
    if (!gs.length) { return '<div class="card">' + P.empty("مفيش مجموعات عليك", "") + "</div>"; }
    if (!S.attGroup) { S.attGroup = gs[0].name; }
    if (!S.attDate) { S.attDate = P.todayISO(); }
    var sts = P.studentsOfGroup(S.attGroup);
    var saved = P.attOfSession(S.attGroup, S.attDate);

    var html = '<div class="p-sec"><div class="p-sec-t"><h2>تسجيل الحضور</h2><span>' + P.ar(sts.length, "طالب واحد", "طالبين", "طالب", "طالب") + "</span></div>" +
      '<div class="card">' +
      '<div class="picks">' + gs.map(function (g) {
        return '<button type="button" data-act="pickAtt" data-group="' + esc(g.name) + '" class="' + (g.name === S.attGroup ? "on" : "") + '">' + esc(g.name) + "</button>";
      }).join("") + "</div>" +
      '<label class="field" style="margin-top:10px"><span>تاريخ الحصة</span>' +
      '<input class="inp" id="attDate" type="date" value="' + esc(S.attDate) + '"></label>' +
      (Object.keys(saved).length ? '<div class="prow-s">اتسجل قبل كده: ' + n(Object.keys(saved).length) + " طالب — تعدّل وتحفظ تاني عادي.</div>" : "") +
      "</div></div>";

    html += '<div class="p-sec"><div class="card">' + (sts.length ? sts.map(function (s) {
      var cur = S.draft[s.name] || saved[s.name] || "";
      return '<div class="att-row"><div class="att-nm"><b>' + esc(s.name) + "</b><small>" + esc(s.grade || "") + "</small></div>" +
        '<div class="seg">' + ["حاضر", "متأخر", "غايب"].map(function (k) {
          var cls = k === "حاضر" ? "ok" : (k === "متأخر" ? "warn" : "bad");
          return '<button type="button" class="' + cls + (cur === k ? " on" : "") + '" data-act="attStatus" data-name="' + esc(s.name) + '" data-status="' + k + '">' + k + "</button>";
        }).join("") + "</div></div>";
    }).join("") : P.empty("مفيش طلاب في المجموعة", "ضيفهم من لوحة الإدارة")) +
      '<div class="btn-row"><button class="btn btn-ghost btn-sm" type="button" data-act="allPresent">الكل حاضر</button>' +
      '<button class="btn btn-primary btn-sm" type="button" data-act="saveAtt">حفظ الحضور</button></div>' +
      "</div></div>";
    return html;
  }

  function viewGrades() {
    var gs = myGroups();
    if (!gs.length) { return '<div class="card">' + P.empty("مفيش مجموعات عليك", "") + "</div>"; }
    if (!S.gGroup) { S.gGroup = gs[0].name; }
    var exams = P.examsOfGroup(S.gGroup);
    var sts = P.studentsOfGroup(S.gGroup);

    var html = '<div class="p-sec"><div class="p-sec-t"><h2>الدرجات</h2><span>' + P.ar(sts.length, "طالب واحد", "طالبين", "طالب", "طالب") + "</span></div>" +
      '<div class="card"><div class="picks">' + gs.map(function (g) {
        return '<button type="button" data-act="pickGrade" data-group="' + esc(g.name) + '" class="' + (g.name === S.gGroup ? "on" : "") + '">' + esc(g.name) + "</button>";
      }).join("") + "</div>" +
      '<div class="picks" style="margin-top:8px">' +
        exams.map(function (e) {
          var key = e.title + "|" + e.date;
          var on = S.gExam && S.gExam.title === e.title && S.gExam.date === e.date;
          return '<button type="button" data-act="pickExam" data-title="' + esc(e.title) + '" data-date="' + esc(e.date) + '" data-max="' + n(e.max) + '" class="' + (on ? "on" : "") + '">' + esc(e.title) + " · " + esc(P.fmtDate(e.date)) + "</button>";
        }).join("") +
        '<button type="button" data-act="newExam" class="' + (S.newExam ? "on" : "") + '">+ امتحان جديد</button>' +
      "</div></div></div>";

    if (S.newExam) {
      html += '<div class="p-sec"><div class="card"><div class="card-h"><h3>امتحان جديد</h3></div>' +
        '<label class="field"><span>اسم الامتحان</span><input class="inp" id="exTitle" type="text" value="امتحان شامل"></label>' +
        '<div class="field-row"><label class="field"><span>التاريخ</span><input class="inp" id="exDate" type="date" value="' + esc(P.todayISO()) + '"></label>' +
        '<label class="field"><span>الدرجة النهائية</span><input class="inp" id="exMax" type="number" min="1" step="5" value="30"></label></div>' +
        '<div class="btn-row"><button class="btn btn-primary btn-sm" type="button" data-act="startExam">التالي: الدرجات</button></div>' +
        "</div></div>";
    }

    if (S.gExam) {
      var existing = {};
      A.all("exams").forEach(function (e) {
        if (String(e.group) === String(S.gGroup) && String(e.title) === String(S.gExam.title) && String(e.date) === String(S.gExam.date)) {
          existing[e.student] = e.score;
        }
      });
      html += '<div class="p-sec"><div class="p-sec-t"><h2>' + esc(S.gExam.title) + "</h2><span>من " + n(S.gExam.max) + "</span></div>" +
        '<div class="card">' +
        (sts.length ? sts.map(function (s) {
          return '<div class="score-row"><div class="nm">' + esc(s.name) + "</div>" +
            '<input type="number" min="0" max="' + n(S.gExam.max) + '" step="0.5" data-score="' + esc(s.name) + '" value="' +
            esc(existing[s.name] == null ? "" : existing[s.name]) + '" placeholder="—"></div>';
        }).join("") : P.empty("مفيش طلاب في المجموعة", "")) +
        '<div class="btn-row"><button class="btn btn-primary btn-block" type="button" data-act="saveScores">حفظ الدرجات</button></div>' +
        '<div class="prow-s" style="margin-top:8px;text-align:center">' + esc(S.gGroup) + " · " + esc(P.fmtDate(S.gExam.date)) + "</div>" +
        "</div></div>";
    } else if (!S.newExam) {
      html += '<div class="p-sec"><div class="card">' + P.empty("اختار امتحان", "اختار امتحان من فوق، أو ابدأ امتحان جديد") + "</div></div>";
    }
    return html;
  }

  /* ---------- الأفعال ---------- */
  function toastAndRender(msg) {
    render();
    P.toast(msg);
  }

  function saveAtt() {
    if (!S.attGroup) { P.toast("اختار المجموعة"); return; }
    var count = Object.keys(S.draft).length;
    if (!count) { P.toast("حدد حالة طالب واحد على الأقل"); return; }
    P.saveAttendance(S.attGroup, S.attDate, S.draft).then(function (saved) {
      S.draft = {};
      toastAndRender(saved ? "اتسجل حضور " + n(saved) + " طالب — ظهر في لوحة الإدارة" : "مفيش حالة اتحددت");
    }).catch(function () { P.toast("مش قدرنا نحفظ. جرّب تاني."); });
  }

  function saveScores() {
    if (!S.gExam) { return; }
    var inputs = document.querySelectorAll("[data-score]");
    var scores = {}, count = 0;
    for (var i = 0; i < inputs.length; i++) {
      var name = inputs[i].getAttribute("data-score");
      var v = String(inputs[i].value || "").trim();
      if (v === "") { continue; }
      scores[name] = v; count++;
    }
    if (!count) { P.toast("مفيش درجات اتكتبت"); return; }
    var exam = S.gExam;
    P.saveScores(S.gGroup, exam.title, exam.date, P.num(exam.max), scores).then(function (saved) {
      toastAndRender(saved ? "اتسجلت " + n(saved) + " درجة — ظهرت في لوحة الإدارة" : "مفيش درجات اتسجلت");
    }).catch(function () { P.toast("مش قدرنا نحفظ. جرّب تاني."); });
  }

  var ACT = {
    attFor: function (node) {
      S.attGroup = node.getAttribute("data-group") || S.attGroup;
      S.attDate = P.todayISO();
      S.draft = {};
      S.view = "att";
      location.hash = "#att";
      render();
      window.scrollTo(0, 0);
    },
    gradeFor: function (node) {
      S.gGroup = node.getAttribute("data-group") || S.gGroup;
      S.gExam = null;
      S.newExam = false;
      S.view = "grades";
      location.hash = "#grades";
      render();
      window.scrollTo(0, 0);
    },
    pickAtt: function (node) {
      S.attGroup = node.getAttribute("data-group");
      S.draft = {};
      render();
    },
    pickGrade: function (node) {
      S.gGroup = node.getAttribute("data-group");
      S.gExam = null;
      S.newExam = false;
      render();
    },
    pickExam: function (node) {
      S.gExam = {
        title: node.getAttribute("data-title"),
        date: node.getAttribute("data-date"),
        max: P.num(node.getAttribute("data-max"))
      };
      S.newExam = false;
      render();
    },
    newExam: function () {
      S.newExam = true;
      S.gExam = null;
      render();
    },
    startExam: function () {
      var title = String((el("exTitle") || {}).value || "").trim();
      var date = (el("exDate") || {}).value || P.todayISO();
      var max = P.num((el("exMax") || {}).value);
      if (!title) { P.toast("اكتب اسم الامتحان"); return; }
      if (max <= 0) { P.toast("الدرجة النهائية لازم تكون أكبر من صفر"); return; }
      S.gExam = { title: title, date: date, max: max };
      S.newExam = false;
      render();
    },
    attStatus: function (node) {
      var name = node.getAttribute("data-name");
      var status = node.getAttribute("data-status");
      S.draft[name] = status;
      var row = node.parentNode;
      var btns = row.querySelectorAll("button");
      for (var i = 0; i < btns.length; i++) { btns[i].classList.toggle("on", btns[i] === node); }
    },
    allPresent: function () {
      P.studentsOfGroup(S.attGroup).forEach(function (s) { S.draft[s.name] = "حاضر"; });
      render();
      P.toast("اتحدد الكل حاضر — عدّل الاستثناءات واحفظ");
    },
    saveAtt: function () { saveAtt(); },
    saveScores: function () { saveScores(); }
  };

  function init() {
    el("enterBtn").addEventListener("click", doLogin);
    el("code").addEventListener("keydown", function (e) { if (e.key === "Enter") { doLogin(); } });
    el("outBtn").addEventListener("click", logout);

    el("resetBtn").addEventListener("click", function () {
      P.reset();
      if (me && !P.findTeacher(S.code)) { logout(); P.toast("رجعت البيانات التجريبية"); return; }
      if (me) { loadPerson(S.code); S.draft = {}; S.gExam = null; enter(); }
      P.toast("رجعت البيانات التجريبية");
    });

    document.getElementById("nav").addEventListener("click", function (e) {
      var a = e.target.closest("a[data-v]");
      if (!a) { return; }
      e.preventDefault();
      S.view = a.getAttribute("data-v");
      if (location.hash !== "#" + S.view) { location.hash = "#" + S.view; }
      render();
      window.scrollTo(0, 0);
    });

    el("view").addEventListener("click", function (e) {
      var node = e.target.closest("[data-act]");
      if (!node) { return; }
      var fn = ACT[node.getAttribute("data-act")];
      if (!fn) { return; }
      e.preventDefault();
      fn(node);
    });

    el("view").addEventListener("change", function (e) {
      if (e.target && e.target.id === "attDate") {
        S.attDate = e.target.value || P.todayISO();
        S.draft = {};
        render();
      }
    });

    window.addEventListener("hashchange", function () {
      var v = String(location.hash || "").replace("#", "");
      if (VIEWS.indexOf(v) === -1 || v === S.view) { return; }
      S.view = v;
      if (me) { render(); }
    });

    var saved = getSession();
    P.boot("teacher", "").then(function () {
      if (saved && loadPerson(saved)) {
        A.S.teacher = me.name;
        A.scopeData();
        enter();
      } else {
        showLogin("");
      }
      P.onExternalChange(function () {
        if (!me) { return; }
        var again = P.findTeacher(S.code);
        if (!again) { logout(); return; }
        loadPerson(S.code);
        A.S.teacher = me.name;
        A.scopeData();
        enter();
      });
    }).catch(function () {
      showLogin("مش قادرين نقرا البيانات. حدّث الصفحة.");
    });
  }

  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", init); }
  else { init(); }
})();
