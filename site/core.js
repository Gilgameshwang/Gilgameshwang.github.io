/* Shared runtime: language binding, DOM builder, sound, ground colour, scroll and
   the playhead controls every bench uses. No dependencies beyond GSAP. */
(function () {
  "use strict";
  var SN = window.SN, SITE = window.SITE, gsap = window.gsap;
  gsap.registerPlugin(ScrollTrigger, ScrollSmoother, SplitText, Flip, CustomEase, Draggable, Observer);
  CustomEase.create("cut", "0.16,1,0.3,1");
  CustomEase.create("carry", "0.65,0,0.12,1");
  gsap.defaults({ ease: "cut", duration: 0.8 });

  var root = document.documentElement;
  var KD = window.KD = {
    lang: SN.getLang(),
    reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
    touch: matchMedia("(hover: none), (pointer: coarse)").matches,
    benches: {}
  };
  KD.bench = function (id, make) { KD.benches[id] = make; };
  KD.clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  KD.pad = function (n, w) { n = String(Math.max(0, Math.round(n))); while (n.length < w) n = "0" + n; return n; };

  /* ---------- language ---------- */
  var bound = new Set(), listeners = [];
  function isText(v) { return v != null && typeof v === "object" && "en" in v && "zh" in v; }
  KD.pair = function (a) { return Array.isArray(a) ? { en: a[0], zh: a[1] } : a; };
  KD.stack = function (a) { function j(l, sep) { return a.map(function (x) { return SN.t(x, l); }).join(sep); } return { en: j("en", ", "), zh: j("zh", "、") }; };
  KD.t = function (v) {
    if (typeof v === "function") v = v(KD.lang);
    if (Array.isArray(v)) v = KD.pair(v);
    return SN.t(v, KD.lang);
  };
  /* Chinese display lines break between phrases, never inside a word. Segments are joined by
     zero-width spaces and the CSS sets word-break: keep-all. Single characters lean on a neighbour. */
  var seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter("zh-Hans", { granularity: "word" }) : null, Z = "\u200b", HAN = /^[\u3400-\u9fff]+$/;
  KD.phrase = function (v) {
    var s = KD.t(v);
    if (KD.lang !== "zh" || !seg) return s;
    var out = [];
    Array.from(seg.segment(s), function (x) { return x.segment; }).forEach(function (w) {
      var last = out[out.length - 1];
      if (last && HAN.test(last) && HAN.test(w) && (last.length === 1 || (w.length === 1 && last.length < 3))) out[out.length - 1] = last + w;
      else out.push(w);
    });
    return out.reduce(function (a, w, i) { return a + (i && HAN.test(w) && HAN.test(out[i - 1]) ? Z : "") + w; }, "");
  };
  var PHRASED = /\.(bench__h|slot__pitch|verdict|empty|contact__seek|keep)(\.|$)/;
  function bind(node, write) { var b = { node: node, write: write }; bound.add(b); write(); }
  KD.onLang = function (fn) { listeners.push(fn); };
  KD.setLang = function (lang, silent) {
    if (lang !== "en" && lang !== "zh") return;
    KD.lang = lang;
    root.lang = lang === "zh" ? "zh-Hans" : "en";
    bound.forEach(function (b) { if (b.node.isConnected) b.write(); else bound.delete(b); });
    listeners.forEach(function (fn) { fn(lang); });
    if (silent) return;
    SN.saveLang(lang);
    try {
      var url = new URL(location.href);
      url.searchParams.set("lang", lang);
      history.replaceState(null, "", url.href);
    } catch (e) { /* file:// may refuse */ }
    KD.refresh();
  };

  /* ---------- DOM builder: h("div.cls#id", {props}, ...children) ----------
     A { en, zh } object or a function of lang, as a child or attribute, follows the language. */
  KD.h = function (sel, props) {
    var kids = [].slice.call(arguments, 2);
    if (props && (typeof props !== "object" || props.nodeType || isText(props) || Array.isArray(props))) { kids.unshift(props); props = null; }
    var m = sel.match(/^([a-z0-9]+)?(.*)$/i), svg = /^(svg|path|line|circle|rect|g|text|polyline|defs|clipPath|use)$/.test(m[1] || "");
    var say = PHRASED.test(m[2]) ? KD.phrase : KD.t;
    var el = svg ? document.createElementNS("http://www.w3.org/2000/svg", m[1]) : document.createElement(m[1] || "div");
    (m[2].match(/[.#][^.#]+/g) || []).forEach(function (s) { if (s[0] === "#") el.id = s.slice(1); else el.classList.add(s.slice(1)); });
    Object.keys(props || {}).forEach(function (k) {
      var v = props[k];
      if (v == null || v === false) return;
      if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else if (k === "style" && typeof v === "object") Object.keys(v).forEach(function (s) { el.style.setProperty(s, v[s]); });
      else if (k === "value") el.value = v;
      else if (isText(v) || typeof v === "function") bind(el, function () { el.setAttribute(k, KD.t(v)); });
      else el.setAttribute(k, v === true ? "" : v);
    });
    kids.forEach(function add(c) {
      if (c == null || c === false) return;
      if (Array.isArray(c)) return c.forEach(add);
      if (c.nodeType) return el.appendChild(c);
      var n = document.createTextNode("");
      if (isText(c) || typeof c === "function") bind(n, function () { n.data = say(c); });
      else n.data = String(c);
      el.appendChild(n);
    });
    return el;
  };
  var h = KD.h;

  /* ---------- sound: recorded foley only, muted until the visitor opts in ---------- */
  var FILES = { tick: "detent-click", lock: "focus-lock", settle: "paper-settle", tap: "switch-tap" };
  var ctx = null, buffers = {}, soundSubs = [], lastTick = 0;
  KD.sound = false;
  KD.onSound = function (fn) { soundSubs.push(fn); };
  KD.setSound = function (on) {
    KD.sound = !!on;
    if (on && !ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      ctx = AC ? new AC() : null;
      Object.keys(FILES).forEach(function (k) {
        var url = SN.resolve("arsenal/sfx/" + FILES[k] + ".mp3");
        fetch(url).then(function (r) { return r.arrayBuffer(); }).then(function (b) { return ctx.decodeAudioData(b); })
          .then(function (b) { buffers[k] = b; if (k === "tap") KD.sfx("tap"); })
          .catch(function () { buffers[k] = url; });
      });
    } else if (on) { if (ctx.state === "suspended") ctx.resume(); KD.sfx("tap"); }
    soundSubs.forEach(function (fn) { fn(KD.sound); });
  };
  KD.sfx = function (name, opt) {
    if (!KD.sound || !buffers[name]) return;
    opt = opt || {};
    var now = performance.now();
    if (name === "tick" && !opt.force) { if (now - lastTick < 28) return; lastTick = now; }
    var gain = opt.gain == null ? 0.5 : opt.gain;
    if (typeof buffers[name] === "string") {
      var a = new Audio(buffers[name]); a.volume = KD.clamp(gain, 0, 1); a.playbackRate = opt.rate || 1; a.play().catch(function () {});
      return;
    }
    var src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buffers[name]; src.playbackRate.value = opt.rate || 1; g.gain.value = gain;
    src.connect(g); g.connect(ctx.destination); src.start();
  };

  /* ---------- ground: one page colour, dyed by whatever is on stage ---------- */
  var GROUND = [231, 233, 235], NAVY = [15, 24, 37];
  var cur = GROUND.slice(), goal = GROUND.slice(), tone = "", settled = true, stage = null;
  function applyGround() {
    var c = cur.map(Math.round);
    root.style.setProperty("--bg", "rgb(" + c.join(",") + ")");
    var lum = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], next = lum < 118 ? "dark" : "light";
    if (next !== tone) { tone = next; root.dataset.tone = next; }
  }
  KD.ground = {
    set: function (rgb, instant) { goal = (rgb || GROUND).slice(); settled = false; if (instant || KD.reduced) { cur = goal.slice(); applyGround(); settled = true; } },
    navy: function () { KD.ground.set(NAVY); },
    get stage() { return stage; }, set stage(v) { stage = v; }
  };
  gsap.ticker.add(function (time, dt) {
    if (settled) return;
    var k = 1 - Math.pow(0.0012, dt / 1000 * 1.6), d = 0;
    for (var i = 0; i < 3; i++) { cur[i] += (goal[i] - cur[i]) * k; d += Math.abs(goal[i] - cur[i]); }
    if (d < 1) { cur = goal.slice(); settled = true; }
    applyGround();
  });
  applyGround();

  /* ---------- scroll ---------- */
  KD.smoother = null;
  KD.scrollY = function () { return KD.smoother ? KD.smoother.scrollTop() : window.scrollY; };
  KD.jump = function (y) { if (KD.smoother) KD.smoother.scrollTop(y); else window.scrollTo(0, y); };
  KD.glide = function (y) {
    if (KD.reduced) return KD.jump(y);
    if (KD.smoother) KD.smoother.scrollTo(y, true); else window.scrollTo({ top: y, behavior: "smooth" });
  };
  KD.barH = function () { return parseFloat(getComputedStyle(root).getPropertyValue("--bar")) || 56; };
  KD.refresh = (function () {
    var id = 0;
    return function () { cancelAnimationFrame(id); id = requestAnimationFrame(function () { ScrollTrigger.refresh(); }); };
  })();

  /* ---------- stress swell: letter weight follows the playhead ----------
     chars: [{ el, at, s }] with `at` in ms. */
  KD.swell = function (chars, ms, o) {
    o = o || {};
    var base = o.base || 340, width = o.width || 150;
    for (var i = 0; i < chars.length; i++) {
      var c = chars[i], x = (ms - c.at) / width, g = ms < 0 ? 0 : Math.exp(-x * x);
      var w = Math.round((base + ((c.s ? 900 : 640) - base) * g) / 4) * 4;
      if (c.w !== w) { c.w = w; c.el.style.fontWeight = w; if (o.track) c.el.style.letterSpacing = (o.track + g * 0.034).toFixed(3) + "em"; }
    }
  };

  /* ---------- controls ---------- */
  KD.btn = function (label, fn, cls) { return h("button.btn" + (cls || ""), { type: "button", onclick: fn }, label); };

  KD.seg = function (label, options, value, onChange, cls) {
    var el = h("div.seg" + (cls || ""), { role: "group", "aria-label": label });
    var btns = options.map(function (o) {
      return el.appendChild(h("button", { type: "button", "data-v": o.v, onclick: function () { if (api.value === o.v) return; api.set(o.v); KD.sfx("tap", { gain: 0.35 }); onChange(o.v); } }, o.icon, h("span", o.label)));
    });
    var api = { el: el, value: value, set: function (v) { api.value = v; btns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.v === String(v))); }); } };
    api.set(value);
    return api;
  };

  // Range input drawn as a playhead on a ruled track. `detent` snaps and clicks louder.
  KD.range = function (o) {
    var out = h("output"), input = h("input", { type: "range", min: o.min, max: o.max, step: o.step, "aria-label": o.label });
    var el = h("label.range" + (o.cls || ""), h("span.range__l", o.label), out, input);
    var last = null;
    function paint() {
      var v = Number(input.value);
      out.textContent = o.format ? o.format(v) : v;
      input.setAttribute("aria-valuetext", out.textContent);
      input.style.setProperty("--p", (v - o.min) / (o.max - o.min));
    }
    input.value = o.value;
    if (o.detent != null) input.style.setProperty("--d", (o.detent - o.min) / (o.max - o.min));
    input.addEventListener("input", function () {
      var v = Number(input.value), near = o.detent != null && Math.abs(v - o.detent) <= (o.max - o.min) * 0.025;
      if (near && input.dataset.key !== "1") { v = o.detent; input.value = v; }
      if (v !== last) KD.sfx(near ? "lock" : "tick", { gain: near ? 0.35 : 0.22, rate: 0.9 + 0.4 * (v - o.min) / (o.max - o.min) });
      last = v; paint(); o.onInput(v);
    });
    input.addEventListener("keydown", function () { input.dataset.key = "1"; });
    input.addEventListener("pointerdown", function () { input.dataset.key = ""; });
    KD.onLang(paint); paint();
    return { el: el, input: input, get value() { return Number(input.value); }, set: function (v) { input.value = v; last = v; paint(); } };
  };

  // Pointer + keyboard scrubbing on any track. value is 0–1.
  KD.scrub = function (track, o) {
    var down = false;
    track.setAttribute("role", "slider"); track.tabIndex = 0;
    track.setAttribute("aria-valuemin", 0); track.setAttribute("aria-valuemax", o.max || 100);
    function at(e) { var r = track.getBoundingClientRect(); return KD.clamp((e.clientX - r.left) / r.width, 0, 1); }
    track.addEventListener("pointerdown", function (e) {
      if (e.button) return;
      down = true; track.setPointerCapture(e.pointerId); track.classList.add("is-down");
      if (o.start) o.start(); o.move(at(e)); 
    });
    track.addEventListener("pointermove", function (e) { if (down) o.move(at(e)); });
    function up() { if (!down) return; down = false; track.classList.remove("is-down"); if (o.end) o.end(); }
    track.addEventListener("pointerup", up); track.addEventListener("pointercancel", up);
    track.addEventListener("keydown", function (e) {
      var d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (d) { e.preventDefault(); o.key(d, e.shiftKey); }
      else if (e.key === "Home" || e.key === "End") { e.preventDefault(); o.move(e.key === "End" ? 1 : 0); }
    });
    return { value: function (now, text) { track.setAttribute("aria-valuenow", Math.round(now)); if (text) track.setAttribute("aria-valuetext", text); }, get down() { return down; } };
  };

  /* ---------- copy ---------- */
  KD.copy = function (text, status) {
    function say(v) { if (status) { status.textContent = KD.t(v); clearTimeout(status._t); status._t = setTimeout(function () { status.textContent = ""; }, 2600); } KD.say(KD.t(v)); }
    return navigator.clipboard && navigator.clipboard.writeText
      ? navigator.clipboard.writeText(text).then(function () { KD.sfx("settle", { gain: 0.4 }); say(SITE.ui.copied); return true; }, function () { say(SITE.ui.copyFail); return false; })
      : (say(SITE.ui.copyFail), Promise.resolve(false));
  };
  KD.say = function (s) { var l = document.getElementById("live"); if (l) l.textContent = s; };

  // Run fn once when el comes near the viewport.
  KD.near = function (el, fn, margin) {
    var io = new IntersectionObserver(function (e) { if (e.some(function (x) { return x.isIntersecting; })) { io.disconnect(); fn(); } }, { rootMargin: margin || "100% 0px" });
    io.observe(el);
  };
  // Tell fn when el enters or leaves the viewport.
  KD.visible = function (el, fn) { new IntersectionObserver(function (e) { fn(e[e.length - 1].isIntersecting); }).observe(el); };

  root.lang = KD.lang === "zh" ? "zh-Hans" : "en";
})();
