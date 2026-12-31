/* ============================================================
   مسار — نواة باب الطالب وباب المدرس
   بيقرا ويكتب على نفس مخزن لوحة الإدارة (نفس مفتاح localStorage)
   يعني: المدرس بيسجل من هنا → الموظف والمالك بيشوفوه هناك.
   ============================================================ */
(function () {
  "use strict";

  var A = window.APP;
  var P = { A: A, CFG: window.CENTER_CONFIG || {} };

  /* أدوات من نواة النظام — نفس اللي الداشبورد بيستخدمها */
  P.esc = A.esc; P.lat = A.lat; P.num = A.num; P.n = A.n; P.money = A.money; P.pct = A.pct;
  P.toISO = A.toISO; P.todayISO = A.todayISO; P.fromISO = A.fromISO; P.addDays = A.addDays;
  P.dayName = A.dayName; P.todayName = A.todayName; P.fmtDate = A.fmtDate;
  P.fmtDateFull = A.fmtDateFull; P.monthKey = A.monthKey; P.thisMonth = A.thisMonth;
  P.monthLabel = A.monthLabel; P.initials = A.initials; P.uid = A.uid; P.toast = A.toast;
  P.DAYS = A.DAYS;

  /* ---------- تشغيل المخزن ---------- */
  /* role: "owner" لباب الطالب (مفيش تفليتر) — "teacher" لباب المدرس (مفلوتر على مجموعاته) */
  P.boot = function (role, teacher) {
    A.S.demo = true;
    A.S.role = role || "owner";
    A.S.teacher = teacher || "";
    return A.loadAll().then(function () {
      if (role === "teacher") { A.scopeData(); }
      return A.S.rows;
    });
  };

  /* قراءة تانية من المخزن — بتجيب أي تعديل حصل في تاب تاني (الإدارة أو باب تاني) */
  P.reload = function () {
    return A.loadAll().then(function () {
      if (A.S.role === "teacher") { A.scopeData(); }
      return A.S.rows;
    });
  };

  P.reset = function () { A.demoReset(); };

  /* أي كتابة من تاب تاني بتوصل هنا */
  P.onExternalChange = function (cb) {
    window.addEventListener("storage", function (e) {
      if (!e || e.key !== A.LS_KEY) { return; }
      P.reload().then(function () { cb(); }).catch(function () { /* ignore */ });
    });
  };

  /* ---------- أدوات ---------- */
  P.digits = function (v) { return String(A.lat(v == null ? "" : v)).replace(/\D/g, ""); };

  function lastDigits(phone) {
    var d = P.digits(phone);
    return d.length >= 4 ? d.slice(-4) : d;
  }
  P.lastDigits = lastDigits;

  P.firstName = function (name) {
    return String(name || "").replace(/^أ\.\s*/, "").trim().split(/\s+/)[0] || "";
  };

  /* كود الطالب/المدرس = آخر ٤ أرقام من التليفون المسجل في السنتر (أو الرقم كامل) */
  function matchByPhone(list, code) {
    var d = P.digits(code);
    if (d.length < 3) { return null; }
    var hit = null;
    list.forEach(function (row) {
      if (hit) { return; }
      var ph = P.digits(row.phone);
      if (!ph) { return; }
      if (ph === d || (d.length >= 4 && ph.slice(-4) === d)) { hit = row; }
    });
    return hit;
  }

  P.findStudent = function (code) { return matchByPhone(A.all("students"), code); };
  P.findTeacher = function (code) {
    var hit = matchByPhone(A.all("teachers"), code);
    if (hit) { return hit; }
    /* كود الديمو اللي مكتوب في لوحة الإدارة (2002) بيفتح على أول مدرس — نفس السلوك في المكانين */
    var d = P.digits(code);
    if (d && d === P.digits(P.CFG.demoTeacherCode || "2002")) { return A.all("teachers")[0] || null; }
    return null;
  };

  /* ---------- استعلامات ---------- */
  P.groupsOf = function (teacherName) {
    return A.all("groups").filter(function (g) { return String(g.teacher) === String(teacherName); });
  };
  P.group = function (name) {
    var out = null;
    A.all("groups").forEach(function (g) { if (String(g.name) === String(name)) { out = g; } });
    return out;
  };
  P.studentsOfGroup = function (groupName) {
    return A.all("students").filter(function (s) { return String(s.group) === String(groupName); });
  };
  P.student = function (name) {
    var out = null;
    A.all("students").forEach(function (s) { if (String(s.name) === String(name)) { out = s; } });
    return out;
  };

  /* الحصص الجاية لمجموعة: من الجدول الأسبوعي، بداية من النهاردة */
  P.nextSessions = function (groupName, count) {
    count = count || 6;
    var slots = A.all("schedule").filter(function (s) { return String(s.group) === String(groupName); });
    if (!slots.length) { return []; }
    var now = new Date();
    var nowMin = now.getHours() * 60 + now.getMinutes();
    var out = [];
    for (var k = 0; k < 70 && out.length < count; k++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k);
      var iso = P.toISO(d);
      var dn = P.dayName(iso);
      slots.forEach(function (s) {
        if (String(s.day) !== dn) { return; }
        if (k === 0) {
          var parts = String(s.to || "").split(":");
          var endMin = Number(parts[0]) * 60 + Number(parts[1] || 0);
          if (nowMin > endMin) { return; }
        }
        out.push({ date: iso, day: s.day, from: s.from, to: s.to, room: s.room, group: s.group });
      });
    }
    out.sort(function (a, b) {
      if (a.date !== b.date) { return a.date < b.date ? -1 : 1; }
      return String(a.from) < String(b.from) ? -1 : 1;
    });
    return out.slice(0, count);
  };

  /* جدول الأسبوع كامل (٧ أيام) لمجموعة */
  P.weekOf = function (groupName) {
    var slots = A.all("schedule").filter(function (s) { return String(s.group) === String(groupName); });
    return P.DAYS.map(function (day) {
      return {
        day: day,
        slots: slots.filter(function (s) { return String(s.day) === day; })
          .sort(function (a, b) { return String(a.from) < String(b.from) ? -1 : 1; })
      };
    });
  };

  /* حضور طالب: إحصائيات + سجل */
  P.attOfStudent = function (name) {
    var list = A.all("attendance").filter(function (a) { return String(a.student) === String(name); });
    list.sort(function (a, b) { return String(a.date) < String(b.date) ? 1 : -1; });
    var st = { present: 0, late: 0, absent: 0, total: list.length };
    list.forEach(function (a) {
      if (a.status === "حاضر") { st.present++; }
      else if (a.status === "متأخر") { st.late++; }
      else if (a.status === "غايب") { st.absent++; }
    });
    st.pct = st.total ? Math.round(((st.present + st.late) / st.total) * 100) : null;
    return { list: list, stats: st };
  };

  /* حضور مجموعة في تاريخ معيّن */
  P.attOfSession = function (groupName, date) {
    var out = {};
    A.all("attendance").forEach(function (a) {
      if (String(a.date) === String(date) && String(a.group) === String(groupName)) { out[a.student] = a.status; }
    });
    return out;
  };

  /* درجات طالب + ترتيبه في كل امتحان */
  P.examsOfStudent = function (name) {
    var all = A.all("exams");
    var mine = all.filter(function (e) { return String(e.student) === String(name); });
    mine.sort(function (a, b) { return String(a.date) < String(b.date) ? 1 : -1; });
    return mine.map(function (e) {
      var same = all.filter(function (x) {
        return String(x.title) === String(e.title) && String(x.date) === String(e.date) && String(x.group) === String(e.group);
      });
      var higher = same.filter(function (x) { return P.num(x.score) > P.num(e.score); }).length;
      var sum = same.reduce(function (a, x) { return a + P.num(x.score); }, 0);
      return {
        title: e.title, date: e.date, group: e.group,
        score: P.num(e.score), max: P.num(e.max) || 1,
        pct: Math.round((P.num(e.score) / (P.num(e.max) || 1)) * 100),
        rank: higher + 1, of: same.length,
        avg: same.length ? Math.round((sum / same.length) * 10) / 10 : 0
      };
    });
  };

  /* امتحانات مجموعة (مجموعة واحدة لكل امتحان) */
  P.examsOfGroup = function (groupName) {
    var seen = {}, out = [];
    A.all("exams").forEach(function (e) {
      if (String(e.group) !== String(groupName)) { return; }
      var k = e.title + "|" + e.date;
      if (seen[k]) { return; }
      seen[k] = true;
      out.push({ title: e.title, date: e.date, group: e.group, max: P.num(e.max) });
    });
    out.sort(function (a, b) { return String(a.date) < String(b.date) ? 1 : -1; });
    return out;
  };

  /* اشتراك الطالب في شهر */
  P.fee = function (st, ym) {
    ym = ym || P.thisMonth();
    var paid = 0, payments = [], history = [];
    A.all("money").forEach(function (m) {
      if (String(m.dir) !== "داخل" || String(m.student) !== String(st.name)) { return; }
      history.push(m);
      if (P.monthKey(m.date) === ym) { paid += P.num(m.amount); payments.push(m); }
    });
    history.sort(function (a, b) { return String(a.date) < String(b.date) ? 1 : -1; });
    var fee = P.num(st.fee);
    var due = fee - paid;
    if (due < 0) { due = 0; }
    var status = fee <= 0 ? { t: "بدون اشتراك", c: "line" }
      : (paid >= fee ? { t: "مدفوع", c: "ok" } : (paid > 0 ? { t: "دفع جزئي", c: "warn" } : { t: "متأخر", c: "bad" }));
    return { ym: ym, fee: fee, paid: paid, due: due, status: status, payments: payments, history: history };
  };

  /* عدد + كلمة بصيغة عربية صح: واحد / اتنين / ٣-١٠ / أكتر */
  P.ar = function (v, one, two, few, many) {
    var k = P.num(v) % 100;
    if (k === 1) { return one; }
    if (k === 2) { return two; }
    if (k >= 3 && k <= 10) { return P.n(v) + " " + few; }
    return P.n(v) + " " + many;
  };

  /* بعد كام يوم — نص عربي بسيط */
  P.when = function (iso) {
    var t = P.fromISO(P.todayISO()), d = P.fromISO(iso);
    if (!d) { return ""; }
    var diff = Math.round((d.getTime() - t.getTime()) / 86400000);
    if (diff === 0) { return "النهاردة"; }
    if (diff === 1) { return "بكرة"; }
    if (diff === -1) { return "امبارح"; }
    if (diff === 2) { return "بعد يومين"; }
    if (diff === -2) { return "من يومين"; }
    if (diff > 2) { return diff <= 10 ? ("بعد " + P.n(diff) + " أيام") : ("بعد " + P.n(diff) + " يوم"); }
    return (-diff) <= 10 ? ("من " + P.n(-diff) + " أيام") : ("من " + P.n(-diff) + " يوم");
  };

  /* ---------- كتابة (بترجع Promise) ---------- */
  P.saveAttendance = function (groupName, date, draft) {
    var sts = P.studentsOfGroup(groupName);
    var full = A.all("attendance");
    var existing = {};
    full.forEach(function (a) {
      if (String(a.date) === String(date) && String(a.group) === String(groupName)) { existing[a.student] = a; }
    });
    var ops = [];
    sts.forEach(function (s) {
      var status = draft[s.name];
      if (!status) { return; }
      var row = existing[s.name] || { id: P.uid() };
      row.date = date; row.group = groupName; row.student = s.name; row.status = status; row.by = "مدرس";
      ops.push(A.upsert("attendance", row));
    });
    return Promise.all(ops).then(function () { return ops.length; });
  };

  P.saveScores = function (groupName, title, date, max, scores) {
    var full = A.all("exams");
    var existing = {};
    full.forEach(function (e) {
      if (String(e.group) === String(groupName) && String(e.title) === String(title) && String(e.date) === String(date)) {
        existing[e.student] = e;
      }
    });
    var ops = [];
    Object.keys(scores).forEach(function (name) {
      var v = scores[name];
      if (v === "" || v == null) { return; }
      var score = P.num(v);
      if (score > max) { score = max; }
      if (score < 0) { score = 0; }
      var row = existing[name] || { id: P.uid() };
      row.title = title; row.date = date; row.group = groupName;
      row.student = name; row.score = score; row.max = max;
      ops.push(A.upsert("exams", row));
    });
    return Promise.all(ops).then(function () { return ops.length; });
  };

  /* ---------- رسم ---------- */
  P.bar = function (pctv, cls) {
    var v = Math.max(0, Math.min(100, Number(pctv) || 0));
    return '<div class="bar"><i class="' + (cls || "") + '" style="width:' + v + '%"></i></div>';
  };
  P.empty = function (title, sub) {
    return '<div class="empty"><b>' + P.esc(title) + "</b><small>" + P.esc(sub || "") + "</small></div>";
  };
  P.money0 = function (v) { return P.n(v) + " " + (P.CFG.currency || "ج.م"); };

  window.PORTAL = P;
})();
