/* The shader window as an instrument card: a screen with rulers, channel switches, a drawing selector and a live
   readout of what the picture costs. Classic script; the engine (engine.js) is a module and arrives by event.

     SN.shaderWindow.card(ctx, project)   a card bound to one room. project null: the drawing of all projects
        .html() .bind() .fit() .enter() .leave()   the same contract as a bench
     SN.shaderWindow.boot(ctx)            compiles the engine. Resolves once every program is linked

   There is one engine and one canvas for the whole page. The card whose room is in focus holds the canvas, so a
   second window never means a second WebGL context. */
(function () {
  "use strict";
  var SN = window.SN, E = null, canvas = null, ctx = null, host = null, state = "boot", failed = false, boot = null, readTimer = 0;
  var dark = false; var esc = function (s) { return ctx.esc(s); }, $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var pics = {}, cards = [];
  function load(path) { return pics[path] || (pics[path] = new Promise(function (ok, no) { var im = new Image(); im.decoding = "async"; im.onload = function () { ok(im); }; im.onerror = no; im.src = SN.resolve(path); })); }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function specOf(p) { return p ? p.window || { kind: "specimen" } : { kind: "assembly" }; }

  /* ---------------------------------------------------------------- engine */
  function start(c) {
    ctx = c; if (boot) return boot;
    boot = new Promise(function (ok) {
      function go() {
        if (E || failed) return; if (!window.SNShaderWindow) { failed = true; off(); ok(false); return; }
        canvas = document.createElement("canvas"); canvas.className = "win__cv"; canvas.setAttribute("aria-hidden", "true"); var q = /[?&]sheet=(\d)/.exec(location.search);
        E = window.SNShaderWindow.create({ canvas: canvas, reduced: ctx.REDUCED, quality: q ? +q[1] : null, busy: ctx.busy, mark: function () { ctx.mark("window"); }, onState: onState, onLost: function (lost) { if (lost) off(); else on(); } });
        var ready = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('700 40px "Instrument Sans"'), document.fonts.load('500 40px "IBM Plex Mono"')]).catch(function () {}) : Promise.resolve();
        E.init().then(function () { return ready; }).then(function () { SN.shaderWindow.engine = E; ok(true); }, function (e) { failed = true; if (window.console) console.info("Shader window off:", e.message); E = null; off(); ok(false); });
      }
      if (window.SNShaderWindow) go(); else { window.addEventListener("snshader", go, { once: true }); if (document.readyState === "complete") setTimeout(go, 1500); else window.addEventListener("load", function () { setTimeout(go, 1500); }, { once: true }); }
    });
    return boot;
  }
  function off() { dark = true; $$(".win__v").forEach(function (v) { v.classList.add("is-off"); var i = $(".win__still", v); if (i && !i.src) i.src = SN.resolve(i.dataset.src); }); tell(); }
  function on() { dark = false; $$(".win__v").forEach(function (v) { v.classList.remove("is-off"); }); tell(); }
  function tell() { cards.forEach(function (c) { c.say(); c.read(); }); }
  function onState(s) { if (s === state && s !== "ready") return; var first = state === "boot"; state = s; if (first) tell(); if (host) host.state(s); clearInterval(readTimer); if (s === "draw") readTimer = setInterval(function () { if (host) host.read(); }, 400); if (s === "rest" && ctx.onRest) ctx.onRest(); }

  /* ---------------------------------------------------------------- one card */
  function card(c, project) {
    ctx = ctx || c; var L = c.L, T = c.T, key = project ? project.id : "all", root = null, screen = null, inFocus = false, inside = false, seen = null, said = "", uid = "w" + (project ? project.id : "0"), tab = "live", alt = null, touch = null, drew = "";
    var chan = { line: true, depth: false, paint: true };
    var P = SN.projects;
    function item() { for (var i = 0; i < P.length; i++) if (P[i].id === key) return P[i]; return null; }
    // reel: { label, html, show(on) } adds a second input beside the live drawing
    function html(reel) {
      alt = reel || null;
      var h = alt ? '<div class="win__in" role="tablist" aria-label="' + L("Input", "信号源") + '"><button type="button" role="tab" data-in="live">' + L("Live shader", "实时着色器") + '</button><button type="button" role="tab" data-in="alt">' + alt.label + "</button></div>" : '<h3 class="bh__t">' + L("Live shader window", "实时着色器窗口") + "</h3>";
      return '<div class="bh win__h">' + h + '<p class="win__r" aria-live="off"></p></div>' +
        '<div class="win__p" data-panel="live"><div class="win__v" tabindex="0" role="img" aria-label="' + L("A technical drawing computed on your GPU. Move across it to paint it, or press Enter to fill it.", "由你的 GPU 计算的工程线稿。在上面移动即可上色，按回车整幅上色。") + '"><img class="win__still" alt="" loading="lazy" data-src="media/window-still.jpg"></div>' +
        '<div class="win__c"><p class="win__now"></p><button type="button" class="go win__go" hidden></button></div>' +
        '<div class="win__b"><div class="win__g" role="group" aria-label="' + L("Channels", "通道") + '">' + [["line", L("Line", "线稿")], ["depth", L("Depth", "深度")], ["paint", L("Paint", "颜料")]].map(function (x) { return '<button type="button" class="ch ch--' + x[0] + '" data-chan="' + x[0] + '"><i></i>' + x[1] + "</button>"; }).join("") + "</div>" +
        (project ? "" : '<div class="win__g win__d" role="group" aria-label="' + L("Drawing", "图纸") + '"><button type="button" data-draw="all">' + L("All", "全部") + "</button>" + P.map(function (p, i) { return '<button type="button" data-draw="' + esc(p.id) + '" title="' + esc(T(p.title)) + '" aria-label="' + esc(T(p.title)) + '">' + pad2(i + 1) + "</button>"; }).join("") + "</div>") +
        '<div class="win__g win__x"><button type="button" data-do="fill">' + L("Fill", "铺满") + '</button><button type="button" data-do="clear">' + L("Clear", "擦净") + "</button></div></div></div>" + (alt ? '<div class="win__p" data-panel="alt" hidden>' + alt.html + "</div>" : "");
    }
    function bind(el) {
      root = el; screen = $(".win__v", el); if (dark) screen.classList.add("is-off"); var still = $(".win__still", el); if (dark) still.src = SN.resolve(still.dataset.src); else screen.classList.remove("is-off");
      $$("[data-in]", el).forEach(function (b) { b.addEventListener("click", function () { c.sfx("tap"); pickTab(b.dataset.in); }); b.addEventListener("keydown", function (e) { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); e.stopPropagation(); pickTab(tab === "live" ? "alt" : "live"); $('[data-in="' + tab + '"]', root).focus({ preventScroll: true }); } }); });
      $$("[data-chan]", el).forEach(function (b) { b.addEventListener("click", function () { var k = b.dataset.chan; chan[k] = !chan[k]; c.sfx("detent"); paint(); if (E && host === self) E.channel(k, chan[k]); }); });
      $$("[data-draw]", el).forEach(function (b) { b.addEventListener("click", function () { if (b.dataset.draw === key) return; key = b.dataset.draw; seen = null; c.sfx("tap"); paint(); say(); draw(); }); });
      $$("[data-do]", el).forEach(function (b) { b.addEventListener("click", function () { c.sfx("tap"); act(b.dataset.do); }); });
      $(".win__go", el).addEventListener("click", function () { if (seen && seen.room != null) c.goRoom(seen.room); });
      input(); pickTab(tab, true); paint(); said = ""; say(); if (inFocus && host === self) { mount(); draw(); } read();
    }
    function act(what) { if (!E || host !== self) return; if (what === "fill") { if (c.REDUCED) E.still(); else E.splash(.5, .5, 2.2, 1.1); } else E.clear(); }
    function pickTab(t, quiet) {
      if (!alt) return; if (t === "alt" && tab === "live" && c.is3d()) { var live = $('[data-panel="live"]', root), rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; if (live.offsetHeight) $('[data-panel="alt"]', root).style.minHeight = (live.offsetHeight / rem).toFixed(3) + "rem"; } else if (t === "alt" && !c.is3d()) $('[data-panel="alt"]', root).style.minHeight = ""; tab = t; $$("[data-in]", root).forEach(function (b) { var on = b.dataset.in === t; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; }); $$("[data-panel]", root).forEach(function (p) { p.hidden = p.dataset.panel !== t; });
      if (t === "live") { alt.show(false); if (inFocus) { mount(); if (!quiet) draw(); if (E) E.start(); } } else { if (E && host === self) E.stop(); alt.show(true, quiet); } read(); if (!quiet && c.refit) c.refit();
    }
    function paint() { $$("[data-chan]", root).forEach(function (b) { b.setAttribute("aria-pressed", String(chan[b.dataset.chan])); }); $$("[data-draw]", root).forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.draw === key)); }); }

    /* what the brush is on, in words */
    function meet(x, y) {
      var u = E && E.under(x, y), g = u && u.group, p = null, out = null; if (!g) return;
      if (g.project) { p = SN.project(g.project); var f = (p.facts || [])[0]; out = { no: pad2(c.roomOf(p.id)), name: T(p.title), text: T(p.short || ""), fact: f ? f.value : "", room: c.roomOf(p.id) }; }
      else { p = item(); var q = g.fact != null && p && p.facts ? p.facts[g.fact] : null; if (!q && !g.label) return; out = { no: "", name: g.label ? T(g.label) : T(p.title), text: q ? q.value + " " + T(q.label) : "", fact: "", room: c.roomOf(p.id) }; }
      if (seen && seen.name === out.name && seen.text === out.text) return; seen = out; say();
    }
    function say() {
      if (!root) return; var p = item(), s = "", go = $(".win__go", root);
      if (seen && !dark) s = (seen.no ? '<b class="mono">' + seen.no + "</b> " : "") + "<b>" + esc(seen.name) + "</b> " + esc(seen.text);
      else if (dark) s = failed ? L("This browser has no WebGL 2, so this is a still of the finished drawing.", "这个浏览器不支持 WebGL 2，这里显示的是完成图。") : L("The GPU was taken away. This is a still until it comes back.", "GPU 暂时不可用，恢复前先显示静态图。");
      else if (c.REDUCED) s = L("Computed on your GPU. Reduced motion is on, so it arrives finished.", "由你的 GPU 计算。你开启了减弱动态效果，所以直接显示完成图。");
      else { var tap = window.matchMedia("(hover: none)").matches; s = (p ? "<b>" + esc(T(p.title)) + "</b> " : "") + (tap ? L("Computed on your GPU, not a video. Tap it to paint.", "由你的 GPU 实时计算，不是视频。点按即可上色。") : L("Computed on your GPU, not a video. Move across it to paint.", "由你的 GPU 实时计算，不是视频。移过画面即可上色。")); }
      if (s !== said) { said = s; $(".win__now", root).innerHTML = s; }
      var show = !!(seen && seen.room != null && !project); go.hidden = !show; if (show) go.textContent = L("Open its room", "去它的展厅") + " →";
    }
    function read() {
      if (!root) return; var r = $(".win__r", root), s = ""; if (tab !== "live") s = alt.note; else if (dark) s = L("Still image", "静态图"); else if (state === "boot" || !E) s = L("Compiling shaders", "正在编译着色器"); else if (host !== self) s = ""; else if (state === "bake") s = L("Baking the drawing", "正在烘焙图纸");
      else { var q = E.readout(); if (E.awake) { var g = q.gap > 0 ? q.gap : 16.7; s = Math.min(120, Math.round(1000 / Math.max(8, g))) + " fps  " + (q.gpu != null ? L("GPU ", "GPU ") + q.gpu.toFixed(2) + " ms" : g.toFixed(1) + " ms"); } else s = L("At rest, 0 draws", "静止，0 次绘制"); s += "  " + q.w + "×" + q.h; }
      if (r.textContent !== s) r.textContent = s;
    }

    /* pointer, touch and keyboard */
    function at(e) { var b = screen.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, 1 - (e.clientY - b.top) / b.height]; }
    function input() {
      screen.addEventListener("pointermove", function (e) { if (!E || host !== self) return; var p = at(e); if (e.pointerType === "touch") { if (!touch) return; touch.d += Math.abs(p[0] - touch.x) + Math.abs(p[1] - touch.y); touch.x = p[0]; touch.y = p[1]; } inside = true; if (c.moving()) return; E.move(p[0], p[1]); meet(p[0], p[1]); });
      screen.addEventListener("pointerleave", function () { inside = false; touch = null; if (E && host === self) E.leave(); });
      screen.addEventListener("pointerdown", function (e) { if (!E || host !== self) return; var p = at(e); touch = { x: p[0], y: p[1], d: 0 }; });
      screen.addEventListener("pointerup", function (e) { if (!touch || !E || host !== self) return; var t = touch; touch = null; if (t.d < .05) { E.splash(t.x, t.y, e.pointerType === "touch" ? .5 : .40, 1.1); meet(t.x, t.y); c.sfx("paper", .5); } if (e.pointerType === "touch") E.leave(); });
      screen.addEventListener("pointercancel", function () { touch = null; if (E && host === self) E.leave(); });
      screen.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); act("fill"); } else if (e.key === "Backspace" || e.key === "Delete") { e.preventDefault(); act("clear"); } });
    }

    /* the engine's canvas lives in the window of the room in focus */
    function mount() { if (!E || !screen || tab !== "live") return; if (canvas.parentElement !== screen) screen.appendChild(canvas); if (host !== self) { host = self; Object.keys(chan).forEach(function (k) { E.chan[k] = chan[k] ? 1 : 0; }); E.on = [E.chan.line, E.chan.depth, E.chan.paint]; } }
    function draw() { if (!E || host !== self || tab !== "live") return; var p = item(), id = key + "|" + c.lang(); drew = id; E.load(id, specOf(p), { projects: P, project: p, lang: c.lang(), T: T, fmt: c.fmt, load: load }).then(function () { read(); }); }
    var self = {
      html: html, bind: bind, state: read, read: read, say: say,
      fit: function () { if (E && host === self && inFocus && tab === "live") E.resize(); },
      enter: function () { inFocus = true; if (!E || !SN.shaderWindow.engine) return; if (tab !== "live") { alt.show(true); return; } mount(); E.start(); draw(); read(); },
      leave: function () { inFocus = false; inside = false; if (alt && tab !== "live") alt.show(false); if (E && host === self) E.stop(); },
      get focus() { return inFocus; }, get tab() { return tab; }, get key() { return key; }
    };
    cards.push(self); return self;
  }
  // The corridor holds still while the window is being painted, so the two never draw in the same frame.
  SN.shaderWindow = { card: card, boot: start, engine: null, holding: function () { return !!(E && E.awake && host); }, get failed() { return failed; } };
})();
