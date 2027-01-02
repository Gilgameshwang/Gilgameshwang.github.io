/* Live covers: every project's picture, awake while someone is on it.
 *
 *   SN.live.html(project, lang)   markup for one cover
 *   SN.live.mount(root, lang)     brings every cover inside root to life. Call it again after a re-render
 *   SN.live.hold(cover, on)       wakes or rests one cover from outside (the folded screen on phones does this)
 *
 * What a cover does depends on what the work has to show:
 *   site    the client platform. A browser window you scroll by gliding up and down or with the wheel, with the Mini
 *           Program and the console one glance away
 *   film    plays muted at once. The strip along the bottom edge scrubs, and names the scene under the hand
 *   twin    aerial footage, one camera in three states of light, and satellite against terrain, both as wipes
 *   paint   a painter from covers.js that follows the hand
 *
 * Nothing runs at rest: one shared frame loop, alive only while a cover is awake or settling, and films are paused and
 * taken off screen. On touch screens the cover nearest the middle of the screen is the one awake. With reduced motion
 * nothing plays or drifts by itself, but everything still answers the hand. */
(function () {
  "use strict";
  var SN = window.SN, C = SN.covers, HOVER = window.matchMedia("(hover: hover) and (pointer: fine)").matches, REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)");
  var awake = [], all = [], raf = 0, last = 0, lang = "en", thrifty = !!(navigator.connection && navigator.connection.saveData), frames = 0;
  var $ = function (s, r) { return r.querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call(r.querySelectorAll(s)); };
  function L(en, zh) { return lang === "zh" ? zh : en; }
  function T(v) { return SN.t(v, lang); }
  function esc(v) { return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function clock(s) { s = Math.max(0, Math.floor(s)); return (s < 600 ? "0" : "") + Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + s % 60; }
  function img(src, cls) { return '<img class="' + cls + '" src="' + SN.resolve(src) + '" alt="" loading="lazy" decoding="async" draggable="false">'; }

  /* ---------------------------------------------------------------- what a work has to show */
  function slot(p) { var s = p.media && p.media.screen; return s && !s.clip && (s.slot || []).filter(function (f) { return (SN.slots || []).indexOf(f) >= 0; })[0]; }
  function kind(p) { var m = p.media || {}; return m.surfaces ? "site" : m.flights ? "twin" : m.screen && (m.screen.clip || slot(p)) ? "film" : C.has(p.id) ? "paint" : "pic"; }
  function tag(p) { var s = p.media && p.media.screen; return s ? T(slot(p) && s.clipTag || s.tag) : ""; }
  function reel(p) {
    var m = p.media, s = m.screen; if (m.flights) return m.flights.map(function (f) { return { src: f.clip, still: f.poster, seconds: f.seconds, marks: [{ t: 0, label: f.label }] }; });
    return [{ src: s.clip || slot(p), still: p.cover, seconds: s.seconds || 0, marks: s.scenes.filter(function (x) { return x.t != null; }) }];
  }

  /* ---------------------------------------------------------------- markup */
  function strip(R) {
    var sum = R.reduce(function (n, r) { return n + r.seconds; }, 0) || 1, at = 0;
    return '<div class="lv__tl"><p class="lv__cap"><b></b><span></span></p><div class="lv__bar0"><i class="lv__on"></i>' + R.map(function (r) { var h = r.marks.map(function (m) { var u = (at + m.t) / sum; return u > .004 ? '<i class="lv__tick" style="left:' + (u * 100).toFixed(2) + '%"></i>' : ""; }).join(""); at += r.seconds; return h; }).join("") + "</div></div>";
  }
  function films(R) { return R.map(function (r, i) { return '<video class="lv__v" data-v="' + i + '" muted playsinline preload="none" disablepictureinpicture src="' + SN.resolve(r.src) + '" tabindex="-1" aria-hidden="true"></video>'; }).join(""); }
  function tabs(list) { return '<div class="lv__tabs" role="group">' + list.map(function (t, i) { return '<button type="button" data-s="' + t[0] + '" aria-pressed="' + (i === 0) + '">' + esc(t[1]) + "</button>"; }).join("") + "</div>"; }
  function html(p, l) {
    lang = l || SN.getLang(); var k = kind(p), m = p.media || {}, t = tag(p), go = '<a class="lv__go" href="#work/' + p.id + '" tabindex="-1" aria-hidden="true"></a>', badge = t ? '<span class="lv__k">' + esc(t) + "</span>" : "", h = "";
    if (k === "site") {
      var host = (p.links || []).map(function (x) { return x.href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*/, ""); })[0] || "";
      h = '<div class="lv__top"><span class="lv__url">' + esc(host) + "</span>" + tabs([["site", L("Website", "官网")], ["app", L("Mini Program", "小程序")], ["desk", L("Console", "听评后台")]]) + '</div><div class="lv__view"><div class="lv__site">' + img("media/platform-website-tall.webp", "lv__tall") + '</div><i class="lv__rail"><i class="lv__thumb"></i></i>' + go +
        '<div class="lv__desk">' + img(m.surfaces.desk.still, "") + '</div><div class="lv__app" data-peek="app">' + img(m.surfaces.app.poster, "") + '<video class="lv__v" muted loop playsinline preload="none" disablepictureinpicture src="' + SN.resolve(m.surfaces.app.clip) + '" tabindex="-1" aria-hidden="true"></video></div></div>';
    } else if (k === "twin") {
      var R = reel(p), li = m.light; h = '<div class="lv__l lv__l--film">' + img(R[0].still, "lv__i") + films(R) + "</div>" +
        '<div class="lv__l lv__l--light">' + [li[2], li[1], li[0]].map(function (x, i) { return '<div class="lv__w" data-w="' + i + '"><div>' + img(x.src, "lv__i") + "</div></div>"; }).join("") + '<i class="lv__edge"></i><i class="lv__edge"></i></div>' +
        '<div class="lv__l lv__l--map"><div class="lv__plate"><div class="lv__w"><div>' + img("media/campus-terrain.webp", "") + '</div></div><div class="lv__w"><div>' + img("media/campus-sentinel2.webp", "") + '</div></div><i class="lv__edge"></i></div><p class="lv__cr">' + L("Contains modified Copernicus Sentinel data (2026). FABDEM © University of Bristol, CC BY-NC-SA 4.0.", "含修改后的 Copernicus Sentinel 数据（2026）。FABDEM © University of Bristol，CC BY-NC-SA 4.0。") + "</p></div>" + go + tabs([["film", L("Flight", "航拍")], ["light", L("Day to night", "昼夜")], ["map", L("Satellite to terrain", "卫星与地形")]]) + strip(R);
    } else if (k === "film") h = img(p.cover, "lv__i") + films(reel(p)) + go + badge + strip(reel(p));
    else if (k === "paint") h = '<canvas class="lv__c" aria-hidden="true"></canvas>' + go + badge;
    else h = img(p.cover, "lv__i") + go;
    return '<div class="lv lv--' + k + '" data-lv="' + p.id + '">' + h + "</div>";
  }

  /* ---------------------------------------------------------------- one loop for whatever is awake */
  function run() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function loop(now) {
    raf = 0; var dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now; frames++;
    awake = awake.filter(function (c) { return c.el.isConnected && c.step(dt); }); if (awake.length) raf = requestAnimationFrame(loop);
  }

  /* ---------------------------------------------------------------- a cover */
  function make(el) {
    if (el._lv) return el._lv; var p = SN.project(el.dataset.lv), k = el.className.replace(/.*lv--(\w+).*/, "$1");
    var c = el._lv = { el: el, p: p, on: false, hand: false, auto: false, x: .5, y: .5, tx: .5, ty: .5, vx: 0, h: 0, t: 0, idle: 9, au: 0, box: null, pr: null };
    var part = (k === "site" ? site : k === "twin" ? twin : k === "film" ? film : k === "paint" ? paint : function () { return {}; })(c, el, p);
    c.wake = function (auto) {
      c.auto = !!auto; if (c.on) return; c.on = true; el.classList.add("is-on"); c.t = 0; c.idle = auto ? 9 : 0; c.box = el.getBoundingClientRect(); if (part.wake) part.wake();
      if (awake.indexOf(c) < 0) awake.push(c); run();
    };
    c.rest = function () { if (!c.on) return; c.on = false; c.hand = false; el.classList.remove("is-on"); if (part.rest) part.rest(); run(); };
    c.step = function (dt) {
      c.t += dt; c.idle += dt; if (part.every) c.every = true;
      var alive = c.on && !REDUCED.matches && part.drift, drift = alive && !c.hand, px = c.x; c.au += ((drift ? 1 : 0) - c.au) * (1 - Math.exp(-dt * 2));
      var gx = c.tx, gy = c.ty; if (c.au > .001) { gx += (.5 + .37 * Math.sin(c.t * .9 + .9) - gx) * c.au; gy += (.5 + .3 * Math.sin(c.t * .93) - gy) * c.au; }
      // under a hand that holds still the picture keeps breathing around the point it is held at
      if (alive && c.hand) { var q = .03 + .05 * clamp(c.idle - .4, 0, 1); gx = clamp(gx + q * Math.sin(c.t * 1.9), 0, 1); gy = clamp(gy + q * 1.2 * Math.sin(c.t * 1.37 + 1), 0, 1); }
      if (!c.on) { gx = .5; gy = .5; }
      var e = 1 - Math.exp(-dt * (c.on ? 13 : 7)); c.x += (gx - c.x) * e; c.y += (gy - c.y) * e; c.vx += ((c.x - px) / dt - c.vx) * (1 - Math.exp(-dt * 16));
      c.h += ((c.on ? 1 : 0) - c.h) * (1 - Math.exp(-dt * (c.on ? 7 : 6))); if (c.on && c.h > .996) c.h = 1; if (!c.on && c.h < .004) c.h = 0;
      var more = part.step ? part.step(dt) : false; return c.on ? more !== "idle" : c.h > 0 || more === true;
    };
    c.move = function (e, enter) {
      if (enter || !c.box) c.box = el.getBoundingClientRect(); var b = c.box; c.px = e.clientX; c.py = e.clientY; c.tx = clamp((e.clientX - b.left) / b.width, 0, 1); c.ty = clamp((e.clientY - b.top) / b.height, 0, 1); c.idle = 0; if (part.move) part.move(e); if (awake.indexOf(c) < 0) awake.push(c); run();
    };
    c.part = part; c.still = function () { if (part.still) part.still(); }; bind(c); return c;
  }
  function bind(c) {
    var el = c.el, host = el.closest("[data-live-host]") || el;
    if (HOVER) {
      host.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") c.wake(!el.contains(e.target)); });
      host.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch" && !host.querySelector(":focus-visible")) c.rest(); });
      el.addEventListener("pointerenter", function (e) { if (e.pointerType === "touch") return; c.wake(false); c.auto = false; c.hand = true; if (c.part.enter) c.part.enter(e); c.move(e, true); });
      el.addEventListener("pointerleave", function (e) { if (e.pointerType === "touch") return; c.hand = false; c.auto = true; if (c.part.leave) c.part.leave(); });
    }
    el.addEventListener("pointermove", function (e) { if (e.pointerType === "touch" && !c.on) c.wake(true); c.move(e, e.pointerType === "touch"); });
    host.addEventListener("focusin", function (e) { if (e.target.matches(":focus-visible")) c.wake(!el.contains(e.target)); });
    host.addEventListener("focusout", function (e) { if (!host.contains(e.relatedTarget) && !host.matches(":hover")) c.rest(); });
  }
  window.addEventListener("scroll", function () { all.forEach(function (c) { c.box = null; c.hot = 0; }); }, { passive: true, capture: true });
  window.addEventListener("resize", function () { all.forEach(function (c) { c.box = null; }); });
  document.addEventListener("visibilitychange", function () { if (document.hidden) awake.slice().forEach(function (c) { c.rest(); }); });

  /* ---------------------------------------------------------------- painters */
  function paint(c, el, p) {
    var cv = $("canvas", el), m = {}, direct = !!C.pics[p.id], seen = false;
    function put(dt) { C.draw(cv, p.id, { h: c.h, x: c.x, y: c.y, vx: c.vx, t: REDUCED.matches ? 0 : c.t, dt: dt, on: c.on, m: m }); }
    new ResizeObserver(function () { if (!cv.clientWidth) return; seen = true; put(0); }).observe(cv);
    C.load(p.id).then(function () { if (seen) put(0); }); document.fonts.ready.then(function () { if (seen) put(0); });
    return { drift: true, still: function () { put(0); }, step: function (dt) { if (REDUCED.matches && !direct) return false; if (!c.on && c.h === 0) { m = {}; c.x = c.y = .5; put(0); return false; } put(dt); return true; } };
  }

  /* ---------------------------------------------------------------- films */
  function player(c, el, R) {
    var V = $$(".lv__l--film video, :scope > video", el), cur = 0, want = -1, scrub = false, sum = R.reduce(function (n, r) { return n + r.seconds; }, 0) || 1, bar = $(".lv__bar0", el), on = $(".lv__on", el), cap = $(".lv__cap b", el), tc = $(".lv__cap span", el), said = "", told = "", going = false;
    function before(i) { var n = 0; for (var k = 0; k < i; k++) n += R[k].seconds; return n; }
    function show(i) { cur = i; V.forEach(function (v, k) { if (k !== i && !v.paused) v.pause(); v.classList.toggle("is-up", k === i && v.readyState > 1 && going); }); }
    function play() { if (REDUCED.matches || scrub) return; var v = V[cur], q = v.play(); if (q && q.catch) q.catch(function () {}); }
    V.forEach(function (v, i) {
      v.addEventListener("loadeddata", function () { if (going && i === cur) v.classList.add("is-up"); });
      v.addEventListener("seeked", function () { if (going && i === cur) v.classList.add("is-up"); if (want >= 0) { var w = want; want = -1; if (Math.abs(v.currentTime - w) > .02) v.currentTime = w; } });
      v.addEventListener("ended", function () { if (!going) return; var n = (i + 1) % V.length; V[n].currentTime = 0; show(n); play(); });
    });
    function seek(u) { var t = clamp(u, 0, .9995) * sum, i = 0; while (i < R.length - 1 && t >= R[i].seconds) { t -= R[i].seconds; i++; } if (i !== cur) { show(i); want = -1; } var v = V[i]; if (v.preload !== "auto") v.preload = "auto"; if (v.seeking || v.readyState < 1) want = t; else if (Math.abs(v.currentTime - t) > .03) v.currentTime = t; if (v.readyState < 1) v.addEventListener("loadedmetadata", function () { if (want >= 0) { v.currentTime = want; want = -1; } }, { once: true }); }
    function tell() {
      var v = V[cur], t = v.currentTime, u = (before(cur) + t) / sum, m = R[cur].marks.filter(function (x) { return x.t <= t + .05; }).pop() || R[cur].marks[0], a = m ? T(m.label) : "", b = clock(before(cur) + t) + " / " + clock(sum); on.style.transform = "scaleX(" + clamp(u, 0, 1).toFixed(4) + ")"; if (a !== said) cap.textContent = said = a; if (b !== told) tc.textContent = told = b;
    }
    return {
      ready: function () { if (thrifty) return; V.forEach(function (v, i) { if (v.preload === "none") v.preload = i ? "metadata" : HOVER ? "auto" : "metadata"; }); },
      go: function () { going = true; show(cur); if (REDUCED.matches) tell(); play(); }, stop: function () { going = false; scrub = false; el.classList.remove("is-scrub"); V.forEach(function (v) { v.pause(); v.classList.remove("is-up"); }); },
      // true while the hand is on the strip along the bottom edge
      point: function (e) { var b = bar.getBoundingClientRect(), z = b.top - Math.max(20, c.el.clientHeight * .09), now = e.clientY > z; if (now !== scrub) { scrub = now; el.classList.toggle("is-scrub", now); if (now) V[cur].pause(); else play(); } if (now) seek((e.clientX - b.left) / b.width); },
      off: function () { if (scrub) { scrub = false; el.classList.remove("is-scrub"); play(); } }, tell: tell, get playing() { return going && !V[cur].paused; }, video: V
    };
  }
  function film(c, el, p) { var f = player(c, el, reel(p)); return { film: f, near: f.ready, wake: function () { f.ready(); f.go(); }, rest: f.stop, move: f.point, leave: f.off, step: function () { f.tell(); return c.on; } }; }

  /* ---------------------------------------------------------------- the client platform */
  function site(c, el) {
    var view = $(".lv__view", el), tall = $(".lv__tall", el), thumb = $(".lv__thumb", el), rail = $(".lv__rail", el), desk = $(".lv__desk img", el), app = $(".lv__app", el), v = $("video", app), at = "site", y = 0, vy = 0, to = 0, max = 0, vh = 1, ly = null, over = 0, back = 0, timer = 0, dx = .5, dy = .5, once = false;
    function size() { vh = view.clientHeight || 1; max = Math.max(0, tall.clientHeight - vh); thumb.style.height = Math.max(8, vh / (max + vh) * 100) + "%"; }
    function show(s) { if (s === at) return; at = s; el.dataset.at = s; $$("[data-s]", el).forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.s === s)); }); if (s === "app") { v.preload = "auto"; if (!REDUCED.matches) { var q = v.play(); if (q && q.catch) q.catch(function () {}); } } else v.pause(); run(); }
    v.addEventListener("loadeddata", function () { v.classList.add("is-up"); });
    $$("[data-s]", el).forEach(function (b) {
      b.addEventListener("pointerenter", function (e) { if (e.pointerType === "touch") return; clearTimeout(timer); timer = setTimeout(function () { show(b.dataset.s); }, 60); }); b.addEventListener("pointerleave", function () { clearTimeout(timer); });
      b.addEventListener("click", function () { show(b.dataset.s); }); b.addEventListener("focus", function () { if (b.matches(":focus-visible")) show(b.dataset.s); });
    });
    // The phone leans into the corner of the window. Touch it and it comes up; go back to the page and it goes down.
    var lent = false; app.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch" && at === "site") { lent = true; show("app"); } }); app.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch" && lent) { lent = false; if (at === "app") show("site"); } });
    app.addEventListener("click", function () { if (at !== "app") show("app"); else location.hash = "#work/" + c.p.id; });
    view.addEventListener("wheel", function (e) {
      // The wheel belongs to this window only after the hand has moved inside it. A page scrolled past never gets caught.
      if (!HOVER || at !== "site" || !c.hot || e.ctrlKey) return; var d = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? vh : 1); if (!d) return; size();
      if ((d > 0 && to >= max - 1) || (d < 0 && to <= 1)) { if (++over > 2) return; } else over = 0; e.preventDefault(); e.stopPropagation(); to = clamp(to + d * 1.9, 0, max); c.hot = 2; run();
    }, { passive: false });
    new ResizeObserver(function () { size(); if (!c.on) tall.style.transform = ""; }).observe(view); tall.addEventListener("load", size);
    return {
      wake: function () { size(); clearTimeout(back); ly = null; if (c.auto && !REDUCED.matches && HOVER) to = Math.min(max, Math.max(to, vh * .9)); },
      enter: function () { ly = null; size(); clearTimeout(back); if (!once) { once = true; to = Math.min(max, Math.max(to, vh * .5)); } },
      // Gliding down by what is left of the window covers what is left of the page, so both ends are always reachable and
      // the page never jumps, wherever the hand came in.
      move: function (e) {
        if (e.pointerType === "touch") return; var b = view.getBoundingClientRect(), p = clamp(e.clientY - b.top, 0, b.height); if (ly == null) { ly = p; c.lx = e.clientX; return; } var d = p - ly; if (Math.abs(d) + Math.abs(e.clientX - c.lx) > 3) c.hot = 1; c.lx = e.clientX; ly = p;
        if (at !== "site" || !d) return; var room = Math.max(10, d > 0 ? b.height * .94 - p : p - b.height * .06), left = d > 0 ? max - to : to; to = clamp(to + Math.sign(d) * Math.min(left, Math.abs(d) * Math.min(60, left / room)), 0, max); over = 0;
      },
      leave: function () { ly = null; c.hot = 0; },
      rest: function () { clearTimeout(back); clearTimeout(timer); show("site"); lent = false; back = setTimeout(function () { to = 0; if (awake.indexOf(c) < 0) awake.push(c); run(); }, 900); },
      step: function (dt) {
        if (!HOVER && c.on) { var b = view.getBoundingClientRect(), u = clamp((window.innerHeight * .82 - b.top) / (window.innerHeight * .78), 0, 1); to = u * Math.min(max, vh * 9); }
        var w = c.on ? 9.5 : 7.5, n = Math.ceil(dt / .008), i; for (i = 0; i < n; i++) { vy += (w * w * (to - y) - 2 * w * vy) * dt / n; y += vy * dt / n; }
        if (Math.abs(to - y) < .4 && Math.abs(vy) < 4) { y = to; vy = 0; } tall.style.transform = y ? "translate3d(0," + (-y).toFixed(2) + "px,0)" : ""; thumb.style.transform = "translate3d(0," + (max ? y / max * (rail.clientHeight - thumb.offsetHeight) : 0).toFixed(1) + "px,0)";
        if (at === "desk" || Math.abs(dx - .5) + Math.abs(dy - .5) > .002) { var a = at === "desk" && c.hand; dx += ((a ? c.tx : .5) - dx) * (1 - Math.exp(-dt * 9)); dy += ((a ? c.ty : .5) - dy) * (1 - Math.exp(-dt * 9)); desk.style.transform = "scale(1.34) translate3d(" + ((.5 - dx) * 24).toFixed(2) + "%," + ((.5 - dy) * 24).toFixed(2) + "%,0)"; }
        return vy !== 0 || y !== to;
      }, set: function (s) { show(s); }, get y() { return y; }, get max() { return max; }
    };
  }

  /* ---------------------------------------------------------------- the campus: footage, light, ground */
  function twin(c, el, p) {
    var f = player(c, el, reel(p)), at = "film", timer = 0, L3 = $$(".lv__l--light > .lv__w", el), E3 = $$(".lv__l--light > .lv__edge", el), M = $$(".lv__plate > .lv__w", el), ME = $(".lv__plate > .lv__edge", el), plate = $(".lv__plate", el), swing = 0;
    function show(s) { if (s === at) return; at = s; el.dataset.at = s; swing = 0; $$("[data-s]", el).forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.s === s)); }); if (s === "film") f.go(); else f.stop(); run(); }
    $$("[data-s]", el).forEach(function (b) {
      b.addEventListener("pointerenter", function (e) { if (e.pointerType === "touch") return; clearTimeout(timer); timer = setTimeout(function () { show(b.dataset.s); }, 60); }); b.addEventListener("pointerleave", function () { clearTimeout(timer); });
      b.addEventListener("click", function () { c.wake(true); show(b.dataset.s); }); b.addEventListener("focus", function () { if (b.matches(":focus-visible")) show(b.dataset.s); });
    });
    // A wipe is two opposite translations, so a moving edge never repaints a picture.
    function cut(w, u) { u = clamp(u, 0, 1) * 100; w.style.transform = "translate3d(" + (u - 100).toFixed(3) + "%,0,0)"; w.firstChild.style.transform = "translate3d(" + (100 - u).toFixed(3) + "%,0,0)"; }
    function lay() {
      var w = el.clientWidth; if (at === "light") { var a = c.x + .17, b = c.x - .17; if (c.x > .8) a += (c.x - .8) * 2; if (c.x < .2) b -= (.2 - c.x) * 2; cut(L3[1], a); cut(L3[2], b); E3[0].style.transform = "translate3d(" + (a * w).toFixed(1) + "px,0,0)"; E3[1].style.transform = "translate3d(" + (b * w).toFixed(1) + "px,0,0)"; }
      if (at === "map") { var u = clamp((c.x - .18) / .64, 0, 1), pw = plate.offsetWidth; cut(M[1], u); ME.style.transform = "translate3d(" + (u * pw).toFixed(1) + "px,0,0)"; plate.style.transform = "translate(-50%,-50%) perspective(1100px) rotateX(" + (50 - (c.y - .5) * 16).toFixed(2) + "deg) rotateZ(" + (-24 + (c.x - .5) * 14).toFixed(2) + "deg) scale(.95)"; }
    }
    return { film: f, near: f.ready, get drift() { return at !== "film"; }, wake: function () { f.ready(); if (at === "film") f.go(); }, rest: function () { clearTimeout(timer); f.stop(); show("film"); f.stop(); }, leave: f.off, set: show,
      move: function (e) { if (at === "film") f.point(e); }, step: function () { if (at === "film") { f.tell(); return c.on; } lay(); return c.on; } };
  }

  /* ---------------------------------------------------------------- touch: the cover in the middle is the one awake */
  var near = null;
  function middle() {
    var best = null, d = 1e9, mid = window.innerHeight * .46; all.forEach(function (c) { if (!c.el.isConnected || c.el.closest("[data-live-manual]")) return; var b = c.el.getBoundingClientRect(); if (!b.height || b.bottom < 60 || b.top > window.innerHeight - 40) return; var q = Math.abs((b.top + b.bottom) / 2 - mid); if (q < d) { d = q; best = c; } });
    if (d > window.innerHeight * .36) best = null; if (best === near) return; if (near) near.rest(); near = best; if (best) best.wake(true);
  }
  var pend = 0; if (!HOVER) window.addEventListener("scroll", function () { if (!pend) pend = requestAnimationFrame(function () { pend = 0; middle(); }); }, { passive: true, capture: true });
  // Films fetch their first seconds when they come near the window, so the first hover has something to play.
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (l) { l.forEach(function (x) { if (x.isIntersecting) { var c = x.target._lv; if (c && c.part.near) c.part.near(); io.unobserve(x.target); } }); }, { rootMargin: "240px" }) : null;

  function mount(root, l) {
    lang = l || SN.getLang(); all = all.filter(function (c) { return c.el.isConnected; });
    $$("[data-lv]", root).forEach(function (el) { if (el._lv) return; var c = make(el); all.push(c); if (io) io.observe(el); }); if (!HOVER) requestAnimationFrame(middle);
  }
  SN.live = { html: html, mount: mount, kind: kind, get frames() { return frames; }, get awake() { return awake.length; }, hold: function (el, on) { var c = el && el._lv; if (c) { if (on) c.wake(true); else c.rest(); } }, of: function (el) { return el && el._lv; } };
})();
