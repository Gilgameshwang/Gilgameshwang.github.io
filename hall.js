/* The entry hall: one folded screen with every work on it. fold.js draws it, this file decides where every leaf is.

   Three ways through, and none of them is long
     look     all thirteen are on the sheet from the first frame: a painted sliver, a number and a name each
     open     point at a leaf, turn the wheel by one notch, or press an arrow key. It opens flat and its film runs
     walk in  click it. The camera goes into the picture, and the picture gives way to the room it belongs to
   Esc, the mark and the strip under every room lead back out through the same picture.

   Every leaf has a critically damped spring of its own, so a sweep of the hand runs through the sheet as a wave, and
   because all of them share one constant the sheet keeps its length to the pixel. The layout the springs aim for is
   also what the pointer is tested against, so a leaf never slides away from the hand that opened it.

   Where there is no corridor (phones, the reading view, no WebGL) the same markup folds with CSS transforms, and the
   open leaf carries the live cover from live.js. */
(function () {
  "use strict";
  var SN = window.SN, clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); }, mix = function (a, b, t) { return a + (b - a) * t; };
  var smooth = function (a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var ZF = window.SNFold ? window.SNFold.ZF : 2200, FLOOR = 1240, DEPTH = .46, OMEGA = 10.5, INTO = .66, THROUGH = .62;     // how deep a fold goes, the springs, seconds into the picture and through it
  // where a painting is cut when only a sliver of it shows
  var FOCUS = { "voice-edu-platform": .315, "chinatour-promo-v2": .21, "campus-twin": .44, "naiguang": .47, "homespun": .5, "inkbloom": .49, "ai-atelier": .42, "yifang": .37, "motion-engine": .36, "voice-lab": .31, "resilient-ops": .42, "dual-rag": .6, "campus-meal": .3 };
  // a night scene needs more light than a bright one to be seen as a sliver
  var LIFT = { "naiguang": 2.1, "chinatour-promo-v2": 1.45, "yifang": 1.35, "campus-twin": 1.12 };
  // which film runs on a leaf, and where it starts and turns back
  function filmOf(p) { var m = p.media || {}, s = m.screen; return m.surfaces ? { src: m.surfaces.tour.clip } : m.flights ? { src: m.flights[1].clip } : s && s.clip ? { src: s.clip, at: { "chinatour-promo-v2": 2, "naiguang": 8.6, "homespun": 13 }[p.id] || 0 } : m.passes && m.passes.clip ? { src: m.passes.clip, to: 4.4 } : p.id === "motion-engine" ? { src: m.video } : null; }

  function create(o) {
    var L = o.L, T = o.T, esc = o.esc, P = SN.projects, N = P.length + 1, MID = N >> 1, REDUCED = o.REDUCED;
    var pad2 = function (n) { return (n < 10 ? "0" : "") + n; };
    // q: which leaf is open, may rest between two while the wheel turns. D: 0 in the hall, 1 when the picture fills the window, 2 in the room
    var H = { q: 0, cur: 0, u: 0, uv: 0, D: 0, dir: 0, to: 0, over: 0, last: -1e9, idle: 0, awake: false, shown: false };
    var S = [], V = { x: 0, w: 0, open: 1, slim: 1, high: 1, top: 0, floor: 0, s0: 1, eye: 0 }, el = {}, M = { mode: "", W: 1, H: 1, U: 1, CX: 0, CY: 0 };
    for (var i = 0; i < N; i++) S.push({ o: 0, v: 0, a: 0, b: 0, dep: 0, crop: .1, focus: i ? FOCUS[P[i - 1].id] || .5 : .3, lift: i ? LIFT[P[i - 1].id] || 1 : 1, flat: 0, hot: 0, hv: 0, wet: 0, at: [.5, .5] });
    var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    function name(p) { return T((p.room || {}).name || p.title); }
    function wing(p) { return (SN.wings || []).filter(function (w) { return w.id === p.wing; })[0]; }
    function tag(p) { var s = p.media && p.media.screen; return s && s.tag ? T(s.tag) : ""; }

    /* ---------------------------------------------------------------- markup, the same for every view */
    function html(reel) {
      var me = SN.person, ws = (SN.wings || []).filter(function (w) { return P.some(function (p) { return p.wing === w.id; }); });
      return '<div class="hall" id="hall"><div class="hall__id"><p class="role">' + esc(T(me.role)) + "</p><h1>" + esc(T(me.name)) + '<i aria-hidden="true"></i></h1><p class="say">' + o.clauses(T(me.headline)) + '</p></div><div class="hall__go"><p class="hook">' + esc(T(me.hook)) + '</p><div class="cta"><button type="button" class="btn btn--ink" data-go="' + o.contact() + '">' + L("Get in touch", "联系我") + '</button><a class="btn" href="resume.html?lang=' + o.lang() + '">' + L("One-page résumé", "一页履历") + "</a></div></div>" +
        '<div class="fold" id="fold"><h2 class="vh">' + L("All thirteen works", "全部十三件作品") + '</h2><ol class="fold__l"><li class="leaf leaf--reel" data-leaf="0"><button type="button" class="leaf__b" aria-label="' + esc(L("Motion reel", "动效样片")) + '"><span class="leaf__p"></span><span class="leaf__t"><b aria-hidden="true">▶</b><span>' + L("Motion reel", "动效样片") + "</span></span></button></li>" +
        P.map(function (p, i) { var w = wing(p); return '<li class="leaf" data-leaf="' + (i + 1) + '" data-live-manual><button type="button" class="leaf__b" aria-label="' + esc(pad2(i + 1) + " " + name(p) + L(". ", "。") + T(p.short || p.summary)) + '"><span class="leaf__p"></span><span class="leaf__t"><b>' + pad2(i + 1) + "</b><span>" + esc(name(p)) + '</span><i>' + esc(w ? T(w.short || w.name) : "") + '</i></span></button><div class="leaf__c"></div></li>'; }).join("") + "</ol></div>" +
        '<ul class="fold__w" id="fold-w">' + ws.map(function (w) { return '<li data-w="' + w.id + '"><i></i><span>' + esc(T(w.short || w.name)) + "</span></li>"; }).join("") + "</ul>" +
        '<div class="cap" id="cap"></div>' + reel + "</div>";
    }
    function caption(i) {
      if (!i) return ""; var p = P[i - 1], f = (p.facts || [])[0], t = tag(p);
      return '<div class="cap__t"><h3><b>' + pad2(i) + "</b>" + esc(name(p)) + "</h3><p>" + esc(T(p.short || p.summary)) + (t ? '<span class="cap__k">' + esc(t) + "</span>" : "") + "</p></div>" + (f ? '<p class="cap__f"><b>' + o.fig(f.value) + "</b><span>" + esc(T(f.label)) + "</span></p>" : "") + '<button type="button" class="btn btn--ink" data-dive="' + i + '">' + L("Walk in", "走进去") + "</button>";
    }
    function bind() {
      el = { root: $("#hall"), fold: $("#fold"), cap: $("#cap"), take: $("#take"), id: $(".hall__id"), go: $(".hall__go"), wings: $$("#fold-w li") }; el.leaf = $$("#fold .leaf"); el.txt = el.leaf.map(function (x) { return $(".leaf__t", x); }); el.pic = el.leaf.map(function (x) { return $(".leaf__p", x); });
      el.said = -1; H.live = -1; $$("[data-dive]", el.root).forEach(function () {});
      el.leaf.forEach(function (x, i) {
        var b = $(".leaf__b", x); b.addEventListener("focus", function () { if (b.matches(":focus-visible")) open(i, [.5, .45]); });
        b.addEventListener("click", function (e) { if (M.mode !== "3d") { if (i !== H.cur) open(i, [.5, .4]); else if (i) o.goRoom(i); return; } if (e.detail === 0) press(i, [.5, .5]); });       // from the keyboard
        b.addEventListener("pointerenter", function (e) { if (M.mode !== "3d" && e.pointerType === "mouse" && V.wide) open(i, [.5, .4]); });
      });
      // the sheet takes the pointer as a whole and looks up the leaf in the layout it is heading for
      var from = null; function spot(e, i) { var s = S[i], x = at(e.clientX), a = rest(i); return [clamp((x - a) / V.open, 0, 1), clamp((e.clientY - V.top) / (V.high * V.s0), 0, 1)]; }
      el.fold.addEventListener("pointermove", function (e) { if (M.mode !== "3d" || e.pointerType === "touch" || H.D || o.held()) return; if (Math.abs(e.movementX) + Math.abs(e.movementY) < 1) return; touch(); var i = hit(e.clientX); if (i !== H.cur || H.q !== i) open(i, spot(e, i)); });
      el.fold.addEventListener("pointerdown", function (e) { if (M.mode !== "3d" || e.button) return; e.stopPropagation(); from = [e.clientX, e.clientY]; });
      el.fold.addEventListener("pointerup", function (e) { if (M.mode !== "3d" || !from || Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 12) { from = null; return; } from = null; var i = hit(e.clientX); if (e.pointerType === "touch" && i !== H.cur) open(i, spot(e, i)); else press(i, spot(e, i)); });
    }
    function press(i, where) { if (!i) { if (H.cur) open(0, where); return; } o.sfx("tap"); o.goRoom(i); }

    /* ---------------------------------------------------------------- layout */
    function measure(m) {
      M = m; var U = m.U, css = m.mode !== "3d"; if (!el.root) return; el.root.classList.toggle("is-css", css); H.awake = false;
      if (css) { bare(); columns(); return; }
      var side = Math.round(Math.max(14, 18 * U)), low = Math.round(154 * clamp(U, .62, 1.25)), head = Math.round(288 * U);
      V.w = m.W - 2 * side; V.x = side - m.CX; var h = Math.min(m.H - 56 - head - low, V.w * .52 * 9 / 16); V.open = Math.round(h * 16 / 9); V.slim = (V.w - V.open) / (N - 1); V.floor = m.H - low; V.top = Math.round(V.floor - h); V.s0 = o.F / ZF * U; V.high = h / V.s0; V.eye = FLOOR - (V.floor - m.CY) / V.s0; V.wide = true;
      var st = el.root.style; st.setProperty("--open", V.open + "px"); st.setProperty("--high", Math.round(h) + "px"); st.setProperty("--slim", V.slim.toFixed(1) + "px"); st.setProperty("--top", V.top + "px"); st.setProperty("--floor", V.floor + "px"); st.setProperty("--side", side + "px"); st.setProperty("--strip", V.w + "px"); pose(true);
    }
    // the column views lay the hall out in the flow, so nothing the corridor wrote may stay behind
    function bare() { [el.id, el.go, el.fold, el.cap, el.take].concat(el.wings, el.txt).forEach(function (n) { if (n) { n.style.opacity = n.style.transform = ""; n._t = n._a = undefined; } }); if (el.wings[0]) el.wings[0].parentNode.style.opacity = ""; el.leaf.forEach(function (n) { n._t = undefined; }); el.k = el.sh = el.ca = el.ct = el.ra = undefined; }
    function rest(i) { var x = V.x, f = Math.floor(H.q), r = H.q - f; x += i * V.slim; if (i > f) x += (V.open - V.slim) * (i > f + 1 ? 1 : 1 - r); return x; }        // left ridge of a leaf once everything has settled, from the axis
    function at(px) { return px - M.CX + o.sway() * V.s0; }
    function hit(px) { var x = at(px), q = H.q; for (var i = N - 1; i > 0; i--) if (x >= V.x + i * V.slim + (i > Math.round(q) ? V.open - V.slim : 0)) return i; return 0; }

    /* ---------------------------------------------------------------- opening */
    function touch() { H.idle = performance.now(); if (!H.awake) film(); }
    function open(i, where, now) {
      i = clamp(i, 0, N - 1); H.q = i; if (i !== H.cur) { o.sfx("detent"); turn(i, where); } else if (where && !S[i].wet) S[i].at = where; touch(); if (M.mode !== "3d") { columns(); return; } if (now) S.forEach(function (s, k) { s.o = k === i ? 1 : 0; s.v = 0; }); o.kick();
    }
    function turn(i, where) { H.cur = i; if (where) S[i].at = where; film(); }
    // One notch is one leaf. A trackpad moves the fold by fractions, and it settles on the nearest leaf when the hand stops.
    function wheel(d, now) {
      if (H.D) return true; H.last = now; if ((H.q >= N - 1 && d > 0) || (H.q <= 0 && d < 0)) { H.over += d; if (H.over > 190) { H.over = 0; return false; } armed(); return true; } H.over = 0;
      H.dir = d > 0 ? 1 : -1; H.q = clamp(H.q + d / 112, 0, N - 1); var i = Math.round(H.q); if (i !== H.cur) { o.sfx("detent"); turn(i, [.5 - .46 * H.dir, .5]); } touch(); armed(); o.kick(); return true;
    }
    var timer = 0; function armed() { clearTimeout(timer); timer = setTimeout(function () { H.over = 0; var f = Math.floor(H.q), r = H.q - f; if (r < 1e-4) return; var i = clamp(H.dir > 0 ? (r > .22 ? f + 1 : f) : (r < .78 ? f : f + 1), 0, N - 1); H.q = i; if (i !== H.cur) turn(i, [.5, .5]); o.kick(); }, 150); }

    /* ---------------------------------------------------------------- what runs on the open leaf */
    var videos = {}, board = null, run = -1, paintT = 0, paintAt = 0, mem = {};
    function video(i) {
      if (videos[i] !== undefined) return videos[i]; var f = i ? filmOf(P[i - 1]) : null; if (!f || !f.src) return videos[i] = null; var v = document.createElement("video"); v.muted = true; v.playsInline = true; v.loop = !f.to; v.preload = "auto"; v.disablePictureInPicture = true; v.src = SN.resolve(f.src); v._f = f;
      v.addEventListener("loadedmetadata", function () { if (f.at) v.currentTime = f.at; }, { once: true });
      var next = function (_, m) { if (run === i && !v.paused) { if (f.to && m && m.mediaTime > f.to) v.currentTime = 0; fresh(i, v); } if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(next); }; if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(next); else v.addEventListener("timeupdate", function () { next(0, { mediaTime: v.currentTime }); });
      v.addEventListener("seeked", function () { if (run === i && v.paused) fresh(i, v); }); return videos[i] = v;
    }
    // The leaf that is closing keeps its film until it is nearly shut: there is one texture for all of them.
    function fresh(i, src) {
      var F = o.field(); if (!F || !F.fold || !H.shown) return; var k = F.fold.film; if (k > 0 && k !== i && S[k].o > .10 && S[k].wet > .02) return;
      F.fold.frame(i, src); H.ready = i; if (!o.running()) { if (S[i].wet < 1) o.kick(); else F.tick(); }
    }
    function film() {
      var on = H.shown && !document.hidden && M.mode === "3d" && H.cur > 0 && performance.now() - H.idle < 24000; H.awake = on; clearTimeout(film.t); if (on) film.t = setTimeout(film, 24200 - (performance.now() - H.idle));
      var want = on ? H.cur : -1; if (want === run) { if (on) { var w = videos[run]; if (w && w.paused && !REDUCED) go(w); } return; } var was = run > 0 ? videos[run] : null; if (was) was.pause(); run = want; if (run < 0) return; H.ready = -1;
      var v = video(run); if (v) { if (v.readyState && v._f.at) v.currentTime = v._f.at; if (REDUCED) { if (v.readyState > 1) fresh(run, v); } else go(v); } else { mem = {}; paintT = paintAt = 0; if (SN.covers && SN.covers.has(P[run - 1].id)) { board = board || Object.assign(document.createElement("canvas"), { width: 960, height: 540 }); SN.covers.load(P[run - 1].id); paint(run, 0); } }
      [run + 1, run - 1].forEach(function (k) { if (k > 0 && k < N && videos[k] === undefined) setTimeout(function () { if (Math.abs(run - k) < 2) { var n = video(k); if (n) n.load(); } }, 700); });
    }
    function go(v) { var q = v.play(); if (q && q.catch) q.catch(function () {}); }
    // The engineering works have no film. Their painters from covers.js run on a canvas that follows the hand.
    function paint(i, last) {
      if (run !== i) return; requestAnimationFrame(function (t) {
        if (run !== i || !H.awake) return; var dt = last ? clamp((t - last) / 1000, .001, .05) : 1 / 60, lit = o.lit(), s = S[i], a = M.CX + rest(i), x = clamp((lit[0] - a) / V.open, 0, 1), y = clamp((lit[1] - V.top) / (V.high * V.s0), 0, 1); if (!REDUCED) paintT += dt;
        if (s.o > .12 && (!REDUCED || t - paintAt > 120)) { paintAt = t; SN.covers.draw(board, P[i - 1].id, { h: 1, x: x, y: y, vx: 0, t: paintT, dt: dt, on: true, m: mem }, [960, 540]); fresh(i, board); } paint(i, t);
      });
    }
    document.addEventListener("visibilitychange", film);

    /* ---------------------------------------------------------------- one step, called from the page's only loop */
    function spring(s, k, v, to, dt, w) { var x = s[k] - to, e = Math.exp(-w * dt), c = s[v] + w * x; s[k] = to + (x + c * dt) * e; s[v] = (s[v] - c * w * dt) * e; if (Math.abs(s[k] - to) < 3e-4 && Math.abs(s[v]) < 4e-3) { s[k] = to; s[v] = 0; return false; } return true; }
    // p: how far the camera has walked, in rooms
    function step(dt, p) {
      var busy = false, lit = o.ready(), vis = p < .62; if (vis !== H.shown) { H.shown = vis; film(); if (el.root) el.root.classList.toggle("is-off", !vis); } H.p = p; if (!vis && !H.D) return false;
      if (lit) { if (REDUCED) { H.u = 1; } else if (H.u !== 1) busy = spring(H, "u", "uv", 1, dt, 4.6) || busy; }
      S.forEach(function (s, i) {
        var to = lit && (H.u > .12 || REDUCED) ? Math.max(0, 1 - Math.abs(H.q - i)) : 0; if (REDUCED) { if (s.o !== to) { s.o = to; s.v = 0; } } else if (spring(s, "o", "v", to, dt, OMEGA)) busy = true;
        var hot = i === H.cur ? 1 : 0; if (s.hot !== hot) { s.hot = Math.abs(hot - s.hot) < .01 ? hot : s.hot + (hot - s.hot) * (1 - Math.exp(-dt * 9)); busy = true; }
        // the film comes up once the leaf is mostly open, and goes back under the paint as it folds
        var wet = i === 0 ? (H.cur === 0 && o.reelOn() ? 1 : 0) : i === H.cur && H.ready === i && s.o > .45 ? 1 : 0; if (s.wet !== wet && (wet || i !== H.cur || i === 0)) { s.wet = REDUCED ? wet : clamp(s.wet + (wet ? dt / .85 : -dt / .28), 0, 1); busy = true; }
      });
      if (H.D !== H.to) { var was = H.D, d = H.to > H.D ? 1 : -1; H.D = clamp(H.D + d * dt / (H.D < 1 || (H.D === 1 && d < 0) ? INTO : THROUGH), 0, 2); if ((was - 1) * (H.D - 1) < 0 || (H.D === 1 && was !== 1)) { H.D = d > 0 ? 1.0001 : .9999; o.cut(d > 0); } if (H.D === H.to) { if (H.to === 2) { H.D = H.to = 0; H.room = true; } o.landed(d > 0); } busy = true; }
      pose(false); return busy;
    }
    function pose(force) {
      var n = V.slim, wo = V.open, W = 0, e = REDUCED ? 1 : H.u, w = S.map(function (s, i) { var b = clamp(e * 1.5 - Math.abs(i - MID + .5) / MID * .5, 0, 1), x = mix(6, n, b * b * (3 - 2 * b)) + (wo - n) * s.o; W += x; return x; }), x = V.x + (V.w - W) / 2, g = smooth(.02, .5, H.p || 0), half = V.w / 2 + 90 * M.U;
      S.forEach(function (s, i) {
        var a = x, b = x + w[i]; x = b; if (g > 0) { var t = i < MID ? -half + i * 9 : half - (N - i) * 9; a = mix(a, t, g); b = mix(b, t + 9, g); }
        s.a = a; s.b = b; var z = Math.min(1, (b - a) / wo); s.dep = Math.sqrt(Math.max(0, 1 - z * z)) * wo / 2 / V.s0 * DEPTH; s.flat = smooth(0, 1, s.o); s.crop = mix(Math.min(.5, 1.35 * n / wo), 1, Math.pow(clamp(s.o, 0, 1), .9));
      });
      dom();
    }
    // the page's own text follows the sheet with transforms only
    var was = {};
    function css(node, k, v, id) { if (was[id] === v && node._was === v) return; was[id] = v; node._was = v; node.style[k] = v; }
    function dom() {
      if (!el.root || M.mode !== "3d") return; var here = (1 - smooth(0, .34, H.D)) * (1 - smooth(.01, .16, H.p || 0)), up = smooth(.35, .95, H.u) * here, dx = -o.sway() * V.s0, dy = -o.nod() * V.s0, live = here > .6 && H.u > .9;
      var key = up.toFixed(3); if (el.k !== key) { el.k = key; el.fold.style.opacity = el.cap.parentNode.querySelector(".fold__w").style.opacity = key; el.id.style.opacity = el.go.style.opacity = here.toFixed(3); }
      if (el.on !== live) { el.on = live; el.root.classList.toggle("is-live", live); }
      var sh = "translate3d(" + (dx * .45).toFixed(1) + "px," + (dy * .45).toFixed(1) + "px,0)"; if (el.sh !== sh) { el.sh = sh; el.id.style.transform = el.go.style.transform = sh; }
      S.forEach(function (s, i) { var x = el.leaf[i]; if (!x) return; var t = "translate3d(" + (s.a + M.CX + dx).toFixed(1) + "px," + (V.top + dy).toFixed(1) + "px,0)", a = (1 - smooth(.04, .30, s.o)).toFixed(2); if (x._t !== t) { x._t = t; x.style.transform = t; } var y = el.txt[i]; if (y._a !== a) { y._a = a; y.style.opacity = a; } if (!o.field() && el.pic[i].firstChild) el.pic[i].firstChild.style.transform = "translate3d(" + (-(s.focus * V.open - (s.b - s.a) / 2) * (1 - s.flat)).toFixed(1) + "px,0,0)"; });
      var c = S[H.cur], a = clamp(H.cur ? smooth(.62, .97, c.o) : 0, 0, 1) * up, key2 = a.toFixed(2); if (el.said !== H.cur) { el.said = H.cur; el.cap.innerHTML = caption(H.cur); el.leaf.forEach(function (x, i) { x.classList.toggle("is-open", i === H.cur); }); }
      if (el.ca !== key2) { el.ca = key2; el.cap.style.opacity = key2; el.cap.classList.toggle("is-on", a > .5); } var ct = "translate3d(" + (clamp(c.a, V.x, V.x + V.w - V.open) + M.CX + dx).toFixed(1) + "px," + (V.floor + dy * .8).toFixed(1) + "px,0)"; if (el.ct !== ct) { el.ct = ct; el.cap.style.transform = ct; }
      var ra = (H.cur === 0 ? smooth(.8, .99, S[0].o) : 0) * up, rk = ra.toFixed(2); if (el.ra !== rk) { el.ra = rk; el.take.style.opacity = rk; el.take.classList.toggle("is-on", ra > .5); }
      (SN.wings || []).forEach(function (w, k) { var li = el.wings[k], a = -1, b = 0; if (!li) return; P.forEach(function (p, i) { if (p.wing === w.id) { if (a < 0) a = i + 1; b = i + 1; } }); var x0 = S[a].a + M.CX + dx, x1 = S[b].b + M.CX + dx, t = "translate3d(" + x0.toFixed(1) + "px," + (V.floor + dy).toFixed(1) + "px,0)", sx = "scaleX(" + Math.max(0, (x1 - x0 - 8) / 100).toFixed(3) + ")", m = "translate3d(" + ((x1 - x0) / 2).toFixed(1) + "px,0,0) translate(-50%,0)"; if (li._t !== t + sx) { li._t = t + sx; li.style.transform = t; li.firstChild.style.transform = sx; li.lastChild.style.transform = m; } });
    }

    /* ---------------------------------------------------------------- the camera, and what fold.js needs to draw */
    function view(x, y, p, z) {                                     // x, y: how the hand sways the camera
      var k = 1 - smooth(0, .8, p), e0 = [x, V.eye * k + y, z]; if (!H.D || !el.root) return e0; var s = S[H.cur], f = Math.max(M.W / V.open, M.H / (V.high * V.s0)) * 1.04, sc = V.s0 * f, dc = o.F * M.U / sc, D = Math.min(1, H.D), t = Math.pow(D, 1.75), d = ZF * Math.pow(dc / ZF, t), a = rest(H.cur) + V.open / 2, lx = a / V.s0, ly = FLOOR - V.high / 2, r = (ZF - d) / (ZF - dc);
      if (H.D > 1) { d = dc * (1 - .20 * (H.D - 1)); r = 1; } return [mix(x, lx - (M.W / 2 - M.CX) / sc, r), mix(V.eye + y, ly - (M.H / 2 - M.CY) / sc, r), ZF - d];
    }
    function state(eye, lit) { if (M.mode !== "3d" || ((H.p || 0) > .62 && !H.D)) return null; var out = smooth(.3, .62, H.p || 0), b = clamp(H.D - 1, 0, 1); return { leaves: S, cur: H.cur, eye: eye, cx: M.CX, s0: V.s0, high: V.high, lit: lit, gone: b, only: H.D > 1, even: smooth(.3, 1, S[H.cur].o) * (1 - smooth(0, .6, H.p || 0)), dim: (1 - out) * (1 - smooth(.2, .9, H.D)), glow: S[H.cur].o * .9 }; }
    function dive(i) { if (i !== H.cur) open(i, [.5, .5]); H.q = i; H.D = Math.max(H.D, 1e-4); H.to = 2; o.kick(); }
    function back(i) { clearTimeout(timer); if (i != null && i !== H.cur) { H.cur = i; S.forEach(function (s, k) { s.wet = 0; }); } H.q = H.cur; S.forEach(function (s, k) { s.o = k === H.cur ? 1 : 0; s.v = 0; }); H.u = 1; H.D = H.D > 0 ? H.D : 2; H.to = 0; o.kick(); }
    function land() { H.D = H.to = 0; }                                       // a jump without the walk
    // where the corridor keeps quiet behind the hall's words, in its own units
    function quiet() {
      if (M.mode !== "3d" || !el.id) return []; var U = M.U, z = o.F, box = function (x, y, w, h, a) { return { x: (x + w / 2 - M.CX) / U, y: (y + h / 2 - M.CY) / U + V.eye, z: z, w: w / U, h: h / U, rest: z, a: a }; };
      return [el.id, el.go].map(function (e) { return box(e.offsetLeft - 20 * U, e.offsetTop - 12 * U, e.offsetWidth + 20 * U, e.offsetHeight + 26 * U); }).concat(box(-60, V.floor + 24 * U, M.W + 120, M.H - V.floor));
    }
    function leafRect() { return { x: V.x, y: V.top - M.CY, w: V.open, h: V.high * V.s0 }; }

    /* ---------------------------------------------------------------- pictures. The open one first, then outwards */
    function pictures() {
      var F = o.field(); if (pictures.d || !F || !F.fold || M.mode !== "3d") return; pictures.d = 1; var list = S.map(function (_, i) { return i; }), at = 0;
      function one() { if (at >= list.length) return; var i = list[at++], src = i ? "media/fold/" + P[i - 1].id + "-paint.webp?v=" + o.version : o.poster; fetch(SN.resolve(src)).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { return createImageBitmap(b, { premultiplyAlpha: "none", colorSpaceConversion: "none" }); }).then(function (m) { var G = o.field(); if (G && G.fold) G.fold.picture(i, m); }).catch(function () { /* the leaf stays graphite */ }).then(one); } for (var k = 0; k < 5; k++) one();
    }

    /* ---------------------------------------------------------------- the same screen in CSS: rows on a phone, columns in the reading view */
    function still(i) { var n = el.pic[i]; if (!n || n.firstChild) return; var src = i ? "media/fold/" + P[i - 1].id + "-s.webp?v=" + o.version : o.poster; n.innerHTML = '<img src="' + SN.resolve(src) + '" alt="" decoding="async" draggable="false">'; }
    function columns() {
      if (!el.root) return; var box = el.fold.clientWidth, wide = V.wide = M.mode !== "pocket" && box > 820, st = el.fold.style; if (!H.cur) { H.cur = 1; H.q = 1; } el.fold.classList.toggle("is-rows", !wide); S.forEach(function (_, i) { if (i) still(i); });
      if (wide) { V.slim = Math.min(60, box * .042); V.open = Math.round(box - V.slim * (N - 2)); st.height = Math.round(V.open * 9 / 16) + "px"; }
      // rows: all of them on the first screen if the phone is tall enough
      else { var room = window.innerHeight - (el.fold.getBoundingClientRect().top + window.scrollY) - 10, full = Math.round(box * 9 / 16); if (room !== V.room || box !== V.box) { V.room = room; V.box = box; V.slim = clamp(Math.floor((room - full) / (N - 1)), 30, 46); V.cover = clamp(Math.round(room - V.slim * (N - 1)), Math.round(full * .74), full); } V.open = V.cover + V.slim; st.height = V.slim * (N - 2) + V.open + "px"; }
      st.setProperty("--slim", V.slim + "px"); st.setProperty("--open", V.open + "px"); st.setProperty("--wide", box + "px");
      el.leaf.forEach(function (x, i) { if (!i) return; var k = (i - 1) * V.slim + (i > H.cur ? V.open - V.slim : 0); x.style.transform = wide ? "translate3d(" + k + "px,0,0)" : "translate3d(0," + k + "px,0)"; x.classList.toggle("is-open", i === H.cur); $(".leaf__b", x).setAttribute("aria-expanded", String(i === H.cur)); var im = el.pic[i].firstChild, f = S[i].focus; if (im) im.style.transform = i === H.cur ? "translate3d(0,0,0)" : wide ? "translate3d(" + (-(f * V.open - V.slim / 2)).toFixed(1) + "px,0,0)" : "translate3d(0," + (-(V.open - V.slim) * .42).toFixed(1) + "px,0)"; });
      if (el.said !== H.cur) { el.said = H.cur; el.cap.innerHTML = caption(H.cur); } cover();
    }
    // the open leaf carries the live cover. There is never more than one
    function cover() {
      if (H.live === H.cur) { hold(); return; } var old = el.leaf[H.live], i = H.cur; if (old) { var c = $(".leaf__c", old), q = $(".lv", c); if (q) SN.live.hold(q, false); setTimeout(function () { if (!old.classList.contains("is-open")) c.innerHTML = ""; }, 420); }
      H.live = i; var at = $(".leaf__c", el.leaf[i]); clearTimeout(cover.t); cover.t = setTimeout(function () { if (H.live !== i || M.mode === "3d" || !at.isConnected) return; at.innerHTML = SN.live.html(P[i - 1], o.lang()); SN.live.mount(at, o.lang()); hold(); }, REDUCED ? 0 : 260);
    }
    function hold() { var x = el.leaf[H.live], q = x && $(".lv", x); if (q) SN.live.hold(q, !!H.seen); }
    var io = "IntersectionObserver" in window ? new IntersectionObserver(function (l) { H.seen = l[l.length - 1].isIntersecting; if (M.mode !== "3d") hold(); }, { threshold: .15 }) : null;
    function watch() { if (!io) { H.seen = true; return; } io.disconnect(); if (M.mode !== "3d" && el.fold) io.observe(el.fold); else if (H.live > 0) { var x = el.leaf[H.live] && $(".leaf__c", el.leaf[H.live]); if (x) x.innerHTML = ""; H.live = -1; } }

    return { html: html, bind: bind, measure: measure, step: step, view: view, state: state, wheel: wheel, open: open, dive: dive, back: back, land: land, pictures: pictures, watch: watch, rect: leafRect, quiet: quiet, hit: hit, touch: touch, film: film, stills: function () { S.forEach(function (_, i) { still(i); }); }, leaves: S, get cur() { return H.cur; }, set cur(i) { H.cur = i; H.q = i; }, get q() { return H.q; }, get D() { return H.D; }, get diving() { return H.D > 0; }, get last() { return N - 1; }, get playing() { return run; }, get V() { return V; }, get shown() { return H.shown; }, pause: function () { H.idle = -1e9; film(); } };
  }
  SN.hall = { create: create };
})();
