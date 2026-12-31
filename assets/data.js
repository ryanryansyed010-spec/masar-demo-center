/* ============================================================
   مسار — بيانات تجريبية للعرض (كلها وهمية: أسماء وأرقام ملفّقة)
   بتتولّد بنفس الشكل كل مرة عشان الصور والتقارير تبقى ثابتة.
   ============================================================ */
window.MASAR_SEED = (function () {
  "use strict";

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a += 0x6D2B79F5;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var R = rng(20261231);
  function pick(list) { return list[Math.floor(R() * list.length)]; }
  function between(a, b) { return a + Math.floor(R() * (b - a + 1)); }
  function pad(x) { return (x < 10 ? "0" : "") + x; }
  function toISO(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function today() { return new Date(); }
  function addDays(d, k) { var x = new Date(d.getTime()); x.setDate(x.getDate() + k); return x; }
  function uid(p, i) { return p + i; }

  var DAYS = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
  function dayIndexAr(name) { return DAYS.indexOf(name); }
  /* يوم الأسبوع بالترتيب المصري: السبت = 0 */
  function arDay(d) { return DAYS[(d.getDay() + 1) % 7]; }

  /* ---------- المدرسون ---------- */
  var TEACHERS = [
    { name: "أ. محمود عبد الرحمن", subject: "رياضيات", phone: "0100 000 0011", dues: 2400, rate: 90 },
    { name: "أ. سارة فتحي", subject: "إنجليزي", phone: "0100 000 0012", dues: 2100, rate: 80 },
    { name: "أ. كريم الشريف", subject: "فيزياء", phone: "0100 000 0013", dues: 2200, rate: 95 },
    { name: "أ. منى سالم", subject: "كيمياء", phone: "0100 000 0014", dues: 1800, rate: 85 },
    { name: "أ. حسام الدين", subject: "أحياء", phone: "0100 000 0015", dues: 1600, rate: 80 },
    { name: "أ. نهى مصطفى", subject: "عربي", phone: "0100 000 0016", dues: 1700, rate: 75 },
    { name: "أ. طارق عبد العال", subject: "علوم", phone: "0100 000 0017", dues: 1500, rate: 70 },
    { name: "أ. إيمان رشاد", subject: "دراسات", phone: "0100 000 0018", dues: 1400, rate: 70 }
  ];

  /* ---------- المجموعات ---------- */
  var GROUPS = [
    { name: "رياضيات — أولى ثانوي A", subject: "رياضيات", teacher: "أ. محمود عبد الرحمن", room: "قاعة 1", days: ["السبت", "الثلاثاء"], from: "16:00", to: "17:30", capacity: 20, level: "أولى ثانوي", size: 13 },
    { name: "رياضيات — تانية ثانوي A", subject: "رياضيات", teacher: "أ. محمود عبد الرحمن", room: "قاعة 1", days: ["الأحد", "الأربعاء"], from: "18:00", to: "19:30", capacity: 20, level: "تانية ثانوي", size: 12 },
    { name: "فيزياء — تالتة ثانوي", subject: "فيزياء", teacher: "أ. كريم الشريف", room: "قاعة 2", days: ["السبت", "الاثنين"], from: "17:00", to: "18:30", capacity: 18, level: "تالتة ثانوي", size: 12 },
    { name: "كيمياء — تانية ثانوي", subject: "كيمياء", teacher: "أ. منى سالم", room: "قاعة 3", days: ["الأحد", "الثلاثاء"], from: "16:00", to: "17:30", capacity: 16, level: "تانية ثانوي", size: 11 },
    { name: "أحياء — تالتة ثانوي", subject: "أحياء", teacher: "أ. حسام الدين", room: "قاعة 4", days: ["الاثنين", "الأربعاء"], from: "18:00", to: "19:30", capacity: 16, level: "تالتة ثانوي", size: 12 },
    { name: "إنجليزي — أولى ثانوي", subject: "إنجليزي", teacher: "أ. سارة فتحي", room: "قاعة 2", days: ["السبت", "الخميس"], from: "15:00", to: "16:30", capacity: 20, level: "أولى ثانوي", size: 12 },
    { name: "إنجليزي — تالتة إعدادي", subject: "إنجليزي", teacher: "أ. سارة فتحي", room: "قاعة 2", days: ["الأحد", "الخميس"], from: "17:00", to: "18:30", capacity: 22, level: "تالتة إعدادي", size: 12 },
    { name: "عربي — تانية ثانوي", subject: "عربي", teacher: "أ. نهى مصطفى", room: "قاعة 3", days: ["الاثنين", "الخميس"], from: "18:00", to: "19:30", capacity: 20, level: "تانية ثانوي", size: 12 },
    { name: "علوم — تالتة إعدادي", subject: "علوم", teacher: "أ. طارق عبد العال", room: "قاعة 4", days: ["الثلاثاء", "الخميس"], from: "16:00", to: "17:30", capacity: 20, level: "تالتة إعدادي", size: 12 },
    /* تعارض مقصود في قاعة 1 يوم النهاردة: 15:00–16:30 مع 16:00–17:30 */
    { name: "دراسات — أولى إعدادي", subject: "دراسات", teacher: "أ. إيمان رشاد", room: "قاعة 1", days: ["الأربعاء", "السبت"], from: "15:00", to: "16:30", capacity: 18, level: "أولى إعدادي", size: 12 }
  ];

  /* ---------- الطلاب ---------- */
  var FIRST = ["أحمد", "محمود", "مصطفى", "يوسف", "عمر", "كريم", "زياد", "مروان", "طه", "أنس", "ياسين", "حسين", "عبد الله", "محمد", "علي", "إبراهيم", "خالد", "سيف", "نور", "مالك",
    "مريم", "سلمى", "حبيبة", "جنى", "ملك", "رقية", "فاطمة", "نورهان", "أسماء", "هاجر", "رنا", "ميار", "سارة", "ياسمين", "دينا", "شروق"];
  var FAMILY = ["عبد الرحمن", "السيد", "فتحي", "الشريف", "سالم", "عبد العال", "رشاد", "الغندور", "عثمان", "الديب", "بدر", "شعبان", "قنديل", "الحلواني", "مرسي", "النجار"];
  var FATHER = ["سيد", "محمد", "عبد الله", "حسن", "إبراهيم", "صلاح", "فتحي", "رمضان", "الشريف", "كمال", "أنور", "سامي"];
  var PLANS = ["شهري", "شهري", "شهري", "شهري", "حصة", "ترم"];
  var FEES = [450, 500, 550, 600, 650, 700];

  function build() {
    var t = today();

    /* الديمو بيتزحزح مع اليوم اللي بيتفتح فيه:
       بنلفّ أيام الأسبوع كلها بنفس المقدار، فأول مجموعة للمدرس (اللي عليها الديمو)
       بتلتقي النهاردة دايمًا. اللفّ بيحافظ على علاقات القاعات والمواعيد زي ما هي،
       فالتعارض المقصود بيفضل واحد بس، والحضور القديم بيتوزّع على أيام حقيقية. */
    var weekShift = DAYS.indexOf(arDay(t));
    if (weekShift) {
      GROUPS.forEach(function (g) {
        g.days = g.days.map(function (d) { return DAYS[(DAYS.indexOf(d) + weekShift) % 7]; });
      });
    }

    var students = [], attendance = [], money = [], exams = [], schedule = [], parents = [], contacts = [];
    var si = 0;

    /* كل الأسماء الممكنة مخلوطة مرة واحدة، عشان مفيش اسم بيتكرر */
    var combos = [];
    FIRST.forEach(function (f) { FAMILY.forEach(function (m) { combos.push(f + " " + m); }); });
    for (var c = combos.length - 1; c > 0; c--) {
      var j = Math.floor(R() * (c + 1));
      var tmp = combos[c]; combos[c] = combos[j]; combos[j] = tmp;
    }

    GROUPS.forEach(function (g, gi) {
      g.days.forEach(function (day) {
        schedule.push({ id: "s" + schedule.length, day: day, group: g.name, from: g.from, to: g.to, room: g.room });
      });
      for (var k = 0; k < g.size; k++) {
        si++;
        var nm = combos[si - 1];
        var father = FATHER[(si * 5) % FATHER.length] + " " + FAMILY[(si * 7 + 3) % FAMILY.length];
        students.push({
          id: "st" + si,
          name: nm,
          guardian: father,
          phone: "0100 000 " + ("0000" + si).slice(-4),
          grade: g.level,
          subject: g.subject,
          group: g.name,
          plan: PLANS[(si * 5) % PLANS.length],
          fee: FEES[(si * 3 + gi) % FEES.length],
          joined: toISO(addDays(t, -between(20, 420))),
          note: ""
        });
      }
    });

    /* حضور آخر 4 أسابيع لكل مجموعة (من غير النهاردة) */
    var todayStr = toISO(t);
    GROUPS.forEach(function (g) {
      g.days.forEach(function (day) {
        var di = dayIndexAr(day);
        var dates = [];
        for (var back = 1; back <= 35 && dates.length < 4; back++) {
          var d = addDays(t, -back);
          if (arDay(d) === day && toISO(d) !== todayStr) { dates.push(toISO(d)); }
        }
        dates.forEach(function (date, dIdx) {
          studentsOfGroup(g.name).forEach(function (st, sIdx) {
            var r = R();
            var status = r < 0.845 ? "حاضر" : (r < 0.93 ? "متأخر" : "غايب");
            attendance.push({
              id: "at" + attendance.length,
              date: date,
              group: g.name,
              student: st.name,
              status: status,
              by: dIdx % 2 === 0 ? "موظف" : "مدرس"
            });
          });
        });
      });
    });
    function studentsOfGroup(name) {
      return students.filter(function (s) { return s.group === name; });
    }

    /* الحسابات: آخر 6 شهور، الشهر الحالي فيه متأخرين */
    for (var back = 5; back >= 0; back--) {
      var d0 = new Date(t.getFullYear(), t.getMonth() - back, 1);
      var ym = d0.getFullYear() + "-" + pad(d0.getMonth() + 1);
      var isNow = back === 0;
      var payRatio = isNow ? 0.62 : 0.9;
      students.forEach(function (st, i) {
        if (R() > payRatio) { return; }
        var full = R() > 0.18;
        var amount = full ? Number(st.fee) : Math.round(Number(st.fee) / 2 / 50) * 50;
        money.push({
          id: "m" + money.length,
          date: ym + "-" + pad(between(1, isNow ? Math.min(t.getDate(), 9) : 9)),
          dir: "داخل",
          amount: amount,
          reason: full ? "اشتراك شهر " + ym.slice(5) : "دفعة جزئية — شهر " + ym.slice(5),
          student: st.name,
          kind: full ? "اشتراك" : "تجديد"
        });
      });
      var ex = [
        { reason: "مرتبات المدرسين", amount: 12100, kind: "مرتب مدرس" },
        { reason: "إيجار القاعات", amount: 3500, kind: "إيجار" },
        { reason: "كهربا ومياه", amount: between(600, 950), kind: "كهربا ومياه" },
        { reason: "طباعة مذكرات وامتحانات", amount: between(300, 520), kind: "طباعة" },
        { reason: "إنترنت السنتر", amount: 250, kind: "إنترنت" }
      ];
      ex.forEach(function (e) {
        money.push({
          id: "m" + money.length,
          date: ym + "-" + pad(between(1, 6)),
          dir: "خارج",
          amount: e.amount,
          reason: e.reason,
          student: "",
          kind: e.kind
        });
      });
    }

    /* الامتحانات */
    var examPlan = [
      { title: "امتحان شامل", group: GROUPS[0].name, date: toISO(addDays(t, -12)), max: 30 },
      { title: "امتحان شامل", group: GROUPS[2].name, date: toISO(addDays(t, -11)), max: 30 },
      { title: "كويز أسبوعي", group: GROUPS[3].name, date: toISO(addDays(t, -6)), max: 20 },
      { title: "امتحان شامل", group: GROUPS[5].name, date: toISO(addDays(t, -5)), max: 30 },
      { title: "كويز أسبوعي", group: GROUPS[6].name, date: toISO(addDays(t, -4)), max: 20 },
      { title: "امتحان شهر نوفمبر", group: GROUPS[7].name, date: toISO(addDays(t, -3)), max: 25 }
    ];
    examPlan.forEach(function (ex) {
      studentsOfGroup(ex.group).forEach(function (st) {
        var base = 0.45 + R() * 0.55;
        exams.push({
          id: "ex" + exams.length,
          title: ex.title,
          date: ex.date,
          group: ex.group,
          student: st.name,
          score: Math.round(ex.max * base),
          max: ex.max
        });
      });
    });

    /* أولياء الأمور من أسماء الأوصياء */
    var byGuardian = {};
    students.forEach(function (s) {
      if (!byGuardian[s.guardian]) { byGuardian[s.guardian] = []; }
      byGuardian[s.guardian].push(s.name);
    });
    var pi = 0;
    Object.keys(byGuardian).forEach(function (name) {
      pi++;
      parents.push({
        id: "pa" + pi,
        name: "أ. " + name,
        phone: "0111 000 " + ("00" + pi).slice(-4),
        students: byGuardian[name].join("، "),
        note: "",
        lastContact: toISO(addDays(t, -between(0, 40)))
      });
    });

    /* سجل التواصل */
    var types = ["مكالمة", "واتساب", "زيارة", "رسالة", "اجتماع"];
    var notes = [
      "اتفقنا على تقسيط الاشتراك على نصين.",
      "بيسأل على مستوى ابنه في آخر امتحان.",
      "طلب تأجيل الحصة بسبب ظروف السفر.",
      "اتطمن على الحضور ووعد يتابع.",
      "اتفقنا على حصة تعويض يوم الخميس.",
      "بيشكر في متابعة المدرس.",
      "طلب تقرير حضور شهري بالواتساب.",
      "اتكلمنا على تجديد الشهر الجاي."
    ];
    for (var c = 0; c < 16; c++) {
      var p = parents[between(0, parents.length - 1)];
      contacts.push({
        id: "c" + c,
        date: toISO(addDays(t, -between(0, 30))),
        parent: p.name,
        type: types[c % types.length],
        note: notes[c % notes.length]
      });
    }

    var settings = [
      { id: "set1", key: "اسم السنتر", value: "سنتر مسار التعليمي" },
      { id: "set2", key: "رقم السنتر", value: "0100 000 0000" },
      { id: "set3", key: "العنوان", value: "شارع الجمهورية — أسيوط" },
      { id: "set4", key: "العملة", value: "ج.م" },
      { id: "set5", key: "السنة الدراسية", value: "2026 / 2027" },
      { id: "set6", key: "الاشتراك الافتراضي", value: "550" },
      { id: "set7", key: "القاعات", value: "قاعة 1 · قاعة 2 · قاعة 3 · قاعة 4" },
      { id: "set8", key: "أيام العمل", value: "السبت — الخميس" },
      { id: "set9", key: "الغرامة على الغياب", value: "لا" }
    ];

    return {
      students: students, teachers: TEACHERS.map(function (x, i) { return Object.assign({ id: "te" + (i + 1), groups: "", times: "" }, x); }),
      groups: GROUPS.map(function (x, i) { return Object.assign({ id: "gr" + (i + 1) }, x); }),
      attendance: attendance, money: money, exams: exams, schedule: schedule,
      parents: parents, contacts: contacts, settings: settings
    };
  }

  return function () {
    var d = build();
    /* عمود «مجموعاته» و«مواعيده» في شيت المدرسين بيتحسب من المجموعات */
    d.teachers.forEach(function (t) {
      var gs = d.groups.filter(function (g) { return g.teacher === t.name; });
      t.groups = gs.map(function (g) { return g.name; }).join(" | ");
      t.times = gs.map(function (g) { return g.days.join(" و ") + " " + g.from; }).join(" | ");
    });
    return d;
  };
})();
