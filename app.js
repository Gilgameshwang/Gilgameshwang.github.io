/* Sun Ning (sunning.dev). Classic script, no build step. Content comes from data/profile.js, the interactive parts
   from benches.js and benches-media.js, the folded sheet from fold.js (WebGL2, optional: the page works without it).

   There are two places, and no others.
     The sheet   all the works on one strip of paper, folded so they fit in a single look. Point at a fold and it opens.
                 One thing on the page is in colour and one button is red, so there is one thing to do.
     A work      #work/<id>: the picture, what it is, one thing to press. The part you can operate is under it.

   The page scrolls natively everywhere. No script runs a loop while nothing moves: fold.js and the easel stop
   themselves, and films play in <video>. */
(function () {
  "use strict";
  var SN = window.SN, P = SN.projects, N = P.length;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var html = document.documentElement, home = $("#home"), page = $("#work");
  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches, SAVE = !!(navigator.connection && navigator.connection.saveData);
  var lang = SN.getLang(), FIRST = "homespun";                                         // the fold that opens by itself
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); }
  function T(v) { return SN.t(v, lang); }
  function L(en, zh) { return lang === "zh" ? zh : en; }
  // "{…}" marks a phrase that must not break across lines, which keeps Chinese words whole.
  function nb(s) { return esc(s).replace(/\{([^}]*)\}/g, '<span class="nb">$1</span>'); }
  function plain(s) { return s.replace(/[{}]/g, ""); }
  // Chinese breaks between clauses instead of inside a word.
  function clauses(s) { return lang === "zh" ? s.replace(/[^，。]+[，。]?/g, function (c) { return c.length < 16 ? '<span class="nb">' + esc(c) + "</span>" : esc(c); }) : esc(s); }
  function fig(v) { var i = v.indexOf("/"); return i > 0 ? esc(v.slice(0, i)) + "<small>" + esc(v.slice(i)) + "</small>" : esc(v); }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function index(id) { for (var i = 0; i < N; i++) if (P[i].id === id) return i; return -1; }
  function cover(p) { return p.fold.cover || "media/fold/" + p.id + "-paint.webp?v=20270102v5"; }

  function svg(d, box) { return '<svg viewBox="0 0 ' + (box || 16) + " " + (box || 16) + '" aria-hidden="true">' + d + "</svg>"; }
  function stroke(d, w) { return '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.5) + '"/>'; }
  var ICON = {
    off: svg('<path fill="currentColor" d="M2 6h3l4-3v10L5 10H2z"/>' + stroke("M11 6l4 4M15 6l-4 4")),
    on: svg('<path fill="currentColor" d="M2 6h3l4-3v10L5 10H2z"/>' + stroke("M11 5.5c1.2 1.3 1.2 3.7 0 5M13 3.8c2.2 2.3 2.2 6.1 0 8.4", 1.4)),
    full: svg(stroke("M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4", 1.6)),
    play: svg('<path fill="currentColor" d="M3 1.5v9l7.5-4.5z"/>', 12), stop: svg('<path fill="currentColor" d="M2.5 2.5h7v7h-7z"/>', 12), pause: svg('<path fill="currentColor" d="M2.5 1.5h2.6v9H2.5zM6.9 1.5h2.6v9H6.9z"/>', 12),
    in: svg(stroke("M2 8h11M8.5 3.5 13 8l-4.5 4.5", 1.7)), back: svg(stroke("M14 8H3M7.5 3.5 3 8l4.5 4.5", 1.7)), out: svg(stroke("M4 12 12 4M5.5 4H12v6.5", 1.7)), down: svg(stroke("M8 2v11M3.5 8.5 8 13l4.5-4.5", 1.7))
  };

  /* Two recorded taps, used only when the prosody bench is played. They load with its first press of play. */
  var SFX = { ctx: null, buf: {}, files: { detent: "detent-click", tap: "switch-tap" } };
  function sfx(name, gain) {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (!SFX.ctx) { SFX.ctx = new AC(); Object.keys(SFX.files).forEach(function (k) { fetch(SN.resolve("arsenal/sfx/" + SFX.files[k] + ".mp3")).then(function (r) { return r.arrayBuffer(); }).then(function (b) { return SFX.ctx.decodeAudioData(b); }).then(function (b) { SFX.buf[k] = b; }).catch(function () { /* sound is optional */ }); }); }
    if (!SFX.buf[name]) return; var s = SFX.ctx.createBufferSource(), g = SFX.ctx.createGain(); s.buffer = SFX.buf[name]; g.gain.value = .5 * (gain == null ? 1 : gain); s.connect(g); g.connect(SFX.ctx.destination); s.start();
  }

  /* ================================================================ the sheet */
  var sheet = null, tall = false, hits = [], names = [], marks = [], cap, live, fold, want = -1, dwell = 0, lit = false, touched = false, opened = index(FIRST) < 0 ? 0 : index(FIRST), liveT = 0;
  var WINGS = SN.wings.map(function (w) { var f = -1; P.forEach(function (p, i) { if (f < 0 && p.wing === w.id) f = i; }); return { w: w, first: f }; }).filter(function (w) { return w.first >= 0; });
  function hex(name) { var c = getComputedStyle(html).getPropertyValue(name).trim(); return [1, 3, 5].map(function (i) { return parseInt(c.slice(i, i + 2), 16) / 255; }); }

  function homeHTML() {
    var R = SN.person, o = SN.offers;
    return '<section class="lead"><h1>' + clauses(T(R.headline)) + "</h1></section>" +
      '<section class="works" id="works" aria-label="' + esc(L(N + " works", N + " 件作品")) + '"><p class="wings" aria-hidden="true">' + WINGS.map(function (w) { return "<span>" + esc(T(w.w.short)) + "</span>"; }).join("") + "</p>" +
      '<div class="fold" id="fold"><div class="fold__paper"></div><div class="live" id="live" aria-hidden="true"><img alt=""><video muted loop playsinline preload="none"></video></div><ol class="hits">' + P.map(function (p, i) { return '<li><a href="#work/' + p.id + '" data-i="' + i + '" style="--line:url(media/fold/' + p.id + '-line.webp?v=20270102v5)"><span class="vh">' + esc(T(p.name) + L(": ", "：") + T(p.short)) + "</span></a></li>"; }).join("") + "</ol></div>" +
      '<div class="names" aria-hidden="true">' + P.map(function (p) { return "<span>" + esc(T(p.name)) + "</span>"; }).join("") + "</div>" +
      '<div class="cap" id="cap"></div></section>' +
      '<section class="with" id="with"><div class="with__in"><div class="with__l"><h2>' + L("Work with me", "找我合作") + "</h2><p>" + clauses(T(R.method)) + "</p>" +
      '<div class="offers" role="radiogroup" aria-label="' + L("What do you need?", "你需要什么？") + '">' + o.map(function (x, i) { return '<button type="button" role="radio" data-offer="' + i + '"><b>' + esc(T(x.title)) + "</b><span>" + esc(T(x.body)) + "</span></button>"; }).join("") + "</div></div>" +
      '<div class="with__r"><label class="letter"><span>' + L("A brief to fill in", "填好这份需求") + '</span><textarea id="brief" spellcheck="false" rows="9"></textarea></label>' +
      '<div class="send"><button type="button" class="go" id="copy"><span>' + L("Copy the brief", "复制这份需求") + "</span></button><p>" + L("Then send it to ", "然后发到 ") + '<a class="mail" href="#"></a>' + L(", or on WeChat to ", "，或者加微信 ") + '<button type="button" class="wx" id="wx"><span></span></button>' + L(".", "。") + "</p></div></div></div>" +
      '<footer class="foot"><p><b>' + esc(T(R.name)) + "</b> " + esc(T(R.study)) + L(". ", "。") + esc(T(R.ear)) + "</p><p>" + esc(T(SN.seeking)) + " " + esc(T(SN.mode)) + L(".", "。") + '</p><p class="foot__l">' + SN.links.map(function (l) { return '<a href="' + l.href + '" target="_blank" rel="me noopener">' + esc(l.label) + "</a>"; }).join("") + '<a href="resume.html?lang=' + lang + '">' + L("Résumé", "履历") + "</a></p></footer></section>";
  }
  function buildHome() {
    var cv = sheet && $("#sheet"); home.innerHTML = homeHTML(); $(".fold__paper").appendChild(cv || canvas());
    fold = $("#fold"); cap = $("#cap"); live = $("#live"); hits = $$(".hits a"); names = $$(".names span"); marks = $$(".wings span"); live.now = -1;
    bindFold(); bindBrief(); if (sheet) { layout(); caption(sheet.cur, true); if (sheet.settled) show(sheet.cur); }
  }
  function canvas() { var c = document.createElement("canvas"); c.id = "sheet"; c.setAttribute("aria-hidden", "true"); return c; }

  /* One measurement decides everything: the sheet takes the width of the window and whatever height the screen has left. */
  function layout() {
    if (!sheet || home.hidden) return; var w = home.clientWidth, h = window.innerHeight; tall = w < 760; html.classList.toggle("is-tall", tall);
    if (tall) sheet.size(w, { tall: true, row: clamp(Math.round((h - 270 - w * .5625) / (N - 1)), 34, 42), gap: 104 });
    else { var top = fold.getBoundingClientRect().top + window.scrollY, need = w < 1100 ? 156 : 132; sheet.size(w, { high: clamp(h - top - need, 280, 860), share: .62 }); }
    fold.style.height = (tall ? sheet.view.h : sheet.view.across) + "px"; place(true);
  }
  // Everything that rides on the sheet goes straight to where the sheet is going, and CSS carries it there on the same spring.
  function place(now) {
    if (now) home.classList.add("is-set"); var c = sheet.cur, end = -99;
    hits.forEach(function (a, i) { var r = sheet.rect(i); a.style.left = r.x + "px"; a.style.top = r.y + "px"; a.style.width = r.w + "px"; a.style.height = r.h + "px"; a.classList.toggle("is-open", i === c); });
    names.forEach(function (n, i) { var r = sheet.rect(i); n.style.transform = tall ? "translate3d(0," + (r.y + r.h / 2).toFixed(1) + "px,0) translateY(-50%)" : "translate3d(" + (r.x + r.w / 2).toFixed(1) + "px,0,0) translateX(-50%)"; n.classList.toggle("is-open", i === c); });
    marks.forEach(function (m, k) { var x = Math.max(sheet.rect(WINGS[k].first).x + (k ? 0 : 0), end); end = x + m.offsetWidth + 22; m.style.transform = "translate3d(" + x.toFixed(1) + "px,0,0)"; });
    var o = c < 0 ? null : sheet.rect(c); cap.classList.toggle("is-on", !!o);
    if (o) { cap.style.width = o.w + "px"; cap.style.transform = tall ? "translate3d(0," + (o.y + o.h) + "px,0)" : "translate3d(" + o.x.toFixed(1) + "px,0,0)"; live.style.left = o.x + "px"; live.style.top = o.y + "px"; live.style.width = o.w + "px"; live.style.height = o.h + "px"; }
    if (now) { void home.offsetWidth; home.classList.remove("is-set"); }
  }
  function caption(i, now) {
    if (i < 0) return; var p = P[i], body = '<div class="cap__t"><p class="cap__n">' + esc(T(p.name)) + "</p><p>" + esc(T(p.short)) + '</p></div><a class="go" tabindex="-1" href="#work/' + p.id + '">' + esc(T(p.act)) + ICON.in + "</a>";
    clearTimeout(cap.t); if (now || REDUCED) { cap.innerHTML = body; return; }
    cap.classList.add("is-swap"); cap.t = setTimeout(function () { cap.innerHTML = body; cap.classList.remove("is-swap"); }, 130);
  }
  function open(i, at) {
    if (!sheet || i < 0 || i === sheet.cur) return; want = opened = i; hide(); sheet.open(i, at); place(); caption(i, sheet.cur < 0);
    [i - 1, i + 1].forEach(function (k) { if (P[k]) sheet.picture(k, "oil"); });                      // the likely next ones
  }
  function bindFold() {
    var area = $("#works");
    function along(e) { var b = fold.getBoundingClientRect(), v = tall ? e.clientY - b.top : e.clientX - b.left; for (var i = 0; i < N; i++) { var r = sheet.rect(i), a = tall ? r.y : r.x, s = tall ? r.h : r.w; if (v >= a && v < a + s) return { i: i, at: [clamp((e.clientX - b.left - r.x) / r.w, 0, 1), clamp((e.clientY - b.top - r.y) / r.h, 0, 1)] }; } return null; }
    area.addEventListener("pointermove", function (e) {
      if (!lit || tall || e.pointerType === "touch" || !sheet) return; var b = fold.getBoundingClientRect(); if (e.clientY < b.top - 8) return; var q = along(e); if (!q) return;
      if (e.clientY > b.bottom + 4 && q.i !== sheet.cur && !e.target.closest(".names")) return; touched = true;
      if (q.i === want) return; want = q.i; clearTimeout(dwell); dwell = setTimeout(function () { if (want === q.i) open(q.i, q.at); }, 55);
    });
    area.addEventListener("pointerleave", function () { clearTimeout(dwell); if (sheet) want = sheet.cur; });
    hits.forEach(function (a, i) {
      a.addEventListener("focus", function () { if (lit && a.matches(":focus-visible")) { touched = true; open(i, [.5, .4]); reach(); } });
      a.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button || !sheet) return; e.preventDefault(); touched = true; var k = e.detail ? (along(e) || { i: i }).i : i;
        if (k === sheet.cur) location.hash = "work/" + P[k].id; else { open(k, [.5, .5]); reach(); }
      });
      a.addEventListener("keydown", function (e) { var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], k = e.key === "Home" ? 0 : e.key === "End" ? N - 1 : d ? clamp(i + d, 0, N - 1) : -1; if (k < 0) return; e.preventDefault(); hits[k].focus({ preventScroll: true }); open(k, [.5, .4]); reach(); });
    });
    new IntersectionObserver(function (e) { live.seen = e[e.length - 1].isIntersecting; film(); }, { threshold: .25 }).observe(fold);
  }
  // on a phone the open picture can land off screen, because the one above it has just closed
  function reach() {
    if (!tall) return; var r = sheet.rect(sheet.cur), b = fold.getBoundingClientRect().top, t = b + r.y, h = window.innerHeight; if (t > 64 && t + r.h + 104 < h) return;
    window.scrollTo({ top: window.scrollY + t - Math.max(64, (h - r.h - 104) / 2), behavior: REDUCED ? "auto" : "smooth" });
  }

  /* The open picture starts as a drawing, takes paint, and then turns into the real thing: a still, and a silent film if
     there is one. Both are plain elements over the canvas, so once the sheet is at rest no script runs. */
  function show(i) {
    clearTimeout(liveT); liveT = setTimeout(function () {
      if (i !== sheet.cur || home.hidden) return; var im = $("img", live), src = SN.resolve(cover(P[i])); live.now = i; live.still = true;
      if (im.getAttribute("src") !== src) { im.src = src; (im.decode ? im.decode() : Promise.resolve()).catch(function () {}).then(function () { if (live.now === i) { live.classList.add("is-on"); film(); } }); } else { live.classList.add("is-on"); film(); }
    }, REDUCED ? 0 : 650);
  }
  function film() {
    var v = $("video", live), f = live.now >= 0 && P[live.now].fold; if (!v) return;
    if (!f || !f.clip || REDUCED || SAVE || !live.seen || home.hidden || document.hidden) { v.pause(); return; }
    if (v.dataset.of !== String(live.now)) {
      v.dataset.of = live.now; v.classList.remove("is-on"); v.src = SN.resolve(f.clip); v.preload = "auto"; v.loop = f.to == null;
      v.onloadedmetadata = function () { if (f.at) v.currentTime = f.at; }; v.onplaying = function () { if (live.now >= 0) v.classList.add("is-on"); }; v.ontimeupdate = f.to == null ? null : function () { if (v.currentTime > f.to) { v.currentTime = f.at || 0; } };
    }
    var q = v.play(); if (q && q.catch) q.catch(function () { /* the still stays */ });
  }
  function hide() { clearTimeout(liveT); live.now = -1; live.classList.remove("is-on"); var v = $("video", live); v.pause(); v.classList.remove("is-on"); }
  // the picture that carries over to the work page and back
  function pin(i) { live.now = i; $("img", live).src = SN.resolve(cover(P[i])); live.classList.add("is-on", "is-cut"); void live.offsetWidth; live.classList.remove("is-cut"); }

  function boot() {
    buildHome();
    sheet = SN.fold.create($("#sheet"), { items: P.map(function (p) { return { line: "media/fold/" + p.id + "-line.webp?v=20270102v5", oil: "media/fold/" + p.id + "-paint.webp?v=20270102v5", weight: p.fold.weight || 1, focus: p.fold.focus }; }),
      paper: hex("--paper"), ink: hex("--ink"), chalk: hex("--chalk"), reduced: REDUCED, onSettle: show, onLost: function () { html.classList.add("no-gl"); } });
    return sheet.boot().then(function (ok) {
      html.classList.toggle("no-gl", !ok); layout(); if (ok) sheet.draw();
      // The easel compiles now as well, so nothing ever compiles while somebody is using the page. Only then does the sheet start to move.
      return SN.easel ? SN.easel.boot(ctx) : false;
    }).then(function () {
      lit = true; html.classList.add("is-lit"); if (!home.hidden) begin();
    });
  }
  function begin() {
    if (begin.done) return; begin.done = true;
    var all = P.map(function (_, i) { return sheet.picture(i, "line"); }), wait = new Promise(function (ok) { setTimeout(ok, 900); });
    sheet.picture(opened, "oil"); Promise.race([Promise.all(all), wait]).then(function () { setTimeout(function () { if (!touched && sheet.cur < 0) open(opened, [.52, .62]); }, REDUCED ? 0 : 450); });
    // the other oils, one after another, once the page has nothing better to do
    Promise.all(all).then(function () { var k = 0, idle = window.requestIdleCallback || function (f) { return setTimeout(f, 200); }; if (SAVE) return; setTimeout(function next() { if (k >= N) { html.classList.add("is-loaded"); return; } sheet.picture(k++, "oil").then(function () { idle(next, { timeout: 800 }); }); }, 2600); });
  }

  /* ---------------------------------------------------------------- the brief. Typed text stays in this tab's memory */
  var offer = 0, drafts = Object.create(null);
  function choose(k) {
    var o = SN.offers[k], t = $("#brief"); offer = k; $$("[data-offer]").forEach(function (b, i) { b.setAttribute("aria-checked", String(i === k)); b.tabIndex = i === k ? 0 : -1; });
    t.value = drafts[o.id + lang] == null ? T(o.message) : drafts[o.id + lang]; t.scrollTop = 0;
  }
  function bindBrief() {
    var t = $("#brief"), m = SN.contact.email.join("@"), a = $(".mail"), w = $("#wx"); a.textContent = m; a.href = "mailto:" + m; $("span", w).textContent = SN.contact.wechat.join(""); choose(offer);
    $$("[data-offer]").forEach(function (b, i) { b.addEventListener("click", function () { choose(i); }); b.addEventListener("keydown", function (e) { var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); var k = (i + d + SN.offers.length) % SN.offers.length; choose(k); $$("[data-offer]")[k].focus(); }); });
    t.addEventListener("input", function () { drafts[SN.offers[offer].id + lang] = t.value; });
    a.addEventListener("click", function () { a.href = "mailto:" + m + "?subject=" + encodeURIComponent(T(SN.offers[offer].service)) + "&body=" + encodeURIComponent(t.value); });
    $("#copy").addEventListener("click", function () { copy($("#copy"), t.value, L("Copied", "已复制"), t); }); w.addEventListener("click", function () { copy(w, SN.contact.wechat.join(""), L("Copied", "已复制")); });
  }
  function copy(btn, text, ok, field) {
    var s = $("span", btn); if (!btn.label) btn.label = s.textContent;
    function done(yes) { clearTimeout(btn.t); btn.classList.toggle("is-done", yes); s.textContent = yes ? ok : L("Select and copy", "请选中并复制"); btn.t = setTimeout(function () { btn.classList.remove("is-done"); s.textContent = btn.label; }, 2400); }
    function manual() { var y = false, r; if (field) { field.focus({ preventScroll: true }); field.select(); } else { r = document.createRange(); r.selectNodeContents(s); var q = getSelection(); q.removeAllRanges(); q.addRange(r); } try { y = document.execCommand("copy"); } catch (e) { /* the text stays selected */ } done(y); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, manual); else manual();
  }

  /* ================================================================ a work */
  var at = -1, bench = null, settle = 0, kept = {}, turning = null;
  var ctx = { L: L, T: T, esc: esc, fig: fig, fmt: fmt, ICON: ICON, REDUCED: REDUCED, SAVE: SAVE, sfx: sfx, lang: function () { return lang; }, busy: function () { return !!sheet && sheet.moving; }, lights: function (on) { html.classList.toggle("is-dark", !!on); } };
  function rows(list, cls) {
    var out = "", by = {}; list.forEach(function (c) { (by[c.row] = by[c.row] || []).push(c); });
    Object.keys(by).sort().forEach(function (k) { out += '<div class="row" style="grid-template-columns:' + by[k].map(function (c) { return "minmax(0," + c.w + "fr)"; }).join(" ") + '">' + by[k].map(function (c) { return '<div class="' + c.cls + '">' + c.html + "</div>"; }).join("") + "</div>"; });
    return out ? '<div class="' + cls + '">' + out + "</div>" : "";
  }
  function link(l, main) { return '<a class="' + (main ? "btn btn--ink" : "lk") + '" href="' + l.href + '" target="_blank" rel="noopener">' + esc(T(l.label)) + ICON.out + "</a>"; }
  function workHTML(p, i) {
    var all = bench.objs(), part = function (k) { return all.filter(function (c) { return c.at === k; }); }, wing = SN.wings.filter(function (w) { return w.id === p.wing; })[0], links = p.links || [], next = P[(i + 1) % N], tries = part("bench"), notes = part("note");
    var s = '<div class="top2"><div class="stage">' + rows(part("stage"), /b-(scr|tour|ps|media)/.test(part("stage")[0].cls) ? "st" : "st st--desk") + '</div><div class="about"><p class="about__k">' + esc(T(wing.short)) + "</p><h1>" + nb(T(p.headline)) + '</h1><p class="about__p">' + esc(T(p.intro || p.summary)) + "</p>" + (p.status ? '<p class="about__s">' + esc(T(p.status)) + "</p>" : "") +
      '<div class="about__a">' + (links[0] ? link(links[0], true) : "") + (tries.length ? '<button type="button" class="lk" id="try">' + esc(T(p.try || { en: "Try it yourself", zh: "自己动手试" })) + ICON.down + "</button>" : "") + links.slice(1).map(function (l) { return link(l); }).join("") + "</div></div></div>";
    if (tries.length) s += '<section class="desk" id="desk"><div class="desk__in"><h2>' + esc(bench.title ? bench.title() : "") + "</h2>" + rows(tries, "bench") + "</div></section>";
    if (part("after").length) s += '<section class="after">' + rows(part("after"), "bench") + "</section>";
    s += '<section class="facts"><div class="facts__l"><h2>' + esc(T(p.title)) + "</h2>" + (p.facts ? '<dl class="figs">' + p.facts.filter(function (f) { return (bench.covers || []).indexOf(f.value) < 0; }).map(function (f) { return "<div><dt>" + fig(f.value) + "</dt><dd>" + esc(T(f.means || f.label)) + "</dd></div>"; }).join("") + "</dl>" : "") + "</div>" +
      '<div class="facts__r">' + rows(notes, "notes") + (p.evidence ? "<h3>" + L("What you can check", "你能验证什么") + "</h3><p>" + esc(T(p.evidence.how)) + "</p>" : "") + (p.stack ? "<h3>" + L("Made with", "用到的技术") + "</h3><p>" + p.stack.map(function (x) { return '<span class="nb">' + esc(x) + "</span>"; }).join(L(", ", "、")) + "</p>" : "") + "</div></section>";
    s += '<a class="next" href="#work/' + next.id + '" style="--line:url(media/fold/' + next.id + "-line.webp?v=20270102v5);--oil:url(media/fold/" + next.id + '-paint.webp?v=20270102v5)"><i></i><span><small>' + L("Next", "下一件") + "</small><b>" + esc(T(next.name)) + "</b></span></a>";
    return s;
  }
  function buildWork(i) {
    var p = P[i]; bench = kept[p.id] || (kept[p.id] = (SN.benches[p.bench] || SN.benches.proof)(ctx, p)); page.innerHTML = workHTML(p, i); page.dataset.of = p.id; bench.bind();
    var t = $("#try"); if (t) t.addEventListener("click", function () { $("#desk").scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "start" }); });
  }
  function enter() { clearTimeout(settle); settle = setTimeout(function () { if (!bench) return; if (bench.fit) bench.fit(); bench.enter(); if (!REDUCED && !SAVE) $$("video.loop", page).forEach(function (v) { var q = v.play(); if (q && q.catch) q.catch(function () {}); }); }, REDUCED ? 0 : 420); }
  function leave() { clearTimeout(settle); if (!bench) return; bench.leave(); $$("video", page).forEach(function (v) { v.pause(); }); ctx.lights(false); bench = null; if (SN.viewer.on) SN.viewer.close(); }

  /* ================================================================ getting around: the address decides, so Back works */
  var scrolls = 0, here = null;
  // Rooms of the earlier corridor, which old links still name.
  var OLD = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 5, 8: 6, 9: 7, 10: 8, 11: 9, 12: 10, 13: 11, 14: 12 };
  function read() {
    var h = decodeURIComponent(location.hash.replace(/^#/, "")), m = /^work\/([\w-]+)/.exec(h), r = /^room-(\d+)/.exec(h);
    if (m && index(m[1]) >= 0) return { work: index(m[1]) }; if (r && OLD[r[1]] != null) return { work: OLD[r[1]] };
    return { work: -1, to: r && +r[1] > 14 || /^(with|brief|contact|hire|offers)$/.test(h) ? "with" : "" };
  }
  function route() {
    var q = read(), i = q.work, from = at, first = here == null; here = true;
    if (i === from && !first) { if (q.to) down(); return; }
    var go = function () {
      if (from < 0 && !first) scrolls = window.scrollY; leave(); at = i;
      if (i >= 0) { if (sheet) sheet.hold(true); hide(); home.hidden = true; page.hidden = false; buildWork(i); window.scrollTo(0, 0); opened = i; }
      else {
        page.hidden = true; page.innerHTML = ""; home.hidden = false; if (sheet) { layout(); if (from >= 0 && lit) { sheet.open(from, [.5, .5], true); want = from; place(true); caption(from, true); pin(from); } sheet.hold(false); if (lit) begin(); }
        window.scrollTo(0, from >= 0 ? scrolls : 0); if (q.to) down(true);
      }
      html.classList.toggle("is-work", i >= 0); title(); if (!first) { var f = i >= 0 ? page : hits[from]; if (f) f.focus({ preventScroll: true }); }
    };
    if (first || REDUCED || !document.startViewTransition || !sheet || document.hidden) { go(); if (i >= 0) enter(); else film(); return; }
    if (from < 0) { if (i !== sheet.cur) { sheet.open(i, [.5, .5], true); place(true); caption(i, true); } pin(i); }
    html.classList.add("is-turning"); var t = turning = document.startViewTransition(go), skip = function () { /* another page was asked for meanwhile */ }; t.ready.catch(skip);
    t.finished.catch(skip).then(function () { if (turning === t) { turning = null; html.classList.remove("is-turning"); } }); t.updateCallbackDone.catch(skip).then(function () { if (at !== i) return; if (i >= 0) enter(); else film(); });
  }
  function down(now) { $("#with").scrollIntoView({ behavior: now || REDUCED ? "auto" : "smooth", block: "start" }); }
  function title() {
    var p = P[at], n = lang === "zh" ? SN.person.name.zh : SN.person.name.en; document.title = p ? T(p.name) + L(", ", "，") + n : n + L(": ", "：") + T(SN.person.role);
    $("#mark-n").textContent = n; $("#mark-a").textContent = T(SN.person.nameAlt); $("#all span").textContent = L("All works", "全部作品"); $("#cv").textContent = L("Résumé", "履历"); $("#cv").href = "resume.html?lang=" + lang; $("#hire").textContent = L("Work with me", "找我合作"); $("#skip").textContent = L("Skip to the works", "跳到作品");
    var b = $("#lang"); b.textContent = lang === "zh" ? "English" : "中文"; b.lang = lang === "zh" ? "en" : "zh-Hans"; html.lang = lang === "zh" ? "zh-Hans" : "en"; SN.viewer.label(L("Close", "关闭"));
  }
  function setLang(v, quiet) {
    if (v === lang) return; lang = v; if (!quiet) SN.saveLang(v); var u = new URL(location.href); if (u.searchParams.has("lang")) { u.searchParams.set("lang", v); history.replaceState(null, "", u); }
    title(); var y = window.scrollY; hide(); buildHome(); if (at >= 0) { var b = bench; bench.leave(); bench = b; page.innerHTML = workHTML(P[at], at); bench.bind(); var t = $("#try"); if (t) t.addEventListener("click", function () { $("#desk").scrollIntoView({ behavior: "smooth" }); }); enter(); } window.scrollTo(0, y);
  }

  ctx.copy = copy; history.scrollRestoration = "manual"; window.addEventListener("hashchange", route);
  $("#lang").addEventListener("click", function () { setLang(lang === "zh" ? "en" : "zh"); }); SN.onExternalLang(function (v) { setLang(v, true); });
  $("#hire").addEventListener("click", function (e) { e.preventDefault(); if (at < 0) down(); else location.hash = "with"; });
  [$("#mark"), $("#all")].forEach(function (a) { a.addEventListener("click", function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (at >= 0) location.hash = ""; else window.scrollTo({ top: 0, behavior: REDUCED ? "auto" : "smooth" }); }); });
  $("#skip").addEventListener("click", function (e) { e.preventDefault(); var a = at >= 0 ? page : hits[Math.max(0, opened)]; if (a) a.focus(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && at >= 0 && !e.defaultPrevented && !SN.viewer.on && !document.fullscreenElement && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) location.hash = ""; });
  document.addEventListener("visibilitychange", function () { if (document.hidden) { if (sheet) sheet.hold(true); } else if (sheet && at < 0) sheet.hold(false); film(); });
  var size = 0; window.addEventListener("resize", function () { clearTimeout(size); size = setTimeout(function () { if (at < 0) { hide(); layout(); if (sheet && sheet.settled) show(sheet.cur); } else if (bench && bench.fit) bench.fit(); }, 120); });

  SN.app = { get sheet() { return sheet; }, get lit() { return lit; }, get at() { return at; }, ctx: ctx };
  title(); var s0 = $("#static"); if (s0) s0.hidden = true;
  (document.fonts && document.fonts.load ? Promise.race([document.fonts.load('600 40px "Instrument Sans"'), new Promise(function (ok) { setTimeout(ok, 600); })]) : Promise.resolve()).catch(function () {}).then(function () { var b = boot(); route(); if (at < 0 && sheet) layout(); return b; });
})();
