/* voice-edu-platform: the student and teacher sides of one submission, with the row
   that joins them. Switch the binding to see what version-bound grading prevents. */
(function () {
  "use strict";
  var KD = window.KD, h = KD.h, S = window.SITE.edu, U = window.SITE.ui;
  var GRADES = ["S1", "S2", "S3", "S4", "S5", "S6"], MAX = 3;

  // A repeatable sample trace per take: two phrases with a gap that grows on the retry.
  function trace(n) {
    var gap = [0.045, 0.13, 0.11][n - 1] || 0.1, d = "", split = 0.36;
    for (var i = 0; i < 64; i++) {
      var x = i / 64, on = x < split ? x / split : x > split + gap ? (x - split - gap) / (1 - split - gap) : -1;
      var a = on < 0 ? 1.2 : (0.35 + 0.65 * Math.abs(Math.sin((on * (x < split ? 2.9 : 5.2) + n * 0.21) * Math.PI))) * (20 - 9 * on) * (0.7 + 0.3 * Math.abs(Math.sin(i * 2.4 + n)));
      d += "M" + (i * 4 + 2) + " " + (24 - a).toFixed(1) + "V" + (24 + a).toFixed(1);
    }
    return h("svg.trace", { viewBox: "0 0 256 48", preserveAspectRatio: "none", "aria-hidden": "true" }, h("path", { d: d }));
  }

  KD.bench("voice-edu-platform", function () {
    var st, student = h("div.pane__in"), teacher = h("div.pane__in"), table = h("div.ledger__in"), check = h("p.check", { role: "status" });
    function fresh() { return { takes: [{ n: 1, state: "graded", grade: S.first.grade, note: S.first.note, by: null }], bind: st ? st.bind : "take", pick: null, note: 0, custom: null, stage: "idle" }; }
    st = fresh();

    var bind = KD.seg(S.bind, [{ v: "take", label: S.bindTake }, { v: "task", label: S.bindTask }], "take", function (v) { st.bind = v; var b = st.bind; st = fresh(); st.bind = b; draw(); });

    function waiting() { return st.takes.filter(function (t) { return t.state === "queued"; })[0]; }
    function submit() {
      var n = st.takes.length + 1; if (n > MAX || waiting()) return;
      var from = student.querySelector(".take--next");
      var a = from && !KD.reduced ? from.getBoundingClientRect() : null;
      if (st.bind === "task") st.takes.forEach(function (t) { t.state = "lost"; });
      st.takes.push({ n: n, state: "queued", grade: null, note: null });
      st.pick = null; st.note = Math.min(n - 1, S.presets.length - 1); st.custom = null; st.stage = st.bind === "task" ? "bad" : "kept";
      draw(); KD.sfx("settle", { gain: 0.5 });
      var to = teacher.querySelector(".job");
      if (a && to) {
        var b = to.getBoundingClientRect();
        gsap.from(to, { x: a.left - b.left, y: a.top - b.top, scaleX: a.width / b.width, transformOrigin: "0 0", duration: 0.75, ease: "carry", zIndex: 5 });
      }
      if (!KD.reduced) gsap.from(table.querySelectorAll("tbody tr:last-child td"), { opacity: 0, x: -10, stagger: 0.05, delay: 0.35, duration: 0.5 });
    }
    function give() {
      var t = waiting(); if (!t || !st.pick) return;
      t.state = "graded"; t.grade = st.pick; t.note = st.custom != null && st.custom.trim() ? st.custom : S.presets[st.note]; st.stage = st.bind === "task" ? "bad" : "both";
      draw(); KD.sfx("lock", { gain: 0.45 });
      if (!KD.reduced) gsap.from(student.querySelector('[data-n="' + t.n + '"] .grade'), { scale: 1.9, opacity: 0, duration: 0.5, ease: "cut" });
    }
    function badge(t) {
      if (t.state === "graded") return h("b.grade", t.grade);
      if (t.state === "lost") return h("b.grade.grade--lost", h("s", t.n === 1 ? S.first.grade : "–"));
      return h("span.wait", S.queued);
    }
    function draw() {
      var next = st.takes.length + 1, w = waiting(), full = next > MAX;
      student.replaceChildren(
        h("p.line", S.line),
        h("ol.takes", st.takes.map(function (t) {
          return h("li.take", { "data-n": t.n, "data-state": t.state },
            h("div.take__top", h("span.take__n", S.takeN(t.n)), trace(t.n), badge(t)),
            t.state === "graded" ? h("p.take__note", t.note) : t.state === "lost" ? h("p.take__note.take__note--lost", S.lost) : null);
        })),
        full ? h("p.dim", w ? null : S.full) : h("div.take.take--next", h("div.take__top", h("span.take__n", S.takeN(next)), trace(next))),
        h("div.pane__foot", h("button.btn.btn--solid", { type: "button", disabled: full || !!w, onclick: submit }, S.submit(Math.min(next, MAX)))));

      var job;
      if (w) {
        var ta = h("textarea.field", { rows: 2, maxlength: 80, "aria-label": S.notes });
        ta.value = st.custom != null ? st.custom : KD.t(S.presets[st.note]);
        ta.addEventListener("input", function () { st.custom = ta.value; });
        var go = h("button.btn.btn--solid", { type: "button", disabled: !st.pick, onclick: give }, function () { return st.pick ? S.give : S.chooseGrade; });
        job = [
          h("div.job", h("div.take__top", h("span.take__n", S.takeN(w.n)), trace(w.n), h("span.wait", S.queueTitle))),
          h("div.stack", h("span.lab", S.pick), h("div.grades", { role: "group", "aria-label": S.pick }, GRADES.map(function (g) {
            return h("button", { type: "button", "aria-pressed": String(st.pick === g), onclick: function () { st.pick = g; KD.sfx("tick", { gain: 0.4, rate: 0.9 + GRADES.indexOf(g) * 0.06 }); draw(); var b = teacher.querySelector('[aria-pressed="true"]'); if (b) b.focus({ preventScroll: true }); } }, g);
          }))),
          h("label.stack", h("span.lab", S.notes), ta),
          h("div.pane__foot", go)
        ];
      } else job = [h("p.empty", S.queueEmpty)];
      teacher.replaceChildren.apply(teacher, job);

      var rows = st.bind === "take" ? st.takes : st.takes.slice(-1);
      var stateOf = { graded: S.stGraded, queued: S.stQueued, lost: S.stLost };
      table.replaceChildren(h("table", h("thead", h("tr", h("th", S.colTake), h("th", S.colState), h("th", S.colGrade))),
        h("tbody", rows.map(function (t) { return h("tr", { "data-state": t.state }, h("td", String(t.n)), h("td", stateOf[t.state]), h("td", t.grade || "null")); }))));
      check.dataset.k = st.stage;
      check.replaceChildren(h("i", { "aria-hidden": "true" }), h("span", { idle: S.okBefore, kept: S.okKept(st.takes[0].grade), both: S.okBoth, bad: S.bad }[st.stage]));
    }
    KD.onLang(draw); draw();

    var body = h("div.bench.edu",
      h("div.bench__top", h("h3.bench__h", S.h), h("div.stack", h("span.lab", S.bind), bind.el)),
      h("div.edu__grid",
        h("section.pane", h("h4.pane__h", S.student), student),
        h("section.pane.pane--mid", h("h4.pane__h", S.table), table, check, h("button.btn.btn--quiet", { type: "button", onclick: function () { st = fresh(); draw(); KD.sfx("tap", { gain: 0.35 }); } }, U.reset)),
        h("section.pane", h("h4.pane__h", S.teacher), teacher)),
      h("p.note", U.sample));
    return { body: body };
  });
})();
