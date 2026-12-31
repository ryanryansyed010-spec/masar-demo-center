/* ============================================================
   مسار — الشاشات (٢): الحسابات، الامتحانات، الجدول، أولياء الأمور، التقارير، الصلاحيات
   ============================================================ */
(function () {
  "use strict";
  var A = window.APP, UI = window.UI, S = A.S, $ = A.$, esc = A.esc, n = A.n, money = A.money;
  var kpi = UI.kpi, barHtml = UI.barHtml, emptyBox = UI.emptyBox;

  /* ============================================================
     الحسابات والاشتراكات
     ============================================================ */
  function renderAccounts() {
    if (!S.accMonth) { S.accMonth = A.thisMonth(); }
    var ym = S.accMonth;
    var inSum = A.monthIn(ym), outSum = A.can("profit") ? A.monthOut(ym) : 0;
    var sts = A.rows("students");
    var dueSum = sts.reduce(function (a, s) { return a + A.dueOf(s, ym); }, 0);
    var expected = sts.reduce(function (a, s) { return a + A.num(s.fee); }, 0);
    var pays = A.all("money").filter(function (m) {
      return monthKeyOf(m.date) === ym && String(m.dir) === "داخل" &&
        (!m.student || A.rows("students").some(function (s) { return s.name === m.student; }));
    });
    function monthKeyOf(d) { return A.monthKey(d); }

    var kp = '<div class="kpis">' +
      kpi("money", "accent", "إيراد الشهر", money(inSum), n(pays.length) + " دفعة") +
      (A.can("profit")
        ? kpi("alert", "bad", "مصروفات الشهر", money(outSum), "مرتبات وإيجار وتشغيل") +
          kpi("chart", (inSum - outSum) >= 0 ? "ok" : "bad", "صافي الشهر", money(inSum - outSum), A.monthLabel(ym)) +
          kpi("users", dueSum ? "bad" : "ok", "متأخرات", money(dueSum), "لسه ماتحصّلتش")
        : kpi("chart", "ok", "نسبة التحصيل", A.pct(inSum, expected) + "%", money(inSum) + " من " + money(expected)) +
          kpi("users", dueSum ? "bad" : "ok", "متأخرات", money(dueSum), "لسه ماتحصّلتش") +
          kpi("cal", "blue", "دفعات الشهر", n(pays.length), A.monthLabel(ym))) +
      "</div>";

    var html = kp + '<div class="toolbar">' +
      '<button class="btn btn-ghost btn-sm" type="button" data-act="accPrev">‹ الشهر اللي فات</button>' +
      '<span class="chip accent" style="padding:7px 14px;font-size:12.5px">' + esc(A.monthLabel(ym)) + "</span>" +
      '<button class="btn btn-ghost btn-sm" type="button" data-act="accNext">الشهر اللي جاي ›</button>' +
      '<span style="flex:1"></span>' +
      (A.can("write", "money") ? '<button class="btn btn-primary btn-sm" type="button" data-act="pay">+ تسجيل دفعة</button>' : "") +
      (A.can("profit") ? '<button class="btn btn-ghost btn-sm" type="button" data-act="addExpense">+ مصروف</button>' : "") +
      "</div>";

    /* الاشتراكات */
    var withDue = sts.filter(function (s) { return A.dueOf(s, ym) > 0; });
    var paidNow = sts.filter(function (s) { return A.statusOf(s, ym).t === "مدفوع"; });
    var list = S.accFilter === "due" ? withDue : (S.accFilter === "paid" ? paidNow : sts);
    html += '<div class="card"><div class="card-h"><h2>اشتراكات الطلاب</h2><span class="hint">' + esc(A.monthLabel(ym)) + "</span>" +
      '<div class="filters" style="margin:0"><button type="button" data-act="accFilter" data-f="all" class="' + (!S.accFilter || S.accFilter === "all" ? "on" : "") + '">الكل</button>' +
      '<button type="button" data-act="accFilter" data-f="due" class="' + (S.accFilter === "due" ? "on" : "") + '">عليه متبقي (' + n(withDue.length) + ")</button>" +
      '<button type="button" data-act="accFilter" data-f="paid" class="' + (S.accFilter === "paid" ? "on" : "") + '">مدفوع (' + n(paidNow.length) + ")</button></div></div>" +
      '<div class="card-b flush"><div class="tbl-wrap"><table class="tbl"><thead><tr>' +
      "<th>الطالب</th><th>المجموعة</th><th>الاشتراك</th><th>المدفوع</th><th>المتبقي</th><th>الحالة</th><th></th></tr></thead><tbody>" +
      list.slice(0, 60).map(function (s) {
        var st = A.statusOf(s, ym), due = A.dueOf(s, ym);
        return '<tr><td data-l="الطالب"><div class="tname"><span class="av">' + esc(A.initials(s.name)) + "</span><div><b>" + esc(s.name) +
          "</b><small>" + esc(s.plan) + "</small></div></div></td>" +
          '<td data-l="المجموعة">' + esc(s.group) + "</td>" +
          '<td data-l="الاشتراك" class="num">' + esc(money(s.fee)) + "</td>" +
          '<td data-l="المدفوع" class="num">' + esc(money(A.paidOf(s.name, ym))) + "</td>" +
          '<td data-l="المتبقي" class="num">' + (due ? '<span class="chip bad">' + esc(money(due)) + "</span>" : '<span class="chip ok">خلص</span>') + "</td>" +
          '<td data-l="الحالة"><span class="chip ' + st.c + '">' + esc(st.t) + "</span></td>" +
          '<td class="acts">' + (A.can("write", "money") ? '<button class="btn btn-ghost btn-sm" type="button" data-act="pay" data-name="' + esc(s.name) + '">دفعة</button>' : "") + "</td></tr>";
      }).join("") + "</tbody></table></div>" +
      (list.length > 60 ? '<div class="card-f"><span class="hint">بيتعرض أول 60 من ' + n(list.length) + " طالب.</span></div>" : "") +
      "</div></div>";

    /* الحركة */
    var moves = A.all("money").filter(function (m) { return A.monthKey(m.date) === ym; })
      .filter(function (m) { return A.can("profit") || String(m.dir) === "داخل"; })
      .sort(function (a, b) { return String(b.date) < String(a.date) ? -1 : 1; });
    html += '<div class="grid-2"><div class="card"><div class="card-h"><h2>حركة الشهر</h2><span class="hint">' + n(moves.length) + " حركة</span></div>" +
      '<div class="card-b flush">' + (moves.length ? moves.slice(0, 14).map(function (m) {
        var isIn = String(m.dir) === "داخل";
        return '<div class="row" style="cursor:default"><div class="row-main"><div class="row-t">' + esc(m.reason) +
          '</div><div class="row-s">' + esc(A.fmtDate(m.date)) + " · " + esc(m.kind) + (m.student ? " · " + esc(m.student) : "") + "</div></div>" +
          '<span class="chip ' + (isIn ? "ok" : "bad") + '">' + (isIn ? "+" : "−") + esc(money(m.amount)) + "</span></div>";
      }).join("") : emptyBox("مفيش حركة", "الشهر ده لسه مفيش دفعات")) + "</div></div>";

    /* المصروفات حسب النوع */
    if (A.can("profit")) {
      var byKind = {};
      A.all("money").forEach(function (m) {
        if (String(m.dir) !== "خارج" || A.monthKey(m.date) !== ym) { return; }
        byKind[m.kind || "غير كده"] = (byKind[m.kind || "غير كده"] || 0) + A.num(m.amount);
      });
      var kinds = Object.keys(byKind).sort(function (a, b) { return byKind[b] - byKind[a]; });
      var maxK = kinds.length ? byKind[kinds[0]] : 1;
      html += '<div class="card"><div class="card-h"><h2>المصروفات حسب النوع</h2><span class="hint">' + esc(money(outSum)) + '</span></div><div class="card-b">' +
        (kinds.length ? kinds.map(function (k) {
          return '<div style="margin-bottom:9px"><div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;margin-bottom:4px">' +
            "<span>" + esc(k) + "</span><span>" + esc(money(byKind[k])) + "</span></div>" +
            barHtml(Math.round((byKind[k] / maxK) * 100), "bad") + "</div>";
        }).join("") : '<span class="hint">مفيش مصروفات الشهر ده</span>') + "</div></div>";
    }
    html += "</div>";
    $("#accountsBody").innerHTML = html;
  }

  function paySheet(name) {
    var sts = A.rows("students");
    var names = sts.map(function (s) { return s.name; });
    var sel0 = name || (names.length ? names[0] : "");
    var st = null;
    sts.forEach(function (s) { if (s.name === sel0) { st = s; } });
    var due = st ? A.dueOf(st, A.thisMonth()) : 0;
    var html = '<div class="sheet-h"><h3>تسجيل دفعة</h3><button class="x" type="button" data-act="closeSheet" aria-label="قفل">&times;</button></div>' +
      A.field("الطالب", A.sel("fPayStudent", names, sel0)) +
      '<div class="field-row">' + A.field("المبلغ", A.inp("fPayAmount", due || (st ? st.fee : 500), "number", 'min="0" step="50"')) +
      A.field("التاريخ", A.inp("fPayDate", A.todayISO(), "date")) + "</div>" +
      '<div class="field-row">' + A.field("النوع", A.sel("fPayKind", ["اشتراك", "تجديد", "حجز"], "اشتراك")) +
      A.field("ملاحظة", A.inp("fPayNote", "")) + "</div>" +
      '<div class="hint" style="margin-bottom:6px">المتبقي على الطالب الشهر ده: <b>' + esc(money(due)) + "</b></div>" +
      '<div class="sheet-actions"><button class="btn btn-ghost" type="button" data-act="closeSheet">إلغاء</button>' +
      '<button class="btn btn-primary" type="button" data-act="savePay">حفظ الدفعة</button></div>';
    A.openSheet(html);
  }

  function expenseSheet() {
    var html = '<div class="sheet-h"><h3>إضافة مصروف</h3><button class="x" type="button" data-act="closeSheet" aria-label="قفل">&times;</button></div>' +
      A.field("البند", A.sel("fExpKind", ["مرتب مدرس", "إيجار", "كهربا ومياه", "طباعة", "إنترنت", "صيانة", "غير كده"], "طباعة")) +
      '<div class="field-row">' + A.field("المبلغ", A.inp("fExpAmount", 300, "number", 'min="0" step="10"')) +
      A.field("التاريخ", A.inp("fExpDate", A.todayISO(), "date")) + "</div>" +
      A.field("البيان", A.inp("fExpNote", "")) +
      '<div class="sheet-actions"><button class="btn btn-ghost" type="button" data-act="closeSheet">إلغاء</button>' +
      '<button class="btn btn-primary" type="button" data-act="saveExpense">حفظ المصروف</button></div>';
    A.openSheet(html);
  }

  /* ============================================================
     الامتحانات
     ============================================================ */
  function renderExams() {
    var list = A.examList();
    var allRows = A.rows("exams");
    var avgAll = allRows.length ? Math.round(allRows.reduce(function (a, e) { return a + (A.num(e.score) / (A.num(e.max) || 1)) * 100; }, 0) / allRows.length) : 0;
    var html = '<div class="kpis">' +
      kpi("chart", "accent", "امتحانات مسجلة", n(list.length), n(allRows.length) + " درجة") +
      kpi("check", "ok", "متوسط عام", avgAll + "%", "من الدرجة النهائية") +
      kpi("students", "blue", "طلاب ممتحنين", n({}.constructor ? Object.keys(allRows.reduce(function (o, e) { o[e.student] = 1; return o; }, {})).length : 0), "على كل الامتحانات") +
      kpi("cal", "violet", "مجموعات", n(Object.keys(allRows.reduce(function (o, e) { o[e.group] = 1; return o; }, {})).length), "فيها امتحانات") +
      "</div>";
    html += '<div class="card"><div class="card-h"><h2>الامتحانات</h2><span class="hint">دوس على امتحان تشوف الترتيب</span>' +
      (A.can("write", "exams") ? '<button class="btn btn-primary btn-sm" type="button" data-act="addExam">+ امتحان جديد</button>' : "") + "</div>" +
      '<div class="card-b flush">' + (list.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr>' +
        "<th>الامتحان</th><th>التاريخ</th><th>المجموعة</th><th>طلاب</th><th>المتوسط</th><th>أعلى درجة</th><th></th></tr></thead><tbody>" +
        list.map(function (e) {
          var st = A.examStats(e.title, e.date, e.group);
          return '<tr><td data-l="الامتحان"><b>' + esc(e.title) + "</b></td>" +
            '<td data-l="التاريخ">' + esc(A.fmtDate(e.date)) + "</td>" +
            '<td data-l="المجموعة">' + esc(e.group) + "</td>" +
            '<td data-l="طلاب" class="num">' + n(st.list.length) + "</td>" +
            '<td data-l="المتوسط" class="num">' + A.ltr(n(st.avg) + " / " + n(st.max)) + "</td>" +
            '<td data-l="أعلى درجة" class="num">' + n(st.top) + "</td>" +
            '<td class="acts"><button class="btn btn-ghost btn-sm" type="button" data-act="exam" data-key="' + esc(e.title + "|" + e.date + "|" + e.group) + '">الترتيب</button></td></tr>';
        }).join("") + "</tbody></table></div>" : emptyBox("مفيش امتحانات", "أضف امتحان وسجّل درجات الطلاب")) + "</div></div>";
    $("#examsBody").innerHTML = html;
  }

  function examSheet(key) {
    var p = key.split("|");
    var title = p[0], date = p[1], group = p[2];
    var st = A.examStats(title, date, group);
    var html = '<div class="sheet-h"><h3>' + esc(title) + '</h3><button class="x" type="button" data-act="closeSheet" aria-label="قفل">&times;</button></div>' +
      '<div class="hint" style="margin-bottom:10px">' + esc(group) + " · " + esc(A.fmtDate(date)) + " · متوسط المجموعة " + A.ltr(n(st.avg) + " / " + n(st.max)) + "</div>" +
      '<div class="card" style="box-shadow:none"><div class="card-b flush">' +
      st.list.map(function (r, i) {
        var pctv = A.pct(r.score, r.max);
        return '<div class="row" style="cursor:default"><span class="chip ' + (i === 0 ? "accent" : "line") + '">' + n(i + 1) + "</span>" +
          '<div class="row-main"><div class="row-t">' + esc(r.student) + "</div>" + barHtml(pctv, pctv >= 75 ? "ok" : (pctv >= 50 ? "warn" : "bad")) + "</div>" +
          '<span class="chip">' + A.ltr(n(r.score) + " / " + n(r.max)) + "</span></div>";
      }).join("") + "</div></div>" +
      '<div class="sheet-actions">' + (A.can("write", "exams") ?
        '<button class="btn btn-primary" type="button" data-act="examScores" data-key="' + esc(key) + '">تعديل الدرجات</button>' : "") +
      '<button class="btn btn-ghost" type="button" data-act="closeSheet">قفل</button></div>';
    A.openSheet(html);
  }

  function examForm() {
    var gs = A.rows("groups").map(function (g) { return g.name; });
    var html = '<div class="sheet-h"><h3>امتحان جديد</h3><button class="x" type="button" data-act="closeSheet" aria-label="قفل">&times;</button></div>' +
      A.field("اسم الامتحان", A.inp("fExTitle", "امتحان شامل")) +
      '<div class="field-row">' + A.field("التاريخ", A.inp("fExDate", A.todayISO(), "date")) + A.field("الدرجة النهائية", A.inp("fExMax", 30, "number", 'min="1" step="5"')) + "</div>" +
      A.field("المجموعة", A.sel("fExGroup", gs, gs[0])) +
      '<div class="sheet-actions"><button class="btn btn-ghost" type="button" data-act="closeSheet">إلغاء</button>' +
      '<button class="btn btn-primary" type="button" data-act="saveExam">التالي: الدرجات</button></div>';
    A.openSheet(html);
  }

  function scoresSheet(title, date, group, max) {
    var sts = A.studentsOf(group);
    var existing = {};
    A.examRows(title, date, group).forEach(function (e) { existing[e.student] = e.score; });
    var html = '<div class="sheet-h"><h3>درجات: ' + esc(title) + '</h3><button class="x" type="button" data-act="closeSheet" aria-label="قفل">&times;</button></div>' +
      '<div class="hint" style="margin-bottom:10px">' + esc(group) + " · " + esc(A.fmtDate(date)) + " · من " + A.ltr(n(max)) + "</div>" +
      sts.map(function (s, i) {
        return '<div class="att-row" style="padding:6px 0"><div class="nm"><b>' + esc(s.name) + "</b></div>" +
          '<input class="inp" id="sc' + i + '" type="number" min="0" max="' + n(max) + '" step="0.5" style="width:90px;text-align:center" data-name="' + esc(s.name) + '" value="' +
          esc(existing[s.name] == null ? "" : existing[s.name]) + '"></div>';
      }).join("") +
      '<div class="sheet-actions"><button class="btn btn-ghost" type="button" data-act="closeSheet">إلغاء</button>' +
      '<button class="btn btn-primary" type="button" data-act="saveScores" data-title="' + esc(title) + '" data-date="' + esc(date) + '" data-group="' + esc(group) + '" data-max="' + n(max) + '">حفظ الدرجات</button></div>';
    A.openSheet(html);
  }

  /* ============================================================
     الجدول والقاعات
     ============================================================ */
  function renderSchedule() {
    var slots = A.rows("schedule");
    var clash = A.roomClashes();
    var clashKeys = {};
    clash.forEach(function (p) {
      clashKeys[p[0].id] = 1; clashKeys[p[1].id] = 1;
    });
    var html = '<div class="kpis">' +
      kpi("cal", "accent", "حصص الأسبوع", n(slots.length), n(A.rows("groups").length) + " مجموعة") +
      kpi("room", "blue", "القاعات", n(A.ROOMS.length), "شغالة كل يوم") +
      kpi("alert", clash.length ? "bad" : "ok", "تعارض قاعات", n(clash.length), clash.length ? "نفس القاعة في نفس الوقت" : "الجدول سليم") +
      kpi("clock", "ok", "حصص النهاردة", n(A.todaySessions().length), A.todayName()) +
      "</div>";
    if (clash.length) {
      html += '<div class="card"><div class="card-h"><h2>تعارضات محتاجة حل</h2></div><div class="card-b flush">' +
        clash.map(function (p) {
          return '<div class="row" style="cursor:default"><div class="row-main"><div class="row-t">' + esc(p[0].room) + " · " + esc(p[0].day) +
            '</div><div class="row-s">' + esc(p[0].group) + " " + A.ltr(p[0].from + " — " + p[0].to) + " ⚡ " + esc(p[1].group) + " " + A.ltr(p[1].from + " — " + p[1].to) + "</div></div>" +
            '<span class="chip bad">تعارض</span></div>';
        }).join("") + "</div></div>";
    }
    var days = A.DAYS;
    html += '<div class="card"><div class="card-h"><h2>الجدول الأسبوعي</h2><span class="hint">' + n(slots.length) + " حصة" +
      (A.can("write", "schedule") ? '</span><button class="btn btn-primary btn-sm" type="button" data-act="addSlot">+ حصة في الجدول</button>' : "</span>") + "</div>";
    html += '<div class="card-b"><div class="sched">' + days.map(function (d) {
      var list = slots.filter(function (s) { return String(s.day) === d; })
        .sort(function (a, b) { return String(a.from) < String(b.from) ? -1 : 1; });
      return '<div class="sched-day"><h4 class="' + (d === A.todayName() ? "today" : "") + '">' + esc(d) + " · " + n(list.length) + "</h4>" +
        (list.length ? list.map(function (s) {
          var bad = clashKeys[s.id];
          return '<div class="slot ' + (bad ? "clash" : "") + '">' +
            '<div class="slot-h"><span class="t">' + A.ltr(s.from) + '</span><span class="chip">' + esc(s.room) + "</span></div>" +
            '<div class="g">' + esc(s.group) + "</div>" + (bad ? '<span class="clash-tag">تعارض في القاعة</span>' : "") + "</div>";
        }).join("") : '<div class="slot"><span class="g muted">مفيش حصص</span></div>') + "</div>";
    }).join("") + "</div></div></div>";
    $("#scheduleBody").innerHTML = html;
  }

  function slotForm() {
    var gs = A.rows("groups").map(function (g) { return g.name; });
    var html = '<div class="sheet-h"><h3>حصة في الجدول</h3><button class="x" type="button" data-act="closeSheet" aria-label="قفل">&times;</button></div>' +
      A.field("المجموعة", A.sel("fSlGroup", gs, gs[0])) +
      '<div class="field-row">' + A.field("اليوم", A.sel("fSlDay", A.DAYS, A.todayName())) + A.field("القاعة", A.sel("fSlRoom", A.ROOMS, A.ROOMS[0])) + "</div>" +
      '<div class="field-row">' + A.field("من", A.inp("fSlFrom", "16:00", "time")) + A.field("إلى", A.inp("fSlTo", "17:30", "time")) + "</div>" +
      '<div class="sheet-actions"><button class="btn btn-ghost" type="button" data-act="closeSheet">إلغاء</button>' +
      '<button class="btn btn-primary" type="button" data-act="saveSlot">حفظ</button></div>';
    A.openSheet(html);
  }

  /* ============================================================
     أولياء الأمور
     ============================================================ */
  function renderParents() {
    var ps = A.rows("parents");
    var q = A.lat(S.parentsQ || "").trim().toLowerCase();
    var list = ps.filter(function (p) { return !q || (p.name + " " + p.phone + " " + p.students).toLowerCase().indexOf(q) !== -1; });
    var since = A.addDays(A.todayISO(), -30);
    var recent = A.rows("contacts").filter(function (c) { return c.date >= since; }).length;
    var stale = ps.filter(function (p) { return !p.lastContact || p.lastContact < A.addDays(A.todayISO(), -21); }).length;
    var html = '<div class="kpis">' +
      kpi("users", "accent", "أولياء أمور", n(ps.length), n(A.rows("students").length) + " طالب") +
      kpi("check", "ok", "متابعات آخر 30 يوم", n(recent), "مكالمات وزيارات") +
      kpi("alert", stale ? "bad" : "ok", "محتاجين متابعة", n(stale), "عدّى 21 يوم") +
      kpi("cal", "blue", "سجل التواصل", n(A.rows("contacts").length), "كل المتابعات") +
      "</div>";
    html += '<div class="toolbar"><input class="search" id="paSearch" type="search" placeholder="دوّر باسم ولي الأمر أو الرقم أو ابنه…" value="' + esc(S.parentsQ) + '">' +
      (A.can("write", "contacts") ? '<button class="btn btn-primary btn-sm" type="button" data-act="addContact">+ متابعة</button>' : "") + "</div>";
    html += '<div class="card"><div class="card-h"><h2>أولياء الأمور</h2><span class="hint">' + n(list.length) + ' ولي أمر</span></div><div class="card-b flush">' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>ولي الأمر</th><th>الرقم</th><th>أبناؤه</th><th>آخر تواصل</th><th></th></tr></thead><tbody>' +
      list.slice(0, 60).map(function (p) {
        var old = p.lastContact && p.lastContact < A.addDays(A.todayISO(), -21);
        return '<tr><td data-l="ولي الأمر"><div class="tname"><span class="av">' + esc(A.initials(p.name)) + "</span><div><b>" + esc(p.name) + "</b><small>" +
          n((p.students || "").split("،").filter(function (x) { return x.trim(); }).length) + " طالب</small></div></div></td>" +
          '<td data-l="الرقم">' + A.ltr(p.phone) + "</td>" +
          '<td data-l="أبناؤه">' + esc(p.students) + "</td>" +
          '<td data-l="آخر تواصل">' + (p.lastContact ? '<span class="chip ' + (old ? "bad" : "ok") + '">' + esc(A.fmtDate(p.lastContact)) + "</span>" : '<span class="muted">—</span>') + "</td>" +
          '<td class="acts"><button class="btn btn-ghost btn-sm" type="button" data-act="parent" data-name="' + esc(p.name) + '">تفاصيل</button></td></tr>';
      }).join("") + "</tbody></table></div></div></div>";
    $("#parentsBody").innerHTML = html;
  }

  function parentSheet(name) {
    var p = null;
    A.rows("parents").forEach(function (x) { if (x.name === name) { p = x; } });
    if (!p) { return; }
    var kids = (p.students || "").split("،").map(function (x) { return x.trim(); }).filter(Boolean);
    var ym = A.thisMonth();
    var log = A.rows("contacts").filter(function (c) { return c.parent === name; })
      .sort(function (a, b) { return String(b.date) < String(a.date) ? -1 : 1; });
    var html = '<div class="sheet-h"><h3>' + esc(p.name) + '</h3><button class="x" type="button" data-act="closeSheet" aria-label="قفل">&times;</button></div>' +
      '<div class="card" style="box-shadow:none;margin-bottom:10px"><div class="card-b">' +
      '<div class="row" style="padding:4px 0;cursor:default"><div class="row-main"><div class="row-s">الرقم</div><div class="row-t">' + A.ltr(p.phone) + "</div></div></div>" +
      '<div class="row" style="padding:4px 0;border-bottom:0;cursor:default"><div class="row-main"><div class="row-s">آخر تواصل</div><div class="row-t">' +
      (p.lastContact ? esc(A.fmtDateFull(p.lastContact)) : "—") + "</div></div></div></div></div>" +
      '<h3 style="font-size:12.5px;font-weight:800;margin:4px 0 6px">أبناؤه</h3>';
    html += '<div class="card" style="box-shadow:none;margin-bottom:10px"><div class="card-b flush">' +
      kids.map(function (k) {
        var st = null;
        A.rows("students").forEach(function (s) { if (s.name === k) { st = s; } });
        if (!st) { return '<div class="row" style="cursor:default"><div class="row-main"><div class="row-t">' + esc(k) + "</div></div></div>"; }
        var stt = A.statusOf(st, ym);
        return '<div class="row" data-act="student" data-name="' + esc(st.name) + '"><div class="row-main"><div class="row-t">' + esc(st.name) +
          '</div><div class="row-s">' + esc(st.group) + "</div></div>" +
          '<span class="chip ' + stt.c + '">' + esc(stt.t) + "</span></div>";
      }).join("") + "</div></div>";
    html += '<h3 style="font-size:12.5px;font-weight:800;margin:4px 0 6px">سجل التواصل</h3>';
    html += log.length ? '<div class="timeline">' + log.map(function (c) {
      return '<div class="tl-item"><b>' + esc(c.type) + "</b><p>" + esc(c.note) + "</p><small>" + esc(A.fmtDateFull(c.date)) + "</small></div>";
    }).join("") + "</div>" : emptyBox("مفيش متابعات", "لسه ماتسجلش أي تواصل مع ولي الأمر ده");
    html += '<div class="sheet-actions">' + (A.can("write", "contacts") ?
      '<button class="btn btn-primary" type="button" data-act="addContact" data-name="' + esc(name) + '">تسجيل متابعة</button>' : "") +
      '<button class="btn btn-ghost" type="button" data-act="closeSheet">قفل</button></div>';
    A.openSheet(html);
  }

  function contactForm(parent) {
    var ps = A.rows("parents").map(function (p) { return p.name; });
    var html = '<div class="sheet-h"><h3>تسجيل متابعة</h3><button class="x" type="button" data-act="closeSheet" aria-label="قفل">&times;</button></div>' +
      A.field("ولي الأمر", A.sel("fCoParent", ps, parent || ps[0])) +
      '<div class="field-row">' + A.field("النوع", A.sel("fCoType", A.CONTACT_TYPES, A.CONTACT_TYPES[0])) +
      A.field("التاريخ", A.inp("fCoDate", A.todayISO(), "date")) + "</div>" +
      A.field("الملاحظة", '<textarea id="fCoNote" placeholder="اتكلمنا على إيه؟"></textarea>') +
      '<div class="sheet-actions"><button class="btn btn-ghost" type="button" data-act="closeSheet">إلغاء</button>' +
      '<button class="btn btn-primary" type="button" data-act="saveContact">حفظ</button></div>';
    A.openSheet(html);
  }

  /* ============================================================
     التقارير
     ============================================================ */
  function renderReports() {
    if (A.role === "teacher") { $("#reportsBody").innerHTML = emptyBox("التقارير للمالك والموظف", "المدرس بيشوف مجموعاته من شاشة المجموعات"); return; }
    var d7 = A.last7(), m6 = A.last6();
    var sts = A.rows("students");
    var attAll = A.rows("attendance");
    var presentAll = attAll.filter(function (a) { return a.status === "حاضر" || a.status === "متأخر"; }).length;
    var overall = A.pct(presentAll, attAll.length);
    var inSum = m6.reduce(function (a, x) { return a + x.in; }, 0);
    var outSum = m6.reduce(function (a, x) { return a + x.out; }, 0);

    var html = '<div class="kpis">' +
      kpi("check", "ok", "نسبة الحضور", overall + "%", "آخر 4 أسابيع") +
      kpi("students", "accent", "طلاب", n(sts.length), "على " + n(A.rows("groups").length) + " مجموعة") +
      kpi("money", "blue", A.can("profit") ? "تحصيل 6 شهور" : "تحصيل 6 شهور", money(inSum), "دفعات الاشتراكات") +
      (A.can("profit") ? kpi("chart", (inSum - outSum) >= 0 ? "ok" : "bad", "صافي 6 شهور", money(inSum - outSum), "بعد المصروفات") : "") +
      "</div>";

    var maxDay = Math.max.apply(null, d7.map(function (x) { return x.total; }).concat([1]));
    html += '<div class="grid-2"><div class="card"><div class="card-h"><h2>حضور آخر 7 أيام</h2></div><div class="card-b">' +
      '<div class="chart7">' + d7.map(function (x) {
        var hp = Math.round((x.present / maxDay) * 100), ha = Math.round(((x.absent + x.late) / maxDay) * 100);
        return '<div class="col"><span class="val">' + (x.total ? n(x.total) : "—") + '</span><div class="track">' +
          '<i class="a" style="height:' + ha + '%"></i><i class="p" style="height:' + hp + '%"></i></div>' +
          '<span class="lbl">' + esc(x.day.replace("ال", "")) + "</span></div>";
      }).join("") + "</div></div></div>";

    var maxM = Math.max.apply(null, m6.map(function (x) { return Math.max(x.in, x.out); }).concat([1]));
    html += '<div class="card"><div class="card-h"><h2>' + (A.can("profit") ? "إيراد ومصروف آخر 6 شهور" : "تحصيل آخر 6 شهور") + '</h2></div><div class="card-b">' +
      '<div class="chart6">' + m6.map(function (x) {
        return '<div class="col"><div class="bars"><i class="in" style="height:' + Math.round((x.in / maxM) * 100) + '%"></i>' +
          (A.can("profit") ? '<i class="out" style="height:' + Math.round((x.out / maxM) * 100) + '%"></i>' : "") +
          '</div><span class="lbl">' + esc(x.label) + "</span></div>";
      }).join("") + "</div>" +
      '<div class="legend" style="margin-top:10px"><span><i style="background:var(--accent)"></i>داخل</span>' +
      (A.can("profit") ? '<span><i style="background:#d8cdbc"></i>مصروف</span>' : "") + "</div></div></div></div>";

    /* أداء المجموعات */
    html += '<div class="card"><div class="card-h"><h2>أداء المجموعات</h2><span class="hint">حضور وامتحانات</span></div><div class="card-b flush">' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>المجموعة</th><th>المدرس</th><th>طلاب</th><th>الحضور</th><th>متوسط الامتحانات</th></tr></thead><tbody>' +
      A.rows("groups").map(function (g) {
        var list = A.rows("attendance").filter(function (a) { return a.group === g.name; });
        var ok = list.filter(function (a) { return a.status === "حاضر" || a.status === "متأخر"; }).length;
        var ap = A.pct(ok, list.length);
        var ex = A.rows("exams").filter(function (e) { return e.group === g.name; });
        var ep = ex.length ? Math.round(ex.reduce(function (a, e) { return a + (A.num(e.score) / (A.num(e.max) || 1)) * 100; }, 0) / ex.length) : 0;
        return '<tr><td data-l="المجموعة"><b>' + esc(g.name) + "</b></td>" +
          '<td data-l="المدرس">' + esc(g.teacher) + "</td>" +
          '<td data-l="طلاب" class="num">' + n(A.studentsOf(g.name).length) + "</td>" +
          '<td data-l="الحضور">' + barHtml(ap, ap >= 85 ? "ok" : (ap >= 70 ? "warn" : "bad")) + ' <small>' + ap + "%</small></td>" +
          '<td data-l="الامتحانات">' + (ex.length ? barHtml(ep, ep >= 70 ? "ok" : (ep >= 50 ? "warn" : "bad")) + ' <small>' + ep + "%</small>" : '<span class="muted">—</span>') + "</td></tr>";
      }).join("") + "</tbody></table></div></div></div>";

    /* ملخص مالي */
    if (A.can("profit")) {
      html += '<div class="card"><div class="card-h"><h2>ملخص مالي — آخر 6 شهور</h2></div><div class="card-b flush">' +
        '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>الشهر</th><th>داخل</th><th>مصروف</th><th>صافي</th><th>نسبة الربح</th></tr></thead><tbody>' +
        m6.map(function (x) {
          var net = x.in - x.out;
          return '<tr><td data-l="الشهر"><b>' + esc(x.label) + "</b></td>" +
            '<td data-l="داخل" class="num">' + esc(money(x.in)) + "</td>" +
            '<td data-l="مصروف" class="num">' + esc(money(x.out)) + "</td>" +
            '<td data-l="صافي" class="num"><span class="chip ' + (net >= 0 ? "ok" : "bad") + '">' + esc(money(net)) + "</span></td>" +
            '<td data-l="الربح">' + A.pct(net, x.in) + "%</td></tr>";
        }).join("") + "</tbody></table></div></div></div>";
    }
    $("#reportsBody").innerHTML = html;
  }

  /* ============================================================
     الصلاحيات
     ============================================================ */
  function renderRoles() {
    var rowsDef = [
      ["الرئيسية", 1, 1, 1], ["الطلاب", 1, 1, 1], ["المدرسون", 1, 1, 0], ["المجموعات", 1, 1, 1],
      ["الحضور", 1, 1, 1], ["الحسابات والاشتراكات", 1, 1, 0], ["الامتحانات", 1, 1, 1],
      ["الجدول والقاعات", 1, 1, 1], ["أولياء الأمور", 1, 1, 0], ["التقارير", 1, 1, 0],
      ["الأرباح والمصروفات", 1, 0, 0], ["إعدادات السنتر", 1, 0, 0]
    ];
    var html = '<div class="kpis">' +
      kpi("users", "blue", "المالك", "كل حاجة", "أرباح وتقارير وصلاحيات") +
      kpi("check", "ok", "الموظف", "تشغيل", "طلاب وحضور وتحصيل") +
      kpi("students", "violet", "المدرس", "مجموعاته", "طلابه وحضوره بس") +
      "</div>";
    html += '<div class="card"><div class="card-h"><h2>مين يشوف إيه</h2><span class="hint">الإخفاء في الواجهة وفي البيانات نفسها</span></div>' +
      '<div class="card-b flush"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>الشاشة</th><th>المالك</th><th>الموظف</th><th>المدرس</th></tr></thead><tbody>' +
      rowsDef.map(function (r) {
        return '<tr><td data-l="الشاشة"><b>' + esc(r[0]) + "</b></td>" +
          [1, 2, 3].map(function (i) {
            return '<td data-l="' + ["المالك", "الموظف", "المدرس"][i - 1] + '">' +
              (r[i] ? '<span class="chip ok">متاح</span>' : '<span class="chip line">مش متاح</span>') + "</td>";
          }).join("") + "</tr>";
      }).join("") + "</tbody></table></div></div></div>";

    html += '<div class="grid-2">' +
      '<div class="card"><div class="card-h"><h2>الباسورد والصلاحيات بيتأكدوا فين</h2></div><div class="card-b">' +
      '<p style="font-size:12px;line-height:1.9;color:var(--ink-2)">في وضع العرض ده النظام شغال على الجهاز، والباب بيفتح بكود تجريبي. ' +
      'أول ما السنتر يربط جوجل شيت، الباسورد بيتأكد جوه <b>Apps Script</b> على السيرفر، والصفحة بتاخد توكن بعد الدخول. ' +
      'السيرفر بيبعت لكل دور الجداول المسموحة بس، وبيرفض أي كتابة برّه صلاحياته — يعني حتى لو حد فتح كونسول المتصفح مش هيلاقي حاجة مش من حقه.</p>' +
      '<div class="hint" style="margin-top:8px">المدرس بيشوف مجموعاته بس، والموظف من غير أرباح ولا تقارير مالية.</div></div></div>' +
      '<div class="card"><div class="card-h"><h2>الأبواب التلاتة</h2></div><div class="card-b flush">' +
      [["المالك", "كل الشاشات + الأرباح + الصلاحيات", "blue"],
       ["الموظف", "الطلاب والحضور والتحصيل، من غير أرباح", "ok"],
       ["المدرس", "مجموعاته وطلابه وحضوره ودرجاته", "violet"]].map(function (x) {
        return '<div class="row" style="cursor:default"><span class="chip ' + x[2] + '">' + x[0] + "</span>" +
          '<div class="row-main"><div class="row-s">' + esc(x[1]) + "</div></div></div>";
      }).join("") + "</div></div></div>";

    if (A.role === "owner") {
      var st = A.rows("settings");
      html += '<div class="card"><div class="card-h"><h2>إعدادات السنتر</h2><span class="hint">بتتحفظ في تبويب «إعدادات» في الشيت</span></div><div class="card-b flush">' +
        '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>الإعداد</th><th>القيمة</th></tr></thead><tbody>' +
        st.map(function (s) {
          return '<tr><td data-l="الإعداد"><b>' + esc(s.key) + '</b></td><td data-l="القيمة">' + (/[0-9]/.test(String(s.value)) ? A.ltr(s.value) : esc(s.value)) + "</td></tr>";
        }).join("") + "</tbody></table></div></div></div>";
    }
    $("#rolesBody").innerHTML = html;
  }

  window.UI2 = {
    renderAccounts: renderAccounts, paySheet: paySheet, expenseSheet: expenseSheet,
    renderExams: renderExams, examSheet: examSheet, examForm: examForm, scoresSheet: scoresSheet,
    renderSchedule: renderSchedule, slotForm: slotForm,
    renderParents: renderParents, parentSheet: parentSheet, contactForm: contactForm,
    renderReports: renderReports, renderRoles: renderRoles
  };
})();
