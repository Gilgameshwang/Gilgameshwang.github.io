/* motion-engine: pinned, scroll-linked frame scrub of the real reel, then a
   three-format title morph driven by an editable spring. */
(function () {
  "use strict";
  var KD = window.KD, SN = window.SN, h = KD.h, S = window.SITE.motion, U = window.SITE.ui;

  KD.bench("motion-engine", function (p, c) {
    var reel = p.media.reel, N = reel.frames, FPS = reel.fps, PROXY_FPS = 30, OPEN = 26;
    var hold = { frame: OPEN, live: false, pinned: false };

    /* ---------- film ---------- */
    var video = h("video", { muted: true, playsinline: true, preload: "none", poster: "site/reel-frame.jpg", tabindex: -1, "aria-hidden": "true" });
    video.muted = true;
    var film = h("div.film__pic", video);

    var bars = h("svg.wave", { viewBox: "0 0 " + p.media.waveform.length * 4 + " 100", preserveAspectRatio: "none", "aria-hidden": "true" });
    var d = p.media.waveform.map(function (v, i) { var a = Math.max(2, v * 0.48); return "M" + (i * 4 + 2) + " " + (50 - a) + "V" + (50 + a); }).join("");
    bars.appendChild(h("path.wave__off", { d: d }));
    var clip = h("rect", { width: 0, height: 100 }), cid = "wave-clip";
    bars.appendChild(h("defs", h("clipPath", { id: cid }, clip)));
    bars.appendChild(h("path.wave__on", { d: d, "clip-path": "url(#" + cid + ")" }));
    var head = h("i.ph", { "aria-hidden": "true" });
    var track = h("div.track", { "aria-label": S.track }, bars, head);
    var chapters = h("ol.chapters", reel.chapters.map(function (ch, i) {
      var next = reel.chapters[i + 1], end = next ? next.f : N;
      return h("li", { style: { left: ch.f / N * 100 + "%", width: (end - ch.f) / N * 100 + "%" } },
        h("button", { type: "button", onclick: function () { go(i ? ch.f + 12 : OPEN); } }, h("span", ch.title)));
    }));
    var big = h("b"), tc = h("span"), lat = h("span", "–");
    var film_ = h("div.film", { "aria-label": S.track },
      h("div.film__stage", film),
      h("div.film__deck.wrap",
        h("div.film__id", h("h2.film__title", KD.pair(c.title)), h("p", S.scrubHint)),
        h("div.film__track", track, chapters),
        h("div.film__read",
          h("p.frame", big, h("span", "/" + N)),
          h("p.mono", tc, h("span", { title: S.proxy }, S.seek, " ", lat)),
          KD.btn(S.playFull, function () { KD.playReel(hold.frame); }, ".btn--solid"))));
    var before = h("div.filmwrap", film_);

    var ctx = null, shown = -1, asked = 0, ready = false, lags = [];
    function sample() {
      try {
        ctx = ctx || h("canvas", { width: 32, height: 18 }).getContext("2d", { willReadFrequently: true });
        ctx.drawImage(video, 0, 0, 32, 18);
        // Median of both edges: type that runs off the frame must not tint the page.
        var px = ctx.getImageData(0, 3, 32, 12).data, s = [[], [], []];
        for (var y = 0; y < 12; y++) for (var k = 0; k < 4; k++) {
          var i = (y * 32 + [0, 1, 30, 31][k]) * 4;
          s[0].push(px[i]); s[1].push(px[i + 1]); s[2].push(px[i + 2]);
        }
        KD.ground.stage = s.map(function (v) { return v.sort(function (a, b) { return a - b; })[v.length >> 1]; });
        if (hold.live) KD.ground.set(KD.ground.stage, hold.pinned);
      } catch (e) { /* file:// taints the canvas: keep the neutral ground */ }
    }
    video.addEventListener("seeked", function () {
      if (asked) { lags.push(performance.now() - asked); if (lags.length > 12) lags.shift(); }
      var m = lags.slice().sort(function (a, b) { return a - b; })[lags.length >> 1] || 0;
      lat.textContent = m < 1 ? "<1 ms" : Math.round(m) + " ms";
      asked = 0; sample();
    });
    // The proxy holds every other master frame.
    function proxyOf(f) { return Math.min(Math.floor(f / 2), N / 2 - 1); }
    function seek() {
      if (!ready || video.seeking) return;
      var want = proxyOf(hold.frame);
      if (want === shown) return;
      shown = want; asked = performance.now();
      video.currentTime = (want + 0.5) / PROXY_FPS;
    }
    var lastChap = -1;
    function paint(f) {
      f = KD.clamp(Math.round(f), 0, N - 1);
      hold.frame = f;
      var q = f / (N - 1);
      clip.setAttribute("width", q * p.media.waveform.length * 4);
      head.style.left = q * 100 + "%";
      // Name the frame that is on screen: the reel counts from 1 and prints its number in the corner.
      var at = proxyOf(f) * 2;
      big.textContent = KD.pad(at + 1, 4); tc.textContent = SN.tc(at, FPS);
      var ci = 0; reel.chapters.forEach(function (ch, i) { if (f >= ch.f) ci = i; });
      if (ci !== lastChap) {
        if (lastChap >= 0 && hold.pinned) KD.sfx("lock", { gain: 0.3 });
        lastChap = ci;
        [].forEach.call(chapters.children, function (li, i) { li.classList.toggle("is-on", i === ci); });
      }
      ctl.value(f, SN.tc(at, FPS) + ", " + KD.t(reel.chapters[ci].title));
    }
    function load() {
      var src = SN.resolve("arsenal/video/motion-reel-scrub.mp4");
      function on() { ready = true; shown = -1; seek(); }
      video.addEventListener("loadeddata", on, { once: true });
      // A blob is seekable on any static host, including ones without range requests.
      fetch(src).then(function (r) { if (!r.ok) throw 0; return r.blob(); })
        .then(function (b) { video.src = URL.createObjectURL(b); video.preload = "auto"; video.load(); })
        .catch(function () { video.src = src; video.preload = "auto"; video.load(); });
    }

    var pin = null, drag = false;
    function yOf(f) { return pin.start + KD.clamp((f - OPEN) / (N - 1 - OPEN), 0, 1) * (pin.end - pin.start); }
    function go(f) { if (pin) KD.glide(yOf(f)); else paint(f); }
    KD.reelTo = function (f) { if (pin) KD.glide(yOf(f)); else before.scrollIntoView(); };
    function move(q) {
      var f = q * (N - 1), was = Math.floor(hold.frame / 20);
      paint(f);
      if (Math.floor(hold.frame / 20) !== was) KD.sfx("tick", { gain: 0.2, rate: 0.85 + q * 0.5 });
      if (pin) KD.jump(yOf(f));
    }
    var ctl = KD.scrub(track, {
      max: N - 1,
      start: function () { drag = true; }, move: move, end: function () { drag = false; },
      key: function (s, big) { var f = hold.frame + s * (big ? FPS : 2); drag = true; paint(f); if (pin) KD.jump(yOf(f)); requestAnimationFrame(function () { drag = false; }); }
    });
    // The picture itself is draggable too.
    // Only sideways movement scrubs, so a thumb can still scroll the page from here.
    var from = 0;
    Observer.create({
      target: film, type: "touch,pointer", dragMinimum: 4,
      onDrag: function (o) {
        var dx = o.x - o.startX, dy = o.y - o.startY;
        if (!drag) { if (Math.abs(dx) <= Math.abs(dy) * 1.2) return; drag = true; from = hold.frame - dx / film.offsetWidth * N * 0.6; }
        move(KD.clamp((from + dx / film.offsetWidth * N * 0.6) / (N - 1), 0, 1));
      },
      onDragEnd: function () { drag = false; }
    });

    /* ---------- three-format morph ---------- */
    var FORMATS = [
      { v: "16:9", w: 16, h: 9, px: "1920 × 1080" }, { v: "1:1", w: 1, h: 1, px: "1080 × 1080" }, { v: "9:16", w: 9, h: 16, px: "1080 × 1920" }
    ];
    var st = { fmt: "16:9", k: 170, c: 14, title: null };
    var stage = h("div.rig__stage"), frame = h("div.rig__frame"), text = h("p.rig__text"), stop = h("i.rig__stop"), tag = h("span.rig__tag.mono");
    var ghosts = FORMATS.map(function (f) { return stage.appendChild(h("i.rig__ghost", { "aria-hidden": "true" })); });
    stage.append(frame, text, tag);
    var words = [];

    function spring(k, c) {
      var w0 = Math.sqrt(k), z = c / (2 * w0), x;
      if (z < 1) { var wd = w0 * Math.sqrt(1 - z * z); x = function (t) { return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + z * w0 / wd * Math.sin(wd * t)); }; }
      else { var r = w0 * Math.sqrt(Math.max(z * z - 1, 1e-6)), a = -z * w0 + r, b = -z * w0 - r; x = function (t) { return 1 - (b * Math.exp(a * t) - a * Math.exp(b * t)) / (b - a); }; }
      var end = 0.12, peak = 0;
      for (var t = 0; t < 4; t += 0.004) { var v = x(t); if (Math.abs(v - 1) > 0.004) end = t + 0.004; if (v - 1 > peak) peak = v - 1; }
      return { x: x, end: Math.min(end, 4), peak: peak };
    }
    var sp = spring(st.k, st.c), curve = h("path.curve__line"), dot = h("circle.curve__dot", { r: 4.5 });
    var CW = 320, CH = 92, PAD = 8, GOAL = 28;
    var plot = h("svg.curve", { viewBox: "0 0 " + CW + " " + CH, "aria-hidden": "true" }, h("line.curve__goal", { x1: 0, x2: CW, y1: GOAL, y2: GOAL }), curve, dot);
    var settle = h("b"), over = h("b");
    function cy(v) { return CH - PAD - v * (CH - PAD - GOAL); }
    function retune() {
      sp = spring(st.k, st.c);
      var n = 140, path = "M0,0", line = "M0 " + cy(0);
      for (var i = 1; i <= n; i++) {
        var q = i / n, v = i === n ? 1 : sp.x(q * sp.end);
        path += " L" + q.toFixed(4) + "," + v.toFixed(4); line += "L" + (q * CW).toFixed(1) + " " + cy(v).toFixed(1);
      }
      CustomEase.create("spring", path);
      curve.setAttribute("d", line);
      dot.setAttribute("cx", CW); dot.setAttribute("cy", cy(1));
      settle.textContent = Math.round(sp.end * 1000) + " ms"; over.textContent = Math.round(sp.peak * 100) + "%";
    }
    function rideDot() {
      var o = { q: 0 };
      gsap.to(o, { q: 1, duration: sp.end, ease: "none", overwrite: true, onUpdate: function () { dot.setAttribute("cx", o.q * CW); dot.setAttribute("cy", cy(o.q >= 1 ? 1 : sp.x(o.q * sp.end))); } });
    }
    function box(f) {
      var W = stage.clientWidth, H = stage.clientHeight, w = Math.min(W, H * f.w / f.h), hh = w * f.h / f.w;
      return { w: w, h: hh, x: (W - w) / 2, y: (H - hh) / 2 };
    }
    function put(el, b, pad) { pad = pad || 0; el.style.left = b.x + pad + "px"; el.style.top = b.y + pad + "px"; el.style.width = b.w - pad * 2 + "px"; el.style.height = b.h - pad * 2 + "px"; }
    function title() { return st.title == null ? KD.t(S.defaultTitle) : st.title; }
    function setWords() {
      var s = title().trim() || KD.t(S.defaultTitle), zh = /[\u3400-\u9fff]/.test(s);
      // Chinese has no spaces to break on: use the visitor's own spaces, else pairs.
      var parts = s.split(/\s+/);
      if (zh && parts.length === 1) parts = s.match(/.{1,2}/g) || [s];
      text.classList.toggle("is-zh", zh);
      text.classList.toggle("is-typed", st.title != null);
      text.textContent = ""; words = [];
      parts.forEach(function (w, i) { var el = h("span.rig__w", w); words.push(el); text.appendChild(el); if (i < parts.length - 1) text.appendChild(document.createTextNode(zh ? "\u200b" : " ")); });
      words[words.length - 1].appendChild(stop);
    }
    function place() {
      var f = FORMATS.find(function (x) { return x.v === st.fmt; }), b = box(f);
      if (!b.w) return;
      FORMATS.forEach(function (x, i) { put(ghosts[i], box(x)); ghosts[i].classList.toggle("is-on", x.v === st.fmt); });
      put(frame, b);
      var pad = Math.max(14, Math.min(b.w, b.h) * 0.07); put(text, b, pad);
      tag.style.left = b.x + pad + "px"; tag.style.top = b.y + pad + "px"; tag.textContent = f.px;
      var lo = 10, hi = b.h, maxH = (b.h - pad * 2) * (f.v === "16:9" ? 0.74 : 0.66), W = b.w - pad * 2;
      for (var i = 0; i < 12; i++) {
        var m = (lo + hi) / 2; text.style.fontSize = m + "px";
        var wide = words.some(function (w) { return w.offsetWidth > W; });
        if (wide || text.firstChild && content() > maxH) hi = m; else lo = m;
      }
      text.style.fontSize = lo + "px";
    }
    function content() { var a = words[0].offsetTop, z = words[words.length - 1]; return z.offsetTop + z.offsetHeight - a; }
    function morph(change) {
      var bits = words.concat(tag), a = Flip.getState(frame), b = Flip.getState(bits);
      change(); place();
      if (KD.reduced) return;
      Flip.from(a, { duration: sp.end, ease: "spring", scale: false });
      Flip.from(b, { duration: sp.end, ease: "spring", scale: true, stagger: 0.018 });
      rideDot();
    }
    function enter() {
      if (KD.reduced) return;
      gsap.fromTo(words, { yPercent: 130, rotation: 3, opacity: 0 }, { yPercent: 0, rotation: 0, opacity: 1, duration: sp.end, ease: "spring", stagger: 0.045, overwrite: true, clearProps: "transform,opacity" });
      gsap.fromTo(stop, { scale: 0 }, { scale: 1, duration: sp.end, ease: "spring", delay: 0.045 * words.length + 0.1, overwrite: true });
      rideDot();
    }
    var input = h("input.field", { type: "text", maxlength: 32, spellcheck: "false", autocomplete: "off", "aria-label": S.input });
    input.value = title();
    input.addEventListener("input", function () { st.title = input.value; setWords(); place(); });
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") enter(); });
    var fmt = KD.seg(S.format, FORMATS.map(function (f) {
      var s = 15 / Math.max(f.w, f.h);
      return { v: f.v, label: f.v, icon: h("i.asp", { "aria-hidden": "true", style: { width: f.w * s + "px", height: f.h * s + "px" } }) };
    }), st.fmt, function (v) { KD.sfx("settle", { gain: 0.35 }); morph(function () { st.fmt = v; }); });
    var kR = KD.range({ label: S.stiffness, min: 40, max: 420, step: 5, value: st.k, detent: 170, onInput: function (v) { st.k = v; retune(); } });
    var cR = KD.range({ label: S.damping, min: 4, max: 40, step: 1, value: st.c, detent: 14, onInput: function (v) { st.c = v; retune(); } });
    [kR, cR].forEach(function (r) { r.input.addEventListener("change", enter); });
    var body = h("div.bench.rig",
      h("div.rig__side",
        h("div.rig__a", h("h3.bench__h", S.h), h("p.bench__p", S.p),
        h("label.stack", h("span.lab", S.input), input),
        h("div.stack", h("span.lab", S.format), fmt.el)),
        h("div.rig__b", kR.el, cR.el,
        h("div.curvebox", plot, h("p.curve__cap", h("span", S.settle, " ", settle), h("span", S.overshoot, " ", over))),
        KD.btn(U.replay, enter))),
      stage,
      h("p.note", S.note));
    retune();
    KD.onLang(function () { if (st.title == null) { input.value = title(); } setWords(); place(); });

    return {
      before: before, body: body, bare: true,
      mount: function () {
        paint(OPEN); setWords(); place();
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
        new ResizeObserver(place).observe(stage);
        KD.near(before, load, "150% 0px");
        KD.visible(before, function (v) { if (v) gsap.ticker.add(seek); else gsap.ticker.remove(seek); });

        // The pin comes first: every later trigger has to measure its spacer.
        pin = ScrollTrigger.create({
          trigger: film_, start: "top top", end: function () { return "+=" + N * (innerWidth < 760 ? 2 : 3); }, pin: true, anticipatePin: 1,
          onToggle: function (s) { hold.pinned = s.isActive; },
          onUpdate: function (s) { if (!drag) paint(OPEN + s.progress * (N - 1 - OPEN)); }
        });
        function live(on) { hold.live = on; if (on) { if (KD.ground.stage) KD.ground.set(KD.ground.stage); } else KD.ground.set(null); }
        ScrollTrigger.create({ trigger: before, start: "top 62%", end: "bottom 38%", onToggle: function (s) { live(s.isActive); } });
        // Approach: the first word is already moving when the film arrives.
        ScrollTrigger.create({ trigger: before, start: "top 85%", end: "top top", onUpdate: function (s) { if (!drag && !hold.pinned) paint(s.progress * OPEN); } });
        if (!KD.reduced) ScrollTrigger.create({ trigger: stage, start: "top 60%", once: true, onEnter: enter });
      }
    };
  });

  /* ---------- full-quality player: 1080p60 master, with a live presentation count ---------- */
  KD.playReel = function (frame) {
    var reel = SN.project("motion-engine").media, dlg = document.getElementById("player");
    var v = h("video", { controls: true, playsinline: true, src: SN.resolve(reel.video), poster: SN.resolve(reel.poster) });
    var fps = h("b", "–"), drop = h("b", "0"), stamps = [], done = false;
    dlg.replaceChildren(h("div.player", h("div.player__bar", h("p", S.playerTitle),
      h("p.mono", fps, " fps ", S.presented, h("span.player__drop", drop, " ", S.dropped)),
      KD.btn(U.close, function () { dlg.close(); })), v));
    function tick(now, meta) {
      if (done) return;
      stamps.push([now, meta.presentedFrames]); if (stamps.length > 45) stamps.shift();
      var a = stamps[0], z = stamps[stamps.length - 1];
      if (stamps.length > 20) fps.textContent = ((z[1] - a[1]) / (z[0] - a[0]) * 1000).toFixed(1);
      if (v.getVideoPlaybackQuality) drop.textContent = v.getVideoPlaybackQuality().droppedVideoFrames;
      v.requestVideoFrameCallback(tick);
    }
    if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(tick);
    v.addEventListener("seeking", function () { stamps = []; });
    v.addEventListener("pause", function () { stamps = []; });
    v.addEventListener("loadedmetadata", function () {
      var t = (frame || 0) / reel.reel.fps;
      if (t < v.duration - 1.5 && v.seekable.length && v.seekable.end(0) > t) v.currentTime = t;
    }, { once: true });
    dlg.addEventListener("close", function () { done = true; var f = Math.round(v.currentTime * reel.reel.fps); v.pause(); v.removeAttribute("src"); v.load(); dlg.replaceChildren(); if (KD.smoother) KD.smoother.paused(false); if (f > 40 && frame != null) KD.reelTo(f); }, { once: true });
    if (KD.smoother) KD.smoother.paused(true);
    dlg.showModal(); v.play().catch(function () { /* the visible controls remain */ });
  };
})();
