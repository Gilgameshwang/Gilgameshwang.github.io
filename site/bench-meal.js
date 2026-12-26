/* campus-meal: seven deploys assemble the interface, then the postmortem puts the
   visitor in the lunch queue and times them. Next version: one tap. */
(function () {
  "use strict";
  var KD = window.KD, h = KD.h, S = window.SITE.meal, U = window.SITE.ui;
  var STOPS = 9; // 7 deploys, the counter, the next version
  // The week takes the first 62% of the line. What came after the week stands apart from it.
  function pos(i) { return i < 7 ? i / 6 * 0.62 : i === 7 ? 0.81 : 1; }
  function nearest(q) { var b = 0; for (var i = 1; i < STOPS; i++) if (Math.abs(pos(i) - q) < Math.abs(pos(b) - q)) b = i; return b; }

  KD.bench("campus-meal", function (p) {
    var st = { at: 7, step: 0, t0: 0, taps: 0, best: { old: null, next: null }, done: false }, raf = 0;
    var track = h("div.week__track", { "aria-label": S.scrub }), ph = h("i.ph", { "aria-hidden": "true" });
    for (var i = 0; i < STOPS; i++) track.appendChild(h("i.week__stop" + (i > 6 ? ".week__stop--post" : ""), { style: { left: pos(i) * 100 + "%" } }));
    track.appendChild(ph);
    var names = h("ol.week__names", [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (i) {
      return h("li", { style: { left: pos(i) * 100 + "%" } }, h("button", { type: "button", onclick: function () { to(i); } }, i < 7 ? String(i + 1) : i === 7 ? S.counter : S.next));
    }));
    var title = h("p.meal__title"), copy = h("p.meal__copy"), screen = h("div.phone__in"), clock = h("p.phone__clock.mono");
    var tOld = h("dd"), tNew = h("dd");
    var ctl = KD.scrub(track, { max: STOPS - 1, move: function (q) { to(nearest(q)); }, key: function (d) { to(st.at + d); } });

    function to(i) {
      i = KD.clamp(i, 0, STOPS - 1); if (i === st.at && screen.firstChild) return;
      KD.sfx(i > 6 && st.at <= 6 ? "lock" : "tick", { gain: 0.35, rate: 0.85 + i * 0.05 });
      st.at = i; st.step = 0; st.taps = 0; st.t0 = 0; st.done = false; draw(true);
    }
    function row(label, opts, on, tap) {
      return h("div.ui__row", h("span", label), h("div.ui__opts", opts.map(function (o, i) { return h("button", { type: "button", tabindex: tap ? 0 : -1, "aria-pressed": String(on === i), onclick: tap || null }, o); })));
    }
    function dish(btn) { return h("div.ui__dish", h("i.ui__plate", { "aria-hidden": "true" }), h("strong", S.dish), h("span", S.dishSub), btn); }

    // Deploys 1 to 7: the same screen, one layer more resolved each time.
    function build(n) {
      var parts = [h("p.ui__h", p.title), row(S.steps[2], S.opts[2], 0), row(S.steps[3], S.opts[3], 0), row(S.steps[4], S.opts[4], 0), dish(h("button", { type: "button", tabindex: -1 }, S.ate))];
      var el = h("div.ui.ui--build", { "data-n": n, inert: true }, parts);
      parts.forEach(function (x, i) { if (i < n - 1) x.classList.add("is-solid"); });
      return el;
    }
    function tap() {
      if (!st.t0) { st.t0 = performance.now(); tick(); }
      st.taps++; st.step++; KD.sfx("tap", { gain: 0.4 });
      if (st.step >= (st.at === 7 ? 6 : 1)) {
        st.done = true; cancelAnimationFrame(raf);
        var r = { ms: performance.now() - st.t0, taps: st.taps }; st.best[st.at === 7 ? "old" : "next"] = r;
        KD.sfx("lock", { gain: 0.5 });
      }
      draw(true);
      var b = screen.querySelector("[data-tap]"); if (b) b.focus({ preventScroll: true });
    }
    function tick() { cancelAnimationFrame(raf); (function f() { if (st.done || !st.t0) return; clock.textContent = ((performance.now() - st.t0) / 1000).toFixed(1) + " " + KD.t(S.sec); raf = requestAnimationFrame(f); })(); }
    function counter() {
      if (st.done) return h("div.ui.ui--done", dish(null));
      if (st.step < 2) return h("div.ui.ui--home", h("button.ui__big", { type: "button", "data-tap": "", onclick: tap }, S.steps[st.step]));
      if (st.step < 5) return h("div.ui", h("p.ui__h", p.title), row(S.steps[st.step], S.opts[st.step], -1, tap));
      return h("div.ui", dish(h("button", { type: "button", "data-tap": "", onclick: tap }, S.ate)));
    }
    // Both clocks run from the first tap to an answer. Here that is the same tap.
    function nextUp() { return st.done ? h("div.ui.ui--done", dish(null)) : h("div.ui.ui--home", h("button.ui__big.ui__big--app", { type: "button", "data-tap": "", onclick: tap }, S.openApp)); }

    function fmt(r) { return r ? (r.ms / 1000).toFixed(1) + " " + KD.t(S.sec) + (KD.lang === "zh" ? "，" : ", ") + r.taps + " " + (KD.lang === "en" && r.taps === 1 ? "tap" : KD.t(S.taps)) : KD.t(S.notYet); }
    function draw(anim) {
      var i = st.at, r = p.retro;
      ph.style.left = pos(i) * 100 + "%";
      ctl.value(i, KD.t(i < 7 ? S.deploy(i + 1) : i === 7 ? S.counter : S.next));
      [].forEach.call(names.children, function (li, k) { li.classList.toggle("is-on", k === i); });
      title.textContent = KD.phrase(i < 7 ? r.shipped : i === 7 ? r.observed : r.lesson);
      copy.textContent = KD.t(i < 7 ? S.building : i === 7 ? S.tryIt : S.tryNext);
      screen.replaceChildren(i < 7 ? build(i + 1) : i === 7 ? counter() : nextUp());
      clock.textContent = i < 7 ? KD.t(S.deploy(i + 1)) : st.done ? fmt(st.best[i === 7 ? "old" : "next"]) : st.t0 ? clock.textContent : "0.0 " + KD.t(S.sec);
      tOld.textContent = fmt(st.best.old); tNew.textContent = fmt(st.best.next);
      if (anim && !KD.reduced) {
        gsap.from([title, copy], { y: 10, opacity: 0, duration: 0.45, stagger: 0.05, overwrite: true, clearProps: "all" });
        if (i > 6) gsap.from(screen.firstChild, { x: st.step ? 24 : 0, opacity: 0, duration: 0.3 });
      }
    }
    KD.onLang(function () { draw(false); }); draw(false);
    var link = p.links[0];
    var body = h("div.bench.meal",
      h("h3.bench__h", S.h),
      h("div.week", h("p.week__cap", h("span", S.week)), track, names),
      h("div.meal__grid",
        h("div.meal__say", title, copy, h("a.btn.btn--solid", { href: link.href, target: "_blank", rel: "noopener" }, U.openLive, h("span", { "aria-hidden": "true" }, " ↗"))),
        h("div.phone", clock, screen),
        h("div.meal__score", h("span.lab", S.yours), h("dl", h("div", h("dt", S.counter), tOld), h("div", h("dt", S.next), tNew)), KD.btn(U.reset, function () { st.best = { old: null, next: null }; st.step = st.taps = st.t0 = 0; st.done = false; draw(true); }, ".btn--quiet"))),
      h("p.note", S.mock));
    return { body: body };
  });
})();
