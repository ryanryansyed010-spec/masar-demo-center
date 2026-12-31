/* ============================================================
   مسار — الشاشات (١): الرئيسية، الطلاب، المدرسون، المجموعات، الحضور
   ============================================================ */
(function () {
  "use strict";
  var A = window.APP, S = A.S, $ = A.$, $$ = A.$$, esc = A.esc, n = A.n, money = A.money;

  /* ---------- أيقونات ---------- */
  var ICONS = {
    students: "M12 3 2 8l10 5 10-5zM5 11v5c0 2 3.5 4 7 4s7-2 7-4v-5l-7 3.5z",
    check: "M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z",
    money: "M3 6h18v12H3zM3 10h18M7 15h3",
    alert: "M12 2 1 21h22L12 2zm0 6 1 7h-2zm0 9a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z",
    cal: "M4 5h16v16H4zM4 9h16M8 3v4M16 3v4",
    users: "M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm0 10c4 0 7 2 7 4.5V21H5v-3.5C5 15 8 13 12 13z",
    chart: "M4 20V10h4v10zM10 20V4h4v16zM16 20v-7h4v7z",
    clock: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 5v5l4 2-.8 1.7L11 13V7z",
    room: "M4 3h16v18H4zM9 12h.01M15 12h.01"
  };
  function ico(name, cls) {
    return '<span class="kpi-ico ' + (cls || "") + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICONS[name] + '"/></svg></span>';
  }
  function kpi(iconName, tint, label, value, sub) {
    return '<div class="kpi">' + ico(iconName, tint) + '<div class="kpi-t"><span>' + esc(label) + "</span><b>" + value + "</b>" +
      (sub ? "<small>" + sub + "</small>" : "") + "</div></div>";
  }
  function barHtml(p, cls) {
    return '<span class="bar"><i class="' + (cls || "") + '" style="width:' + Math.max(0, Math.min(100, p)) + '%"></i></span>';
  }
  function emptyBox(title, sub) {
    return '<div class="empty"><b>' + esc(title) + "</b>" + (sub ? esc(sub) : "") + "</div>";
  }

  /* ============================================================
     الرئيسية
     ============================================================ */
  function renderHome() {
    var ym = A.thisMonth();
    var sts = A.rows("students"), gs = A.rows("groups"), sess = A.todaySessions();
    var late = A.lateStudents(ym);
    var lateTotal = late.reduce(function (a, x) { return a + x.due; }, 0);
    var todayAtt = A.attOf(A.todayISO());
    var marked = todayAtt.length;
    var present = todayAtt.filter(function (a) { return a.status === "حاضر" || a.status === "متأخر"; }).length;

    var isTeacher = S.role === "teacher";
    var myAtt = sts.map(function (x) { return A.attPct(x.name); }).filter(function (v) { return v !== null; });
    var myAvg = myAtt.length ? Math.round(myAtt.reduce(function (a, b) { return a + b; }, 0) / myAtt.length) : 0;
    var html = '<div class="kpis">' +
      kpi("students", "accent", isTeacher ? "طلابي" : "طلاب مسجلين", n(sts.length),
        isTeacher ? (gs.length + " مجموعة") : (gs.length + " مجموعة · " + A.rows("teachers").length + " مدرس")) +
      kpi("cal", "blue", "حصص النهاردة", n(sess.length), A.todayName() + " " + A.fmtDate(A.todayISO())) +
      kpi("check", marked ? "ok" : "bad", "حضور النهاردة", marked ? (A.pct(present, marked) + "%") : "—",
        marked ? (present + " من " + marked + " طالب") : "لسه ماتسجلش") +
      (A.can("money")
        ? kpi("alert", late.length ? "bad" : "ok", "متأخرات الشهر", money(lateTotal), late.length + " طالب متأخر")
        : kpi("chart", "ok", "متوسط حضور طلابي", myAvg + "%", "آخر 4 أسابيع")) +
      "</div>";

    /* حصص النهاردة + الإشعارات */
    var sessionsHtml = sess.length ? sess.map(function (s) {
      var marked2 = A.attOf(A.todayISO(), s.group).length;
      var sub = [s.teacher, s.room].filter(function (x) { return x; }).join(" · ");
      return '<div class="row" data-act="groupAtt" data-group="' + esc(s.group) + '">' +
        '<div class="row-main"><div class="row-t">' + esc(s.group) + '</div>' +
        '<div class="row-s">' + esc(sub) + '</div></div>' +
        '<div class="row-end"><span class="chip">' + A.ltr(s.from + " — " + s.to) + '</span>' +
        '<span class="chip ' + (marked2 ? "ok" : "warn") + '">' + (marked2 ? "اتسجل " + n(marked2) : "لسه") + "</span></div></div>";
    }).join("") : emptyBox("مفيش حصص النهاردة", "الجدول فاضي لـ" + A.todayName());

    var notes = A.notifications();
    var notesHtml = notes.length ? notes.map(function (x) {
      return '<div class="row" data-act="nav" data-tab="' + esc(x.tab) + '">' +
        '<div class="row-main"><div class="row-t">' + esc(x.t) + '</div><div class="row-s">' + esc(x.s) + "</div></div>" +
        '<span class="chip ' + (x.k === "bad" ? "bad" : (x.k === "ok" ? "ok" : "warn")) + '">' +
        (x.k === "bad" ? "لازم متابعة" : (x.k === "ok" ? "تمام" : "تنبيه")) + "</span></div>";
    }).join("") : emptyBox("كله تمام", "مفيش حاجة محتاجة متابعة النهاردة");

    html += '<div class="grid-2">' +
      '<div class="card"><div class="card-h"><h2>حصص النهاردة</h2><span class="hint">' + esc(A.todayName()) + " " + A.fmtDate(A.todayISO()) + '</span></div>' +
      '<div class="card-b flush">' + sessionsHtml + "</div></div>" +
      '<div class="card"><div class="card-h"><h2>إشعارات ومتابعة</h2><span class="hint">' + n(notes.length) + ' تنبيه</span></div>' +
      '<div class="card-b flush">' + notesHtml + "</div></div>" +
      "</div>";

    /* الرسوم البيانية */
    var d7 = A.last7();
    var maxDay = Math.max.apply(null, d7.map(function (x) { return x.total; }).concat([1]));
    var chart7 = '<div class="chart7">' + d7.map(function (x) {
      var hp = Math.round((x.present / maxDay) * 100), ha = Math.round(((x.absent + x.late) / maxDay) * 100);
      return '<div class="col"><span class="val">' + (x.total ? n(x.total) : "—") + '</span>' +
        '<div class="track"><i class="a" style="height:' + ha + '%"></i><i class="p" style="height:' + hp + '%"></i></div>' +
        '<span class="lbl">' + esc(x.day.replace("ال", "")) + "</span></div>";
    }).join("") + "</div>";

    var m6 = A.last6();
    var maxM = Math.max.apply(null, m6.map(function (x) { return Math.max(x.in, x.out); }).concat([1]));
    var chart6 = '<div class="chart6">' + m6.map(function (x) {
      return '<div class="col"><div class="bars">' +
        '<i class="in" style="height:' + Math.round((x.in / maxM) * 100) + '%" title="' + esc(money(x.in)) + '"></i>' +
        (A.can("profit") ? '<i class="out" style="height:' + Math.round((x.out / maxM) * 100) + '%" title="' + esc(money(x.out)) + '"></i>' : "") +
        '</div><span class="lbl">' + esc(x.label) + "</span></div>";
    }).join("") + "</div>";

    html += '<div class="grid-2">' +
      '<div class="card"><div class="card-h"><h2>حضور آخر 7 أيام</h2>' +
      '<div class="legend"><span><i style="background:var(--ok)"></i>حاضر</span><span><i style="background:#e3b7b2"></i>غايب أو متأخر</span></div></div>' +
      '<div class="card-b">' + chart7 + "</div></div>";
    if (A.can("profit")) {
      html += '<div class="card"><div class="card-h"><h2>إيراد آخر 6 شهور</h2>' +
        '<div class="legend"><span><i style="background:var(--accent)"></i>داخل</span><span><i style="background:#d8cdbc"></i>مصروف</span></div></div>' +
        '<div class="card-b">' + chart6 + "</div></div>";
    } else if (A.role === "staff") {
      html += '<div class="card"><div class="card-h"><h2>تحصيل آخر 6 شهور</h2><span class="hint">المصروفات والأرباح للمالك بس</span></div>' +
        '<div class="card-b">' + chart6 + "</div></div>";
    } else {
      var week = A.rows("schedule").slice().sort(function (a, b) {
        var da = A.DAYS.indexOf(a.day), db = A.DAYS.indexOf(b.day);
        if (da !== db) { return da - db; }
        return String(a.from) < String(b.from) ? -1 : 1;
      });
      html += '<div class="card"><div class="card-h"><h2>حصصي في الأسبوع</h2><span class="hint">' + n(week.length) + ' حصة</span></div>' +
        '<div class="card-b flush">' + (week.length ? week.slice(0, 8).map(function (w) {
          return '<div class="row" style="cursor:default"><div class="row-main"><div class="row-t">' + esc(w.group) +
            '</div><div class="row-s">' + esc(w.day) + " · " + esc(w.room) + "</div></div>" +
            '<span class="chip">' + A.ltr(w.from + " — " + w.to) + "</span></div>";
        }).join("") : emptyBox("مفيش حصص", "")) + "</div></div>";
    }
    html += "</div>";

    /* متأخرين في الدفع — للمالك والموظف بس */
    if (late.length && A.can("money")) {
      html += '<div class="card"><div class="card-h"><h2>طلاب متأخرين في الدفع</h2>' +
        '<span class="hint">' + n(late.length) + " طالب · " + esc(money(lateTotal)) + '</span>' +
        '<button class="link-btn" type="button" data-act="nav" data-tab="students">كل الطلاب ←</button></div>' +
        '<div class="card-b flush"><div class="tbl-wrap"><table class="tbl"><thead><tr>' +
        "<th>الطالب</th><th>المجموعة</th><th>الاشتراك</th><th>المدفوع</th><th>المتبقي</th><th></th></tr></thead><tbody>" +
        late.slice(0, 8).map(function (x) {
          return '<tr><td data-l="الطالب"><div class="tname"><span class="av">' + esc(A.initials(x.s.name)) + "</span><div><b>" +
            esc(x.s.name) + "</b><small>" + esc(x.s.guardian) + "</small></div></div></td>" +
            '<td data-l="المجموعة">' + esc(x.s.group) + "</td>" +
            '<td data-l="الاشتراك">' + esc(money(x.s.fee)) + "</td>" +
            '<td data-l="المدفوع">' + esc(money(A.paidOf(x.s.name))) + "</td>" +
            '<td data-l="المتبقي" class="num"><span class="chip bad">' + esc(money(x.due)) + "</span></td>" +
            '<td class="acts"><button class="btn btn-ghost btn-sm" type="button" data-act="pay" data-name="' + esc(x.s.name) + '">تسجيل دفعة</button></td></tr>';
        }).join("") + "</tbody></table></div></div></div>";
    }
    $("#homeBody").innerHTML = html;
  }

  /* ============================================================
     الطلاب
     ============================================================ */
  function studentsFiltered() {
    var q = A.lat(S.studentsQ || "").trim().toLowerCase();
    var f = S.studentsF;
    var ym = A.thisMonth();
    return A.rows("students").filter(function (s) {
      if (q && (s.name + " " + s.guardian + " " + s.group + " " + s.phone).toLowerCase().indexOf(q) === -1) { return false; }
      if (f === "all") { return true; }
      var st = A.statusOf(s, ym);
      if (f === "late") { return st.t === "متأخر"; }
      if (f === "part") { return st.t === "جزئي"; }
      if (f === "paid") { return st.t === "مدفوع"; }
      return true;
    });
  }
  function renderStudents() {
    var ym = A.thisMonth();
    var all = A.rows("students");
    var paidCount = all.filter(function (s) { return A.statusOf(s, ym).t === "مدفوع"; }).length;
    var late = A.lateStudents(ym);
    var atts = all.map(function (s) { return A.attPct(s.name); }).filter(function (x) { return x !== null; });
    var avgAtt = atts.length ? Math.round(atts.reduce(function (a, b) { return a + b; }, 0) / atts.length) : 0;

    var isT = S.role === "teacher";
    var html = '<div class="kpis">' +
      kpi("students", "accent", isT ? "طلابي" : "إجمالي الطلاب", n(all.length), A.rows("groups").length + " مجموعة") +
      (isT
        ? kpi("chart", "blue", "متوسط الحضور", avgAtt + "%", "آخر 4 أسابيع") +
          kpi("check", "ok", "حضور مسجل", n(A.rows("attendance").length), "حصة مسجلة") +
          kpi("cal", "violet", "حصص الأسبوع", n(A.rows("schedule").length), "على الجدول")
        : kpi("check", "ok", "مدفوعين الشهر ده", n(paidCount), "من " + n(all.length) + " طالب") +
          kpi("alert", late.length ? "bad" : "ok", "متأخرين", n(late.length), money(late.reduce(function (a, x) { return a + x.due; }, 0)) + " متبقي") +
          kpi("chart", "blue", "متوسط الحضور", avgAtt + "%", "آخر 4 أسابيع")) +
      "</div>";

    html += '<div class="toolbar"><input class="search" id="stSearch" type="search" placeholder="دوّر بالاسم أو ولي الأمر أو المجموعة أو الرقم…" value="' + esc(S.studentsQ) + '">' +
      '<div class="filters" id="stFilters">' +
      (isT ? [["all", "الكل"]] : [["all", "الكل"], ["late", "متأخر"], ["part", "جزئي"], ["paid", "مدفوع"]]).map(function (x) {
        return '<button type="button" data-f="' + x[0] + '" class="' + (S.studentsF === x[0] ? "on" : "") + '">' + x[1] + "</button>";
      }).join("") + "</div>" +
      (A.can("write", "students") ? '<button class="btn btn-primary" type="button" data-act="addStudent">+ طالب جديد</button>' : "") +
      "</div>";

    var list = studentsFiltered();
    html += '<div class="card"><div class="card-h"><h2>قايمة الطلاب</h2><span class="hint">' + n(list.length) + " طالب</span></div>" +
      '<div class="card-b flush">';
    if (!list.length) {
      html += emptyBox("مفيش نتايج", "جرّب تدوّر باسم تاني أو تغيّر الفلتر");
    } else {
      html += '<div class="tbl-wrap"><table class="tbl"><thead><tr>' +
        "<th>الطالب</th><th>الصف / المادة</th><th>المجموعة</th>" + (isT ? "" : "<th>الاشتراك</th><th>حالة الدفع</th>") + "<th>الحضور</th><th></th>" +
        "</tr></thead><tbody>" + list.slice(0, 80).map(function (s) {
          var st = A.statusOf(s, ym), at = A.attPct(s.name);
          return '<tr><td data-l="الطالب"><div class="tname"><span class="av">' + esc(A.initials(s.name)) + "</span><div><b>" +
            esc(s.name) + "</b><small>" + esc(s.guardian) + (isT ? "" : " · " + A.ltr(s.phone)) + "</small></div></div></td>" +
            '<td data-l="الصف">' + esc(s.grade) + "<br><small class=\"muted\">" + esc(s.subject) + "</small></td>" +
            '<td data-l="المجموعة">' + esc(s.group) + "</td>" +
            (isT ? "" :
              '<td data-l="الاشتراك">' + esc(s.plan) + " · " + esc(money(s.fee)) + "</td>" +
              '<td data-l="الدفع"><span class="chip ' + st.c + '">' + esc(st.t) + "</span>" +
              (st.t !== "مدفوع" ? ' <small class="muted">' + esc(money(A.dueOf(s, ym))) + "</small>" : "") + "</td>") +
            '<td data-l="الحضور">' + (at === null ? '<span class="muted">—</span>' : barHtml(at, at >= 80 ? "ok" : (at >= 60 ? "warn" : "bad")) + ' <small>' + at + "%</small>") + "</td>" +
            '<td class="acts"><button class="btn btn-ghost btn-sm" type="button" data-act="student" data-name="' + esc(s.name) + '">تفاصيل</button></td></tr>';
        }).join("") + "</tbody></table></div>";
      if (list.length > 80) { html += '<div class="card-f"><span class="hint">بيتعرض أول 80 طالب من ' + n(list.length) + " — استخدم البحث للوصول لباقي الطلاب.</span></div>"; }
    }
    html += "</div></div>";
    $("#studentsBody").innerHTML = html;
  }

  function studentSheet(name) {
    var ym = A.thisMonth();
    var s = null;
    A.rows("students").forEach(function (x) { if (x.name === name) { s = x; } });
    if (!s) { return; }
    var st = A.statusOf(s, ym);
    var pays = A.all("money").filter(function (m) { return m.student === name && String(m.dir) === "داخل"; })
      .sort(function (a, b) { return String(b.date) < String(a.date) ? -1 : 1; }).slice(0, 6);
    var att = A.rows("attendance").filter(function (a) { return a.student === name; })
      .sort(function (a, b) { return String(b.date) < String(a.date) ? -1 : 1; }).slice(0, 5);
    var ex = A.rows("exams").filter(function (e) { return e.student === name; }).slice(-4);
    var at = A.attPct(name);

    var html = '<div class="sheet-h"><h3>' + esc(s.name) + '</h3><button class="x" type="button" data-act="closeSheet" aria-label="قفل">&times;</button></div>' +
      '<div class="kpis" style="grid-template-columns:1fr 1fr;margin-bottom:12px">' +
      (A.can("money") ? '<div class="kpi"><div class="kpi-t"><span>حالة الدفع</span><b style="font-size:16px"><span class="chip ' + st.c + '">' + esc(st.t) + "</span></b><small>" +
        esc(money(A.paidOf(name, ym))) + " من " + esc(money(s.fee)) + "</small></div></div>" : "") +
      '<div class="kpi"><div class="kpi-t"><span>الحضور</span><b style="font-size:16px">' + (at === null ? "—" : at + "%") + "</b><small>آخر 4 أسابيع</small></div></div>" +
      "</div>" +
      '<div class="card" style="box-shadow:none;margin-bottom:10px"><div class="card-b">' +
      '<div class="row" style="padding:4px 0;cursor:default"><div class="row-main"><div class="row-s">ولي الأمر</div><div class="row-t">' + esc(s.guardian) + "</div></div></div>" +
      '<div class="row" style="padding:4px 0;cursor:default"><div class="row-main"><div class="row-s">الرقم</div><div class="row-t">' + A.ltr(s.phone) + "</div></div></div>" +
      '<div class="row" style="padding:4px 0;cursor:default"><div class="row-main"><div class="row-s">الصف والمادة</div><div class="row-t">' + esc(s.grade) + " · " + esc(s.subject) + "</div></div></div>" +
      '<div class="row" style="padding:4px 0;cursor:default"><div class="row-main"><div class="row-s">المجموعة</div><div class="row-t">' + esc(s.group) + "</div></div></div>" +
      '<div class="row" style="padding:4px 0;border-bottom:0;cursor:default"><div class="row-main"><div class="row-s">الاشتراك</div><div class="row-t">' + esc(s.plan) + " · " + esc(money(s.fee)) + "</div></div></div>" +
      "</div></div>";

    if (A.can("money")) {
      html += '<h3 style="font-size:12.5px;font-weight:800;margin:4px 0 6px">آخر الدفعات</h3>';
      html += pays.length ? '<div class="card" style="box-shadow:none;margin-bottom:10px"><div class="card-b flush">' + pays.map(function (p) {
        return '<div class="row" style="cursor:default"><div class="row-main"><div class="row-t">' + esc(p.reason) + '</div><div class="row-s">' + esc(A.fmtDate(p.date)) + "</div></div>" +
          '<span class="chip ok">' + esc(money(p.amount)) + "</span></div>";
      }).join("") + "</div></div>" : emptyBox("مفيش دفعات", "لسه ماتسجلش أي دفعة للطالب ده");
    }

    html += '<h3 style="font-size:12.5px;font-weight:800;margin:4px 0 6px">آخر الحضور</h3>';
    html += att.length ? '<div class="card" style="box-shadow:none;margin-bottom:10px"><div class="card-b flush">' + att.map(function (a) {
      var c = a.status === "حاضر" ? "ok" : (a.status === "متأخر" ? "warn" : "bad");
      return '<div class="row" style="cursor:default"><div class="row-main"><div class="row-t">' + esc(A.fmtDate(a.date)) + " · " + esc(a.group) + "</div></div>" +
        '<span class="chip ' + c + '">' + esc(a.status) + "</span></div>";
    }).join("") + "</div></div>" : emptyBox("مفيش حضور مسجل", "");

    if (ex.length) {
      html += '<h3 style="font-size:12.5px;font-weight:800;margin:4px 0 6px">الامتحانات</h3><div class="card" style="box-shadow:none;margin-bottom:10px"><div class="card-b flush">' +
        ex.map(function (e) {
          return '<div class="row" style="cursor:default"><div class="row-main"><div class="row-t">' + esc(e.title) + '</div><div class="row-s">' + esc(A.fmtDate(e.date)) + "</div></div>" +
            '<span class="chip">' + esc(n(e.score)) + " / " + esc(n(e.max)) + "</span></div>";
        }).join("") + "</div></div>";
    }

    html += '<div class="sheet-actions">' +
      (A.can("write", "money") ? '<button class="btn btn-primary" type="button" data-act="pay" data-name="' + esc(name) + '">تسجيل دفعة</button>' : "") +
      (A.can("write", "students") ? '<button class="btn btn-ghost" type="button" data-act="editStudent" data-name="' + esc(name) + '">تعديل البيانات</button>' : "") +
      "</div>";
    A.openSheet(html);
  }

  function studentForm(name) {
    var s = null;
    A.rows("students").forEach(function (x) { if (x.name === name) { s = x; } });
    var isNew = !s;
    s = s || { name: "", guardian: "", phone: "", grade: A.GRADES[3], subject: A.SUBJECTS[0], group: "", plan: "شهري", fee: 550, joined: A.todayISO(), note: "" };
    var gnames = A.rows("groups").map(function (g) { return g.name; });
    var html = '<div class="sheet-h"><h3>' + (isNew ? "طالب جديد" : "تعديل بيانات الطالب") + '</h3><button class="x" type="button" data-act="closeSheet" aria-label="قفل">&times;</button></div>' +
      A.field("اسم الطالب", A.inp("fName", s.name)) +
      A.field("ولي الأمر", A.inp("fGuardian", s.guardian)) +
      '<div class="field-row">' + A.field("رقم الموبايل", A.inp("fPhone", s.phone, "tel")) + A.field("الاشتراك", A.sel("fPlan", A.PLANS, s.plan)) + "</div>" +
      '<div class="field-row">' + A.field("الصف", A.sel("fGrade", A.GRADES, s.grade)) + A.field("المادة", A.sel("fSubject", A.SUBJECTS, s.subject)) + "</div>" +
      A.field("المجموعة", A.sel("fGroup", [""].concat(gnames), s.group)) +
      '<div class="field-row">' + A.field("قيمة الاشتراك", A.inp("fFee", s.fee, "number", 'min="0" step="50"')) +
      A.field("تاريخ التسجيل", A.inp("fJoined", s.joined, "date")) + "</div>" +
      '<div class="sheet-actions"><button class="btn btn-ghost" type="button" data-act="closeSheet">إلغاء</button>' +
      '<button class="btn btn-primary" type="button" data-act="saveStudent" data-name="' + esc(name || "") + '">حفظ</button></div>';
    if (!isNew && A.can("write", "students")) {
      html += '<div class="danger-line"><span class="hint">مسح الطالب مش بيرجع.</span>' +
        '<button type="button" data-act="delStudent" data-name="' + esc(name) + '">مسح الطالب</button></div>';
    }
    A.openSheet(html);
  }

  /* ============================================================
     المدرسون
     ============================================================ */
  function renderTeachers() {
    var ts = A.rows("teachers");
    var dues = ts.reduce(function (a, t) { return a + A.num(t.dues); }, 0);
    var html = '<div class="kpis">' +
      kpi("users", "violet", "المدرسون", n(ts.length), "مواد مختلفة") +
      kpi("students", "accent", "مجموعات", n(A.rows("groups").length), "على كل المدرسين") +
      kpi("money", "bad", "مستحقات الشهر", money(dues), "مرتبات مستحقة") +
      kpi("cal", "blue", "حصص الأسبوع", n(A.rows("schedule").length), "على الجدول") +
      "</div>";
    html += '<div class="card"><div class="card-h"><h2>المدرسون ومجموعاتهم</h2><span class="hint">' + n(ts.length) + " مدرس</span>" +
      (A.can("write", "teachers") ? '<button class="btn btn-primary btn-sm" type="button" data-act="addTeacher">+ مدرس</button>' : "") + "</div>" +
      '<div class="card-b flush"><div class="tbl-wrap"><table class="tbl"><thead><tr>' +
      "<th>المدرس</th><th>المادة</th><th>المجموعات</th><th>المواعيد</th><th>الطلاب</th><th>المستحقات</th><th></th></tr></thead><tbody>" +
      ts.map(function (t) {
        var gs = A.rows("groups").filter(function (g) { return g.teacher === t.name; });
        var stCount = gs.reduce(function (a, g) { return a + A.studentsOf(g.name).length; }, 0);
        return '<tr><td data-l="المدرس"><div class="tname"><span class="av">' + esc(A.initials(t.name)) + "</span><div><b>" +
          esc(t.name) + "</b><small>" + A.ltr(t.phone) + "</small></div></div></td>" +
          '<td data-l="المادة"><span class="chip violet">' + esc(t.subject) + "</span></td>" +
          '<td data-l="المجموعات">' + (gs.length ? n(gs.length) + " مجموعة" : '<span class="muted">—</span>') + "</td>" +
          '<td data-l="المواعيد">' + (gs.length ? esc(gs.map(function (g) { return g.days.join(" و "); }).join(" · ")) + " · " + A.ltr(gs.map(function (g) { return g.from; }).join(" · ")) : "—") + "</td>" +
          '<td data-l="الطلاب">' + n(stCount) + "</td>" +
          '<td data-l="المستحقات" class="num">' + esc(money(t.dues)) + "</td>" +
          '<td class="acts"><button class="btn btn-ghost btn-sm" type="button" data-act="teacher" data-name="' + esc(t.name) + '">تفاصيل</button></td></tr>';
      }).join("") + "</tbody></table></div></div></div>";
    $("#teachersBody").innerHTML = html;
  }

  function teacherSheet(name) {
    var t = null;
    A.rows("teachers").forEach(function (x) { if (x.name === name) { t = x; } });
    if (!t) { return; }
    var gs = A.rows("groups").filter(function (g) { return g.teacher === name; });
    var html = '<div class="sheet-h"><h3>' + esc(t.name) + '</h3><button class="x" type="button" data-act="closeSheet" aria-label="قفل">&times;</button></div>' +
      '<div class="card" style="box-shadow:none;margin-bottom:10px"><div class="card-b">' +
      '<div class="row" style="padding:4px 0;cursor:default"><div class="row-main"><div class="row-s">المادة</div><div class="row-t">' + esc(t.subject) + "</div></div></div>" +
      '<div class="row" style="padding:4px 0;cursor:default"><div class="row-main"><div class="row-s">الرقم</div><div class="row-t">' + A.ltr(t.phone) + "</div></div></div>" +
      '<div class="row" style="padding:4px 0;border-bottom:0;cursor:default"><div class="row-main"><div class="row-s">مستحقات الشهر</div><div class="row-t">' + esc(money(t.dues)) + "</div></div></div>" +
      "</div></div>" +
      '<h3 style="font-size:12.5px;font-weight:800;margin:4px 0 6px">مجموعاته</h3>';
    html += gs.length ? '<div class="card" style="box-shadow:none"><div class="card-b flush">' + gs.map(function (g) {
      return '<div class="row" data-act="group" data-name="' + esc(g.name) + '"><div class="row-main"><div class="row-t">' + esc(g.name) +
        '</div><div class="row-s">' + esc(g.room) + " · " + esc(g.days.join(" و ")) + " " + A.ltr(g.from) + "</div></div>" +
        '<span class="chip">' + n(A.studentsOf(g.name).length) + "/" + n(g.capacity) + "</span></div>";
    }).join("") + "</div></div>" : emptyBox("مفيش مجموعات", "");
    A.openSheet(html);
  }

  function teacherForm(name) {
    var t = null;
    A.rows("teachers").forEach(function (x) { if (x.name === name) { t = x; } });
    var isNew = !t;
    t = t || { name: "", subject: A.SUBJECTS[0], phone: "", dues: 1500, rate: 80 };
    var html = '<div class="sheet-h"><h3>' + (isNew ? "مدرس جديد" : "تعديل المدرس") + '</h3><button class="x" type="button" data-act="closeSheet" aria-label="قفل">&times;</button></div>' +
      A.field("اسم المدرس", A.inp("fTName", t.name)) +
      '<div class="field-row">' + A.field("المادة", A.sel("fTSubject", A.SUBJECTS, t.subject)) + A.field("الرقم", A.inp("fTPhone", t.phone, "tel")) + "</div>" +
      '<div class="field-row">' + A.field("المستحقات الشهرية", A.inp("fTDues", t.dues, "number", 'min="0" step="50"')) +
      A.field("سعر الحصة (اختياري)", A.inp("fTRate", t.rate, "number", 'min="0" step="5"')) + "</div>" +
      '<div class="sheet-actions"><button class="btn btn-ghost" type="button" data-act="closeSheet">إلغاء</button>' +
      '<button class="btn btn-primary" type="button" data-act="saveTeacher" data-name="' + esc(name || "") + '">حفظ</button></div>';
    A.openSheet(html);
  }

  /* ============================================================
     المجموعات
     ============================================================ */
  function renderGroups() {
    var gs = A.rows("groups");
    var totalSt = A.rows("students").length;
    var capSum = gs.reduce(function (a, g) { return a + A.num(g.capacity); }, 0);
    var clash = A.roomClashes();
    var html = '<div class="kpis">' +
      kpi("students", "accent", "المجموعات", n(gs.length), "على " + n(A.rows("teachers").length) + " مدرس") +
      kpi("users", "blue", "طلاب في مجموعات", n(totalSt), "مسجلين") +
      kpi("chart", "ok", "نسبة الإشغال", A.pct(totalSt, capSum) + "%", n(totalSt) + " من " + n(capSum) + " مقعد") +
      kpi("room", clash.length ? "bad" : "ok", "تعارض في القاعات", n(clash.length), clash.length ? "محتاج حل" : "مفيش تعارض") +
      "</div>";
    if (clash.length) {
      html += '<div class="card"><div class="card-h"><h2>تعارض في القاعات</h2><span class="hint">نفس القاعة في نفس الوقت</span></div><div class="card-b flush">' +
        clash.map(function (p) {
          return '<div class="row" data-act="nav" data-tab="schedule"><div class="row-main"><div class="row-t">' + esc(p[0].room) + " · " + esc(p[0].day) +
            '</div><div class="row-s">' + esc(p[0].group) + " (" + A.ltr(p[0].from + " — " + p[0].to) + ") مع " + esc(p[1].group) + " (" + A.ltr(p[1].from + " — " + p[1].to) + ")</div></div>" +
            '<span class="chip bad">تعارض</span></div>';
        }).join("") + "</div></div>";
    }
    html += '<div class="gcards">' + gs.map(function (g) {
      var cnt = A.studentsOf(g.name).length, cap = A.num(g.capacity);
      var fill = A.pct(cnt, cap);
      return '<div class="gcard" data-act="group" data-name="' + esc(g.name) + '">' +
        '<div class="gcard-h"><b>' + esc(g.name) + '</b><span class="chip ' + (fill >= 100 ? "bad" : (fill >= 85 ? "warn" : "line")) + '">' + fill + "%</span></div>" +
        '<div class="gcard-meta"><span>' + esc(g.teacher) + "</span><span>·</span><span>" + esc(g.room) + "</span></div>" +
        '<div class="gcard-meta"><span>' + esc(g.days.join(" و ")) + " · " + A.ltr(g.from + " — " + g.to) + "</span></div>" +
        '<div class="gcard-foot">' + barHtml(fill, fill >= 100 ? "bad" : (fill >= 85 ? "warn" : "ok")) +
        '<span class="cap">' + n(cnt) + " / " + n(cap) + " طالب</span></div></div>";
    }).join("") + "</div>";
    $("#groupsBody").innerHTML = html;
  }

  function groupSheet(name) {
    var g = null;
    A.rows("groups").forEach(function (x) { if (x.name === name) { g = x; } });
    if (!g) { return; }
    var sts = A.studentsOf(name);
    var html = '<div class="sheet-h"><h3>' + esc(g.name) + '</h3><button class="x" type="button" data-act="closeSheet" aria-label="قفل">&times;</button></div>' +
      '<div class="card" style="box-shadow:none;margin-bottom:10px"><div class="card-b">' +
      '<div class="row" style="padding:4px 0;cursor:default"><div class="row-main"><div class="row-s">المدرس</div><div class="row-t">' + esc(g.teacher) + "</div></div></div>" +
      '<div class="row" style="padding:4px 0;cursor:default"><div class="row-main"><div class="row-s">القاعة والمواعيد</div><div class="row-t">' + esc(g.room) + " · " + esc(g.days.join(" و ")) + " " + A.ltr(g.from + " — " + g.to) + "</div></div></div>" +
      '<div class="row" style="padding:4px 0;border-bottom:0;cursor:default"><div class="row-main"><div class="row-s">الطلاب</div><div class="row-t">' + n(sts.length) + " من " + n(g.capacity) + "</div></div></div>" +
      "</div></div>" +
      '<div class="sheet-actions" style="margin-top:0;margin-bottom:10px">' +
      '<button class="btn btn-primary" type="button" data-act="groupAtt" data-group="' + esc(name) + '">تسجيل حضور</button>' +
      '<button class="btn btn-ghost" type="button" data-act="groupStudents" data-group="' + esc(name) + '">طلاب المجموعة</button></div>' +
      '<h3 style="font-size:12.5px;font-weight:800;margin:4px 0 6px">الطلاب</h3>' +
      '<div class="card" style="box-shadow:none"><div class="card-b flush">' +
      (sts.length ? sts.map(function (s) {
        var at = A.attPct(s.name);
        return '<div class="row" data-act="student" data-name="' + esc(s.name) + '"><div class="row-main"><div class="row-t">' + esc(s.name) +
          '</div><div class="row-s">' + esc(s.guardian) + "</div></div>" +
          '<span class="chip ' + (at === null ? "line" : (at >= 80 ? "ok" : (at >= 60 ? "warn" : "bad"))) + '">' + (at === null ? "—" : at + "%") + "</span></div>";
      }).join("") : emptyBox("مفيش طلاب", "")) + "</div></div>";
    A.openSheet(html);
  }

  /* ============================================================
     الحضور
     ============================================================ */
  function renderAttendance() {
    var gs = A.rows("groups");
    if (!S.attGroup || !gs.some(function (g) { return g.name === S.attGroup; })) {
      S.attGroup = gs.length ? gs[0].name : "";
    }
    if (!S.attDate) { S.attDate = A.todayISO(); }
    var sts = A.studentsOf(S.attGroup);
    var existing = {};
    A.attOf(S.attDate, S.attGroup).forEach(function (a) { existing[a.student] = a.status; });
    var saved = Object.keys(existing).length;
    var todayAtt = A.attOf(A.todayISO());
    var presentToday = todayAtt.filter(function (a) { return a.status === "حاضر"; }).length;

    var html = '<div class="kpis">' +
      kpi("check", "ok", "حضور النهاردة", todayAtt.length ? A.pct(presentToday, todayAtt.length) + "%" : "—", presentToday + " حاضر من " + todayAtt.length) +
      kpi("students", "accent", "طلاب المجموعة", n(sts.length), esc(S.attGroup)) +
      kpi("cal", "blue", "الحصة المختارة", esc(A.dayName(S.attDate)), A.fmtDate(S.attDate)) +
      kpi("alert", saved ? "ok" : "bad", "حالة التسجيل", saved ? "متسجل" : "لسه", saved ? n(saved) + " طالب" : "اختار الحالة واحفظ") +
      "</div>";

    html += '<div class="card"><div class="card-h"><h2>تسجيل الحضور</h2><span class="hint">دوس على حالة كل طالب</span></div><div class="card-b">' +
      '<div class="toolbar" style="margin-bottom:8px">' +
      '<select class="inp" id="attGroup" aria-label="المجموعة">' + gs.map(function (g) {
        return '<option value="' + esc(g.name) + '"' + (g.name === S.attGroup ? " selected" : "") + ">" + esc(g.name) + "</option>";
      }).join("") + "</select>" +
      '<input class="inp" id="attDate" type="date" value="' + esc(S.attDate) + '" aria-label="تاريخ الحصة">' +
      '<button class="btn btn-ghost btn-sm" type="button" data-act="allPresent">الكل حاضر</button>' +
      '<button class="btn btn-primary btn-sm" type="button" data-act="saveAtt">حفظ الحضور</button>' +
      "</div></div>";
    html += '<div class="att-list">' + (sts.length ? sts.map(function (s) {
      var cur = S.attDraft[s.name] || existing[s.name] || "";
      return '<div class="att-row"><div class="nm"><b>' + esc(s.name) + "</b><small>" + esc(s.guardian) + "</small></div>" +
        '<div class="seg">' + ["حاضر", "متأخر", "غايب"].map(function (k) {
          var cls = k === "حاضر" ? "ok" : (k === "متأخر" ? "warn" : "bad");
          return '<button type="button" class="' + cls + (cur === k ? " on" : "") + '" data-act="attStatus" data-name="' + esc(s.name) + '" data-status="' + k + '">' + k + "</button>";
        }).join("") + "</div></div>";
    }).join("") : emptyBox("مفيش طلاب في المجموعة", "ضيف طلاب الأول من شاشة الطلاب")) + "</div></div>";

    /* تقرير الحضور */
    var since = A.addDays(A.todayISO(), -30);
    var rowsT = gs.map(function (g) {
      var list = A.rows("attendance").filter(function (a) { return a.group === g.name && a.date >= since; });
      var dates = {};
      list.forEach(function (a) { dates[a.date] = 1; });
      var p = list.filter(function (a) { return a.status === "حاضر"; }).length;
      var l = list.filter(function (a) { return a.status === "متأخر"; }).length;
      var ab = list.filter(function (a) { return a.status === "غايب"; }).length;
      return { g: g, sessions: Object.keys(dates).length, p: p, l: l, ab: ab, total: list.length };
    });
    html += '<div class="card"><div class="card-h"><h2>تقرير الحضور</h2><span class="hint">آخر 30 يوم</span></div><div class="card-b flush">' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>المجموعة</th><th>حصص مسجلة</th><th>حاضر</th><th>متأخر</th><th>غايب</th><th>نسبة الحضور</th></tr></thead><tbody>' +
      rowsT.map(function (r) {
        var pctv = A.pct(r.p + r.l, r.total);
        return '<tr><td data-l="المجموعة">' + esc(r.g.name) + "</td>" +
          '<td data-l="حصص" class="num">' + n(r.sessions) + "</td>" +
          '<td data-l="حاضر" class="num">' + n(r.p) + "</td>" +
          '<td data-l="متأخر" class="num">' + n(r.l) + "</td>" +
          '<td data-l="غايب" class="num">' + n(r.ab) + "</td>" +
          '<td data-l="النسبة">' + barHtml(pctv, pctv >= 85 ? "ok" : (pctv >= 70 ? "warn" : "bad")) + ' <small>' + pctv + "%</small></td></tr>";
      }).join("") + "</tbody></table></div></div></div>";
    $("#attendanceBody").innerHTML = html;
  }

  window.UI = {
    ICONS: ICONS, ico: ico, kpi: kpi, barHtml: barHtml, emptyBox: emptyBox,
    renderHome: renderHome, renderStudents: renderStudents, renderTeachers: renderTeachers,
    renderGroups: renderGroups, renderAttendance: renderAttendance,
    studentSheet: studentSheet, studentForm: studentForm,
    teacherSheet: teacherSheet, teacherForm: teacherForm,
    groupSheet: groupSheet
  };
})();
