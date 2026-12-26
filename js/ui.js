/* Shared helpers: in-place bilingual text, recorded foley, copy-to-clipboard.
   L() returns markup whose text swaps language without rebuilding the DOM, so a playing video,
   a half-typed command or a graded take survives an EN / ZH switch. */
(function () {
  "use strict";
  var SN = window.SN, html = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smooth(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function pad(n, w) { n = String(n); while (n.length < (w || 2)) n = "0" + n; return n; }

  var UI = SN.ui = { $: $, $$: $$, esc: esc, clamp: clamp, smooth: smooth, pad: pad, lang: SN.getLang(), REDUCED: window.matchMedia("(prefers-reduced-motion: reduce)").matches };

  /* ------------------------------------------------------------- language */
  var reg = [], hooks = [], seen = new Map();
  function pair(v, zh) {
    if (zh !== undefined) return { en: v, zh: zh };
    if (Array.isArray(v)) return { en: v[0], zh: v[1] };
    return v;
  }
  UI.t = function (v, zh) { return SN.t(pair(v, zh), UI.lang); };
  // Chinese has no spaces, so browsers break lines in the middle of a word. Segment the text once, forbid
  // breaks everywhere (word-break: keep-all) and hand back a <wbr> between words. Without Intl.Segmenter
  // the browser's own line breaking stays on.
  var HAN = /[\u4e00-\u9fff]/, GLUE = /^[的了着过吗呢吧们地得里上下中后前内外时次条个项段版种份端支步周遍天性化器率感力者员机区体库片包线]$/, TERMS = /智能体|小程序|工作区|听评|自动化|播音主持|发布片|第一次|第二次|一双|代码化|事实库|风格库/g;
  var segm = null; try { segm = new Intl.Segmenter("zh-Hans", { granularity: "word" }); html.classList.add("has-seg"); } catch (e) { /* older browser */ }
  function chunks(s) {
    if (!segm) return [s];
    var solid = {}, m; TERMS.lastIndex = 0;                      // no break inside product vocabulary
    while ((m = TERMS.exec(s))) for (var i = m.index + 1; i < m.index + m[0].length; i++) solid[i] = 1;
    var out = [""], prev = "";
    Array.from(segm.segment(s)).forEach(function (g) {
      var w = g.segment, ok = g.isWordLike && HAN.test(w[0]) && HAN.test(prev.slice(-1)) && !solid[g.index] && !GLUE.test(w) && !(w.length === 1 && prev.length === 1) && !/^[一两三四五六七八九十每这那几第不没再可]$/.test(prev);
      if (ok) out.push(w); else out[out.length - 1] += w; prev = w;
    });
    return out;
  }
  function wrapHan(s) { return HAN.test(s) ? chunks(s).map(esc).join("<wbr>") : esc(s); }
  // The same phrases as separate strings, for layouts that place words themselves (the title rig).
  UI.phrases = function (s) {
    var out = [];
    (s.match(/[^，。、；：！？\s]*[，。、；：！？\s]?/g) || []).forEach(function (part) { if (part) chunks(part).forEach(function (c, i, all) { if (i && all[i - 1].length === 1) out[out.length - 1] += c; else out.push(c); }); });
    return out.map(function (w) { return w.trim(); }).filter(Boolean);
  };
  function wrapLatin(s) { return esc(s).replace(/(^|[\s(])([A-Za-z0-9]{1,9}-[A-Za-z0-9]{2,10})(?=[\s,.;:)]|$)/g, '$1<span class="nw">$2</span>'); }   // AES-256, pre-tool
  // "{…}" keeps a phrase on one line; "\n" is a line break in headings.
  UI.fmt = function (s) {
    s = String(s); var f = HAN.test(s) ? wrapHan : wrapLatin;
    return s.split(/(\{[^{}]*\})/).map(function (x) { return x[0] === "{" ? '<span class="nb">' + f(x.slice(1, -1)) + "</span>" : f(x); }).join("").replace(/\n/g, "<br>");
  };
  function key(p) {
    var k = p.en + "\u0000" + p.zh;
    if (!seen.has(k)) { seen.set(k, reg.length); reg.push(p); }
    return seen.get(k);
  }
  UI.L = function (v, zh) {
    var p = pair(v, zh); if (p == null) return "";
    if (typeof p === "string") return esc(p);
    return '<span data-l="' + key(p) + '">' + UI.fmt(SN.t(p, UI.lang)) + "</span>";
  };
  // LA({ "aria-label": [en, zh] }) → attributes that follow the language.
  UI.LA = function (map) {
    var refs = [], out = "";
    Object.keys(map).forEach(function (a) { var p = pair(map[a]); refs.push(a + ":" + key(p)); out += " " + a + '="' + esc(SN.t(p, UI.lang)) + '"'; });
    return ' data-la="' + refs.join(";") + '"' + out;
  };
  UI.onLang = function (fn) { hooks.push(fn); };
  function paint(root) {
    $$("[data-l]", root).forEach(function (el) { var p = reg[+el.getAttribute("data-l")]; if (p) el.innerHTML = UI.fmt(SN.t(p, UI.lang)); });
    $$("[data-la]", root).forEach(function (el) {
      el.getAttribute("data-la").split(";").forEach(function (r) { var i = r.lastIndexOf(":"), p = reg[+r.slice(i + 1)]; if (p) el.setAttribute(r.slice(0, i), SN.t(p, UI.lang)); });
    });
  }
  UI.setLang = function (lang, quiet) {
    if (lang !== "en" && lang !== "zh") return;
    UI.lang = lang; html.lang = lang === "zh" ? "zh-Hans" : "en";
    paint(document);
    $$("[data-lang]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang)); });
    hooks.forEach(function (fn) { fn(lang); });
    if (quiet) return;
    SN.saveLang(lang);
    try { var u = new URL(location.href); u.searchParams.set("lang", lang); history.replaceState(history.state, "", u.href); } catch (e) { /* file:// may refuse */ }
  };

  /* --------------------------------------------------------------- foley
     Recorded clicks only. Off on every load; a visitor turns it on. */
  var SFX = { detent: ["arsenal/sfx/detent-click.mp3", 4, .5], lock: ["arsenal/sfx/focus-lock.mp3", 2, .42], settle: ["arsenal/sfx/paper-settle.mp3", 2, .5], tap: ["arsenal/sfx/switch-tap.mp3", 3, .5] };
  var pools = {}, sfxHooks = [];
  UI.sfx = {
    on: false,
    set: function (on) {
      UI.sfx.on = on;
      if (on) Object.keys(SFX).forEach(function (k) {
        if (pools[k]) return;
        pools[k] = { i: 0, list: [] };
        for (var n = 0; n < SFX[k][1]; n++) { var a = new Audio(SN.resolve(SFX[k][0])); a.preload = "auto"; a.volume = SFX[k][2]; pools[k].list.push(a); }
      });
      sfxHooks.forEach(function (fn) { fn(on); });
    },
    onChange: function (fn) { sfxHooks.push(fn); },
    play: function (k, vol) {
      var p = pools[k]; if (!UI.sfx.on || !p) return;
      var a = p.list[p.i++ % p.list.length];
      try { a.currentTime = 0; a.volume = clamp((vol == null ? 1 : vol) * SFX[k][2], 0, 1); var q = a.play(); if (q && q.catch) q.catch(function () {}); } catch (e) { /* not ready yet */ }
    }
  };

  /* ---------------------------------------------------------------- copy */
  UI.copy = async function (text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* fall through */ }
    var t = document.createElement("textarea"), ok = false, back = document.activeElement;
    t.value = text; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;left:-9999px;top:0";
    document.body.appendChild(t); t.select();
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    t.remove(); if (back && back.focus) back.focus({ preventScroll: true });
    return ok;
  };

  var P = 'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"';
  UI.icon = {
    play: '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M4 2.5v11l9-5.500z"/></svg>',
    pause: '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M4 2.500h3v11H4zM9.500 2.500h3v11h-3z"/></svg>',
    full: '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path ' + P + ' d="M2.500 6V2.500H6M10 2.500h3.500V6M13.500 10v3.500H10M6 13.500H2.500V10"/></svg>',
    volOn: '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M2 6h2.500L8 3v10L4.500 10H2z"/><path ' + P + ' d="M10.500 6c.9 1.100.9 2.900 0 4M12.500 4.300c1.800 2.100 1.800 5.300 0 7.400"/></svg>',
    volOff: '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M2 6h2.500L8 3v10L4.500 10H2z"/><path ' + P + ' d="M10.800 6.300l3.400 3.400M14.200 6.300l-3.400 3.400"/></svg>',
    search: '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.300" ' + P + '/><path ' + P + ' d="M10.300 10.300l3.200 3.200"/></svg>',
    copy: '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><rect x="5.500" y="5.500" width="8" height="8" rx="1" ' + P + '/><path ' + P + ' d="M10.500 3v-.5h-8v8H3"/></svg>',
    arrow: '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path ' + P + ' d="M4.500 11.500l7-7M5.500 4.500h6v6"/></svg>',
    down: '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path ' + P + ' d="M8 2.500v11M3.500 9L8 13.500 12.500 9"/></svg>',
    lock: '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="6.500" rx="1" ' + P + '/><path ' + P + ' d="M5.200 7V5a2.800 2.800 0 0 1 5.600 0v2"/></svg>',
    ok: '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path ' + P + ' d="M3 8.500l3.500 3.500L13 4.500"/></svg>',
    no: '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path ' + P + ' d="M4 4l8 8M12 4l-8 8"/></svg>',
    ask: '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path ' + P + ' d="M8 3.500v5.500M8 12v.2"/></svg>',
    replay: '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path ' + P + ' d="M3 3v3.500h3.500M3.400 6.300A5.300 5.300 0 1 1 3 9.500"/></svg>'
  };
  // Analytic step response of a damped spring, sampled for a GSAP CustomEase.
  UI.spring = function (k, c) {
    var w0 = Math.sqrt(k), z = c / (2 * w0), wd = w0 * Math.sqrt(Math.max(1e-6, 1 - z * z)), i, t;
    var x = function (t) {
      if (z < 1) return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + (z * w0 / wd) * Math.sin(wd * t));
      if (z < 1.001) return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
      var s = Math.sqrt(z * z - 1), a = -w0 * (z - s), b = -w0 * (z + s);
      return 1 - (b * Math.exp(a * t) - a * Math.exp(b * t)) / (b - a);
    };
    var settle = .12;
    for (t = 0; t < 3; t += 1 / 240) if (Math.abs(1 - x(t)) > .004) settle = t;
    settle = Math.min(2.6, settle + 1 / 60);
    var pts = [], peak = 0;
    for (i = 0; i <= 60; i++) { var v = x(settle * i / 60); peak = Math.max(peak, v); pts.push(v); }
    pts[0] = 0; pts[60] = 1;
    return { pts: pts, ms: Math.round(settle * 1000), zeta: z, over: Math.max(0, peak - 1), path: "M0,0 " + pts.slice(1).map(function (v, n) { return "L" + ((n + 1) / 60).toFixed(4) + "," + v.toFixed(4); }).join(" ") };
  };
})();
