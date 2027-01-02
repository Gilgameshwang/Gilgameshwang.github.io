/* The interactive bench in each project room. A bench is a factory (ctx, project) registered under the id used in
   `bench` in data/profile.js. It returns:
     objs()   the cards it hangs in the room: { cls, row, x, w, dz, html, col }
     bind()   wires them up after the room is (re)built, also on a language switch, so state lives in the closure
     enter()  the camera has settled on this room          leave()  the camera has moved on
   Cards in the same row sit side by side. Rows are stacked and centred by app.js. A card with the class is-away takes no
   space; call ctx.refit() after switching it. The benches built from film and map data are in benches-media.js. */
(function () {
  "use strict";
  var SN = window.SN, B = SN.benches = {};
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var pad2 = function (n) { return (n < 10 ? "0" : "") + n; };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function head(title, side) { return '<div class="bh"><h3 class="bh__t">' + title + "</h3>" + (side || "") + "</div>"; }

  /* A horizontal slider built on a plain element: pointer drag, arrow keys, ARIA. */
  function slider(el, o) {
    var from = null;
    el.setAttribute("role", "slider"); el.tabIndex = 0;
    function paint() { var v = o.get(); el.setAttribute("aria-valuemin", o.min); el.setAttribute("aria-valuemax", o.max); el.setAttribute("aria-valuenow", Math.round(v)); if (o.text) el.setAttribute("aria-valuetext", o.text(v)); }
    el.addEventListener("pointerdown", function (e) { if (!e.isPrimary || e.button) return; e.preventDefault(); e.stopPropagation(); el.focus({ preventScroll: true }); el.setPointerCapture(e.pointerId); from = { x: e.clientX, y: e.clientY, v: o.get() }; el.classList.add("is-drag"); if (o.down) o.down(e, from); });
    el.addEventListener("pointermove", function (e) { if (from) { o.move(e, from); paint(); } });
    var end = function (e) { if (!from) return; var f = from; from = null; el.classList.remove("is-drag"); if (o.up) o.up(e, f); paint(); };
    el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end); el.addEventListener("lostpointercapture", end);
    el.addEventListener("keydown", function (e) {
      var d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], v = o.get();
      if (e.key === "Home") v = o.min; else if (e.key === "End") v = o.max; else if (d) v += d * (e.shiftKey ? o.big : o.step); else return;
      e.preventDefault(); e.stopPropagation(); o.set(clamp(v, o.min, o.max)); paint();
    });
    paint(); return paint;
  }

  /* Cards that take turns in one place, so a bench with several things to try shows one at a time. Every card carries the
     same tabs in its head. defs: [key, card selector, label] */
  function turns(ctx, name, defs) {
    var at = defs[0][0];
    return {
      away: function (k) { return k === at ? "" : " is-away"; },
      tabs: function () { return '<div class="tabs" role="group" aria-label="' + name + '">' + defs.map(function (d) { return '<button type="button" data-turn="' + d[0] + '" aria-pressed="' + (d[0] === at) + '">' + d[2] + "</button>"; }).join("") + "</div>"; },
      bind: function (then) {
        var box = defs.map(function (d) { return $(d[1]); });
        box.forEach(function (c) { $$("[data-turn]", c).forEach(function (b) { b.addEventListener("click", function () {
          if (b.dataset.turn === at) return; at = b.dataset.turn; ctx.sfx("tap");
          box.forEach(function (x, i) { var up = defs[i][0] === at; x.classList.toggle("is-away", !up); $$("[data-turn]", x).forEach(function (q) { var me = q.dataset.turn === at; q.setAttribute("aria-pressed", String(me)); if (up && me) q.focus({ preventScroll: true }); }); });
          ctx.refit(); if (then) then(at);
        }); }); });
      }
    };
  }

  SN.benchKit = { turns: turns, head: head, slider: slider, clamp: clamp, pad2: pad2, $: $, $$: $$ };

  /* ------------------------------------------------------------------ motion engine */
  B.frames = function (ctx, p) {
    var L = ctx.L, T = ctx.T, esc = ctx.esc, M = p.media, R = M.reel, last = R.frames - 1, PX = M.scrub;
    var f = 540, blob = "", loading = null, strip = null, on = false, playing = false, muted = true;
    var lf = { text: "", theme: "paper", brand: "lime", spring: "snappy" };
    var BRAND = { lime: "#d4ff3a", vir: "#00775f", cobalt: "#3d5afe" }, SPRING = { snappy: [420, 34], soft: [150, 22], bouncy: [300, 11] };
    var sim = { raf: 0, x: 0, v: 0, t: 0, drag: null };
    var turn = turns(ctx, L("Bench", "工作台"), [["frames", ".b-frames", L("Frame by frame", "逐帧看")], ["rig", ".b-rig", L("One title, three formats", "一个标题，三种画幅")]]);

    function chapter(n) { var c = 0; R.chapters.forEach(function (x, i) { if (x.f <= n) c = i; }); return c; }
    function wave() {
      return '<svg aria-hidden="true" viewBox="0 0 ' + M.waveform.length * 4 + ' 40" preserveAspectRatio="none"><path vector-effect="non-scaling-stroke" d="' + M.waveform.map(function (v, i) { var h = 2 + v * .36; return "M" + (i * 4 + 2) + " " + (20 - h / 2).toFixed(1) + "v" + h.toFixed(1); }).join("") + '"/></svg>';
    }
    function seg(key, label, opts) {
      return '<div class="seg" role="group" aria-label="' + label + '"><span class="seg__k">' + label + "</span>" + opts.map(function (o) {
        return '<button type="button" data-lf="' + key + '" data-v="' + o[0] + '"' + (o[2] ? ' class="seg__c" aria-label="' + o[1] + '" title="' + o[1] + '"><i style="background:' + o[2] + '"></i>' : ">" + o[1]) + "</button>";
      }).join("") + "</div>";
    }
    function objs() {
      var ch = R.chapters.map(function (c, i) { return '<button type="button" data-ch="' + i + '">' + esc(T(c.short)) + "</button>"; }).join("");
      return [
        { cls: "card card--ink b-frames" + turn.away("frames"), row: 0, x: 0, w: 700, dz: 0, html:
          '<div class="bh">' + turn.tabs() + '<span class="bh__s" id="fb-src"></span></div>' +
          '<div class="fb"><div class="fb__v" id="fb-v"><video id="fb-master" playsinline preload="none" poster="' + SN.resolve(M.poster) + '" aria-label="' + L("Motion reel, 1080p60", "动效样片，1080p60") + '"></video><video id="fb-proxy" muted playsinline preload="none" aria-hidden="true"></video></div>' +
          '<div class="fb__r"><p class="fb__n"><b id="fb-n"></b><span>' + L("of ", "共 ") + ctx.fmt(R.frames) + L(" frames", " 帧") + '</span></p><p class="fb__tc" id="fb-tc"></p>' +
          '<div class="fb__b"><button type="button" id="fb-back" aria-label="' + L("Back one frame", "后退一帧") + '">−1</button><button type="button" class="is-main" id="fb-play"></button><button type="button" id="fb-fwd" aria-label="' + L("Forward one frame", "前进一帧") + '">+1</button></div>' +
          '<div class="fb__b fb__b--2"><button type="button" id="fb-snd"></button><button type="button" id="fb-full" aria-label="' + L("Full screen", "全屏") + '">' + ctx.ICON.full + '</button></div></div></div>' +
          '<div class="fb__t" id="fb-t" aria-label="' + L("Reel frame", "样片帧") + '"><canvas id="fb-strip" width="1332" height="84" aria-hidden="true"></canvas><div class="fb__w">' + wave() + '<i class="fb__w2">' + wave() + '</i></div><i class="fb__h" aria-hidden="true"></i></div><div class="fb__c">' + ch + "</div>" },
        { cls: "card card--ink b-rig" + turn.away("rig"), row: 1, x: 0, w: 700, dz: 0, html:
          '<div class="bh">' + turn.tabs() + '<span class="bh__s">' + L("Drag any title and let go", "拖动标题再松手") + "</span></div>" +
          '<div class="rig"><div class="rig__s" id="rig-s"></div><div class="rig__p"><div class="rig__i"><input id="rig-t" autocomplete="off" maxlength="32" aria-label="' + L("Your headline", "你的标题") + '" placeholder="' + L("Type a headline", "输入标题") + '" value="' + esc(lf.text) + '"><button type="button" id="rig-go" aria-label="' + L("Replay", "重播") + '">↻</button></div>' +
          seg("theme", L("Theme", "主题"), [["paper", L("Paper", "纸白")], ["ink", L("Ink", "墨黑")]]) +
          seg("brand", L("Colour", "品牌色"), [["lime", L("Lime", "荧光绿"), BRAND.lime], ["vir", L("Viridian", "翠绿"), BRAND.vir], ["cobalt", L("Cobalt", "钴蓝"), BRAND.cobalt]]) +
          seg("spring", L("Spring", "弹簧"), [["snappy", L("Snappy", "利落")], ["soft", L("Soft", "柔和")], ["bouncy", L("Bouncy", "回弹")]]) +
          '<p class="rig__m" id="rig-m"></p></div></div>' }
      ];
    }

    /* frame control: a drag reads the all-intra copy, a rest shows the exact frame of the 1080p60 master */
    var master, proxy, wanted = -1, busy = false;
    function src(t) { var e = $("#fb-src"); if (e && e.textContent !== t) e.textContent = t; }
    function paint() {
      var n = $("#fb-n"); if (!n) return;
      n.textContent = String(f + 1).padStart(4, "0");
      $("#fb-tc").textContent = SN.tc(f, R.fps) + "  ·  " + T(R.chapters[chapter(f)].title);
      var t = $("#fb-t"); t.style.setProperty("--p", (f / last * 100).toFixed(3) + "%");
      $$("[data-ch]").forEach(function (b, i) { b.setAttribute("aria-current", String(i === chapter(f))); });
    }
    function load() {
      // Held in memory, so a seek never waits for the network.
      if (loading) return loading;
      loading = fetch(SN.resolve(PX.src)).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { blob = URL.createObjectURL(b); }).catch(function () { blob = SN.resolve(PX.src); }).then(function () { if (proxy) { proxy.src = blob; proxy.preload = "auto"; } });
      return loading;
    }
    function pump() {
      if (!proxy || busy || wanted < 0 || !proxy.src || proxy.readyState < 1) return;
      var n = wanted; wanted = -1; busy = true;
      proxy.currentTime = (Math.floor(n * PX.fps / R.fps) + .5) / PX.fps;
    }
    function scrub(n) {
      n = clamp(Math.round(n), 0, last); if (n === f && $("#fb-v").classList.contains("is-proxy")) return;
      if (chapter(n) !== chapter(f)) ctx.sfx("detent");
      f = n; wanted = n; $("#fb-v").classList.add("is-proxy"); src(L("Scrubbing 720p, every frame a keyframe", "拖动中：720p，每帧都是关键帧")); pump(); paint();
    }
    function land() {
      if (!master) return;
      if (master.preload === "none") { master.preload = "auto"; master.load(); }
      var want = f, go = function () { if (want === f) master.currentTime = (f + .5) / R.fps; };
      if (master.readyState) go(); else master.addEventListener("loadedmetadata", go, { once: true });
    }
    function stop() { if (playing) { playing = false; master.pause(); f = clamp(Math.floor(master.currentTime * R.fps), 0, last); } btns(); }
    function play() {
      if (playing) { stop(); paint(); src(L("Frame ", "第 ") + (f + 1) + L(" of the 1080p60 master", " 帧，来自 1080p60 成片")); return; }
      ctx.pauseReel(); playing = true; if (master.preload === "none") { master.preload = "auto"; master.load(); }
      if (f >= last - 2) f = 0;
      var go = function () { if (!playing) return; master.currentTime = (f + .5) / R.fps; $("#fb-v").classList.remove("is-proxy"); src(L("Playing the 1080p60 master", "播放 1080p60 成片")); var q = master.play(); if (q && q.catch) q.catch(function () { playing = false; btns(); }); };
      if (master.readyState) go(); else master.addEventListener("loadedmetadata", go, { once: true });
      btns();
    }
    function btns() {
      var b = $("#fb-play"); if (!b) return; b.innerHTML = playing ? ctx.ICON.pause : ctx.ICON.play; b.setAttribute("aria-label", playing ? L("Pause", "暂停") : L("Play", "播放"));
      var s = $("#fb-snd"); s.innerHTML = muted ? ctx.ICON.off : ctx.ICON.on; s.setAttribute("aria-label", muted ? L("Unmute the reel", "打开样片声音") : L("Mute the reel", "静音")); s.setAttribute("aria-pressed", String(!muted));
    }
    // One thumbnail per second along the track, read from the in-memory copy while the room is at rest.
    function filmstrip() {
      var c = $("#fb-strip"); if (!c) return; if (strip) { c.getContext("2d").drawImage(strip, 0, 0); return; }
      if (filmstrip.busy || !blob) return; filmstrip.busy = true;
      var v = document.createElement("video"), n = 9, i = 0, g = document.createElement("canvas"), q = g.getContext("2d"); g.width = 1332; g.height = 84; v.muted = true; v.src = blob;
      var next = function () { if (i >= n) { strip = g; v.removeAttribute("src"); v.load(); filmstrip.busy = false; return; } if (!on) { setTimeout(next, 400); return; } v.currentTime = (i + .5) * (R.frames / R.fps) / n; };
      v.addEventListener("seeked", function () { try { q.drawImage(v, i * 148, 0, 147, 84); var live = $("#fb-strip"); if (live) live.getContext("2d").drawImage(g, 0, 0); } catch (e) { i = n; } i++; setTimeout(next, 16); });
      v.addEventListener("loadedmetadata", next, { once: true });
    }

    /* the title rig: one spring drives the same title in three frames */
    function lines() { var s = lf.text.trim(); return s || L("One source, every screen", "一份源文件，适配每块屏幕"); }
    function stats() {
      var k = SPRING[lf.spring][0], c = SPRING[lf.spring][1], x = 1, v = 0, settle = 0, over = 0;
      for (var i = 1; i < 1200; i++) { v += (-k * x - c * v) / 480; x += v / 480; if (Math.abs(x) > .01) settle = i / 480; over = Math.max(over, -x); }
      return L("Stiffness ", "刚度 ") + k + L(", damping ", "，阻尼 ") + c + "<br>" + L("Settles in ", "回稳 ") + Math.round(settle * 1000) + " ms" + L(", overshoot ", "，过冲 ") + Math.round(over * 100) + "%";
    }
    function render() {
      var s = $("#rig-s"); if (!s) return; var t = esc(lines());
      s.innerHTML = [["169", "16:9", L("Site, YouTube", "官网、B 站")], ["11", "1:1", L("Feeds", "信息流")], ["916", "9:16", L("Reels", "竖屏")]].map(function (a) {
        return '<figure class="lfw lfw--' + a[0] + '"><div class="lf lf--' + lf.theme + '" style="--acc:' + BRAND[lf.brand] + '"><p class="lf__k"><i></i>' + esc(T(SN.person.name)) + '</p><div class="lf__m"><p class="lf__h"><span>' + t + '</span></p></div><i class="lf__bar"><i></i></i></div><figcaption><b>' + a[1] + "</b> " + a[2] + "</figcaption></figure>";
      }).join("");
      $$(".lf__h", s).forEach(function (h) { var box = h.parentNode, z = parseFloat(getComputedStyle(h).fontSize), n = 0; while ((h.scrollHeight > box.clientHeight || h.scrollWidth > box.clientWidth + 1) && z > 5 && n++ < 24) { z *= .93; h.style.fontSize = z.toFixed(2) + "px"; } });
      $("#rig-m").innerHTML = stats();
      $$("[data-lf]").forEach(function (b) { b.setAttribute("aria-pressed", String(lf[b.dataset.lf] === b.dataset.v)); });
      pose();
    }
    function pose() { var y = sim.x * 100; $$("#rig-s .lf__h").forEach(function (h) { h.style.transform = Math.abs(y) < .05 ? "" : "translate3d(0," + y.toFixed(2) + "%,0)"; }); $$("#rig-s .lf__bar i").forEach(function (b) { b.style.transform = "scaleX(" + clamp(1 - Math.abs(sim.x) / 1.2, .06, 1).toFixed(3) + ")"; }); }
    function run() {
      cancelAnimationFrame(sim.raf); sim.t = 0;
      if (ctx.REDUCED) { sim.x = sim.v = 0; pose(); return; }
      var k = SPRING[lf.spring][0], c = SPRING[lf.spring][1];
      var step = function (now) {
        var dt = sim.t ? Math.min(.05, (now - sim.t) / 1000) : 1 / 60; sim.t = now;
        for (var i = 0; i < 8; i++) { sim.v += (-k * sim.x - c * sim.v) * dt / 8; sim.x += sim.v * dt / 8; }
        if (Math.abs(sim.x) < .0006 && Math.abs(sim.v) < .01) { sim.x = sim.v = 0; pose(); return; }
        pose(); sim.raf = requestAnimationFrame(step);
      };
      sim.raf = requestAnimationFrame(step);
    }
    function replay() { sim.x = 1.5; sim.v = 0; pose(); run(); }

    function bind() {
      master = $("#fb-master"); proxy = $("#fb-proxy"); playing = false; busy = false; master.muted = muted; master.src = SN.resolve(M.video); if (blob) { proxy.src = blob; proxy.preload = "auto"; }
      src(L("18 s at 1080p60", "18 秒，1080p60"));
      proxy.addEventListener("seeked", function () { busy = false; pump(); }); proxy.addEventListener("loadedmetadata", function () { busy = false; pump(); });
      master.addEventListener("seeked", function () { if (wanted < 0 && !$("#fb-t").classList.contains("is-drag") && !playing) { $("#fb-v").classList.remove("is-proxy"); src(L("Frame ", "第 ") + (f + 1) + L(" of the 1080p60 master", " 帧，来自 1080p60 成片")); } });
      master.addEventListener("ended", function () { playing = false; f = last; btns(); paint(); });
      master.addEventListener("pause", function () { if (playing && !master.ended) { playing = false; btns(); } });
      if (master.requestVideoFrameCallback) { var self = master, tick = function (_, m) { if (self !== master) return; if (playing) { f = clamp(Math.floor(m.mediaTime * R.fps + .01), 0, last); paint(); } self.requestVideoFrameCallback(tick); }; master.requestVideoFrameCallback(tick); }
      else master.addEventListener("timeupdate", function () { if (playing) { f = clamp(Math.floor(master.currentTime * R.fps), 0, last); paint(); } });
      var t = $("#fb-t"), at = function (e) { var r = t.getBoundingClientRect(); return (e.clientX - r.left) / r.width * last; };
      slider(t, { min: 0, max: last, step: 1, big: R.fps, get: function () { return f; }, text: function (v) { return L("Frame ", "第 ") + (Math.round(v) + 1) + L("", " 帧"); }, down: function (e) { stop(); load(); scrub(at(e)); }, move: function (e) { scrub(at(e)); }, up: land, set: function (v) { stop(); load(); scrub(v); land(); } });
      var nudge = function (d) { return function () { stop(); f = clamp(f + d, 0, last); paint(); land(); ctx.sfx("detent"); }; };
      $("#fb-back").addEventListener("click", nudge(-1)); $("#fb-fwd").addEventListener("click", nudge(1)); $("#fb-play").addEventListener("click", play);
      $("#fb-v").addEventListener("click", play);
      $("#fb-snd").addEventListener("click", function () { muted = !muted; master.muted = muted; btns(); });
      $("#fb-full").addEventListener("click", function () { var h = $("#fb-v"); if (document.fullscreenElement) document.exitFullscreen(); else if (h.requestFullscreen) h.requestFullscreen().catch(function () {}); else if (master.webkitEnterFullscreen) master.webkitEnterFullscreen(); });
      $$("[data-ch]").forEach(function (b) { b.addEventListener("click", function () { stop(); f = R.chapters[+b.dataset.ch].f; paint(); land(); ctx.sfx("detent"); }); });
      if (strip) filmstrip(); btns(); paint();

      var i = $("#rig-t"); i.addEventListener("input", function () { lf.text = i.value; render(); }); i.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.isComposing) replay(); });
      $("#rig-go").addEventListener("click", replay);
      $$("[data-lf]").forEach(function (b) { b.addEventListener("click", function () { lf[b.dataset.lf] = b.dataset.v; ctx.sfx("tap"); render(); replay(); }); });
      var s = $("#rig-s");
      s.addEventListener("pointerdown", function (e) { var box = e.target.closest(".lf"); if (!box || !e.isPrimary) return; e.preventDefault(); cancelAnimationFrame(sim.raf); s.setPointerCapture(e.pointerId); var h = $(".lf__h", box).offsetHeight || 40; sim.drag = { y: e.clientY, x: sim.x, h: h, ly: e.clientY, lt: performance.now() }; s.classList.add("is-drag"); });
      s.addEventListener("pointermove", function (e) { var d = sim.drag; if (!d) return; var n = performance.now(), raw = d.x + (e.clientY - d.y) / d.h; sim.x = clamp(raw, -1.4, 1.4); sim.v = (e.clientY - d.ly) / d.h / Math.max(.008, (n - d.lt) / 1000); d.ly = e.clientY; d.lt = n; pose(); });
      var up = function () { if (!sim.drag) return; sim.drag = null; s.classList.remove("is-drag"); sim.v = clamp(sim.v, -22, 22); ctx.sfx("tap"); run(); };
      s.addEventListener("pointerup", up); s.addEventListener("pointercancel", up);
      sim.x = sim.v = 0; render(); turn.bind(function (k) { if (k === "rig") { stop(); render(); replay(); } });
    }
    var seen = false, enterT = 0;
    return { objs: objs, bind: bind, fit: render,
      enter: function () {
        on = true; clearTimeout(enterT);
        enterT = setTimeout(function () {
          if (!on) return;
          load().then(function () { setTimeout(filmstrip, 500); });
          if (!seen) { seen = true; land(); replay(); }
        }, 280);
      },
      leave: function () { on = false; clearTimeout(enterT); stop(); } };
  };

  /* ------------------------------------------------------------------ practice & feedback
     Opens with simulated takes already in it (data/samples.js), so the loop can be read before it is touched: two graded
     takes that climb from S5 to S3, and one waiting in the teacher's queue. Every card that shows them carries a badge.
     The same room holds captures of the real product, one switch away. */
  B.ledger = function (ctx, p) {
    var L = ctx.L, T = ctx.T, esc = ctx.esc, D = SN.samples.ledger, PV = p.provenance, SF = p.media.surfaces, gateN = parseInt(p.facts[0].value, 10), gateRan = false, MAXT = 9;
    var st, view = "bench", here = false;
    function level(g) { return 6 - D.grades.indexOf(g); }                                  // S6 → 6 … S1 → 1, as the radar counts
    function stage(g) { return D.grades.indexOf(g) >> 1; }                                 // two grades to a stage
    function seal(t) { return t.id + t.grade + t.chip; }
    function take(n, pause) { return { n: n, id: "t" + (4096 + n * 2657 + pause).toString(16), pause: pause, grade: "", chip: null, radar: null, lock: "" }; }
    function guess(ms) { return ms >= 300 && ms <= 560 ? "S3" : ms >= 200 && ms <= 720 ? "S4" : "S5"; }   // which chip is pre-selected. The visitor decides
    function fresh() {
      st = { pause: D.next, chip: 0, flash: 0, look: 0, takes: D.takes.map(function (s, i) { var t = take(i + 1, s.pause); if (s.grade) { t.grade = s.grade; t.chip = s.chip; t.radar = s.radar; t.lock = seal(t); } return t; }) };
      st.grade = guess(pend() ? pend().pause : st.pause);
    }
    function pend() { return st.takes.filter(function (t) { return !t.grade; })[0]; }
    function graded() { return st.takes.filter(function (t) { return t.grade; }); }
    function say(t) { return T(D.chips[t.chip].text[stage(t.grade)]); }
    fresh();

    function sim() { return '<em class="sim">' + esc(T(D.badge)) + "</em>"; }
    function top(title, side) { return '<div class="bh"><h3 class="bh__t">' + title + sim() + "</h3>" + (side || "") + "</div>"; }
    function wave(ms) {
      // two phrases with a real gap between them, on a fixed 0–3.2 s ruler
      var A = [[90, 60, 26], [330, 90, 40], [620, 70, 22]], C = [[0, 80, 34], [250, 90, 42], [540, 70, 24], [830, 110, 46], [1120, 90, 26]], out = "", a1 = 760, b0 = a1 + ms;
      for (var i = 0; i < 100; i++) { var t = i * 27, v = 1.2, add = function (o) { return function (s) { var q = (t - o - s[0]) / s[1]; v += s[2] * Math.exp(-.5 * q * q); }; }; A.forEach(add(0)); C.forEach(add(b0)); v *= .6 + .4 * Math.abs(Math.cos(i * 1.9)); out += "M" + (i * 3 + 1.5) + " " + (24 - v / 2).toFixed(1) + "v" + v.toFixed(1); }
      return { d: out, a: a1 / 27 * 3, b: b0 / 27 * 3 };
    }
    function trace(ms, drag) {
      var w = wave(ms); return '<div class="tk"' + (drag ? ' id="lg-p" aria-label="' + L("Pause length", "停顿时长") + '"' : "") + '><svg viewBox="0 0 300 48" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="' + w.d + '"/></svg><i class="tk__g" style="left:' + (w.a / 3).toFixed(2) + "%;width:" + ((w.b - w.a) / 3).toFixed(2) + '%"></i></div>';
    }

    /* Two notices, always in view: what is in production, and what on this bench is simulated. The bar also turns the bench
       over to captures of the real thing. */
    function live0() { return '<p class="pv__l"><b>' + L("In production", "正式使用中") + "</b>" + esc(T(PV.live)) + "</p>"; }
    function notice() {
      var real = view === "real", t = function (k, up, x) { return '<button type="button" data-view="' + k + '" aria-pressed="' + up + '">' + x + "</button>"; };
      return '<div class="pv"><div class="tabs" role="group" aria-label="' + L("What to look at", "看什么") + '">' + t("bench", !real, L("Try the loop", "动手试流程")) + t("real", real, L("See the real product", "看真实产品")) + "</div>" +
        (real ? "<p>" + L("Captured from the live product. Names and phone numbers are removed.", "录自线上产品，姓名与电话已去除。") : '<p class="pv__d"><b>' + esc(T(D.badge)) + "</b>" + esc(T(PV.demo))) + "</p></div>";
    }
    function student() {
      var g = graded().slice(-1)[0], w = pend(), n = st.takes.length + 1, full = st.takes.length >= MAXT;
      return top(L("Student", "学生")) +
        '<p class="lg__line">' + esc(T(D.line.a)) + '<b>' + st.pause + " ms</b>" + esc(T(D.line.b)) + "</p>" + trace(st.pause, true) +
        '<p class="lg__hint">' + (full ? L("Nine takes is the limit here. Reset to start over.", "这里最多九次练习，重置后可以重新开始。") : w ? L("Drag the pause. You can submit once the take in the queue is graded.", "拖动停顿试试。等老师批完上一次，就能提交。") : L("Drag the pause, then submit a new take.", "拖动停顿，再提交一次新练习。")) + "</p>" +
        '<button type="button" class="btn ' + (w || full ? "" : "btn--lime ") + 'lg__go" id="lg-sub"' + (w || full ? " disabled" : "") + ">" + (w ? L("Take ", "第 ") + pad2(w.n) + L(" is with the teacher", " 次等待听评") : L("Submit take ", "提交第 ") + pad2(n) + L("", " 次")) + "</button>" +
        '<p class="lg__last">' + (g ? '<b class="gr">' + g.grade + "</b><span><b>" + L("Take ", "第 ") + pad2(g.n) + L("", " 次") + "</b><br>" + esc(say(g)) + "</span>" : "<span>" + L("No grade yet.", "还没有评级。") + "</span>") + "</p>";
    }
    function teacher() {
      var w = pend();
      if (!w) return top(L("Teacher", "老师"), '<span class="bh__s">' + L("Grading console", "听评后台") + "</span>") + '<div class="lg__idle"><p>' + L("The queue is clear. Submit another take and watch the earlier grades stay put.", "都批完了。再提交一次试试，之前的评级不会动。") + "</p></div>";
      return top(L("Teacher", "老师"), '<span class="bh__s">' + L("Grading take ", "正在听评第 ") + pad2(w.n) + L("", " 次") + "</span>") + trace(w.pause) +
        '<p class="stg" aria-hidden="true">' + D.stages.map(function (s, i) { return '<span class="' + (i === stage(st.grade) ? "is-on" : "") + '">' + esc(T(s)) + "</span>"; }).join("") + "</p>" +
        '<div class="grades" role="radiogroup" aria-label="' + L("Grade, S6 is the start and S1 the top", "评级，S6 起步，S1 最高") + '">' + D.grades.map(function (g) { return '<button type="button" role="radio" aria-checked="' + (g === st.grade) + '" tabindex="' + (g === st.grade ? 0 : -1) + '" data-g="' + g + '">' + g + "</button>"; }).join("") + "</div>" +
        '<div class="notes" role="group" aria-label="' + L("Quick comments", "快评") + '">' + D.chips.map(function (n, i) { return '<button type="button" data-n="' + i + '" aria-pressed="' + (i === st.chip) + '"><b>' + esc(T(D.axes[n.axis])) + "</b>" + esc(T(n.text[stage(st.grade)])) + "</button>"; }).join("") + "</div>" +
        '<button type="button" class="btn btn--lime lg__go" id="lg-post">' + L("Post grade to take ", "把评级写入第 ") + pad2(w.n) + L("", " 次") + "</button>";
    }
    // These three rules are evaluated against the ledger on every change. They are not decoration.
    function rules() {
      var ids = st.takes.map(function (t) { return t.id; }), g = graded(), w = pend();
      return [
        [ids.length === new Set(ids).size, L("One grade per take", "一次练习一条评级")],
        [g.every(function (t) { return t.lock === seal(t); }), L("Posted grades never change", "已发布的评级不变")],
        [!w || g.length === st.takes.length - 1, L("A new take waits on its own", "新练习单独排队")]
      ];
    }
    /* nine axes, three to a dimension: the chosen take over the one before it */
    function radar() {
      var g = graded(), now = g.filter(function (t) { return t.n === st.look; })[0] || g[g.length - 1], was = g[g.indexOf(now) - 1], CX = 112, CY = 82, R = 54;
      function at(i, r) { var a = (i * 40 - 90) * Math.PI / 180; return [(CX + Math.cos(a) * r).toFixed(1), (CY + Math.sin(a) * r).toFixed(1)]; }
      function poly(v) { return v.map(function (x, i) { return at(i, (7 - x) / 6 * R).join(","); }).join(" "); }
      var s = ""; [6, 4, 2].forEach(function (k) { s += '<polygon class="rd__r" points="' + D.axes.map(function (_, i) { return at(i, k / 6 * R).join(","); }).join(" ") + '"/>'; });
      D.axes.forEach(function (a, i) { var q = at(i, R), t = at(i, R + 10), x = t[0] - CX; s += '<line class="rd__x" x1="' + CX + '" y1="' + CY + '" x2="' + q[0] + '" y2="' + q[1] + '"/><text x="' + t[0] + '" y="' + (+t[1] + 3.6).toFixed(1) + '" text-anchor="' + (x > 8 ? "start" : x < -8 ? "end" : "middle") + '">' + esc(T(a)) + "</text>"; });
      if (was) s += '<polygon class="rd__w" points="' + poly(was.radar) + '"/>'; if (now) s += '<polygon class="rd__n" points="' + poly(now.radar) + '"/>';
      var text = now ? D.axes.map(function (a, i) { return T(a) + " S" + now.radar[i]; }).join(", ") : "";
      return '<figure class="rd"><svg viewBox="0 0 224 160" role="img" aria-label="' + esc(L("Radar for take ", "第 ") + (now ? pad2(now.n) : "") + L(": ", " 次雷达：") + text) + '">' + s + "</svg><figcaption>" + (now ? '<i class="k k--n"></i>' + L("Take ", "第 ") + pad2(now.n) + L("", " 次") + (was ? ' <i class="k k--w"></i>' + L("Take ", "第 ") + pad2(was.n) + L("", " 次") : "") : "") + "</figcaption></figure>";
    }
    function ledger() {
      var g = graded(), look = (g.filter(function (t) { return t.n === st.look; })[0] || g[g.length - 1] || {}).n;
      var rows = st.takes.slice(-3).reverse().map(function (t) {
        var say1 = t.grade ? esc(T(D.axes[D.chips[t.chip].axis])) + L(": ", "：") + esc(say(t)) : "", id = "<b>" + pad2(t.n) + "</b><code>" + t.id + "</code>";
        return '<tr class="' + (t.grade ? "" : "is-wait") + (st.flash === t.n ? " is-new" : "") + '"><td>' + (t.grade ? '<button type="button" data-look="' + t.n + '" aria-pressed="' + (t.n === look) + '" aria-label="' + L("Show the radar of take ", "查看雷达：第 ") + pad2(t.n) + L("", " 次") + '">' + id + "</button>" : id) + "</td><td>" + t.pause + " ms</td><td>" + (t.grade ? '<b class="gr">' + t.grade + "</b>" : '<span class="wt">' + L("Waiting", "待听评") + "</span>") + '</td><td><span class="lt__f">' + say1 + "</span></td></tr>";
      }).join("");
      while ((rows.match(/<tr/g) || []).length < 3) rows += '<tr class="is-empty"><td colspan="4"></td></tr>';
      return '<div class="lg__g"><div>' + top(L("Shared ledger", "共用记录"), '<span class="bh__s">' + (st.takes.length > 3 ? L("Latest 3 of ", "最近 3 次，共 ") + st.takes.length + L(". Earlier grades are kept.", " 次。更早的评级都保留着。") : L("Pick a take to see its radar", "点一次练习，看它的雷达")) + "</span>") + '<table class="lt"><thead><tr><th>' + L("Take", "练习") + "</th><th>" + L("Pause", "停顿") + "</th><th>" + L("Grade", "评级") + "</th><th>" + L("Feedback", "评语") + "</th></tr></thead><tbody>" + rows + "</tbody></table></div>" + radar() + '</div><div class="lg__f"><ul class="rules">' + rules().map(function (r) { return '<li class="' + (r[0] ? "ok" : "no") + '">' + r[1] + "</li>"; }).join("") + '</ul><button type="button" class="mini" id="lg-reset">' + L("Reset the demo", "重置演示") + "</button></div>";
    }
    function gate() {
      var c = ""; for (var i = 0; i < gateN; i++) c += '<i style="--i:' + i + '"></i>';
      return '<p class="gate__v"><b id="gate-n">' + (gateRan || ctx.REDUCED ? gateN : 0) + "</b><small>/" + gateN + '</small><span id="gate-s">' + L("smoke and contract checks passing", "项冒烟与契约检查通过") + '</span></p><div class="gate" id="gate" aria-hidden="true">' + c + "</div>" + live0();
    }

    /* the real product: captures of its three surfaces, side by side */
    function real() {
      function shot(key, cls, title, text) { var s = SF[key], pic = SN.resolve(s.poster || s.still); return '<figure class="sf sf--' + cls + '"><button type="button" data-shot="' + key + '" aria-label="' + esc(L("Enlarge: ", "放大查看：") + title) + '">' + (s.clip ? '<video muted loop playsinline preload="none" poster="' + pic + '" src="' + SN.resolve(s.clip) + '"></video>' : '<img loading="lazy" decoding="async" src="' + pic + '" alt="">') + "</button><figcaption><b>" + title + "</b> " + text + "</figcaption></figure>"; }
      return '<div class="bh"><h3 class="bh__t">' + L("The product as it runs today", "正在运行的产品") + '</h3><div class="sf__b"><button type="button" class="btn btn--s" data-shot="tour">' + ctx.ICON.play + L("14-second walkthrough", "14 秒走一遍") + '</button><button type="button" class="btn btn--s" data-shot="map">' + L("52-station map", "52 站地图") + "</button></div></div>" +
        '<div class="sfs">' + shot("site", "site", L("Brand website", "品牌官网"), L("Public, over HTTPS.", "公开访问，全程 HTTPS。")) + shot("app", "app", L("Mini Program", "微信小程序"), L("Practice, submit, and read the 9-axis radar.", "练习、提交、看 9 维雷达。")) + shot("desk", "desk", L("Teacher console", "听评后台"), L("Where the daily grading happens.", "老师每天在这里听评。")) + "</div>";
    }
    function show(key, from) {
      var s = SF[key], N = { site: L("Brand website", "品牌官网"), app: L("WeChat Mini Program", "微信小程序"), desk: L("Teacher grading console", "教师听评后台"), map: L("The outreach map on the brand website", "品牌官网上的巡讲地图"), tour: L("Website, Mini Program and console in 14 seconds", "14 秒看完官网、小程序与后台") };
      SN.viewer.open({ clip: s.clip, still: s.still, poster: s.poster, title: N[key], loop: key !== "tour", tall: key === "app" }, from);
    }
    function roll(on) { $$(".b-real video").forEach(function (v) { if (on && view === "real" && !ctx.REDUCED) { var q = v.play(); if (q && q.catch) q.catch(function () { /* the poster stays */ }); } else v.pause(); }); }

    function away(v) { return view === v ? "" : " is-away"; }
    function objs() {
      return [
        { cls: "card b-prov", row: 0, x: 0, w: 700, dz: 20, html: notice() },
        { cls: "card b-stu" + away("bench"), row: 1, x: -219, w: 262, dz: 50, html: student() },
        { cls: "card card--ink b-tea" + away("bench"), row: 1, x: 142, w: 416, dz: -30, html: teacher() },
        { cls: "card b-led" + away("bench"), row: 2, x: 0, w: 700, dz: -80, html: ledger() },
        { cls: "card card--ink b-real" + away("real"), row: 3, x: 0, w: 700, dz: -20, html: real() },
        { cls: "b-gate", col: "t", row: 1, x: 0, w: 410, dz: 0, html: gate() }
      ];
    }
    function paint(focus) {
      $(".b-prov").innerHTML = notice(); $(".b-stu").innerHTML = student(); $(".b-tea").innerHTML = teacher(); $(".b-led").innerHTML = ledger(); wire();
      if (focus) { var e = $(focus); if (e && !e.disabled) e.focus({ preventScroll: true }); }
    }
    function swap(v) {
      view = v; [".b-stu", ".b-tea", ".b-led"].forEach(function (s) { $(s).classList.toggle("is-away", v !== "bench"); }); $(".b-real").classList.toggle("is-away", v !== "real");
      ctx.sfx("tap"); paint('[data-view="' + v + '"]'); ctx.refit(); roll(here);
    }
    function wire() {
      var bar = $("#lg-p");
      slider(bar, { min: 60, max: 900, step: 10, big: 100, get: function () { return st.pause; }, text: function (v) { return Math.round(v) + " ms"; },
        move: function (e, s) { live(s.v + (e.clientX - s.x) / bar.getBoundingClientRect().width * 2700); }, set: live });
      $$("[data-view]").forEach(function (b) { b.addEventListener("click", function () { if (b.dataset.view !== view) swap(b.dataset.view); }); });
      $("#lg-reset").addEventListener("click", function () { fresh(); ctx.sfx("paper"); paint("#lg-reset"); });
      $("#lg-sub").addEventListener("click", function () {
        var n = st.takes.length + 1; if (pend() || n > MAXT) return; st.takes.push(take(n, st.pause));
        st.flash = n; st.grade = guess(st.pause); st.chip = 0; ctx.sfx("paper"); paint('[data-g][aria-checked="true"]');
      });
      $$("[data-g]").forEach(function (b) {
        b.addEventListener("click", function () { st.grade = b.dataset.g; ctx.sfx("detent"); paint('[data-g="' + st.grade + '"]'); });
        b.addEventListener("keydown", function (e) { var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); st.grade = D.grades[clamp(D.grades.indexOf(st.grade) + d, 0, 5)]; paint('[data-g="' + st.grade + '"]'); });
      });
      $$("[data-n]").forEach(function (b) { b.addEventListener("click", function () { st.chip = +b.dataset.n; ctx.sfx("detent"); paint('[data-n="' + st.chip + '"]'); }); });
      $$("[data-look]").forEach(function (b) { b.addEventListener("click", function () { st.look = +b.dataset.look; st.flash = 0; ctx.sfx("detent"); paint('[data-look="' + st.look + '"]'); }); });
      var post = $("#lg-post"); if (post) post.addEventListener("click", function () {
        // the simulated radar follows the grade: the axis commented on and the pause go to it, the rest move one step
        var w = pend(), to = level(st.grade), was = graded().slice(-1)[0]; w.grade = st.grade; w.chip = st.chip; w.lock = seal(w);
        w.radar = was.radar.map(function (v, i) { return i === 6 || i === D.chips[st.chip].axis ? to : v + Math.sign(to - v); });
        st.flash = st.look = w.n; st.chip = 0; ctx.sfx("lock"); paint("#lg-sub");
      });
    }
    function live(v) {
      st.pause = clamp(Math.round(v / 10) * 10, 60, 900); var w = wave(st.pause), b = $("#lg-p");
      $("path", b).setAttribute("d", w.d); var g = $(".tk__g", b); g.style.width = ((w.b - w.a) / 3).toFixed(2) + "%"; $(".lg__line b").textContent = st.pause + " ms";
    }
    function run() {
      var g = $("#gate"), n = $("#gate-n"); if (!g) return; gateRan = true; cancelAnimationFrame(run.raf);
      if (ctx.REDUCED) { g.className = "gate is-done"; n.textContent = gateN; return; }
      g.className = "gate"; void g.offsetWidth; g.className = "gate is-run"; var t0 = performance.now(), dur = 1500;
      (function step(now) { var q = clamp((now - t0) / dur, 0, 1); n.textContent = Math.round(q * gateN); if (q < 1) run.raf = requestAnimationFrame(step); else g.className = "gate is-done"; })(t0);
    }
    return { gate: true, objs: objs, bind: function () {
      wire(); if (gateRan || ctx.REDUCED) $("#gate").className = "gate is-done";
      $$("[data-shot]").forEach(function (b) { b.addEventListener("click", function () { roll(false); show(b.dataset.shot, b); }); });
    }, enter: function () { here = true; if (!gateRan) run(); roll(true); }, leave: function () { here = false; roll(false); } };
  };

  /* ------------------------------------------------------------------ Mandarin prosody */
  B.prosody = function (ctx) {
    var L = ctx.L, T = ctx.T, esc = ctx.esc, D = SN.samples.prosody, W = D.words.map(function (w) { return Object.assign({}, w); });
    var RULER = 3400, playing = null, SYL = W.reduce(function (n, w) { return n + w.tone.length; }, 0), SPOKEN = W.reduce(function (n, w) { return n + w.d; }, 0);
    function plan(flat) {
      var t = 0; return W.map(function (w, i) { var d = flat ? SPOKEN / SYL * w.tone.length : w.d, o = { i: i, w: w, t0: t, d: d, gap: flat ? 0 : w.gap, s: !flat && w.s, st: flat ? 0 : w.st }; t += d + o.gap; return o; });
    }
    function total(pl) { var e = pl[pl.length - 1]; return e.t0 + e.d + (e.gap || 0); }
    // Chao levels 1–5 drawn per syllable. Stress widens the range, a pitch shift moves it, the flat read keeps it narrow.
    function contour(pl, flat) {
      return pl.map(function (o) {
        var n = o.w.tone.length, sd = o.d / n;
        return o.w.tone.map(function (tn, k) {
          var range = flat ? 5 : o.s ? 15 : 9.5, y = function (c) { return 40 - (o.st * 4.2) - (c - 3) * range * .5; };
          var x0 = (o.t0 + sd * (k + .1)) / RULER * 1000, x1 = (o.t0 + sd * (k + .9)) / RULER * 1000, a = y(+tn[0]), b = y(+tn[tn.length - 1]);
          return "M" + x0.toFixed(1) + " " + a.toFixed(1) + "C" + (x0 + (x1 - x0) * .4).toFixed(1) + " " + (a + (b - a) * .15).toFixed(1) + " " + (x0 + (x1 - x0) * .7).toFixed(1) + " " + (a + (b - a) * .8).toFixed(1) + " " + x1.toFixed(1) + " " + b.toFixed(1);
        }).join("");
      }).join("");
    }
    function pc(v) { return (v / RULER * 100).toFixed(3) + "%"; }
    function lane(flat) {
      var pl = plan(flat);
      return '<div class="pl__h"><button type="button" class="pl__play" data-play="' + (flat ? "flat" : "dir") + '">' + ctx.ICON.play + "<span>" + (flat ? L("Flat default", "默认念法") : L("Directed", "标注后")) + '</span></button><span class="pl__ms"></span></div><div class="pl__s"><svg viewBox="0 0 1000 80" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke"/></svg>' +
        pl.map(function (o) {
          return flat ? '<span class="wd" data-w="' + o.i + '"><b>' + o.w.w + "</b></span>" :
            '<button type="button" class="wd" data-w="' + o.i + '"><b>' + o.w.w + "</b><small>" + o.w.py + "</small></button>" + (o.i < W.length - 1 ? '<span class="gp" data-gap="' + o.i + '" aria-label="' + L("Pause after ", "停顿，位于") + o.w.w + (ctx.lang() === "zh" ? "之后" : "") + '"><i></i><em></em></span>' : "");
        }).join("") + '<i class="pl__c"></i></div>';
    }
    function sheet() {
      return W.map(function (w, i) {
        var t = w.w; if (w.s) t = '<u>&lt;emphasis level="strong"&gt;</u><b>' + t + "</b><u>&lt;/emphasis&gt;</u>";
        if (w.st) t = '<u>&lt;prosody pitch="' + (w.st > 0 ? "+" : "") + w.st + 'st"&gt;</u>' + t + "<u>&lt;/prosody&gt;</u>";
        if (w.gap && i < W.length - 1) t += ' <em>&lt;break time="' + w.gap + 'ms"/&gt;</em>'; return "<span>" + t + "</span>";
      }).join(" ");
    }
    function objs() {
      return [
        { cls: "card card--ink b-pro", row: 0, x: 0, w: 700, dz: 0, html: head(esc(L("“" + T(D.gloss) + "”", T(D.gloss))), '<button type="button" class="mini" id="pr-reset">' + L("Reset", "复位") + "</button>") +
          '<div class="pl pl--flat">' + lane(true) + '</div><div class="pl pl--dir">' + lane(false) + '</div><div class="ruler" aria-hidden="true">' + [0, 500, 1000, 1500, 2000, 2500, 3000].map(function (v) { return '<i style="left:' + pc(v) + '">' + (v / 1000).toFixed(1) + "s</i>"; }).join("") + "</div>" +
          '<p class="pr__how"><span>' + L("Drag a gap to change the pause.", "拖动空隙，改停顿。") + "</span><span>" + L("Click a word for stress.", "点词，加重音。") + "</span><span>" + L("Drag a word up or down for pitch.", "上下拖词，改音高。") + "</span></p>" },
        { cls: "card b-ssml", row: 1, x: 0, w: 700, dz: -70, html: head(L("Markup sheet", "标注单"), '<span class="bh__s" id="pr-d"></span>') + '<p class="ssml" id="pr-x"></p>' }
      ];
    }
    function paint() {
      [true, false].forEach(function (flat) {
        var pl = plan(flat), root = $(flat ? ".pl--flat" : ".pl--dir"); if (!root) return;
        $(".pl__s path", root).setAttribute("d", contour(pl, flat)); $(".pl__ms", root).textContent = ctx.fmt(Math.round(total(pl))) + " ms";
        pl.forEach(function (o) {
          var e = $('[data-w="' + o.i + '"]', root); e.style.left = pc(o.t0); e.style.width = pc(o.d);
          if (flat) return; e.classList.toggle("is-s", o.s); e.setAttribute("aria-pressed", String(o.s)); e.setAttribute("aria-label", o.w.w + ", " + (o.s ? L("stressed", "重音") : L("unstressed", "非重音")) + ", " + (o.st > 0 ? "+" : "") + o.st + " st");
          var g = $('[data-gap="' + o.i + '"]', root); if (g) { g.style.left = pc(o.t0 + o.d); g.style.width = pc(o.gap); g.classList.toggle("is-0", !o.gap); $("em", g).textContent = o.gap ? o.gap : ""; }
        });
      });
      $("#pr-x").innerHTML = sheet(); var d = Math.round(total(plan(false)) - total(plan(true)));
      $("#pr-d").textContent = (d > 0 ? "+" : "") + d + L(" ms against the flat read", " ms，与默认念法相比");
    }
    function stop() { if (!playing) return; cancelAnimationFrame(playing.raf); $$(".b-pro .is-on").forEach(function (e) { e.classList.remove("is-on"); }); $$(".pl__c").forEach(function (c) { c.style.opacity = 0; }); playing.b.innerHTML = playing.b.innerHTML.replace(ctx.ICON.stop, ctx.ICON.play); btn(playing.b, false); playing = null; }
    function btn(b, on) { $("svg", b).outerHTML = on ? ctx.ICON.stop : ctx.ICON.play; b.setAttribute("aria-pressed", String(on)); }
    // Recorded taps mark each syllable when sound is on. With sound off the playhead alone carries the timing.
    function play(b) {
      var was = playing && playing.b === b; stop(); if (was) return;
      var flat = b.dataset.play === "flat", pl = plan(flat), end = total(pl), root = b.closest(".pl"), c = $(".pl__c", root), hits = [];
      pl.forEach(function (o) { for (var k = 0; k < o.w.tone.length; k++) hits.push({ t: o.t0 + o.d / o.w.tone.length * k, s: o.s && !k }); });
      playing = { b: b, raf: 0 }; btn(b, true); c.style.opacity = 1; var t0 = performance.now(), h = 0, wpx = $(".pl__s", root).clientWidth;
      (function step(now) {
        var ms = now - t0; while (h < hits.length && hits[h].t <= ms) { ctx.sfx(hits[h].s ? "tap" : "detent", hits[h].s ? 1 : .55); h++; }
        c.style.transform = "translate3d(" + (Math.min(ms, end) / RULER * wpx).toFixed(1) + "px,0,0)";
        pl.forEach(function (o) { $('[data-w="' + o.i + '"]', root).classList.toggle("is-on", ms >= o.t0 && ms < o.t0 + o.d); });
        if (ms < end && playing) playing.raf = requestAnimationFrame(step); else stop();
      })(t0);
    }
    function bind() {
      playing = null; paint();
      $$(".b-pro [data-play]").forEach(function (b) { b.addEventListener("click", function () { play(b); }); });
      $("#pr-reset").addEventListener("click", function () { stop(); W = D.words.map(function (w) { return Object.assign({}, w); }); paint(); ctx.sfx("tap"); });
      $$(".pl--dir .gp").forEach(function (g) { var i = +g.dataset.gap; slider(g, { min: 0, max: 600, step: 10, big: 50, get: function () { return W[i].gap; }, text: function (v) { return Math.round(v) + " ms"; },
        move: function (e, s) { set(i, s.v + (e.clientX - s.x) / g.parentNode.getBoundingClientRect().width * RULER); }, set: function (v) { set(i, v); } }); });
      $$(".pl--dir .wd").forEach(function (b) {
        var i = +b.dataset.w, from = null, moved = false;
        b.addEventListener("pointerdown", function (e) { if (!e.isPrimary || e.button) return; from = { y: e.clientY, st: W[i].st }; moved = false; b.setPointerCapture(e.pointerId); });
        b.addEventListener("pointermove", function (e) { if (!from) return; var d = Math.round((from.y - e.clientY) / 9); if (Math.abs(from.y - e.clientY) > 5) moved = true; var v = clamp(from.st + d, -4, 4); if (moved && v !== W[i].st) { W[i].st = v; ctx.sfx("detent"); paint(); } });
        b.addEventListener("pointerup", function () { from = null; }); b.addEventListener("pointercancel", function () { from = null; });
        b.addEventListener("click", function () { if (moved) { moved = false; return; } W[i].s = !W[i].s; ctx.sfx("tap"); paint(); });
        b.addEventListener("keydown", function (e) { var d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); W[i].st = clamp(W[i].st + d, -4, 4); paint(); });
      });
    }
    function set(i, v) { var sum = SPOKEN + W.reduce(function (n, w, k) { return n + (k === i ? 0 : w.gap); }, 0), n = clamp(Math.round(v / 10) * 10, 0, Math.min(600, RULER - sum - 40)); if (n === W[i].gap) return; if (Math.floor(n / 60) !== Math.floor(W[i].gap / 60)) ctx.sfx("detent", .5); W[i].gap = n; paint(); }
    return { objs: objs, bind: bind, enter: function () {}, leave: stop };
  };

  /* ------------------------------------------------------------------ agent guardrails */
  B.guard = function (ctx) {
    var L = ctx.L, T = ctx.T, esc = ctx.esc, D = SN.samples.guard;
    var RULES = D.rules.map(function (r) { return Object.assign({ x: new RegExp(r.re, "i") }, r); });
    var cmd = D.chips[1], ran = null, note = null, wrong = false, key = null, seq = 0, enc = null;
    var bk = { raf: 0, jobs: 4, t: 0, spent: 0, open: false, run: false, pts: [], ghost: [] };
    var turn = turns(ctx, L("Guardrails", "护栏"), [["gate", ".b-guard", L("Policy gate", "策略门禁")], ["brk", ".b-brk", L("Spend breaker", "支出熔断")], ["roam", ".b-roam", L("Workspace roaming", "工作区漫游")]]);
    function top(side) { return '<div class="bh">' + turn.tabs() + side + "</div>"; }
    function judge(c) { for (var i = 0; i < RULES.length; i++) if (RULES[i].x.test(c)) return RULES[i]; return D.fallback; }
    function word(v) { return { allow: L("Allow", "放行"), hold: L("Ask a person", "等人确认"), deny: L("Deny", "拒绝") }[v]; }
    function objs() {
      return [
        { cls: "card card--ink b-guard" + turn.away("gate"), row: 0, x: 0, w: 700, dz: 0, html: top('<span class="bh__s">' + L("Sample rules, run in this tab", "示例规则，在本页运行") + "</span>") +
          '<label class="cmd"><span aria-hidden="true">$</span><input id="gd-c" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="80" aria-label="' + L("Command an agent wants to run", "智能体想执行的命令") + '" value="' + esc(cmd) + '"></label>' +
          '<div class="chips">' + D.chips.map(function (c) { return '<button type="button" data-cmd="' + esc(c) + '">' + esc(c) + "</button>"; }).join("") + '</div><div class="vd" id="gd-v" aria-live="polite"></div>' +
          '<div class="cs"><div class="cs__g" id="gd-g" aria-hidden="true">' + D.cases.map(function (c, i) { return '<i style="--i:' + i + '" title="' + esc(c[0]) + '"></i>'; }).join("") + '</div><button type="button" class="btn btn--lime" id="gd-r"></button></div>' },
        { cls: "card card--ink b-brk" + turn.away("brk"), row: 1, x: 0, w: 700, dz: 0, html: top('<span class="bh__s" id="bk-s"></span>') +
          '<div class="bk"><svg viewBox="0 0 220 120" preserveAspectRatio="none" aria-hidden="true"><path class="bk__cap" d="M0 34H220"/><path class="bk__g" id="bk-g"/><path class="bk__l" id="bk-l"/></svg><span class="bk__c">' + L("Cap", "上限") + '</span></div>' +
          '<div class="fd"><span id="bk-jl"></span><div class="fd__t" id="bk-j" aria-label="' + L("Jobs running", "并行任务数") + '"><i></i></div><button type="button" class="btn btn--lime" id="bk-r"></button></div>' },
        { cls: "card card--ink b-roam" + turn.away("roam"), row: 2, x: 0, w: 700, dz: 0, html: top('<span class="bh__s">' + L("AES-256, computed in your browser", "AES-256，由你的浏览器实时计算") + "</span>") +
          '<div class="rm"><div class="rm__n"><h4>' + L("Computer A", "电脑 A") + '</h4><input id="rm-a" maxlength="60" autocomplete="off" aria-label="' + L("Workspace note on computer A", "电脑 A 上的工作区笔记") + '"></div><i class="rm__w" aria-hidden="true"></i><div class="rm__n rm__n--c"><h4>' + L("Storage in between", "中间存储") + '</h4><code id="rm-c"></code></div><i class="rm__w" aria-hidden="true"></i><div class="rm__n"><h4>' + L("Computer B", "电脑 B") + '</h4><p id="rm-b"></p></div></div>' +
          '<label class="sw"><input type="checkbox" id="rm-k"' + (wrong ? " checked" : "") + "><i></i><span>" + L("Computer B has the wrong key", "电脑 B 拿错了密钥") + "</span></label>" }
      ];
    }
    function verdict() {
      var r = judge(cmd.trim()), v = $("#gd-v"); if (!cmd.trim()) { v.className = "vd"; v.innerHTML = "<p>" + L("Type a command.", "输入一条命令。") + "</p>"; return; }
      v.className = "vd vd--" + r.v; v.innerHTML = "<b>" + word(r.v) + "</b><p>" + esc(T(r.why)) + "<code>" + L("rule: ", "规则：") + r.id + "</code></p>";
      $$("[data-cmd]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.cmd === cmd)); });
    }
    function label() { $("#gd-r").textContent = ran ? ran.ok + "/" + ran.n + L(" match. Run again", " 一致，再跑一遍") : L("Run ", "运行 ") + D.cases.length + L(" sample cases", " 条示例"); }
    function cases() {
      var ok = D.cases.map(function (c) { return judge(c[0]).v === c[1]; }), cells = $$("#gd-g i"); ran = { ok: ok.filter(Boolean).length, n: ok.length };
      cells.forEach(function (c, i) { c.className = ""; void c.offsetWidth; c.className = (ok[i] ? "ok " : "no ") + D.cases[i][1]; }); ctx.sfx("lock"); label();
    }
    /* breaker: spend climbs with the number of jobs until it meets the cap, then every job stops */
    function bpath(a) { return a.length ? "M" + a.map(function (q) { return (q[0] * 220).toFixed(1) + " " + (118 - q[1] * 84).toFixed(1); }).join("L") : ""; }
    function bpaint() {
      var s = $("#bk-s"); if (!s) return; $("#bk-l").setAttribute("d", bpath(bk.pts)); $("#bk-g").setAttribute("d", bpath(bk.ghost));
      var c = $(".b-brk"); c.classList.toggle("is-open", bk.open); s.textContent = bk.open ? L("Tripped", "已熔断") : Math.round(bk.spent * 100) + L("% of cap", "% 上限");
      $("#bk-jl").textContent = bk.jobs + L(bk.jobs === 1 ? " job" : " jobs", " 个任务"); $("#bk-j").style.setProperty("--p", ((bk.jobs - 1) / 11 * 100) + "%");
      $("#bk-r").textContent = bk.open ? L("Reset breaker", "复位") : bk.run ? L("Pause jobs", "暂停任务") : bk.t ? L("Resume jobs", "继续任务") : L("Start jobs", "启动任务");
    }
    function bstep(now) {
      if (!bk.run) return; var dt = bk.last ? Math.min(.05, (now - bk.last) / 1000) : 1 / 60; bk.last = now; bk.t += dt / 11;
      if (!bk.open) { bk.spent += dt * bk.jobs * .034; if (bk.spent >= 1) { bk.spent = 1; bk.open = true; bk.gx = 1; ctx.sfx("tap"); } bk.pts.push([bk.t, bk.spent]); bk.gx = bk.spent; }
      else { bk.pts.push([bk.t, 1]); bk.gx += dt * bk.jobs * .034; if (bk.gx < 1.38) bk.ghost.push([bk.t, bk.gx]); if (!bk.ts) bk.ts = bk.t; if (bk.t - bk.ts > .16) bk.run = false; }
      if (bk.t >= 1) bk.run = false; bpaint(); if (bk.run) bk.raf = requestAnimationFrame(bstep);
    }
    function breset() { cancelAnimationFrame(bk.raf); bk.t = bk.spent = bk.last = bk.ts = 0; bk.open = bk.run = false; bk.pts = []; bk.ghost = []; }
    /* real AES-256-GCM from WebCrypto: the middle box is the ciphertext of whatever is typed on the left */
    function crypt() {
      var a = $("#rm-a"), c = $("#rm-c"), b = $("#rm-b"), me = ++seq, C = window.crypto && window.crypto.subtle; if (!a) return;
      if (!C) { c.textContent = L("Open this page over HTTPS to encrypt live.", "通过 HTTPS 打开本页即可实时加密。"); b.textContent = a.value; return; }
      var iv = crypto.getRandomValues(new Uint8Array(12));
      (key || (key = C.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]))).then(function (k) {
        return C.encrypt({ name: "AES-GCM", iv: iv }, k, new TextEncoder().encode(a.value)).then(function (ct) {
          if (me !== seq) return; enc = Array.from(new Uint8Array(ct)).slice(0, 40).map(function (x) { return x.toString(16).padStart(2, "0"); }).join(""); c.textContent = enc;
          var kb = wrong ? C.generateKey({ name: "AES-GCM", length: 256 }, false, ["decrypt", "encrypt"]) : Promise.resolve(k);
          return kb.then(function (q) { return C.decrypt({ name: "AES-GCM", iv: iv }, q, ct); }).then(function (pt) { if (me === seq) { b.className = ""; b.textContent = new TextDecoder().decode(pt); } }, function () { if (me === seq) { b.className = "is-no"; b.textContent = L("Decryption refused. Nothing is restored.", "解密被拒绝，什么都没恢复。"); } });
        });
      });
    }
    function bind() {
      var i = $("#gd-c"); i.addEventListener("input", function () { cmd = i.value; verdict(); });
      $$("[data-cmd]").forEach(function (b) { b.addEventListener("click", function () { cmd = i.value = b.dataset.cmd; ctx.sfx("tap"); verdict(); }); }); turn.bind();
      $("#gd-r").addEventListener("click", cases); verdict(); label(); if (ran) $$("#gd-g i").forEach(function (c, k) { c.className = "ok still " + D.cases[k][1]; });
      var j = $("#bk-j"); slider(j, { min: 1, max: 12, step: 1, big: 3, get: function () { return bk.jobs; }, down: function (e) { jobs(e); }, move: jobs, set: function (v) { bk.jobs = Math.round(v); bpaint(); } });
      function jobs(e) { var r = j.getBoundingClientRect(), n = clamp(Math.round((e.clientX - r.left) / r.width * 11) + 1, 1, 12); if (n !== bk.jobs) { bk.jobs = n; ctx.sfx("detent", .6); bpaint(); } }
      $("#bk-r").addEventListener("click", function () { if (bk.open || bk.t >= 1) breset(); else { bk.run = !bk.run; bk.last = 0; if (bk.run) bk.raf = requestAnimationFrame(bstep); } ctx.sfx("tap"); bpaint(); }); bpaint();
      var a = $("#rm-a"); a.value = note == null ? T(D.note) : note; a.addEventListener("input", function () { note = a.value; crypt(); });
      $("#rm-k").addEventListener("change", function (e) { wrong = e.target.checked; ctx.sfx("tap"); crypt(); }); crypt();
    }
    return { objs: objs, bind: bind, enter: function () { if (!ran) cases(); }, leave: function () { if (bk.run) { bk.run = false; bpaint(); } } };
  };

  /* ------------------------------------------------------------------ dual-index retrieval */
  B.retrieval = function (ctx, p) {
    var L = ctx.L, T = ctx.T, esc = ctx.esc, D = SN.samples.retrieval, qi = 0, text = null, mode = "split", res = null, on = false;
    function toks(s) {
      s = s.toLowerCase(); var stop = /^(the|a|an|is|are|it|to|of|does|do|what|how|and|in|for|with|i)$/, out = (s.match(/[a-z0-9.]+/g) || []).filter(function (w) { return !stop.test(w); }).map(function (w) { return w.replace(/(ing|ded|s)$/, ""); });
      (s.match(/[\u4e00-\u9fff]+/g) || []).forEach(function (r) { for (var i = 0; i < r.length - 1; i++) out.push(r.slice(i, i + 2)); }); return out;
    }
    function score(q, d) {
      // Words in the passage itself count more than its search terms, which is exactly why a draft that repeats
      // the question outranks the passage that answers it.
      var a = toks(q), body = toks(T(d)), extra = toks(d.k + " " + (d.k.match(/[\u4e00-\u9fff]+/g) || []).join(" ")), hit = 0;
      a.forEach(function (w) { if (body.indexOf(w) >= 0) hit += 1; else if (extra.indexOf(w) >= 0) hit += .55; });
      return a.length ? hit / a.length / (1 + Math.max(0, body.length - 9) * .012) : 0;
    }
    function search() {
      var q = text == null ? T(D.queries[qi]) : text, r = D.docs.map(function (d, i) { return { d: d, i: i, s: score(q, d) }; }).filter(function (x) { return x.s > .12; }).sort(function (a, b) { return b.s - a.s || a.i - b.i; });
      var sty = r.filter(function (x) { return x.d.t === "style"; }), fac = r.filter(function (x) { return x.d.t === "fact"; });
      res = { q: q, split: { style: sty.slice(0, 1), fact: fac.slice(0, 2) }, one: r.slice(0, 3) };
    }
    function row(x, i, m) { return '<li class="hit hit--' + x.d.t + '" data-hit="' + m + i + '"><span class="hit__t">' + (x.d.t === "style" ? L("Old draft", "旧稿") : L("Fact", "事实")) + '</span><p>' + esc(T(x.d)) + '</p><i style="--s:' + clamp(x.s, .05, 1).toFixed(2) + '"></i></li>'; }
    function none() { return '<li class="hit hit--none"><p>' + L("Nothing matches. Try one of the questions above.", "没有匹配的内容，试试上面的问题。") + "</p></li>"; }
    function results() {
      var o = res, bad = o.one.filter(function (x) { return x.d.t === "style"; }).length, n = o.one.length;
      $("#rg-s").innerHTML = '<h4>' + esc(T(p.indexes[1].name)) + "<small>" + L("supplies the content", "提供内容") + '</small></h4><ol>' + (o.split.fact.map(function (x, i) { return row(x, i, "f"); }).join("") || none()) + "</ol><h4>" + esc(T(p.indexes[0].name)) + "<small>" + L("supplies the phrasing only", "只提供句式") + "</small></h4><ol>" + (o.split.style.map(function (x, i) { return row(x, i, "s"); }).join("") || none()) + "</ol>";
      $("#rg-m").innerHTML = "<ol>" + (o.one.map(function (x, i) { return row(x, i, "m"); }).join("") || none()) + "</ol>";
      $("#rg-sv").innerHTML = o.split.fact.length ? L("Every source is a fact. Old drafts can’t be cited.", "依据全部来自事实库，旧稿不会被引用。") : "";
      $("#rg-mv").innerHTML = !n ? "" : bad ? "<b>" + bad + " / " + n + "</b> " + L(bad === 1 ? "slot went to an old draft, now posing as a source." : "slots went to old drafts, now posing as sources.", "个名额给了旧稿，它们正冒充依据。") : L("Clean this time. Nothing guarantees the next one.", "这次没混进旧稿，下次不一定。");
      $$("[data-q]").forEach(function (b) { b.setAttribute("aria-pressed", String(text == null && +b.dataset.q === qi)); });
      link();
    }
    function link() {
      var f = ctx.field(); $(".b-split").classList.toggle("is-sel", mode === "split"); $(".b-one").classList.toggle("is-sel", mode === "one");
      $$("[data-mode]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.mode === mode)); });
      if (!f) return; f.setMix(mode === "one" ? 1 : 0);
      if (!on || !ctx.is3d()) { f.setHits([]); ctx.kick(); return; }
      // Each result pulls one point out of the constellation behind the bench.
      var used = {}, hits = [];
      (mode === "split" ? res.split.fact.map(function (x, i) { return [x, "f" + i]; }) : res.one.map(function (x, i) { return [x, "m" + i]; })).forEach(function (h, n) {
        var k = h[0].d.t === "style" ? 1 : 0, right = mode === "one", i = f.findPoint(k, h[0].i + n * 5 + 3, function (x, y) { return y > 292 && y < 388 && (right ? x > 280 + n * 110 && x < 390 + n * 110 : x > -90 + n * 170 && x < 80 + n * 170); });
        if (i < 0 || used[i]) return; used[i] = 1; var e = $('[data-hit="' + h[1] + '"]'); if (!e) return; var c = e.closest(".card").getBoundingClientRect();
        hits.push({ i: i, x: c.left + c.width * (n + 1) / 4, y: c.bottom });
      });
      f.setHits(hits); ctx.kick();
    }
    function objs() {
      search();
      return [
        { cls: "card card--ink b-ask", row: 0, x: 0, w: 700, dz: 40, html: '<div class="ask"><input id="rg-q" maxlength="80" autocomplete="off" aria-label="' + L("Ask the sample notes", "向示例笔记提问") + '" value="' + esc(res.q) + '"><div class="chips">' + D.queries.map(function (q, i) { return '<button type="button" data-q="' + i + '">' + esc(T(q)) + "</button>"; }).join("") + "</div></div>" },
        { cls: "card card--ink b-split", row: 1, x: -179, w: 342, dz: 0, html: head('<button type="button" data-mode="split">' + L("Two indexes", "两个库分开查") + "</button>") + '<div id="rg-s"></div><p class="rg__v" id="rg-sv" aria-live="polite"></p>' },
        { cls: "card card--ink b-one", row: 1, x: 179, w: 342, dz: -60, html: head('<button type="button" data-mode="one">' + L("One mixed index", "混在一个库里") + "</button>") + '<div id="rg-m"></div><p class="rg__v" id="rg-mv" aria-live="polite"></p>' }
      ];
    }
    return { objs: objs, bind: function () {
      var i = $("#rg-q"), t = 0; i.addEventListener("input", function () { text = i.value; clearTimeout(t); t = setTimeout(function () { search(); results(); }, 90); });
      $$("[data-q]").forEach(function (b) { b.addEventListener("click", function () { qi = +b.dataset.q; text = null; ctx.sfx("tap"); search(); i.value = res.q; results(); }); });
      [["split", ".b-split"], ["one", ".b-one"]].forEach(function (m) { var c = $(m[1]), go = function () { if (mode === m[0]) return; mode = m[0]; ctx.sfx("detent"); link(); }; c.addEventListener("pointerenter", go); c.addEventListener("click", go); $("button", c).addEventListener("focus", go); });
      results();
    }, enter: function () { on = true; link(); }, leave: function () { on = false; var f = ctx.field(); if (f) f.setHits([]); }, relink: link };
  };

  /* ------------------------------------------------------------------ the counter */
  B.counter = function (ctx, p) {
    var L = ctx.L, T = ctx.T, esc = ctx.esc, D = SN.samples.counter, NEXT = D.deploys + 1, v = D.deploys, step = 0, go = false, t0 = 0, raf = 0, best = { now: null, next: null };
    function path() { return v === NEXT ? D.direct : D.path; }
    function rail() {
      var c = ""; for (var i = 1; i <= NEXT; i++) { var n = i === NEXT ? D.direct.length : D.path.length; c += '<button type="button" class="dp' + (i === NEXT ? " dp--n" : "") + '" data-v="' + i + '" aria-pressed="' + (i === v) + '"><span class="dp__b" aria-hidden="true">' + new Array(n + 1).join("<i></i>") + "</span><b>" + (i === NEXT ? L("Next", "下一版") : i) + "</b></button>"; }
      return head(L("Steps before an answer, by deploy", "每次部署后，离答案还有几步"), '<span class="bh__s">' + L("Seven deploys, one week", "七次部署，一周之内") + "</span>") + '<div class="dps">' + c + '</div><p class="dp__n" id="ct-n"></p>';
    }
    function note() { return v === NEXT ? L("An idea, not built yet: the app opens on a recommendation.", "还没做的想法：打开应用就是推荐。") : L("Deploy ", "第 ") + v + L(" of 7. The screens kept improving. A browser and filters still came first.", " 次部署。界面一直在改进，但浏览器和筛选始终挡在前面。"); }
    function sim() {
      var P = path(), done = step >= P.length;
      return head(L("You’re at the counter", "你正站在窗口前"), '<span class="ck" id="ct-t">0.0 s</span>') + '<ol class="pt">' + P.map(function (s, i) {
        return "<li" + (i < step ? ' class="is-done"' : "") + '><button type="button" data-s="' + i + '"' + (go && i === step ? "" : " disabled") + "><b>" + (i + 1) + "</b>" + esc(T(s)) + "</button></li>"; }).join("") + '</ol><div class="pk' + (done ? " is-on" : "") + '"><p>' + (done ? "<b>" + esc(T(D.pick)) + "</b>" : go ? L("Hungry people behind you.", "后面还有人在排队。") : L("You’re hungry. How fast can you get an answer?", "你饿了，多久能得到答案？")) + "</p>" + (done || !go ? '<button type="button" class="btn btn--lime" id="ct-r">' + (done ? L("Again", "再来") : L("Start the clock", "开始计时")) + "</button>" : "") + "</div>";
    }
    function cmp() {
      var r = [["now", L("As shipped", "上线版本"), D.path.length], ["next", L("Next version", "下一版"), D.direct.length]], top = Math.max(best.now || 0, best.next || 0, .1);
      return head(L("Your times", "你的用时")) + r.map(function (x) { var b = best[x[0]]; return '<div class="cp"><p>' + x[1] + "<span>" + x[2] + L(x[2] === 1 ? " tap" : " taps", " 步") + '</span></p><button type="button" class="mini" data-try="' + x[0] + '">' + (b == null ? L("Try it", "试试") : L("Again", "再试")) + "</button><b" + (b == null ? ' class="is-0"' : "") + ">" + (b == null ? "0.0" : b.toFixed(1)) + " s</b>" + '<i><i style="transform:scaleX(' + (b == null ? 0 : Math.max(.02, b / top)).toFixed(3) + ')"></i></i></div>'; }).join("");
    }
    function objs() {
      return [
        { cls: "card b-rail", row: 0, x: 0, w: 700, dz: 40, html: rail() },
        { cls: "card card--ink b-sim", row: 1, x: -141, w: 418, dz: -40, html: sim() },
        { cls: "card b-cmp", row: 1, x: 219, w: 262, dz: 90, html: cmp() }
      ];
    }
    function tick(now) { if (!t0) return; var e = $("#ct-t"); if (e) e.textContent = ((now - t0) / 1000).toFixed(1) + " s"; raf = requestAnimationFrame(tick); }
    function pick(n) { v = n; step = 0; go = false; t0 = 0; cancelAnimationFrame(raf); paint(); }
    function paint(focus) {
      $(".b-sim").innerHTML = sim(); $(".b-cmp").innerHTML = cmp(); $$(".dp").forEach(function (b) { b.setAttribute("aria-pressed", String(+b.dataset.v === v)); }); $("#ct-n").textContent = note(); wire();
      if (focus) { var e = $(focus); if (e) e.focus({ preventScroll: true }); }
    }
    function wire() {
      $$(".b-sim [data-s]").forEach(function (b) { b.addEventListener("click", function () {
        var now = performance.now(), P = path(); step++; var end = step >= P.length;
        if (end) { var s = (now - t0) / 1000, k = v === NEXT ? "next" : "now"; best[k] = best[k] == null ? s : Math.min(best[k], s); cancelAnimationFrame(raf); t0 = 0; paint("#ct-r"); $("#ct-t").textContent = s.toFixed(1) + " s"; ctx.sfx("lock"); } else { ctx.sfx("detent"); var c = $("#ct-t").textContent; paint('[data-s="' + step + '"]'); $("#ct-t").textContent = c; }
      }); });
      var r = $("#ct-r"); if (r) r.addEventListener("click", function () { step = 0; go = true; t0 = performance.now(); cancelAnimationFrame(raf); ctx.sfx("tap"); paint('[data-s="0"]'); raf = requestAnimationFrame(tick); });
      $$("[data-try]").forEach(function (b) { b.addEventListener("click", function () { pick(b.dataset.try === "next" ? NEXT : D.deploys); var f = $("#ct-r"); if (f) f.focus({ preventScroll: true }); }); });
    }
    return { objs: objs, bind: function () { step = 0; go = false; t0 = 0; paint(); $$(".dp").forEach(function (b) { b.addEventListener("click", function () { if (+b.dataset.v !== v) ctx.sfx("detent"); pick(+b.dataset.v); }); }); }, enter: function () {}, leave: function () { cancelAnimationFrame(raf); if (go) { t0 = 0; step = 0; go = false; paint(); } } };
  };

  /* ------------------------------------------------------------------ any project without a bench of its own */
  B.proof = function (ctx, p) {
    var L = ctx.L, T = ctx.T, esc = ctx.esc, m = p.media || {};
    return { objs: function () {
      var out = [], img = m.image || m.poster;
      if (m.video) out.push({ cls: "card card--ink b-media", row: 0, x: 0, w: 700, dz: 0, html: '<video controls preload="none" playsinline' + (img ? ' poster="' + SN.resolve(img) + '"' : "") + ' src="' + SN.resolve(m.video) + '"></video>' });
      else if (img) out.push({ cls: "card b-media", row: 0, x: 0, w: 700, dz: 0, html: '<img loading="lazy" src="' + SN.resolve(img) + '" alt="' + esc(T(p.title)) + '">' });
      var f = (p.facts || []).map(function (x) { return '<li><b>' + ctx.fig(x.value) + "</b><span>" + esc(T(x.means || x.label)) + "</span></li>"; }).join(""), g = (p.features || []).concat(p.surfaces || []).map(function (x) { return "<li>" + esc(T(x)) + "</li>"; }).join("");
      out.push({ cls: "card b-proof", row: 1, x: 0, w: 700, dz: -60, html: head(L("What it does", "它做什么")) + (f ? '<ul class="pf">' + f + "</ul>" : "") + (g ? '<ul class="pg">' + g + "</ul>" : "") + (!f && !g ? "<p>" + esc(T(p.summary)) + "</p>" : "") });
      return out;
    }, bind: function () {}, enter: function () {}, leave: function () {} };
  };
})();
