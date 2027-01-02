/* Three benches made from films and maps, and the viewer they share. Same contract as benches.js.
     B.screening   a film with its scenes under it. Without a clip the scenes become a slide show with a magnifier, and
                   the clip takes over as soon as its file is in media/ (see `slot` in data/profile.js and data/slots.js)
     B.survey      flights over the campus, then the calibration layers on two plates and one camera in three lights
     B.passes      a shader engine's passes, from graphite to oil, on one slider, and the easel you can paint on yourself
   Nothing here loads before it is asked for: films have preload="none", and the survey layers come with their bench. */
(function () {
  "use strict";
  var SN = window.SN, B = SN.benches, K = SN.benchKit, $ = K.$, $$ = K.$$, clamp = K.clamp, head = K.head, slider = K.slider;
  function clock(s) { s = Math.max(0, Math.floor(s)); return K.pad2(Math.floor(s / 60)) + ":" + K.pad2(s % 60); }
  function play(v) { var q = v.play(); if (q && q.catch) q.catch(function () { /* the play button stays available */ }); }
  function pic(src, alt, cls) { return '<img loading="lazy" decoding="async" src="' + SN.resolve(src) + '" alt="' + (alt || "") + '"' + (cls ? ' class="' + cls + '"' : "") + ">"; }

  /* ------------------------------------------------------------------ the viewer: one picture or film, full size */
  SN.viewer = (function () {
    var box = null, back = null, lab = { close: "Close" };
    function build() {
      box = document.createElement("dialog"); box.className = "vw"; document.body.appendChild(box);
      box.addEventListener("click", function (e) { if (e.target === box || (e.target.closest && e.target.closest("[data-vclose]"))) box.close(); });
      box.addEventListener("close", function () { var v = $("video", box); if (v) v.pause(); box.innerHTML = ""; document.documentElement.classList.remove("has-viewer"); if (back && document.contains(back)) back.focus({ preventScroll: true }); back = null; });
      // keys stay in here, so Escape closes the picture and not the page behind it
      box.addEventListener("keydown", function (e) { e.stopPropagation(); });
    }
    // item: { clip | still, poster, title, loop, tall, at }
    function open(item, from) {
      if (!box) build(); back = from || document.activeElement; document.documentElement.classList.add("has-viewer");
      box.innerHTML = '<div class="vw__in' + (item.tall ? " vw__in--tall" : "") + '"><div class="vw__t"><p id="vw-t"></p><button type="button" data-vclose></button></div></div>';
      $("#vw-t", box).textContent = item.title || ""; $("[data-vclose]", box).textContent = lab.close; box.setAttribute("aria-labelledby", "vw-t"); var el;
      if (item.clip) { el = document.createElement("video"); el.controls = true; el.playsInline = true; el.loop = !!item.loop; el.preload = "metadata"; if (item.poster) el.poster = SN.resolve(item.poster); el.src = SN.resolve(item.clip); if (item.at) el.addEventListener("loadedmetadata", function () { el.currentTime = item.at; }, { once: true }); }
      else { el = new Image(); el.alt = item.title || ""; el.src = SN.resolve(item.still); }
      $(".vw__in", box).appendChild(el); box.showModal(); if (item.clip) play(el);
    }
    return { open: open, close: function () { if (box && box.open) box.close(); }, label: function (t) { lab.close = t; }, get on() { return !!(box && box.open); } };
  })();

  /* ------------------------------------------------------------------ a stage: a film or a slide show, with its scenes
     scenes: { t, still, label }            a moment in the one film
             { clip, poster, label }        a film of its own
             { still, label }               a picture
     A film with sound opens as a silent loop, so the page is alive but quiet. Pressing play starts it from the top with
     its sound, and the page goes dark. `say` gives the corner label. Returns { html, bind, enter, leave }. */
  function stage(ctx, o) {
    var L = ctx.L, T = ctx.T, esc = ctx.esc, id = o.id, S = o.scenes, cur = 0, film = !!o.clip || !!S[0].clip, here = false, auto = !film, timer = 0, el = {}, muted = !o.sound, want = -1, src = o.clip || S[0].clip || "", preview = film && !!o.sound;
    function still(i) { return S[i].still || S[i].poster; }
    function html() {
      return '<div class="sc" id="' + id + '"><div class="sc__v' + (film ? " is-film" : "") + '"><video playsinline preload="none"' + (src ? ' poster="' + SN.resolve(o.poster || still(0)) + '"' : "") + ' aria-label="' + esc(o.title) + '"></video><div class="sc__p">' + S.map(function (s, i) { return '<img decoding="async" ' + (i ? 'loading="lazy" ' : "") + 'src="' + SN.resolve(still(i)) + '" alt="' + esc(T(s.label)) + '">'; }).join("") + '</div><i class="sc__g" aria-hidden="true"></i><button type="button" class="sc__big">' + ctx.ICON.play + "<span>" + L("Play with sound", "播放，带声音") + "</span>" + (o.sound ? "<small>" + esc(o.tag) + "</small>" : "") + '</button><p class="sc__k"></p><div class="sc__b"><button type="button" class="sc__play"></button><p class="sc__t mono"></p><div class="sc__bar"><i class="sc__on"></i></div><button type="button" class="sc__snd"></button><button type="button" class="sc__full" aria-label="' + L("Open at full size", "放大查看") + '">' + ctx.ICON.full + "</button></div></div>" +
        '<div class="sc__s" style="--n:' + S.length + '">' + S.map(function (s, i) { return '<button type="button" data-sc="' + i + '">' + pic(still(i)) + "<span>" + esc(T(s.label)) + "</span></button>"; }).join("") + "</div></div>";
    }
    function length() { return el.v.duration && isFinite(el.v.duration) ? el.v.duration : o.clip ? o.seconds || 0 : S[cur].seconds || 0; }
    function paint() {
      var v = el.v, d = film ? length() : S.length, t = film ? v.currentTime : cur + 1;
      el.root.classList.toggle("is-preview", preview); el.root.classList.toggle("is-still", !film); if (o.sound) ctx.lights(film && !preview && !v.paused); el.root.classList.toggle("is-playing", film ? !v.paused : auto);
      el.time.textContent = film ? clock(t) + " / " + clock(d) : K.pad2(cur + 1) + " / " + K.pad2(S.length); el.on.style.transform = "scaleX(" + (d ? clamp(t / d, 0, 1) : 0).toFixed(4) + ")";
      el.play.innerHTML = (film ? !v.paused : auto) ? ctx.ICON.pause : ctx.ICON.play; el.play.setAttribute("aria-label", film ? (v.paused ? L("Play", "播放") : L("Pause", "暂停")) : auto ? L("Stop the slide show", "停止轮播") : L("Run the slide show", "自动轮播"));
      el.snd.hidden = !film || !o.sound; el.snd.innerHTML = muted ? ctx.ICON.off : ctx.ICON.on; el.snd.setAttribute("aria-label", muted ? L("Unmute", "取消静音") : L("Mute", "静音"));
      if (film && o.clip) { var c = 0; S.forEach(function (s, i) { if (s.t != null && s.t <= t + .05) c = i; }); cur = c; }
      $$("[data-sc]", el.root).forEach(function (b, i) { b.setAttribute("aria-pressed", String(i === cur)); });
      $$(".sc__p img", el.root).forEach(function (m, i) { m.classList.toggle("is-on", !film && i === cur); });
      el.k.textContent = o.say ? o.say(film, S[cur]) : ""; el.k.hidden = !el.k.textContent;
    }
    function halt() { if (!el.v.paused) el.v.pause(); }
    function start() { film = true; auto = false; if (preview) { preview = false; el.v.loop = false; if (want < 0) { el.v.pause(); want = 0; go(); } } if (!el.v.getAttribute("src")) { el.v.src = SN.resolve(src); el.v.load(); } el.v.muted = muted; play(el.v); }
    // the silent loop that plays until somebody asks for the film
    function loop() {
      if (ctx.REDUCED || ctx.SAVE || !film) return; var v = el.v; if (!v.getAttribute("src")) { v.src = SN.resolve(src); v.preload = "auto"; } v.muted = true; v.loop = true;
      if (preview && o.from && !v.currentTime) { want = o.from; if (v.readyState) go(); } play(v);
    }
    function seek(t) { want = t; if (!el.v.getAttribute("src")) { el.v.preload = "auto"; el.v.src = SN.resolve(src); } if (el.v.readyState) go(); }
    function go() { if (want < 0 || el.v.seeking) return; var t = want; want = -1; el.v.currentTime = clamp(t, 0, Math.max(0, length() - .05)); }
    function scene(i) {
      var s = S[i]; cur = i;
      if (s.clip) { film = true; if (src !== s.clip || !el.v.getAttribute("src")) { src = s.clip; el.v.poster = SN.resolve(s.poster); el.v.src = SN.resolve(src); } start(); }
      else if (o.clip && s.t != null) { film = true; seek(s.t + .01); start(); }
      else { film = false; auto = false; halt(); }
      paint(); cycle();
    }
    function cycle() { clearInterval(timer); if (!film && auto && here && !ctx.REDUCED) timer = setInterval(function () { if (el.stage.matches(":hover") || document.hidden) return; cur = (cur + 1) % S.length; paint(); }, 4200); }
    function toggle() { if (film) { if (preview || el.v.paused) start(); else halt(); } else if (src && o.clip) start(); else { auto = !auto; cycle(); } paint(); }
    function full() { var s = S[cur]; if (film) { var at = el.v.currentTime; halt(); SN.viewer.open({ clip: src, poster: o.poster || s.poster || s.still, title: o.clip ? o.title + L(", ", "，") + o.tag : T(s.label), at: at }, el.full); } else SN.viewer.open({ still: still(cur), title: T(s.label) + (o.tag ? L(", ", "，") + o.tag : "") }, el.full); }
    function bind() {
      var r = $("#" + id), v = $("video", r), hold = el.v; el = { root: r, v: v, play: $(".sc__play", r), time: $(".sc__t", r), bar: $(".sc__bar", r), on: $(".sc__on", r), snd: $(".sc__snd", r), full: $(".sc__full", r), k: $(".sc__k", r), stage: $(".sc__v", r), glass: $(".sc__g", r) };
      if (hold) hold.pause(); el.play.addEventListener("click", toggle); $(".sc__big", r).addEventListener("click", function (e) { e.stopPropagation(); start(); paint(); }); el.full.addEventListener("click", full);
      el.snd.addEventListener("click", function () { muted = !muted; v.muted = muted; paint(); });
      $$("[data-sc]", r).forEach(function (b) { b.addEventListener("click", function () { scene(+b.dataset.sc); }); });
      ["play", "pause", "timeupdate", "loadedmetadata", "ended"].forEach(function (k) { v.addEventListener(k, function () { if (el.v === v) paint(); }); }); v.addEventListener("loadedmetadata", go); v.addEventListener("seeked", function () { go(); paint(); });
      var back = slider(el.bar, { min: 0, max: Math.round((film ? length() : S.length - 1) * 10) || 10, step: 10, big: 50, get: function () { return (film ? v.currentTime : cur) * 10; }, text: function (x) { return film ? clock(x / 10) : T(S[cur].label); }, set: to,
        down: move, move: move });
      function to(x) { if (film) seek(x / 10); else { cur = clamp(Math.round(x / 10 - cur) + cur, 0, S.length - 1); auto = false; cycle(); } paint(); }
      function move(e) { var b = el.bar.getBoundingClientRect(), q = clamp((e.clientX - b.left) / b.width, 0, 1); if (film) { seek(q * length()); el.on.style.transform = "scaleX(" + q.toFixed(4) + ")"; } else { cur = clamp(Math.floor(q * S.length), 0, S.length - 1); auto = false; cycle(); paint(); } }
      void back;
      el.stage.addEventListener("click", function () { if (film) toggle(); else full(); });
      // the magnifier: a second copy of the picture on show, 2.4 times its size, under a round glass
      el.stage.addEventListener("pointermove", function (e) {
        if (film || e.pointerType === "touch") return; var m = $$(".sc__p img", el.root)[cur], g = el.glass, b = el.stage.getBoundingClientRect(), z = el.stage.clientWidth / b.width, x = (e.clientX - b.left) * z, y = (e.clientY - b.top) * z, W = el.stage.clientWidth, H = el.stage.clientHeight; if (!m.naturalWidth) return;
        var f = Math.min(W / m.naturalWidth, H / m.naturalHeight), iw = m.naturalWidth * f, ih = m.naturalHeight * f, ox = (W - iw) / 2, oy = (H - ih) / 2, w = g.offsetWidth / 2, k = 2.4, u = 'url("' + m.src + '")';
        if (x < ox || x > ox + iw) { g.classList.remove("is-on"); return; } if (g.style.backgroundImage !== u) g.style.backgroundImage = u;
        g.style.backgroundSize = iw * k + "px " + ih * k + "px"; g.style.transform = "translate3d(" + (x - w).toFixed(1) + "px," + (y - w).toFixed(1) + "px,0)"; g.style.backgroundPosition = (w - (x - ox) * k).toFixed(1) + "px " + (w - (y - oy) * k).toFixed(1) + "px"; g.classList.add("is-on");
      });
      el.stage.addEventListener("pointerleave", function () { el.glass.classList.remove("is-on"); });
      $(".sc__b", r).addEventListener("click", function (e) { e.stopPropagation(); });
      paint(); cycle(); if (here && film && (preview || !o.sound)) loop();
    }
    return { html: html, bind: bind, enter: function () { here = true; cycle(); if (film && (preview || !o.sound)) loop(); }, leave: function () { here = false; cycle(); if (el.v) halt(); ctx.lights(false); } };
  }

  /* ------------------------------------------------------------------ screening */
  B.screening = function (ctx, p) {
    var L = ctx.L, T = ctx.T, esc = ctx.esc, M = p.media.screen, slot = (M.slot || []).filter(function (f) { return (SN.slots || []).indexOf(f) >= 0; })[0], clip = M.clip || slot;
    var st = stage(ctx, { id: "sc-" + p.id, scenes: M.scenes, clip: clip, poster: M.poster || (slot && M.scenes[0].still), from: p.fold.at, seconds: M.seconds, sound: M.sound || !!slot, tag: T(slot ? M.clipTag : M.tag), get title() { return T(p.title); }, say: function (film, s) { return film ? "" : clip ? L("Still", "静帧") + L(": ", "：") + T(s.label) : ""; } });
    return { objs: function () {
      return [{ at: "stage", cls: "b-scr", row: 0, w: 700, html: st.html() }].concat(!M.notes ? [] : [
        { at: "note", cls: "b-how", row: 0, w: 410, html: '<dl class="how">' + M.notes.map(function (n) { return "<div><dt>" + esc(T(n.k)) + "</dt><dd>" + esc(T(n.v)) + "</dd></div>"; }).join("") + "</dl>" }
      ]);
    }, bind: st.bind, enter: st.enter, leave: st.leave };
  };

  /* ------------------------------------------------------------------ campus survey */
  B.survey = function (ctx, p) {
    var L = ctx.L, T = ctx.T, esc = ctx.esc, M = p.media, tab = "map", on = { cmab: true, gba: false, gedi: true, laser: true, spacing: false }, wipe = .5, cuts = [.34, .67], D = null, loading = null, here = false, at = null;
    var TABS = [["map", { en: "Satellite and laser", zh: "卫星与激光" }], ["light", { en: "Three lights", zh: "三种光照" }]];
    var LAYERS = [
      ["cmab", { en: "CMAB footprints", zh: "CMAB 建筑轮廓" }, function () { return D.cmab.length; }, { en: "Building outlines, CC BY 4.0", zh: "建筑轮廓，CC BY 4.0" }],
      ["gba", { en: "GBA footprints", zh: "GBA 建筑轮廓" }, function () { return D.gba.length; }, { en: "Building outlines, CC BY-NC 4.0", zh: "建筑轮廓，CC BY-NC 4.0" }],
      ["spacing", { en: "Wing spacing", zh: "楼栋间距" }, function () { return D.spacing.length; }, { en: "Estimated gaps between model buildings", zh: "模型楼栋之间的估算间距" }],
      ["laser", { en: "ICESat-2 track", zh: "ICESat-2 轨迹" }, function () { return D.laser.length; }, { en: "One pass, 31 December 2024", zh: "一次过境，2024-12-31" }],
      ["gedi", { en: "GEDI shots", zh: "GEDI 光斑" }, function () { return D.gedi.length; }, { en: "Laser heights from the space station", zh: "空间站上的激光测高" }]
    ];
    var WHY = { 1: { en: "kept for the terrain", zh: "用于地形" }, 2: { en: "left out, quality flag", zh: "未采用，质量标记" }, 3: { en: "left out, too close to a building", zh: "未采用，离建筑太近" }, 4: { en: "left out, needs review", zh: "未采用，待复核" } };
    var GRADE = { 1: { en: "low confidence", zh: "低可信" }, 2: { en: "medium confidence", zh: "中可信" }, 3: { en: "higher confidence", zh: "较高可信" } };
    var reel = stage(ctx, { id: "sv-film", scenes: M.flights.concat(M.stills.map(function (s) { return { still: s.src, label: s.label }; })), get title() { return T(p.title); }, say: function (film, s) { return film ? L("Recorded from the live WebGL2 scene", "实时 WebGL2 场景录屏") : T(s.label); } });

    function load() { return loading || (loading = new Promise(function (ok, no) { if (SN.survey) { ok(); return; } var s = document.createElement("script"); s.src = SN.resolve("data/survey.js?v=20270102v5"); s.onload = ok; s.onerror = no; document.head.appendChild(s); }).then(function () { D = SN.survey; })); }

    function mapHTML() {
      return '<div class="sv"><div class="sv__m" id="sv-m">' + pic("media/campus-terrain.webp", L("Terrain plate of the campus", "校园地形底图")) + '<div class="sv__a" id="sv-a">' + pic("media/campus-sentinel2.webp", L("Sentinel-2 image of the campus", "校园的 Sentinel-2 影像")) + '</div><svg id="sv-o" viewBox="0 0 4600 6100" aria-hidden="true"></svg><div class="wp" id="sv-w" aria-label="' + L("Wipe between satellite image and terrain", "在卫星影像与地形之间擦拭") + '"><i></i></div><span class="sv__l sv__l--a">Sentinel-2</span><span class="sv__l sv__l--b">' + L("Terrain", "地形") + "</span></div>" +
        '<div class="sv__p"><div class="lys" id="sv-k" role="group" aria-label="' + L("Layers", "图层") + '"></div><p class="sv__q" id="sv-q" aria-live="polite"></p>' +
        '<div class="tr"><p class="tr__h"><b>' + L("Ground height along the ICESat-2 track", "沿 ICESat-2 轨迹的地面高度") + '</b><span><i class="k k--line"></i>FABDEM</span><span><i class="k k--dot"></i>' + L("Laser, kept", "激光，采用") + '</span><span><i class="k k--ring"></i>' + L("Laser, left out", "激光，未采用") + '</span></p><div class="tr__p" id="sv-t"></div></div></div></div>' +
        '<p class="sv__c">' + L("Estimates from public data, not a ground survey. Contains modified Copernicus Sentinel data (2026). CMAB (Zhang, Zhao and Long 2025), GlobalBuildingAtlas (Zhu et al. 2025), FABDEM © University of Bristol, CC BY-NC-SA 4.0, NASA ICESat-2 ATL08 and GEDI L2A. Control points © OpenStreetMap contributors.", "数据为公开资料估算，并非实地测绘。含修改后的 Copernicus Sentinel 数据（2026）。CMAB（Zhang、Zhao、Long 2025）、GlobalBuildingAtlas（Zhu 等 2025）、FABDEM © University of Bristol（CC BY-NC-SA 4.0）、NASA ICESat-2 ATL08 与 GEDI L2A；控制点 © OpenStreetMap 贡献者。") + "</p>";
    }
    function lightHTML() {
      var W = M.light; return '<div class="lt3" id="sv-l">' + W.map(function (w, i) { return '<div class="lt3__i" data-li="' + i + '">' + pic(w.src, esc(T(w.label))) + "<span>" + esc(T(w.label)) + "</span></div>"; }).join("") + '<div class="wp" data-cut="0" aria-label="' + esc(T(W[0].label)) + " / " + esc(T(W[1].label)) + '"><i></i></div><div class="wp" data-cut="1" aria-label="' + esc(T(W[1].label)) + " / " + esc(T(W[2].label)) + '"><i></i></div></div>' +
        '<p class="sv__n">' + L("One camera, three states of light. Drag either line. The ambient shading comes from 85.28 million rays computed offline.", "同一个机位，三种光照，拖动任意一条线对比。环境光阴影来自离线算好的 8528 万条光线。") + "</p>";
    }
    function body() { return tab === "map" ? mapHTML() : lightHTML(); }
    function card() { return '<div class="bh"><div class="tabs" role="tablist" aria-label="' + L("Survey views", "校准视图") + '">' + TABS.map(function (t) { return '<button type="button" role="tab" id="sv-t-' + t[0] + '" aria-selected="' + (t[0] === tab) + '" tabindex="' + (t[0] === tab ? 0 : -1) + '" data-tab="' + t[0] + '">' + esc(T(t[1])) + "</button>"; }).join("") + '</div><span class="bh__s">' + (tab === "map" ? L("5 Sentinel-2 scenes, 100% public data", "5 景 Sentinel-2，全部公开数据") : L("Real-time renders", "实时渲染")) + '</span></div><div role="tabpanel" aria-labelledby="sv-t-' + tab + '">' + body() + "</div>"; }

    /* the map: outlines carry a dark casing so they read on either plate, and every layer has its own shape as well */
    function pts(a) { var s = ""; for (var i = 0; i < a.length; i += 2) s += a[i] + "," + a[i + 1] + " "; return s; }
    function overlay() {
      function group(k, inner) { return '<g class="ly ly--' + k + (on[k] ? "" : " is-off") + '" data-ly="' + k + '">' + inner + "</g>"; }
      function cased(tag, a) { return "<" + tag + ' class="cs" ' + a + "/><" + tag + ' class="ln" ' + a + "/>"; }
      return group("cmab", D.cmab.map(function (a) { return cased("polyline", 'points="' + pts(a) + '"'); }).join("")) + group("gba", D.gba.map(function (a) { return cased("polyline", 'points="' + pts(a) + '"'); }).join("")) +
        group("spacing", D.spacing.map(function (s) { var dx = s[9] - s[7], dy = s[10] - s[8], l = Math.hypot(dx, dy) || 1, nx = -dy / l * 34, ny = dx / l * 34; return cased("path", 'd="M' + [s[7], s[8]] + "L" + [s[9], s[10]] + "M" + [s[7] + nx, s[8] + ny] + "L" + [s[7] - nx, s[8] - ny] + "M" + [s[9] + nx, s[9 + 1] + ny] + "L" + [s[9] - nx, s[10] - ny] + '"'); }).join("")) +
        group("gedi", D.gedi.map(function (g) { return '<circle class="' + (g[3] ? "" : "is-out") + '" cx="' + g[0] + '" cy="' + g[1] + '" r="52"/>'; }).join("")) + group("laser", D.laser.map(function (r) { return '<circle class="' + (r[5] === 1 ? "" : "is-out") + '" cx="' + r[0] + '" cy="' + r[1] + '" r="32"/>'; }).join("")) + '<circle class="pin" r="96" cx="-400" cy="-400"/>';
    }
    function keys() {
      $("#sv-k").innerHTML = LAYERS.map(function (y) { return '<button type="button" data-layer="' + y[0] + '" aria-pressed="' + on[y[0]] + '"><i class="k k--' + y[0] + '"></i><span>' + esc(T(y[1])) + "<small>" + esc(T(y[3])) + "</small></span><b>" + y[2]() + "</b></button>"; }).join("");
      $$("[data-layer]").forEach(function (b) { b.addEventListener("click", function () { var k = b.dataset.layer; on[k] = !on[k]; b.setAttribute("aria-pressed", String(on[k])); $('[data-ly="' + k + '"]').classList.toggle("is-off", !on[k]); }); });
    }
    function ground(x, y) { var g = D.fabdem, u = (x / 10 - g.from[0]) / (g.to[0] - g.from[0]) * (g.nx - 1), v = (y / 10 - g.from[1]) / (g.to[1] - g.from[1]) * (g.ny - 1), i = clamp(Math.floor(u), 0, g.nx - 2), j = clamp(Math.floor(v), 0, g.ny - 2), a = clamp(u - i, 0, 1), b = clamp(v - j, 0, 1), q = function (m, n) { return g.cm[n * g.nx + m]; }; return ((q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b) / 100; }
    function near(list, x, y, r, f) { var best = null, d = r; list.forEach(function (s) { var q = f ? f(s) : s, e = Math.hypot(q[0] - x, q[1] - y); if (e < d) { d = e; best = s; } }); return best; }
    function up(m) { return (m < 0 ? "−" : "+") + Math.abs(m).toFixed(1) + " m"; }   // every height is above the model zero
    function row(k, v) { return "<span>" + k + "</span><b>" + v + "</b>"; }
    function probe(x, y) {
      var s = row(L("Terrain", "地形"), up(ground(x, y) - D.zero.fabdem)), c = near(D.centres, x, y, 260), l = on.laser && near(D.laser, x, y, 90), g = !l && on.gedi && near(D.gedi, x, y, 100), w = !l && !g && on.spacing && near(D.spacing, x, y, 130, function (q) { return [(q[7] + q[9]) / 2, (q[8] + q[10]) / 2]; });
      if (l) s += row("ICESat-2", up(l[3]) + L(", ", "，") + T(WHY[l[5]])); else if (g) s += row("GEDI", up(g[2] - D.zero.laser) + L(", ", "，") + (g[3] ? T(WHY[1]) : L("left out", "未采用"))); else if (w) s += row(T({ en: w[0], zh: w[1] }) + " – " + T({ en: w[2], zh: w[3] }), L("gap ", "间距 ") + w[5].toFixed(1) + " m" + L(", ", "，") + T(GRADE[w[6]])); else if (c) s += row(L("Building", "建筑"), T({ en: c[2], zh: c[3] }));
      return { html: s, laser: l };
    }
    function idle() { var k = D.laser.filter(function (r) { return r[5] === 1; }).length, g = D.gedi.filter(function (r) { return r[3]; }).length; return '<span class="sv__i">' + L("Point at the map, or touch it, to read it. Of these laser shots, " + k + " ICESat-2 and " + g + " GEDI points were good enough to shape the terrain. Heights count from the model’s zero.", "指向或轻触地图就能读数。这些激光点里，" + k + " 个 ICESat-2 点和 " + g + " 个 GEDI 点的质量足够好，用来校正地形。高度从模型零点起算。") + "</span>"; }

    /* the transect: one axis, both series in metres above the model's zero. The track has gaps, and the line keeps them */
    var TW = 660, TH = 112, PX = { l: 34, r: 8, t: 8, b: 20 };
    function plot() {
      TW = Math.max(280, $("#sv-t").clientWidth || 660); TH = TW < 640 ? 148 : 132;   // drawn at its real size, so type and dots keep theirs
      var R = D.laser, x0 = R[0][6], x1 = R[R.length - 1][6], y1 = 20, y0 = -2, X = function (n) { return PX.l + (n - x0) / (x1 - x0) * (TW - PX.l - PX.r); }, Y = function (m) { return PX.t + (y1 - m) / (y1 - y0) * (TH - PX.t - PX.b); }, d = "", s = "";
      [0, 10, 20].forEach(function (m) { s += '<line class="tr__g" x1="' + PX.l + '" x2="' + (TW - PX.r) + '" y1="' + Y(m).toFixed(1) + '" y2="' + Y(m).toFixed(1) + '"/><text x="' + (PX.l - 7) + '" y="' + (Y(m) + 3.6).toFixed(1) + '" text-anchor="end">' + m + (m === 20 ? " m" : "") + "</text>"; });
      [[x0, L("South", "南"), "start"], [x1, L("North", "北"), "end"]].forEach(function (e) { s += '<text x="' + X(e[0]).toFixed(1) + '" y="' + (TH - 4) + '" text-anchor="' + e[2] + '">' + e[1] + "</text>"; });
      R.forEach(function (r, i) { d += (i && r[6] - R[i - 1][6] < 45 ? "L" : "M") + X(r[6]).toFixed(1) + " " + Y(r[4]).toFixed(1); }); s += '<path class="tr__f" d="' + d + '"/>';
      s += R.map(function (r) { return '<circle class="tr__d' + (r[5] === 1 ? "" : " is-out") + '" cx="' + X(r[6]).toFixed(1) + '" cy="' + Y(r[3]).toFixed(1) + '" r="4"/>'; }).join("") + '<line class="tr__x" y1="' + PX.t + '" y2="' + (TH - PX.b) + '" x1="-9" x2="-9"/>';
      var box = $("#sv-t"); box.innerHTML = '<svg viewBox="0 0 ' + TW + " " + TH + '" role="img" tabindex="0" aria-label="' + esc(L("Laser heights and FABDEM heights at " + R.length + " points from south to north. Use the arrow keys to read each point.", "从南到北 " + R.length + " 个点的激光高度与 FABDEM 高度，用方向键逐点查看。")) + '">' + s + '</svg><p class="tip" hidden></p>';
      var svg = $("svg", box); svg.addEventListener("pointermove", function (e) { var b = svg.getBoundingClientRect(), q = (e.clientX - b.left) / b.width * TW, best = 0; R.forEach(function (r, i) { if (Math.abs(X(r[6]) - q) < Math.abs(X(R[best][6]) - q)) best = i; }); mark(best); }); svg.addEventListener("pointerleave", function () { mark(-1); });
      svg.addEventListener("keydown", function (e) { var k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return; e.preventDefault(); e.stopPropagation(); mark(clamp((at == null ? -1 : at) + k, 0, R.length - 1)); }); svg.addEventListener("blur", function () { mark(-1); });
      plot.X = X;
    }
    function mark(i) {
      var R = D.laser, r = R[i], tip = $("#sv-t .tip"), line = $("#sv-t .tr__x"), pin = $("#sv-o .pin"); at = r ? i : null; tip.hidden = !r; $$("#sv-t .tr__d").forEach(function (c, k) { c.setAttribute("r", k === i ? 6 : 4); });
      if (!r) { line.setAttribute("x1", -9); line.setAttribute("x2", -9); pin.setAttribute("cx", -400); return; }
      var x = plot.X(r[6]); line.setAttribute("x1", x); line.setAttribute("x2", x); pin.setAttribute("cx", r[0]); pin.setAttribute("cy", r[1]);
      tip.innerHTML = "<b>" + L("Laser ", "激光 ") + up(r[3]) + "</b><b>FABDEM " + up(r[4]) + "</b><span>" + T(WHY[r[5]]) + "</span>"; tip.style.left = clamp(x / TW * 100, 16, 84) + "%";
    }

    function bindMap() {
      var m = $("#sv-m"), w = $("#sv-w"); function cut(v) { wipe = clamp(v, 0, 1); m.style.setProperty("--w", (wipe * 100).toFixed(2) + "%"); } cut(wipe);
      slider(w, { min: 0, max: 100, step: 2, big: 10, get: function () { return wipe * 100; }, text: function (v) { return Math.round(v) + "% Sentinel-2"; }, set: function (v) { cut(v / 100); }, move: function (e) { var b = m.getBoundingClientRect(); cut((e.clientX - b.left) / b.width); } });
      load().then(function () {
        if (tab !== "map" || !$("#sv-o")) return; $("#sv-o").innerHTML = overlay(); keys(); plot(); $("#sv-q").innerHTML = idle();
        m.addEventListener("pointermove", function (e) { var b = m.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 4600, y = (e.clientY - b.top) / b.height * 6100, q = probe(x, y); $("#sv-q").innerHTML = q.html; if (q.laser) mark(D.laser.indexOf(q.laser)); else if (at != null) mark(-1); });
        m.addEventListener("pointerleave", function () { $("#sv-q").innerHTML = idle(); if (at != null) mark(-1); });
      }, function () { loading = null; var q = $("#sv-q"); if (q) q.textContent = L("The survey layers didn’t load. The two plates still compare.", "校准图层没有加载成功，两张底图仍可对比。"); });
    }
    function bindLight() {
      var box = $("#sv-l"), set = function () { box.style.setProperty("--a", (cuts[0] * 100).toFixed(2) + "%"); box.style.setProperty("--b", (cuts[1] * 100).toFixed(2) + "%"); }; set();
      $$("[data-cut]", box).forEach(function (h) { var i = +h.dataset.cut, put = function (v) { cuts[i] = i ? clamp(v, cuts[0] + .04, .98) : clamp(v, .02, cuts[1] - .04); set(); }; slider(h, { min: 2, max: 98, step: 2, big: 10, get: function () { return cuts[i] * 100; }, text: function (v) { return Math.round(v) + "%"; }, set: function (v) { put(v / 100); }, move: function (e) { var b = box.getBoundingClientRect(); put((e.clientX - b.left) / b.width); } }); });
    }
    function bind() { reel.bind(); tabs(); }
    function tabs() {
      $$(".b-sv [data-tab]").forEach(function (b) {
        b.addEventListener("click", function () { if (b.dataset.tab === tab) return; tab = b.dataset.tab; $(".b-sv").innerHTML = card(); tabs(); $('.b-sv [data-tab="' + tab + '"]').focus({ preventScroll: true }); });
        b.addEventListener("keydown", function (e) { var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); var i = TABS.findIndex(function (t) { return t[0] === tab; }); $('.b-sv [data-tab="' + TABS[(i + d + TABS.length) % TABS.length][0] + '"]').click(); });
      });
      if (tab === "map") { if (here || D) bindMap(); } else bindLight();
    }
    return { title: function () { return L("Check the model against the data", "拿数据核对这座模型"); },
      objs: function () { return [{ at: "stage", cls: "b-scr", row: 0, w: 700, html: reel.html() }, { at: "bench", cls: "b-sv", row: 0, w: 700, html: card() }]; },
      bind: bind, fit: function () { if (D && tab === "map" && $("#sv-t")) plot(); },
      enter: function () { var first = !here && !D; here = true; if (tab === "map" && first) bindMap(); reel.enter(); }, leave: function () { here = false; reel.leave(); } };
  };

  /* ------------------------------------------------------------------ passes: from graphite to oil on one slider */
  B.passes = function (ctx, p) {
    var L = ctx.L, T = ctx.T, esc = ctx.esc, M = p.media.passes, cur = 0, q = .5, v = null, want = -1, raf = 0, shown = false;
    function objs() {
      return [
        { at: "stage", cls: "b-ps", row: 0, w: 700, html: '<div class="ps" id="ps"><video muted playsinline preload="none" poster="' + SN.resolve(M.poster) + '" aria-label="' + esc(T(p.title)) + '"></video>' + M.scenes.map(function (s) { return pic(s.still); }).join("") + "</div>" +
          '<div class="ps__f"><p class="ps__l">' + L("Graphite", "铅笔") + '</p><div class="ps__s" id="ps-s" aria-label="' + L("How far the painting has got", "上色进度") + '"><i></i></div><p class="ps__l">' + L("Oil", "油彩") + '</p></div><div class="sc__s" style="--n:3">' + M.scenes.map(function (s, i) { return '<button type="button" data-ps="' + i + '">' + pic(s.still) + "<span>" + esc(T(s.label)) + "</span></button>"; }).join("") + "</div>" },
        { at: "bench", cls: "b-easel", row: 0, w: 700, html: SN.easel.html(ctx) },
        { at: "after", cls: "b-pl", row: 0, w: 700, html: '<h2 class="bh__t">' + L("How a frame gets painted", "一帧画面是怎么画出来的") + '</h2><ol class="pa">' + M.steps.map(function (s) { return "<li><h3>" + esc(T(s.name)) + "</h3><p>" + esc(T(s.does)) + "</p></li>"; }).join("") + '</ol>' }
      ];
    }
    function time() { var s = M.scenes[cur]; return s.from + .03 + q * (s.to - s.from - .1); }
    function need() { if (!v.getAttribute("src")) { v.preload = "auto"; v.src = SN.resolve(M.clip); } }
    function go() { if (want < 0 || v.seeking || !v.readyState) return; var t = want; want = -1; v.currentTime = t; }
    function paint() { if (!$("#ps-s")) return; $("#ps-s").style.setProperty("--p", (q * 100).toFixed(2) + "%"); $$("[data-ps]").forEach(function (b, i) { b.setAttribute("aria-pressed", String(i === cur)); }); $$("#ps img").forEach(function (m, i) { m.classList.toggle("is-on", i === cur && !v.readyState); }); }
    function put(x) { q = clamp(x, 0, 1); need(); want = time(); go(); paint(); }
    // one sweep from bare graphite, the first time the page is opened
    function sweep() { cancelAnimationFrame(raf); if (ctx.REDUCED) { put(1); return; } var t0 = 0; (function step(now) { if (!v.isConnected) return; if (v.readyState > 1) { t0 = t0 || now; var k = clamp((now - t0) / 2600, 0, 1); put(.02 + .7 * k * k * (3 - 2 * k)); if (k >= 1) return; } raf = requestAnimationFrame(step); })(performance.now()); }
    return { objs: objs, covers: ["4"], bind: function () {
      var box = $("#ps"); v = $("video", box); cancelAnimationFrame(raf); v.addEventListener("loadeddata", function () { go(); paint(); }); v.addEventListener("seeked", go);
      var bar = $("#ps-s"), hand = function (e, f) { cancelAnimationFrame(raf); var b = (f || bar).getBoundingClientRect(); put((e.clientX - b.left) / b.width); };
      slider(bar, { min: 0, max: 100, step: 2, big: 10, get: function () { return q * 100; }, text: function (x) { return Math.round(x) + "%"; }, set: function (x) { cancelAnimationFrame(raf); put(x / 100); }, down: function (e) { hand(e); }, move: function (e) { hand(e); } });
      box.addEventListener("pointermove", function (e) { if (e.pointerType === "touch") return; hand(e, box); sync(); }); box.addEventListener("click", function (e) { hand(e, box); sync(); }); function sync() { bar.setAttribute("aria-valuenow", Math.round(q * 100)); }
      $$("[data-ps]").forEach(function (b) { b.addEventListener("click", function () { cur = +b.dataset.ps; need(); sweep(); }); }); paint(); if (shown) put(q); SN.easel.bind();
    }, title: function () { return L("Now paint one yourself", "现在，你来画一幅"); }, fit: SN.easel.fit, enter: function () { SN.easel.enter(); if (shown) return; shown = true; need(); sweep(); }, leave: function () { cancelAnimationFrame(raf); SN.easel.leave(); } };
  };
})();
