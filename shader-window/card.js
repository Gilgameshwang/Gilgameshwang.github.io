/* The atelier: one easel, a drawing per project, and the engine that paints them (engine.js).
   Every project has a line drawing here, computed on the visitor's GPU. Move across it and the line takes paint.
   Classic script. The engine is a module and announces itself with an event.

     SN.atelier.room(ctx)   the room as a bench: parts(k) bind() fit() enter() leave()
     SN.atelier.boot(ctx)   compiles the engine and draws with every program once. Resolves true, or false without WebGL2
     SN.atelier.wake(on)    the only switch. app.js turns it on when the camera has come to rest in this room and off
                            the moment it moves. Off means no frame is scheduled and nothing is drawn. The baked
                            drawings and the paint on them stay in memory, so coming back shows the picture as it was
     SN.atelier.show(id)    puts a project's drawing on the easel

   Without WebGL2, or while a drawing is being prepared, the easel shows the baked plate that also hangs in the corridor. */
(function () {
  "use strict";
  var SN = window.SN, E = null, canvas = null, c = null, state = "boot", failed = false, dark = false, boot = null, timer = 0, on = false, wish = false;
  var key = SN.projects[0].id, root = null, screen = null, seen = null, said = "", touch = null, chan = { line: true, depth: false, paint: true }, pics = {}, ready = false;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function load(path) { return pics[path] || (pics[path] = new Promise(function (ok, no) { var im = new Image(); im.decoding = "async"; im.onload = function () { ok(im); }; im.onerror = no; im.src = SN.resolve(path); })); }
  function item() { return SN.project(key) || SN.projects[0]; }
  function L(a, b) { return c.L(a, b); }

  /* ---------------------------------------------------------------- engine */
  function start(ctx) {
    c = ctx; if (boot) return boot;
    boot = new Promise(function (ok) {
      function no(e) { failed = true; E = null; if (e && window.console) console.info("Atelier engine off:", e.message); off(); ok(false); }
      function go() {
        if (E || failed) return; if (!window.SNShaderWindow) { no(); return; }
        canvas = document.createElement("canvas"); canvas.className = "easel__cv"; canvas.setAttribute("aria-hidden", "true"); var q = /[?&]sheet=(\d)/.exec(location.search);
        E = window.SNShaderWindow.create({ canvas: canvas, reduced: c.REDUCED, quality: q ? +q[1] : null, busy: c.busy, mark: function () { c.mark("atelier"); }, onState: onState, onLost: function (lost) { if (lost) off(); else back(); } });
        var type = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('700 40px "Instrument Sans"'), document.fonts.load('500 40px "IBM Plex Mono"')]).catch(function () {}) : Promise.resolve();
        E.init().then(function () { return type; }).then(function () { ready = true; SN.atelier.engine = E; ok(true); if (on) { on = false; wake(true); } }, no);
      }
      if (location.protocol === "file:") no(); else if (window.SNShaderWindow) go(); else { window.addEventListener("snshader", go, { once: true }); if (document.readyState === "complete") setTimeout(go, 1500); else window.addEventListener("load", function () { setTimeout(go, 1500); }, { once: true }); }
    });
    return boot;
  }
  function off() { dark = true; still(); say(); read(); }
  function back() { dark = false; still(); say(); read(); }
  function onState(s) {
    if (s === "ready") { if (wish) { wish = false; fill(); } state = E.awake ? "draw" : "rest"; clearInterval(timer); if (E.awake) timer = setInterval(read, 500); if (root) { root.classList.remove("is-wait"); read(); } return; }
    if (s === "bake" && root) { still(); root.classList.add("is-wait"); }
    state = s; read(); clearInterval(timer); if (s === "draw") timer = setInterval(read, 500); if (s === "rest" && c.onRest) c.onRest();
  }
  function wake(v) {
    if (v === on) return; on = v; if (!E || !ready) return;
    if (v) { mount(); E.start(); draw(); } else E.stop();
  }
  function mount() { if (E && screen && canvas.parentElement !== screen) screen.appendChild(canvas); }
  function draw() { if (E && ready && on) E.load(key + "|" + c.lang(), item().window || { kind: "specimen" }, { projects: SN.projects, project: item(), lang: c.lang(), T: c.T, fmt: c.fmt, load: load }).then(read); }
  function show(id) { if (!SN.project(id)) return; if (id === key) return; key = id; seen = null; wish = false; if (!root) return; still(); if (E && !dark) root.classList.add("is-wait"); paint(); say(); draw(); }

  /* ---------------------------------------------------------------- the room */
  function parts(k, head) {
    var P = SN.projects, esc = c.esc;
    return [
      { cls: "o-title o-atl", col: "t", row: 0, x: -372, w: 410, html: head + '<h2 id="h-' + k + '">' + (c.lang() === "zh" ? '<span class="nb">先起线稿，</span><span class="nb">再上颜料。</span>' : 'Line first, <span class="nb">then paint.</span>') + '</h2><p class="lead">' + L("Every project has a drawing on this easel. Your GPU computes it as you watch. Move across it and the line takes paint.", "每个项目在这张画架上都有一幅图，由你的 GPU 当场计算。在画面上移动，线稿就会上色。") + '</p><div class="atl__n"><p class="atl__now" aria-live="polite"></p><button type="button" class="go atl__go"></button></div><p class="atl__r mono"></p>' },
      { cls: "card o-easel", col: "b", row: 0, x: 262, w: 700, html: '<div class="easel__v" tabindex="0" role="img"><img class="easel__still" alt="" decoding="async"></div>' },
      { cls: "card card--ink o-tray", col: "b", row: 1, x: 262, w: 700, html: '<div class="tray__p" role="group" aria-label="' + L("Drawing", "图稿") + '">' + P.map(function (p, i) { return '<button type="button" data-draw="' + esc(p.id) + '" title="' + esc(c.T(p.title)) + '" aria-label="' + esc(c.T(p.title)) + '" style="' + c.thumb(i, .5625) + '"></button>'; }).join("") + '</div>' +
        '<div class="tray__b"><div class="tray__g" role="group" aria-label="' + L("Layers", "图层") + '">' + [["line", L("Line", "线稿")], ["depth", L("Depth", "深度")], ["paint", L("Paint", "颜料")]].map(function (x) { return '<button type="button" class="ch ch--' + x[0] + '" data-chan="' + x[0] + '"><i></i>' + x[1] + "</button>"; }).join("") + '</div><div class="tray__g"><button type="button" class="btn btn--s btn--lime" data-do="fill">' + L("Paint it all", "整幅上色") + '</button><button type="button" class="btn btn--s" data-do="clear">' + L("Clear", "擦净") + "</button></div></div>" }
    ];
  }
  function bind(el) {
    root = el; screen = $(".easel__v", el); said = "";
    $$("[data-chan]", el).forEach(function (b) { b.addEventListener("click", function () { var k = b.dataset.chan; chan[k] = !chan[k]; c.sfx("detent"); paint(); if (E) E.channel(k, chan[k]); still(); }); });
    $$("[data-draw]", el).forEach(function (b) { b.addEventListener("click", function () { c.sfx("tap"); show(b.dataset.draw); }); });
    $$("[data-do]", el).forEach(function (b) { b.addEventListener("click", function () { c.sfx("tap"); act(b.dataset.do); }); });
    $(".atl__go", el).addEventListener("click", function () { c.goWork(key); });
    input(); still(); paint(); say(); read(); if (E && ready) { if (on) { mount(); draw(); } else if (E.shown) { mount(); } }
  }
  function fill() { if (c.REDUCED) E.still(); else E.splash(.5, .5, 2.2, 1.1); }
  // A press that comes before the drawing is on the easel is kept until it is.
  function act(what) { if (dark || !on) return; var early = !E || !ready || E.baking || !E.set; wish = early && what === "fill"; if (early) { read(); return; } if (what === "fill") fill(); else E.clear(); }
  // the plate that stands in for the engine: chalk while a drawing is prepared, the finished oil where there is no engine
  function still() {
    if (!root) return; root.classList.toggle("is-off", dark); var i = $(".easel__still", root), src = SN.resolve("media/gallery/" + key + (dark && chan.paint ? "-paint" : "-line") + ".webp?v=20270102v45"); if (i.getAttribute("src") !== src) i.src = src; if (!E || !E.shown) root.classList.toggle("is-wait", !dark);
  }
  function paint() {
    $$("[data-chan]", root).forEach(function (b) { b.setAttribute("aria-pressed", String(chan[b.dataset.chan])); }); $$("[data-draw]", root).forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.draw === key)); });
    screen.setAttribute("aria-label", c.T(item().title) + L(". A line drawing. Move across it to paint it, or press Enter to paint all of it.", "。线稿。在画面上移动即可上色，按回车整幅上色。"));
  }

  /* what the brush is on, in words */
  function meet(x, y) {
    var u = E && E.under(x, y), g = u && u.group, p = item(); if (!g) return;
    var f = g.fact != null && p.facts ? p.facts[g.fact] : null; if (!f && !g.label) return;
    var out = f ? f.value + " " + c.T(f.label) : c.T(g.label); if (seen === out) return; seen = out; say();
  }
  function say() {
    if (!root) return; var p = item(), tap = window.matchMedia("(hover: none)").matches, s = "<b>" + c.esc(c.T(p.title)) + "</b><span>";
    if (seen && !dark) s += c.esc(seen);
    else if (dark) s += failed ? L("The live easel didn’t start in this browser, so this is the finished picture.", "实时画架没能在这个浏览器里启动，这里显示的是完成图。") : L("The GPU is busy elsewhere. This is the finished picture until it comes back.", "GPU 暂时不可用，恢复前先显示完成图。");
    else if (c.REDUCED) s += L("Reduced motion is on, so it arrives finished.", "你开启了减弱动态效果，所以直接显示完成图。");
    else s += tap ? L("Tap to drop paint, or drag sideways to brush.", "点按滴下颜料，左右拖动即可刷涂。") : L("Move to brush, click to drop paint.", "移动即可刷涂，点击滴下颜料。");
    s += "</span>"; if (s === said) return; said = s; $(".atl__now", root).innerHTML = s; $(".atl__go", root).textContent = L("See this project", "去看这件作品") + " →";
  }
  function read() {
    if (!root) return; var r = $(".atl__r", root), s = ""; if (dark) s = L("Still image", "静态图"); else if (wish) s = L("Paints when the drawing is ready", "图稿备好就上色"); else if (!E || !ready) s = L("Compiling shaders", "正在编译着色器"); else if (state === "bake") s = L("Preparing the drawing", "正在准备图稿");
    else { var q = E.readout(); if (E.awake) { var g = q.gap > 0 ? q.gap : 16.7; s = Math.min(240, Math.round(1000 / Math.max(4, g))) + " fps" + (q.gpu != null ? ", GPU " + q.gpu.toFixed(2) + " ms" : ""); } else s = L("At rest, 0 draws", "静止，0 次绘制"); if (q.w) s += ", " + q.w + "×" + q.h; }
    if (r.textContent !== s) r.textContent = s;
  }

  /* pointer, touch and keyboard */
  function at(e) { var b = screen.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, 1 - (e.clientY - b.top) / b.height]; }
  function input() {
    var el = screen;
    el.addEventListener("pointermove", function (e) { if (!E || !on) return; var p = at(e); if (e.pointerType === "touch") { if (!touch) return; touch.d += Math.abs(p[0] - touch.x) + Math.abs(p[1] - touch.y); touch.x = p[0]; touch.y = p[1]; } if (c.moving()) return; E.move(p[0], p[1]); meet(p[0], p[1]); });
    el.addEventListener("pointerleave", function () { touch = null; if (E) E.leave(); });
    el.addEventListener("pointerdown", function (e) { if (!E || !on || e.button) return; var p = at(e); touch = { x: p[0], y: p[1], d: 0 }; });
    el.addEventListener("pointerup", function (e) { if (!touch || !E || !on) return; var t = touch; touch = null; if (t.d < .05) { E.splash(t.x, t.y, e.pointerType === "touch" ? .5 : .40, 1.1); meet(t.x, t.y); c.sfx("paper", .5); } if (e.pointerType === "touch") E.leave(); });
    el.addEventListener("pointercancel", function () { touch = null; if (E) E.leave(); });
    el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); act("fill"); } else if (e.key === "Backspace" || e.key === "Delete") { e.preventDefault(); act("clear"); } });
  }

  SN.atelier = {
    room: function (ctx) { c = ctx; var b = { inview: false, parts: parts, bind: function () { bind($(".room--atelier")); }, fit: function () { if (E && ready && on) E.resize(); }, enter: function () { b.inview = true; c.studio(); }, leave: function () { b.inview = false; c.studio(); } }; return b; },
    boot: start, wake: wake, show: show, engine: null,
    // true while the easel needs the frames to itself: it is painting, or a hand is on it
    holding: function () { return on && !!E && (E.awake || E.baking || !!(screen && screen.matches(":hover"))); },
    get on() { return on; }, get key() { return key; }, get failed() { return failed; }
  };
})();
