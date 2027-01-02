/* The easel on the InkBloom page: a line drawing that takes oil paint wherever you move across it (engine.js).
   Classic script. The engine is a module and announces itself with an event.

     SN.easel.boot(ctx)   compiles the engine and draws with every program once. Resolves true, or false without WebGL2
     SN.easel.html()      the markup        bind() wires it up        fit() after a change of size
     SN.easel.enter()     from now on it runs whenever it is on screen        leave() stops it

   Off screen, or on any other page, no frame is scheduled and nothing is drawn. Without WebGL2, or while a drawing is
   being prepared, it shows the baked plate from media/gallery/. */
(function () {
  "use strict";
  var SN = window.SN, E = null, canvas = null, c = null, failed = false, dark = false, booting = null, on = false, ready = false, ask = null, sight = null, screen = null, root = null, touch = null, pics = {};
  // The project's own drawing first, then the ones that take paint best.
  var ORDER = ["inkbloom", "homespun", "dual-rag", "resilient-ops", "campus-twin", "chinatour-promo-v2", "voice-lab", "ai-atelier"].filter(SN.project), key = ORDER[0];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function load(path) { return pics[path] || (pics[path] = new Promise(function (ok, no) { var im = new Image(); im.decoding = "async"; im.onload = function () { ok(im); }; im.onerror = no; im.src = SN.resolve(path); })); }
  function item() { return SN.project(key); }

  /* ---------------------------------------------------------------- engine */
  function boot(ctx) {
    c = ctx; if (booting) return booting;
    return booting = new Promise(function (ok) {
      function no(e) { failed = dark = true; E = null; if (e && window.console) console.info("Easel off: " + e.message); still(); ok(false); }
      function go() {
        if (E || failed) return; if (!window.SNShaderWindow) { no(); return; }
        canvas = document.createElement("canvas"); canvas.className = "easel__cv"; canvas.setAttribute("aria-hidden", "true"); var q = /[?&]sheet=(\d)/.exec(location.search);
        E = window.SNShaderWindow.create({ canvas: canvas, reduced: c.REDUCED, quality: q ? +q[1] : null, busy: c.busy, mark: function () {}, onState: state, onLost: function (lost) { dark = lost; still(); } });
        var type = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('700 40px "Instrument Sans"'), document.fonts.load('500 40px "IBM Plex Mono"')]).catch(function () {}) : Promise.resolve();
        E.init().then(function () { return type; }).then(function () { ready = true; SN.easel.engine = E; ok(true); if (ask) wake(true); }, no);
      }
      if (location.protocol === "file:") no(); else if (window.SNShaderWindow) go(); else { window.addEventListener("snshader", go, { once: true }); if (document.readyState === "complete") setTimeout(go, 1500); else window.addEventListener("load", function () { setTimeout(go, 1500); }, { once: true }); }
    });
  }
  function state(s) { if (!root) return; if (s === "bake") { still(); root.classList.add("is-wait"); } if (s === "ready") root.classList.remove("is-wait"); }
  function wake(v) { ask = v; if (v === on || !E || !ready) return; on = v; if (v) { mount(); E.start(); draw(); } else E.stop(); }
  function mount() { if (screen && canvas.parentElement !== screen) screen.appendChild(canvas); }
  function draw() { if (on) E.load(key + "|" + c.lang(), item().window || { kind: "specimen" }, { projects: SN.projects, project: item(), lang: c.lang(), T: c.T, fmt: c.fmt, load: load }); }

  /* ---------------------------------------------------------------- the card */
  function html(ctx) { // a work page can be built before the engine is asked for, so the page brings its own helpers
    c = ctx || c; return '<div class="easel" id="easel"><div class="easel__v" tabindex="0" role="img"><img class="easel__still" alt="" decoding="async"></div><div class="easel__b"><p id="easel-p"></p><div>' +
      '<button type="button" class="btn" data-do="fill">' + c.L("Paint all of it", "整幅上色") + '</button><button type="button" class="btn" data-do="clear">' + c.L("Wipe it clean", "擦干净") + '</button><button type="button" class="btn" data-do="next">' + c.L("Another drawing", "换一幅") + "</button></div></div></div>";
  }
  function bind() {
    root = $("#easel"); screen = $(".easel__v", root);
    root.querySelectorAll("[data-do]").forEach(function (b) { b.addEventListener("click", function () { act(b.dataset.do); }); });
    input(); still(); label(); if (sight) sight.disconnect(); if (on) { mount(); draw(); }
  }
  function enter() { if (!root) return; sight = new IntersectionObserver(function (e) { wake(e[e.length - 1].isIntersecting); }, { threshold: .4 }); sight.observe(screen); }
  function leave() { if (sight) sight.disconnect(); sight = null; wake(false); root = screen = null; }
  function act(what) {
    if (what === "next") { key = ORDER[(ORDER.indexOf(key) + 1) % ORDER.length]; still(); label(); if (on) { root.classList.add("is-wait"); draw(); } return; }
    if (!E || !on) return; if (what === "fill") { if (c.REDUCED) E.still(); else E.splash(.5, .5, 2.2, 1.1); } else E.clear();
  }
  // the plate that stands in for the engine: chalk while a drawing is prepared, the finished oil where there is no engine
  function still() {
    if (!root) return; root.classList.toggle("is-off", dark); var i = $(".easel__still", root), src = SN.resolve("media/gallery/" + key + (dark ? "-paint" : "-line") + ".webp?v=20270102v5"); if (i.getAttribute("src") !== src) i.src = src; if (!E || !E.shown) root.classList.toggle("is-wait", !dark);
  }
  function label() {
    var tap = window.matchMedia("(hover: none)").matches, t = item();
    screen.setAttribute("aria-label", c.T(t.title) + c.L(". A line drawing. Move across it to paint it, or press Enter to paint all of it.", "。线稿。在画面上移动即可上色，按回车整幅上色。"));
    $("#easel-p").textContent = dark ? (failed ? c.L("The live easel didn’t start in this browser, so this is the finished picture.", "实时画架没能在这个浏览器里启动，这里显示的是完成图。") : c.L("The GPU is busy elsewhere. This is the finished picture until it comes back.", "GPU 暂时不可用，恢复前先显示完成图。")) :
      c.REDUCED ? c.L("Reduced motion is on, so it arrives finished.", "你开启了减弱动态效果，所以直接显示完成图。") : tap ? c.L("Drag sideways to brush, tap to drop paint. Your GPU mixes the oil as you go.", "左右拖动即可刷涂，点按滴下颜料，由你的 GPU 当场调色。") : c.L("Move across it to brush, click to drop paint. Your GPU mixes the oil as you go.", "在画面上移动即可刷涂，点击滴下颜料，由你的 GPU 当场调色。");
  }

  /* pointer, touch and keyboard */
  function at(e) { var b = screen.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, 1 - (e.clientY - b.top) / b.height]; }
  function input() {
    var el = screen;
    el.addEventListener("pointermove", function (e) { if (!E || !on) return; var p = at(e); if (e.pointerType === "touch") { if (!touch) return; touch.d += Math.abs(p[0] - touch.x) + Math.abs(p[1] - touch.y); touch.x = p[0]; touch.y = p[1]; } E.move(p[0], p[1]); });
    el.addEventListener("pointerleave", function () { touch = null; if (E) E.leave(); });
    el.addEventListener("pointerdown", function (e) { if (!E || !on || e.button) return; var p = at(e); touch = { x: p[0], y: p[1], d: 0 }; });
    el.addEventListener("pointerup", function (e) { if (!touch || !E || !on) return; var t = touch; touch = null; if (t.d < .05) E.splash(t.x, t.y, e.pointerType === "touch" ? .5 : .40, 1.1); if (e.pointerType === "touch") E.leave(); });
    el.addEventListener("pointercancel", function () { touch = null; if (E) E.leave(); });
    el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); act("fill"); } else if (e.key === "Backspace" || e.key === "Delete") { e.preventDefault(); act("clear"); } });
  }

  SN.easel = { boot: boot, html: html, bind: bind, fit: function () { if (E && ready && on) E.resize(); }, enter: enter, leave: leave, engine: null, get on() { return on; } };
})();
