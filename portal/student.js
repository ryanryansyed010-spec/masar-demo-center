/* ============================================================
   مسار — باب الطالب
   بيقرا من نفس بيانات لوحة الإدارة: حصصه، حضوره، درجاته، اشتراكه
   ============================================================ */
(function () {
  "use strict";

  var P = window.PORTAL, A = P.A;
  var esc = P.esc, n = P.n;
  var SKEY = "masar_portal_student";
  var S = { view: "home", code: "" };
  var st = null, grp = null, tch = null;

  function el(id) { return document.getElementById(id); }

  /* ---------- الدخول ---------- */
  function setSession(code) {
    try { sessionStorage.setItem(SKEY, code); } catch (e) { /* ignore */ }
  }
  function getSession() {
    try { return sessionStorage.getItem(SKEY) || ""; } catch (e) { return ""; }
  }
  function clearSession() {
    try { sessionStorage.removeItem(SKEY); } catch (e) { /* ignore */ }
  }

  function loadPerson(code) {
    var s = P.findStudent(code);
    if (!s) { return false; }
    st = s;
    S.code = code;
    grp = P.group(st.group);
    tch = null;
    if (grp) {
      A.all("teachers").forEach(function (t) { if (String(t.name) === String(grp.teacher)) { tch = t; } });
    }
    return true;
  }

  function showLogin(msg) {
    el("app").hidden = true;
    el("login").hidden = false;
    el("err").textContent = msg || "";
    var box = el("code");
    box.value = "";
    setTimeout(function () { try { box.focus(); } catch (e) { /* ignore */ } }, 60);
  }

  function doLogin() {
    var code = String(el("code").value || "").trim();
    if (!code) { el("err").textContent = "اكتب كودك الأول."; return; }
    if (!loadPerson(code)) {
      el("err").textContent = "الكود ده مش موجود. اتأكد من آخر ٤ أرقام من تليفونك، أو اسأل الاستقبال.";
      return;
    }
    setSession(code);
    enter();
  }

  function enter() {
    el("login").hidden = true;
    el("app").hidden = false;
    el("avatar").textContent = P.initials(st.name);
    el("whoName").textContent = st.name;
    var bits = [];
    if (grp) { bits.push(grp.name); }
    else if (st.grade) { bits.push(st.grade); }
    if (tch) { bits.push(tch.name); }
    el("whoSub").textContent = bits.join(" · ") || "طالب";
    if (!location.hash || !/^#(home|lessons|att|grades|fees)$/.test(location.hash)) { location.hash = "#" + S.view; }
    render();
  }

  function logout() {
    clearSession();
    st = null; grp = null; tch = null;
    showLogin("");
  }

  /* ---------- الرسم ---------- */
  function setView(v) {
    S.view = v;
    var links = document.querySelectorAll("#nav a");
    for (var i = 0; i < links.length; i++) {
      links[i].classList.toggle("on", links[i].getAttribute("data-v") === v);
    }
  }

  function render() {
    if (!st) { return; }
    setView(S.view);
    var body = el("view");
    if (S.view === "lessons") { body.innerHTML = viewLessons(); }
    else if (S.view === "att") { body.innerHTML = viewAtt(); }
    else if (S.view === "grades") { body.innerHTML = viewGrades(); }
    else if (S.view === "fees") { body.innerHTML = viewFees(); }
    else { body.innerHTML = viewHome(); }
  }

  function nextCard(sess) {
    if (!sess) {
      return '<div class="card next"><div class="next-top"><span class="pill">الحصة الجاية</span></div>' +
        '<div class="next-empty"><b>مفيش حصة متسجلة</b><small>الجدول بيتظبط من الإدارة.</small></div></div>';
    }
    return '<div class="card next">' +
      '<div class="next-top"><span class="pill">الحصة الجاية</span><span class="next-when">' + esc(P.when(sess.date)) + "</span></div>" +
      '<div class="next-main">' +
        '<div class="next-time">' + esc(sess.from) + "<small>لـ " + esc(sess.to) + "</small></div>" +
        '<div class="next-info"><strong>' + esc(st.group) + "</strong>" +
          "<small>" + esc(P.dayName(sess.date)) + " " + esc(P.fmtDate(sess.date)) + " · " + esc(sess.room) + "</small>" +
          (tch ? "<small>" + esc(tch.name) + "</small>" : "") +
        "</div>" +
      "</div></div>";
  }

  function viewHome() {
    var sessions = P.nextSessions(st.group, 1);
    var att = P.attOfStudent(st.name);
    var ex = P.examsOfStudent(st.name);
    var fee = P.fee(st);
    var html = nextCard(sessions[0]);

    var attTxt = att.stats.pct == null ? "—" : att.stats.pct + "%";
    var lastEx = ex[0];
    html += '<div class="tiles" style="margin-top:10px">' +
      '<div class="tile"><small>حضوري</small><b class="' + (att.stats.pct == null ? "" : (att.stats.pct >= 85 ? "ok" : (att.stats.pct >= 70 ? "warn" : "bad"))) + '">' + attTxt + "</b><span>" + P.ar(att.stats.total, "حصة واحدة", "حصتين", "حصص", "حصة") + "</span></div>" +
      '<div class="tile"><small>آخر درجة</small><b>' + (lastEx ? n(lastEx.score) : "—") + "</b><span>" + (lastEx ? "من " + n(lastEx.max) : "مفيش درجات") + "</span></div>" +
      '<div class="tile"><small>المتبقي عليّا</small><b class="' + (fee.due > 0 ? "bad" : "ok") + '">' + (fee.due > 0 ? n(fee.due) : "خلصت") + "</b><span>" + esc(P.monthLabel(fee.ym)) + "</span></div>" +
      "</div>";

    /* آخر حضور */
    html += '<div class="p-sec"><div class="p-sec-t"><h2>آخر حضور</h2>' +
      '<button class="more" type="button" data-go="att" style="background:none;border:0;color:var(--acc-deep);font-size:11.5px;font-weight:700;cursor:pointer">كل الحضور</button></div>' +
      '<div class="card">' + (att.list.length ? att.list.slice(0, 3).map(attRow).join("") : P.empty("مفيش حضور مسجل", "أول ما المدرس يسجل حصة، هتلاقيها هنا")) + "</div></div>";

    /* آخر درجات */
    html += '<div class="p-sec"><div class="p-sec-t"><h2>آخر درجاتي</h2>' +
      '<button class="more" type="button" data-go="grades" style="background:none;border:0;color:var(--acc-deep);font-size:11.5px;font-weight:700;cursor:pointer">كل الدرجات</button></div>' +
      '<div class="card">' + (ex.length ? ex.slice(0, 3).map(examRow).join("") : P.empty("مفيش درجات لسه", "الدرجات بتتسجل من الإدارة أو من المدرس")) + "</div></div>";

    /* الاشتراك */
    html += '<div class="p-sec"><div class="p-sec-t"><h2>اشتراكي</h2><span>' + esc(P.monthLabel(fee.ym)) + "</span></div>" + feeCard(fee, true) + "</div>";
    return html;
  }

  function attRow(a) {
    var cls = a.status === "حاضر" ? "ok" : (a.status === "متأخر" ? "warn" : "bad");
    return '<div class="prow"><div class="dbox"><b>' + esc(P.fromISO(a.date) ? P.fromISO(a.date).getDate() : "") + "</b><small>" + esc(P.monthLabel(P.monthKey(a.date)).split(" ")[0]) + "</small></div>" +
      '<div class="prow-main"><div class="prow-t">' + esc(P.dayName(a.date)) + " " + esc(P.fmtDate(a.date)) + "</div>" +
      '<div class="prow-s">' + esc(a.group) + "</div></div>" +
      '<div class="prow-end"><span class="chip ' + cls + '">' + esc(a.status) + "</span></div></div>";
  }

  function examRow(e) {
    return '<div class="prow"><div class="prow-main"><div class="prow-t">' + esc(e.title) + "</div>" +
      '<div class="prow-s">' + esc(P.fmtDate(e.date)) + " · متوسط المجموعة " + '<span class="ltr">' + n(e.avg) + "/" + n(e.max) + "</span></div>" +
      P.bar(e.pct, e.pct >= 75 ? "ok" : (e.pct >= 50 ? "warn" : "bad")) +
      "</div>" +
      '<div class="prow-end"><b>' + '<span class="ltr">' + n(e.score) + " / " + n(e.max) + "</span></b>" +
      '<small>الترتيب ' + n(e.rank) + " من " + n(e.of) + "</small></div></div>";
  }

  function feeCard(fee, compact) {
    var html = '<div class="card">' +
      '<div class="card-h"><h3>اشتراك ' + esc(P.monthLabel(fee.ym)) + '</h3><span class="chip ' + fee.status.c + '">' + esc(fee.status.t) + "</span></div>" +
      '<div class="tiles" style="grid-template-columns:repeat(3,minmax(0,1fr))">' +
        '<div class="tile"><small>الاشتراك</small><b>' + n(fee.fee) + "</b><span>جنيه</span></div>" +
        '<div class="tile"><small>دفعت</small><b class="ok">' + n(fee.paid) + "</b><span>جنيه</span></div>" +
        '<div class="tile"><small>المتبقي</small><b class="' + (fee.due > 0 ? "bad" : "ok") + '">' + n(fee.due) + "</b><span>جنيه</span></div>" +
      "</div>" +
      '<div style="margin-top:10px">' + P.bar(fee.fee ? Math.round((fee.paid / fee.fee) * 100) : 0, fee.due > 0 ? (fee.paid > 0 ? "warn" : "bad") : "ok") + "</div>";
    if (!compact && fee.payments.length) {
      html += '<div style="margin-top:12px">' + fee.payments.map(function (m) {
        return '<div class="prow"><div class="prow-main"><div class="prow-t">' + esc(m.reason || m.kind) + "</div>" +
          '<div class="prow-s">' + esc(P.fmtDate(m.date)) + "</div></div>" +
          '<div class="prow-end"><b>' + n(m.amount) + "</b><small>جنيه</small></div></div>";
      }).join("") + "</div>";
    }
    if (!compact && !fee.payments.length) {
      html += '<div class="prow-s" style="margin-top:10px">مفيش دفعات متسجلة الشهر ده. الدفع عند الاستقبال.</div>';
    }
    return html + "</div>";
  }

  /* ---------- الشاشات ---------- */
  function viewLessons() {
    var list = P.nextSessions(st.group, 8);
    var html = '<div class="p-sec"><div class="p-sec-t"><h2>الحصص الجاية</h2><span>' + esc(st.group) + "</span></div>" +
      '<div class="card">' + (list.length ? list.map(function (s) {
        return '<div class="prow"><div class="dbox"><b>' + esc(P.fromISO(s.date) ? P.fromISO(s.date).getDate() : "") + "</b><small>" + esc(P.monthLabel(P.monthKey(s.date)).split(" ")[0]) + "</small></div>" +
          '<div class="prow-main"><div class="prow-t">' + esc(s.day) + " " + esc(P.fmtDate(s.date)) + " · " + '<span class="ltr">' + esc(s.from) + " - " + esc(s.to) + "</span></div>" +
          '<div class="prow-s">' + esc(s.room) + (tch ? " · " + esc(tch.name) : "") + "</div></div>" +
          '<div class="prow-end"><span class="chip">' + esc(P.when(s.date)) + "</span></div></div>";
      }).join("") : P.empty("مفيش حصص مجدولة", "الجدول بيتظبط من إدارة السنتر")) + "</div></div>";

    var week = P.weekOf(st.group);
    html += '<div class="p-sec"><div class="p-sec-t"><h2>جدولي الأسبوعي</h2><span>' + esc(st.subject || "") + "</span></div>" +
      '<div class="card">' + week.map(function (d) {
        if (!d.slots.length) {
          return '<div class="prow"><div class="prow-main"><div class="prow-t" style="color:var(--muted);font-weight:600">' + esc(d.day) + "</div></div>" +
            '<div class="prow-end"><small>مفيش حصة</small></div></div>';
        }
        return d.slots.map(function (s) {
          return '<div class="prow"><div class="dbox"><b style="font-size:12.5px">' + esc(s.from) + "</b><small>لـ " + esc(s.to) + "</small></div>" +
            '<div class="prow-main"><div class="prow-t">' + esc(d.day) + "</div>" +
            '<div class="prow-s">' + esc(s.room) + " · " + esc(s.group) + "</div></div></div>";
        }).join("");
      }).join("") + "</div></div>";
    return html;
  }

  function viewAtt() {
    var a = P.attOfStudent(st.name), s = a.stats;
    var html = '<div class="p-sec"><div class="p-sec-t"><h2>حضوري</h2><span>' + P.ar(s.total, "حصة مسجلة", "حصتين مسجلة", "حصص مسجلة", "حصة مسجلة") + "</span></div>" +
      '<div class="card"><div class="tiles">' +
        '<div class="tile"><small>النسبة</small><b class="' + (s.pct == null ? "" : (s.pct >= 85 ? "ok" : (s.pct >= 70 ? "warn" : "bad"))) + '">' + (s.pct == null ? "—" : s.pct + "%") + "</b><span>حاضر ومتأخر</span></div>" +
        '<div class="tile"><small>حاضر</small><b class="ok">' + n(s.present) + "</b><span>" + (P.num(s.present) === 1 ? "حصة" : "حصص") + "</span></div>" +
        '<div class="tile"><small>غايب</small><b class="' + (s.absent ? "bad" : "") + '">' + n(s.absent) + "</b><span>" + (P.num(s.absent) === 1 ? "حصة" : "حصص") + "</span></div>" +
      "</div>" +
      '<div style="margin-top:11px">' + P.bar(s.pct || 0, s.pct == null ? "" : (s.pct >= 85 ? "ok" : (s.pct >= 70 ? "warn" : "bad"))) + "</div>" +
      '<div class="prow-s" style="margin-top:8px">متأخر: ' + P.ar(s.late, "حصة واحدة", "حصتين", "حصص", "حصة") + "</div>" +
      "</div></div>";

    html += '<div class="p-sec"><div class="p-sec-t"><h2>السجل</h2><span>الأحدث الأول</span></div>' +
      '<div class="card">' + (a.list.length ? a.list.slice(0, 30).map(attRow).join("") : P.empty("لسه مفيش حضور", "أول ما المدرس يسجل حصة هتلاقيها هنا")) + "</div></div>";
    return html;
  }

  function viewGrades() {
    var ex = P.examsOfStudent(st.name);
    var avg = ex.length ? Math.round(ex.reduce(function (a, e) { return a + e.pct; }, 0) / ex.length) : null;
    var best = ex.length ? ex.slice().sort(function (a, b) { return b.pct - a.pct; })[0] : null;
    var html = '<div class="p-sec"><div class="p-sec-t"><h2>درجاتي</h2><span>' + P.ar(ex.length, "امتحان واحد", "امتحنين", "امتحانات", "امتحان") + "</span></div>" +
      '<div class="card"><div class="tiles">' +
        '<div class="tile"><small>متوسطي</small><b class="' + (avg == null ? "" : (avg >= 75 ? "ok" : (avg >= 50 ? "warn" : "bad"))) + '">' + (avg == null ? "—" : avg + "%") + "</b><span>في كل الامتحانات</span></div>" +
        '<div class="tile"><small>أحسن درجة</small><b>' + (best ? n(best.score) : "—") + "</b><span>" + (best ? "من " + n(best.max) : "لسه") + "</span></div>" +
        '<div class="tile"><small>امتحانات</small><b>' + n(ex.length) + "</b><span>" + esc(st.subject || "") + "</span></div>" +
      "</div></div></div>";
    html += '<div class="p-sec"><div class="p-sec-t"><h2>كل الامتحانات</h2><span>' + esc(st.group) + "</span></div>" +
      '<div class="card">' + (ex.length ? ex.map(examRow).join("") : P.empty("مفيش درجات لسه", "الدرجات بتتسجل من المدرس أو من الإدارة")) + "</div></div>";
    return html;
  }

  function viewFees() {
    var fee = P.fee(st);
    var html = '<div class="p-sec"><div class="p-sec-t"><h2>اشتراكي</h2><span>' + esc(P.monthLabel(fee.ym)) + "</span></div>" + feeCard(fee, false) + "</div>";

    var hist = fee.history.slice(0, 10);
    html += '<div class="p-sec"><div class="p-sec-t"><h2>سجل الدفعات</h2><span>آخر ' + P.ar(hist.length, "دفعة", "دفعتين", "دفعات", "دفعة") + "</span></div>" +
      '<div class="card">' + (hist.length ? hist.map(function (m) {
        return '<div class="prow"><div class="prow-main"><div class="prow-t">' + esc(m.reason || m.kind) + "</div>" +
          '<div class="prow-s">' + esc(P.fmtDate(m.date)) + " " + esc(P.monthLabel(P.monthKey(m.date))) + "</div></div>" +
          '<div class="prow-end"><b>' + n(m.amount) + "</b><small>جنيه</small></div></div>";
      }).join("") : P.empty("مفيش دفعات", "الدفع بيتم عند الاستقبال وبيتسجل هنا")) + "</div></div>";

    html += '<div class="p-sec"><div class="card" style="background:var(--acc-soft);border-color:transparent">' +
      '<div class="prow-t" style="font-size:13px">الاشتراك الشهري: <b>' + n(st.fee) + " جنيه</b> · الخطة: " + esc(st.plan || "شهري") + "</div>" +
      '<div class="prow-s" style="margin-top:4px">أي دفعة بتتسجل عند الاستقبال بتظهر هنا على طول.</div></div></div>';
    return html;
  }

  /* ---------- الأحداث ---------- */
  function boot() {
    var saved = getSession();
    P.boot("owner").then(function () {
      if (saved && loadPerson(saved)) { enter(); } else { showLogin(""); }
      P.onExternalChange(function () {
        if (!st) { return; }
        var again = P.findStudent(S.code);
        if (!again) { logout(); return; }
        loadPerson(S.code);
        enter();
      });
    }).catch(function () {
      showLogin("مش قادرين نقرا البيانات. حدّث الصفحة.");
    });
  }

  function init() {
    el("enterBtn").addEventListener("click", doLogin);
    el("code").addEventListener("keydown", function (e) { if (e.key === "Enter") { doLogin(); } });
    el("outBtn").addEventListener("click", logout);

    el("resetBtn").addEventListener("click", function () {
      P.reset();
      if (st && !P.findStudent(S.code)) { logout(); P.toast("رجعت البيانات التجريبية"); return; }
      if (st) { loadPerson(S.code); enter(); }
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
      var b = e.target.closest("[data-go]");
      if (!b) { return; }
      S.view = b.getAttribute("data-go");
      location.hash = "#" + S.view;
      render();
      window.scrollTo(0, 0);
    });

    window.addEventListener("hashchange", function () {
      var v = String(location.hash || "").replace("#", "");
      if (!/^(home|lessons|att|grades|fees)$/.test(v) || v === S.view) { return; }
      S.view = v;
      if (st) { render(); }
    });

    boot();
  }

  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", init); }
  else { init(); }
})();
