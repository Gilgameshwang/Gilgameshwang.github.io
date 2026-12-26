/* voice-lab: one Mandarin line on a millisecond ruler, undirected and directed.
   The gap after 代码 is a handle. Playback clicks each beat with recorded foley. */
(function () {
  "use strict";
  var KD = window.KD, SN = window.SN, h = KD.h, S = window.SITE.voice, U = window.SITE.ui;
  var AXIS = 2900;

  KD.bench("voice-lab", function (p) {
    var beats = p.spec.beats;
    var gapAt = beats.findIndex(function (b) { return b.gap > 0; }), GAP = beats[gapAt].gap;
    var st = { gap: GAP, pitch: 100, on: "b" }, playing = null;
    var syll = beats.reduce(function (n, b) { return n + b.w.length; }, 0), voiced = beats.reduce(function (n, b) { return n + b.d; }, 0);
    // A keeps the same speaking time and spreads it evenly. B is the direction sheet.
    function plan(id) {
      return SN.beatPlan(beats.map(function (b, i) {
        return id === "a" ? { w: b.w, d: Math.round(voiced / syll * b.w.length), gap: 0, s: false, p: [0.5, 0.5] }
          : { w: b.w, d: b.d, gap: i === gapAt ? st.gap : 0, s: b.s, p: b.p.map(function (v) { return 0.5 + (v - 0.5) * st.pitch / 100; }) };
      }));
    }
    function lane(id, name, sub) {
      var row = h("div.lane__beats"), ph = h("i.ph", { "aria-hidden": "true" }), curve = h("svg.lane__pitch", { viewBox: "0 0 " + AXIS + " 100", preserveAspectRatio: "none", "aria-hidden": "true" }), path = h("path");
      curve.appendChild(path);
      var L = { id: id, chars: [], cells: [] };
      beats.forEach(function (b, i) {
        var cell = h("span.beat");
        b.w.split("").forEach(function (ch) { var e = h("span", ch); cell.appendChild(e); L.chars.push({ el: e, i: i, s: id === "b" && b.s }); });
        row.appendChild(cell); L.cells.push(cell);
      });
      if (id === "b") {
        L.gap = h("button.gap", { type: "button", "aria-label": S.pause }, h("span.gap__v"), h("i.gap__grip", { "aria-hidden": "true" }));
        row.appendChild(L.gap);
      }
      L.ph = ph; L.path = path;
      L.btn = h("button.lane__play", { type: "button", onclick: function () { play(id); } }, h("i.tri", { "aria-hidden": "true" }), h("span", id === "a" ? S.playA : S.playB));
      L.total = h("b.mono");
      L.el = h("div.lane.lane--" + id, h("div.lane__head", h("p", h("strong", name), h("span", sub)), h("p.lane__len", L.total), L.btn), h("div.lane__track", { lang: "zh-Hans" }, curve, row, ph));
      return L;
    }
    var A = lane("a", S.a, S.aSub), B = lane("b", S.b, S.bSub);
    var ruler = h("div.ruler", { "aria-hidden": "true" });
    for (var t = 0; t <= AXIS; t += 100) ruler.appendChild(h("i", { style: { left: t / AXIS * 100 + "%" }, "data-major": t % 500 === 0 }, t % 500 === 0 ? h("b", String(t)) : null));
    ruler.appendChild(h("em", "ms"));

    var num = h("b"), verdict = h("p.verdict", { role: "status" });
    var gapR = KD.range({ label: S.pause, min: 0, max: 480, step: 10, value: GAP, detent: GAP, format: function (v) { return v + " ms"; }, onInput: function (v) { st.gap = v; draw(); } });
    var pitchR = KD.range({ label: S.pitch, min: 0, max: 150, step: 5, value: 100, detent: 100, format: function (v) { return v + "%"; }, onInput: function (v) { st.pitch = v; draw(); } });

    function draw() {
      [A, B].forEach(function (L) {
        var P = L.plan = plan(L.id), d = "";
        P.items.forEach(function (it, i) {
          L.cells[i].style.left = it.t0 / AXIS * 100 + "%"; L.cells[i].style.width = it.b.d / AXIS * 100 + "%";
          var y0 = 92 - it.b.p[0] * 84, y1 = 92 - it.b.p[1] * 84, m = (it.t0 + it.t1) / 2;
          d += "M" + it.t0 + " " + y0 + "C" + m + " " + y0 + " " + m + " " + y1 + " " + (it.t1 - 8) + " " + y1;
        });
        L.path.setAttribute("d", d);
        L.chars.forEach(function (c) { var it = P.items[c.i], k = L.chars.filter(function (x) { return x.i === c.i; }); c.at = it.t0 + (k.indexOf(c) + 0.5) / k.length * it.b.d; });
        L.total.textContent = (P.total / 1000).toFixed(2) + " s";
        rest(L);
      });
      var g = B.plan.items[gapAt];
      B.gap.style.left = g.t1 / AXIS * 100 + "%"; B.gap.style.width = Math.max(st.gap, 1) / AXIS * 100 + "%";
      B.gap.firstChild.textContent = st.gap; B.gap.classList.toggle("is-tight", st.gap < 130);
      num.textContent = st.gap;
      verdict.textContent = KD.phrase(S.verdict[st.gap < 40 ? 0 : st.gap < 150 ? 1 : st.gap <= 330 ? 2 : 3]);
    }
    // At rest the stressed words stay a little heavier, so the direction is readable without playing.
    function rest(L) { L.chars.forEach(function (c) { c.w = null; c.el.style.fontWeight = c.s ? 700 : 340; }); L.ph.style.opacity = 0; }

    function play(id) {
      if (playing) { var was = playing.id; playing.stop(); if (was === id) return; }
      var L = id === "a" ? A : B, start = performance.now() + 90, next = 0, raf = 0;
      L.ph.style.opacity = 1; L.btn.classList.add("is-on"); L.btn.lastChild.textContent = KD.t(U.stop);
      (function step() {
        var ms = performance.now() - start, P = L.plan;
        while (next < P.items.length && ms >= P.items[next].t0) {
          var b = P.items[next].b; KD.sfx("tick", { force: true, gain: b.s ? 1 : 0.38, rate: 0.7 + (b.p[0] + b.p[1]) / 2 * 0.8 }); next++;
        }
        L.ph.style.left = KD.clamp(ms, 0, P.total) / AXIS * 100 + "%";
        KD.swell(L.chars, ms, { width: 130 });
        if (ms < P.total + 260) raf = requestAnimationFrame(step); else playing.stop();
      })();
      playing = { id: id, stop: function () { cancelAnimationFrame(raf); playing = null; L.btn.classList.remove("is-on"); L.btn.lastChild.textContent = KD.t(id === "a" ? S.playA : S.playB); rest(L); } };
    }
    var sound = h("button.btn.btn--quiet.voice__snd", { type: "button", onclick: function () { KD.setSound(true); } }, U.soundHint);
    KD.onSound(function (on) { sound.hidden = on; });
    KD.onLang(draw);

    var body = h("div.bench.voice",
      h("div.voice__top",
        h("div", h("h3.bench__h", S.h), h("p.bench__p", S.gloss)),
        h("p.voice__num", num, h("span", "ms"), h("small", S.silence))),
      h("div.voice__score", A.el, B.el, ruler),
      h("div.voice__ctl", gapR.el, pitchR.el, h("div.voice__say", verdict, sound)));
    draw();
    return {
      body: body, dark: true,
      mount: function () {
        // Draggable reads the pixel delta; the gap itself is laid out in milliseconds.
        var from = 0;
        Draggable.create(document.createElement("div"), {
          type: "x", trigger: B.gap, cursor: "ew-resize", activeCursor: "ew-resize", minimumMovement: 2,
          onPress: function () { from = st.gap; gsap.set(this.target, { x: 0 }); this.update(); },
          onDrag: function () {
            var v = KD.clamp(Math.round((from + this.x / B.el.querySelector(".lane__track").offsetWidth * AXIS) / 10) * 10, 0, 480);
            if (Math.abs(v - GAP) <= 12) v = GAP;
            if (v !== st.gap) { KD.sfx(v === GAP ? "lock" : "tick", { gain: v === GAP ? 0.4 : 0.22, rate: 0.9 + v / 1200 }); st.gap = v; gapR.set(v); draw(); }
          }
        });
        B.gap.addEventListener("keydown", function (e) {
          var s = { ArrowRight: 10, ArrowLeft: -10 }[e.key]; if (!s) return;
          e.preventDefault(); st.gap = KD.clamp(st.gap + s, 0, 480); gapR.set(st.gap); draw(); KD.sfx("tick", { gain: 0.25 });
        });
        if (!KD.reduced) ScrollTrigger.create({ trigger: B.el, start: "top 55%", once: true, onEnter: function () { if (!playing) play("b"); } });
      }
    };
  });
})();
