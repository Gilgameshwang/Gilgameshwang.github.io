/* Sun Ning (sunning.dev) — the optical gallery.
   A camera dollies down the z-axis as you scroll. Every object keeps its ordinary CSS layout position
   and is projected away from it by hand: scale = D / (D + d), offset from the vanishing point, blur from
   the thin-lens circle of confusion. On a room's reading plateau d is exactly 0, so transform, filter and
   opacity are all removed and the copy is plain, crisp HTML.
   GSAP ScrollTrigger owns the damped playhead and snapping, CustomEase shapes the dolly and the focus
   pull, js/optics.js photographs the plate behind it. Rooms are generated from SN.projects. */
(function () {
  "use strict";
  var SN = window.SN, UI = SN.ui, $ = UI.$, $$ = UI.$$, L = UI.L, LA = UI.LA, t = UI.t, esc = UI.esc, IC = UI.icon, clamp = UI.clamp, smooth = UI.smooth, pad = UI.pad;
  var gsap = window.gsap, ST = window.ScrollTrigger, html = document.documentElement, REDUCED = UI.REDUCED;
  gsap.registerPlugin(ST, window.ScrollToPlugin, window.CustomEase, window.Flip);
  window.CustomEase.create("dolly", "M0,0 C0.32,0 0.22,1 1,1");
  window.CustomEase.create("travel", "M0,0 C0.36,0 0.30,1 1,1");
  // A focus pull overshoots the mark, hunts back and settles.
  window.CustomEase.create("focusPull", "M0,0 C0.18,0 0.26,1.09 0.46,1.09 0.62,1.09 0.66,0.98 0.80,0.98 0.90,0.98 0.94,1 1,1");
  var dolly = gsap.parseEase("travel");

  /* ---------------------------------------------------------------- rooms */
  var CASE = {}; (window.PORTFOLIO || []).forEach(function (c) { CASE[c.id] = c; });
  // ?focus=id,id moves up to three projects to the front (kept from the previous homepage).
  var PROJ = SN.projects.slice();
  (function () { try { var f = (new URLSearchParams(location.search).get("focus") || "").split(",").filter(function (id, i, a) { return SN.project(id) && a.indexOf(id) === i; }).slice(0, 3); PROJ.sort(function (a, b) { var x = f.indexOf(a.id), y = f.indexOf(b.id); return (x < 0 ? 9 : x) - (y < 0 ? 9 : y); }); } catch (e) { /* no URL API */ } })();
  var ROOMS = [{ id: "entry", name: { en: "Entry", zh: "入口" } }].concat(PROJ.map(function (p) { return { id: p.id, p: p, name: p.nav || p.title }; }), [{ id: "offers", name: { en: "Work with me", zh: "合作" } }, { id: "contact", name: { en: "Contact", zh: "联系" } }]);
  var N = ROOMS.length, LAST = N - 1;
  var KINDS = { client: { en: "Paid client", zh: "付费客户" }, engine: { en: "Own engine", zh: "自研引擎" }, shipped: { en: "Personal product", zh: "个人产品" }, experiment: { en: "Personal system", zh: "个人系统" } };
  var MAIL = SN.contact.email.join("@"), WX = SN.contact.wechat.join("");
  function ext(href, label) { return '<a class="lk" href="' + esc(href) + '" target="_blank" rel="noopener">' + label + IC.arrow + "</a>"; }
  function af() { return '<span class="af" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'; }
  function tag(s) { return typeof s === "string" ? esc(s) : L(s); }                    // stack entries: "React" or { en, zh }
  function words(p) { return (p.stack || []).map(function (s) { return s.en ? s.en + " " + s.zh : s; }).join(" "); }
  function value(v) { var i = v.indexOf("/"); return i > 0 ? esc(v.slice(0, i)) + "<small>" + esc(v.slice(i)) + "</small>" : esc(v); }

  function entryHTML() {
    var P = SN.person;
    return '<div class="obj en__copy" data-d="1000"><h1 class="af-host"><span class="vh">' + L({ en: P.name.en + ". ", zh: P.name.zh + "。" }) + '</span><span class="en__line">' + L({ en: P.headline.en, zh: "{我做 AI 原生产品，}{也用代码渲染}{它们的 60fps 发布片。}" }) + "</span></h1></div>" +
      '<div class="obj en__sub" data-d="1180"><p class="en__hook">' + L(P.hook) + '</p><div class="cta"><button type="button" class="btn btn--p" data-room="1">' + L("See the work", "看作品") + IC.down + '</button><button type="button" class="btn" data-room="' + LAST + '">' + L("Get in touch", "联系我") + "</button></div></div>" +
      '<div class="en__pull" id="pull"><button type="button" class="en__af" id="af"' + LA({ "aria-label": ["Focus point. Click the photo, or use the arrow keys, to pull focus.", "对焦点。点击画面或用方向键移焦。"] }) + '><i></i><i></i><i></i><i></i><b id="af-m" aria-hidden="true"></b></button><p class="en__hint">' + L("Click anywhere in the picture to pull focus", "点画面任意位置，拉动焦点") + "</p></div>";
  }
  function figs(p) {
    return p.facts && p.facts.length ? '<ul class="figs">' + p.facts.map(function (f) { return "<li><b>" + value(f.value) + '</b><div><span class="figs__g">' + L(f.gist || f.label) + '</span><span class="figs__m">' + L(f.means || f.label) + "</span></div></li>"; }).join("") + "</ul>" : "";
  }
  function sheetHTML(p) { // projects without a widget still get a full right-hand panel
    var rows = [];
    (p.features || p.surfaces || []).forEach(function (x) { rows.push("<li>" + L(x) + "</li>"); });
    if (p.retro) ["shipped", "observed", "lesson"].forEach(function (k) { if (p.retro[k]) rows.push("<li>" + L(p.retro[k]) + "</li>"); });
    return '<header class="pf__h"><h3>' + L("Evidence sheet", "证据清单") + "</h3></header>" + figs(p) + (rows.length ? '<ul class="sheet">' + rows.join("") + "</ul>" : "");
  }
  function projectHTML(p, k) {
    var c = CASE[p.id], flip = k % 2 === 0, kind = KINDS[p.kind];
    var same = kind && p.status && kind.en.split(" ")[0] === p.status.en.split(" ")[0];   // "Personal system, Personal writing tool" says it twice
    var copy = '<div class="obj copy" data-d="1050"><p class="slate"><b>' + pad(k) + '</b><span class="slate__n">/ ' + pad(PROJ.length) + "</span>" + (same ? "" : "<span>" + L(KINDS[p.kind] || p.kind) + "</span>") + (p.status ? '<span class="slate__st">' + L(p.status) + "</span>" : "") + '</p><h2 class="af-host">' + L(p.title) + af() + "</h2>" +
      (c ? '<p class="pitch">' + L(c.pitch) + "</p>" : "") + '<p class="sum">' + L(p.summary) + "</p>" + figs(p) +
      (p.stack ? '<p class="stack">' + p.stack.map(function (s) { return "<span>" + tag(s) + "</span>"; }).join("") + "</p>" : "") +
      '<div class="acts">' + (p.links || []).map(function (l) { return ext(l.href, L(l.label)); }).join("") + '<button type="button" class="lk lk--case" data-case="' + esc(p.id) + '">' + L("Full case in reader", "在速读模式看完整案例") + "</button></div>" +
      '<div class="more">' + (c ? "<div><h3>" + L("How I built it", "怎么做的") + "</h3><p>" + L(c.built) + "</p></div><div><h3>" + L("What the evidence covers", "证据范围") + "</h3><p>" + L(c.evidence) + "</p></div>" : p.evidence ? "<div><h3>" + L("Evidence", "证据") + "</h3><p>" + L(p.evidence.how) + "</p></div>" : "") + "</div></div>";
    var panel = '<div class="obj panel" data-d="820"><div class="pf pf--' + esc(p.proof || "sheet") + '" data-proof="' + esc(p.id) + '"></div></div>';
    return { cls: "room--project" + (flip ? " is-flip" : ""), html: copy + panel };
  }
  function offersHTML() {
    return '<div class="obj of__head" data-d="1150"><h2 class="af-host">' + L("Three ways to {work with me}", "{三种合作方式}") + af() + "</h2></div>" +
      '<ol class="obj of__list" data-d="900">' + SN.offers.map(function (o, i) { return '<li class="of__c"><h3>' + L(o.title) + '</h3><p class="of__tag">' + L(o.tag) + '</p><p class="of__b">' + L(o.body) + "</p><ul>" + o.points.map(function (x) { return "<li>" + L(x) + "</li>"; }).join("") + '</ul><button type="button" class="btn" data-offer="' + i + '">' + L("Write a brief", "写一份需求") + "</button></li>"; }).join("") + "</ol>" +
      '<dl class="obj of__pr" data-d="1300">' + SN.principles.map(function (x) { return "<div><dt>" + L(x.title) + "</dt><dd>" + L(x.body) + "</dd></div>"; }).join("") + "</dl>";
  }
  function contactHTML() {
    return '<div class="obj ct__main" data-d="1000"><h2 class="af-host">' + L("What’s your project?", "聊聊你的项目") + af() + '</h2><p class="ct__st">' + L(SN.person.status) + '</p><div class="seg ct__seg" role="group"' + LA({ "aria-label": ["Project type", "项目类型"] }) + ">" + SN.offers.map(function (o, i) { return '<button type="button" data-of="' + i + '" aria-pressed="' + (i === 0) + '">' + L(o.service) + "</button>"; }).join("") + '</div><label class="fld ct__f"><span>' + L("Fill in the brackets, copy, send it wherever you like. Nothing is submitted from this page.", "把方括号里的内容改好，复制后发给我。本页不会提交任何内容。") + '</span><textarea id="brief" rows="7" maxlength="3000" autocomplete="off"></textarea></label><button type="button" class="btn btn--p" id="brief-copy">' + IC.copy + '<span aria-live="polite">' + L("Copy message", "复制消息") + "</span></button></div>" +
      '<div class="obj ct__side" data-d="860"><ul class="ct__l"><li><a href="mailto:' + esc(MAIL) + '"><span>' + L("Email", "邮箱") + "</span><b>" + esc(MAIL) + '</b></a></li><li><button type="button" id="wx"><span>' + L("WeChat", "微信") + '</span><b aria-live="polite" id="wx-v">' + esc(WX) + "</b></button></li>" + SN.links.slice().reverse().map(function (l) { return '<li><a href="' + esc(l.href) + '" target="_blank" rel="noopener"><span>' + esc(l.label) + "</span><b>" + esc(l.handle) + "</b></a></li>"; }).join("") + '<li><a href="resume.html" class="js-resume"><span>' + L("Résumé", "履历") + "</span><b>" + L("One page, printable", "一页，可打印") + "</b></a></li></ul><p>" + L(SN.mode) + "</p><p>" + L(SN.seeking) + "</p></div>";
  }
  function indexHTML() { // reader only: the whole site as one table
    return '<section class="rd" id="r-index"><table><caption>' + L("All projects at a glance", "全部项目一览") + "</caption><thead><tr><th>#</th><th>" + L("Project", "项目") + "</th><th>" + L("Status", "状态") + "</th><th>" + L("Key evidence", "关键证据") + "</th><th>" + L("Stack", "技术栈") + "</th></tr></thead><tbody>" + PROJ.map(function (p, i) { var f = (p.facts || [])[0]; return "<tr><td>" + pad(i + 1) + '</td><td><a href="#work/' + esc(p.id) + '" data-room="' + (i + 1) + '">' + L(p.title) + "</a><small>" + L(p.short) + "</small></td><td>" + L(p.status || KINDS[p.kind] || "") + "</td><td>" + (f ? "<b>" + esc(f.value) + "</b> " + L(f.label) : "") + "</td><td>" + (p.stack || []).map(tag).join(", ") + "</td></tr>"; }).join("") + "</tbody></table></section>";
  }
  function build() {
    var h = "";
    ROOMS.forEach(function (r, k) {
      var x = r.p ? projectHTML(r.p, k) : { cls: "room--" + r.id, html: r.id === "entry" ? entryHTML() : r.id === "offers" ? offersHTML() : contactHTML() };
      h += '<section class="room ' + x.cls + '" id="r-' + esc(r.id) + '" data-k="' + k + '" data-tone="' + (toneOf(k) > .5 ? "obs" : "mist") + '"' + LA({ "aria-label": r.name }) + '><div class="room__in">' + x.html + "</div></section>" + (k === 0 ? indexHTML() : "");
    });
    $("#world").innerHTML = h;
    ROOMS.forEach(function (r) { r.el = document.getElementById("r-" + r.id); r.inn = $(".room__in", r.el); r.objs = $$(".obj, .en__pull", r.el).map(function (el) { return { el: el, D: +(el.getAttribute("data-d") || 900), rest: true }; }); });
    PROJ.forEach(function (p) {
      var host = $('[data-proof="' + p.id + '"]'), r = ROOMS.filter(function (x) { return x.p === p; })[0];
      try { if (p.proof && SN.proofs[p.proof]) r.w = SN.proofs[p.proof](host, p); else host.innerHTML = sheetHTML(p); }
      catch (e) { host.innerHTML = sheetHTML(p); if (window.console) console.error(e); }
    });
  }

  /* --------------------------------------------------------------- the lens
     Each room is a different photograph of the same plate. px,py: point on the plate (0–1, y down);
     sx,sy: where that point sits on screen; N: f-number; scrim: flat ground left, right, top, bottom. */
  var SHOT_ENTRY = { px: .405, py: .53, sx: .735, sy: .47, zoom: 1.2, focus: .86, N: 1.4, scrim: [.97, 0, 0, .5], expo: 1, fog: .60 };
  var SHOTS = [
    { px: .30, py: .84, sx: .50, sy: .84, zoom: 1.45, focus: .99, N: 1.4 },
    { px: .86, py: .60, sx: .30, sy: .30, zoom: 1.35, focus: .70, N: 1.4 },
    { px: .42, py: .50, sx: .60, sy: .16, zoom: 1.70, focus: .88, N: 1.4 },
    { px: .78, py: .32, sx: .28, sy: .40, zoom: 1.40, focus: .20, N: 1.4 },
    { px: .24, py: .56, sx: .66, sy: .12, zoom: 1.60, focus: .55, N: 1.4 },
    { px: .86, py: .78, sx: .26, sy: .86, zoom: 1.45, focus: .92, N: 1.4 }
  ];
  var SHOT_OFFERS = { px: .52, py: .16, sx: .55, sy: .12, zoom: 1.3, focus: .06, N: 1.4, scrim: [0, 0, .5, .86], expo: .56, fog: .2, foot: .5 };
  var SHOT_CONTACT = { px: .405, py: .53, sx: .80, sy: .54, zoom: 1.25, focus: .88, N: 1.4, scrim: [.9, 0, 0, .5], expo: .92, fog: .12 };
  function toneOf(k) { return k / LAST < .4 ? 0 : 1; }    // pale mist for the first rooms, obsidian after
  function shotOf(k) {
    var port = W < H, s;
    if (k === 0) s = Object.assign({}, SHOT_ENTRY); else if (k === LAST) s = Object.assign({}, SHOT_CONTACT); else if (k === LAST - 1) s = Object.assign({}, SHOT_OFFERS);
    else { s = Object.assign({ expo: 1, fog: .55 }, SHOTS[(k - 1) % SHOTS.length]); s.scrim = k % 2 === 0 ? [0, .95, 0, .6] : [.95, 0, 0, .6]; }
    if (port) { s.scrim = k === 0 ? [0, 0, .98, .35] : [0, 0, 0, .5]; if (k === 0 || k === LAST) { s.sx = .5; s.sy = .70; s.zoom = 1.75; } else { s.sx = .5; s.sy = .5; } }
    s.tone = toneOf(k); return s;
  }
  var OPT = null, optState = {}, peakOn = false;
  var cam = { z: 0, v: 0, f: 0, i: 0, focus: .86, hunt: 0, peak: 0, px: 0, py: 0, tx: 0, ty: 0, afD: null, breath: 0 };
  var SP = 2600;                                    // world units between rooms
  function lerp(a, b, u) { return a + (b - a) * u; }
  function shotNow() {
    var i = Math.min(LAST, Math.floor(cam.z + 1e-6)), u = clamp(cam.z - i, 0, 1), a = SHOTC[i], b = SHOTC[Math.min(LAST, i + 1)], o = {};
    ["px", "py", "sx", "sy", "zoom", "N", "expo", "fog", "tone"].forEach(function (k) { o[k] = lerp(a[k], b[k], u); }); o.foot = lerp(a.foot || .16, b.foot || .16, u);
    o.tone = lerp(a.tone, b.tone, smooth(.3, .7, u));
    o.scrim = a.scrim.map(function (v, n) { return lerp(v, b.scrim[n], u); });
    o.focus = lerp(a.focus, b.focus, smooth(.25, .75, u)); o.travel = Math.sin(Math.PI * u);
    return o;
  }
  var SHOTC = [];

  /* --------------------------------------------------------------- layout */
  var W = 0, H = 0, TOP = 64, BOT = 96, mode = "spatial", deep = false, segs = [], total = 0, head = { y: 0 }, trig = null, CX = 0, CY = 0, locked = -1, dirty = true;
  function canDeep() { return window.innerWidth >= 1024 && window.innerHeight >= 600; }
  function rest(o) { var s = o.el.style; s.transform = s.filter = s.opacity = s.willChange = ""; o.rest = true; }
  function measure() {
    W = window.innerWidth; H = window.innerHeight; CX = W / 2; CY = H / 2;
    var cs = getComputedStyle(html); TOP = parseFloat(cs.getPropertyValue("--top")) || 64; BOT = parseFloat(cs.getPropertyValue("--bot")) || 96;
    SHOTC = ROOMS.map(function (_, k) { return shotOf(k); });
    ROOMS.forEach(function (r) { r.inn.style.transform = ""; r.objs.forEach(rest); });
    if (mode === "spatial" && deep) {
      var y = 0; segs = [];
      ROOMS.forEach(function (r, k) {
        var stage = H - TOP - BOT, h = r.inn.offsetHeight, over = Math.max(0, h - stage), dwell = H * .12 + over;
        r.over = over; r.y0 = TOP + (over ? 0 : Math.round((stage - h) / 2)); r.inn.style.top = r.y0 + "px";
        r.objs.forEach(function (o) { var b = o.el.getBoundingClientRect(); o.cx = b.left + b.width / 2; o.cy = b.top + b.height / 2; });
        segs.push({ a: y, b: y + dwell }); y += dwell + (k < LAST ? Math.max(680, H * .92) : 0);
      });
      total = Math.round(y);
      $("#spacer").style.height = total + H + "px";
    } else {
      $("#spacer").style.height = "0px"; total = 0;
      ROOMS.forEach(function (r) { r.inn.style.top = ""; });
      ROOMS.forEach(function (r) { r.top = r.el.offsetTop; r.h = r.el.offsetHeight; r.objs.forEach(function (o) { var y = 0, e = o.el; while (e && e !== document.body) { y += e.offsetTop; e = e.offsetParent; } o.top = y; o.h = o.el.offsetHeight; }); });
    }
    dirty = true;
  }
  // scroll position → which room, how far into the next one, how far down a tall room
  function locate(y) {
    for (var i = 0; i < N; i++) {
      if (y <= segs[i].b + .5 || i === LAST) return { z: i, i: i, f: 0, ped: clamp(y - segs[i].a - H * .06, 0, ROOMS[i].over) };
      if (y < segs[i + 1].a) { var f = (y - segs[i].b) / (segs[i + 1].a - segs[i].b); return { z: i + dolly(f), i: i, f: f, ped: ROOMS[i].over }; }
    }
  }
  function makeTrigger() {
    if (trig) { trig.scrollTrigger.kill(); trig.kill(); trig = null; }
    head.y = window.scrollY;
    if (mode !== "spatial" || !deep) return;
    trig = gsap.fromTo(head, { y: 0 }, {
      y: total, ease: "none",
      scrollTrigger: {
        start: 0, end: total, scrub: REDUCED ? true : .5,
        snap: { inertia: false, delay: .08, ease: "dolly", duration: REDUCED ? .01 : { min: .45, max: 1.1 }, snapTo: function (v, self) {
          var y = v * total;
          for (var i = 0; i < LAST; i++) if (y > segs[i].b && y < segs[i + 1].a) { var f = (y - segs[i].b) / (segs[i + 1].a - segs[i].b); return (self.direction > 0 ? f > .10 : f > .90) ? (segs[i + 1].a + 2) / total : (segs[i].b - 1) / total; }
          return v;
        } }
      }
    });
    head.y = window.scrollY;
  }

  /* ----------------------------------------------------------- projection */
  function project() {
    var warp = REDUCED ? 0 : clamp(Math.abs(cam.v) / 1.6, 0, 1), P = locate(head.y); cam.i = P.i; cam.f = P.f;
    var z = REDUCED ? Math.round(P.z) : P.z; cam.z = z;
    ROOMS.forEach(function (r, k) {
      var u = k - z, vis = Math.abs(u) < .84 && !(u > 0 && u >= .84);
      if (r.vis !== vis) { r.vis = vis; r.el.classList.toggle("is-vis", vis); }
      var here = u === 0;
      if (r.here !== here) { r.here = here; r.el.inert = !here; r.el.classList.toggle("is-here", here); }
      if (!vis) { if (r.moved) { r.moved = false; r.objs.forEach(rest); } return; }
      var ped = k === P.i ? P.ped : 0;
      if (r.ped !== ped) { r.ped = ped; r.inn.style.transform = ped ? "translateY(" + -Math.round(ped) + "px)" : ""; }
      r.el.style.zIndex = String(50 - k);
      if (here) { if (r.moved) { r.moved = false; r.objs.forEach(rest); } return; }
      r.moved = true;
      var d = u * SP;
      r.objs.forEach(function (o) {
        var dist = o.D + d, st = o.el.style;
        if (dist < 90) { if (st.opacity !== "0") st.opacity = "0"; return; }
        var s = o.D / dist, a = u > 0 ? 1 - smooth(.38, .8, u) : smooth(120, o.D * .8, dist), ped0 = k === P.i ? P.ped : 0;
        var cy = o.cy - ped0, tx = (o.cx - CX) * (s - 1), ty = (cy - CY) * (s - 1);
        var coc = Math.abs(d) / dist * 3.4 + warp * 1.2, blur = coc < .6 ? 0 : Math.min(8, Math.round(coc));
        if (o.rest) { st.willChange = "transform, opacity"; o.rest = false; }
        st.transform = "translate3d(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px,0) scale(" + s.toFixed(4) + ")";
        st.opacity = a.toFixed(3); var f = blur ? "blur(" + blur + "px)" : ""; if (o.bl !== f) { o.bl = f; st.filter = f; } else if (st.filter !== f) st.filter = f;
      });
    });
  }
  // Small screens: native scroll. Sheets come up out of the depth, the plate shows through the gaps.
  function pocket() {
    var y = window.scrollY, z = 0;
    for (var k = 1; k < N; k++) { var gapEnd = ROOMS[k].top, u = clamp((y + H * .62 - (gapEnd - H * .30)) / (H * .55), 0, 1); z = k - 1 + u; if (u < 1) break; }
    cam.z = z; cam.i = Math.min(LAST, Math.floor(z)); cam.f = z - cam.i;
    if (REDUCED) return;
    ROOMS.forEach(function (r) {
      if (r.top > y + H * 1.3 || r.top + r.h < y - H * .3) return;
      r.objs.forEach(function (o) {
        var e = clamp((y + H * 1.02 - o.top) / (H * .26), 0, 1);
        if (e >= 1) { if (!o.rest) rest(o); return; }
        var q = 1 - Math.pow(1 - e, 3), st = o.el.style; o.rest = false;
        st.transform = "translate3d(0," + ((1 - q) * 40).toFixed(1) + "px,0) scale(" + (.93 + .07 * q).toFixed(4) + ")"; st.opacity = q.toFixed(3);
      });
    });
  }

  /* ----------------------------------------------------------------- loop */
  var lastZ = 0, lastT = 0, det = 0, shown = {}, moving = 0;
  function put(id, v) { if (shown[id] !== v) { shown[id] = v; var e = document.getElementById(id); if (e) e.textContent = v; } }
  function lens() { // breathing: focus travel and speed both change the angle of view
    var b = 1 - .055 * cam.breath - .5 * cam.hunt * .12; return b;
  }
  function frame(time, dms) {
    if (mode !== "spatial") return;
    var y = deep ? head.y : window.scrollY, dt = clamp((dms || 16) / 1000, .004, .1);
    var pdx = cam.tx - cam.px, pdy = cam.ty - cam.py, par = Math.abs(pdx) + Math.abs(pdy) > .002;
    if (y !== lastT) { dirty = true; lastT = y; }
    if (!dirty && !par && Math.abs(cam.v) < .002 && !cam.tw) return;
    dirty = false;
    if (deep) project(); else pocket();
    var inst = (cam.z - lastZ) / dt; lastZ = cam.z;
    cam.v += (inst - cam.v) * (1 - Math.pow(.86, dt * 60)); if (Math.abs(cam.v) < .002) cam.v = 0;
    var ease = 1 - Math.pow(.9, dt * 60); cam.px += pdx * ease; cam.py += pdy * ease;
    cam.breath = REDUCED ? 0 : clamp(Math.abs(cam.v) / 1.8, 0, 1);
    var near = clamp(Math.round(cam.z), 0, LAST);
    if (near !== det) { det = near; UI.sfx.play("detent"); mark(near); }
    var still = cam.z === Math.round(cam.z) && Math.abs(cam.v) < .25;
    if (still && locked !== near) lock(near); else if (!still && locked >= 0 && Math.abs(cam.z - locked) > .02) unlock();
    draw(); ringDraw();
  }
  function draw() {
    var s = shotNow(), tone = s.tone > .5 ? "obs" : "mist";
    if (html.getAttribute("data-tone") !== tone) { html.setAttribute("data-tone", tone); $('meta[name="theme-color"]').setAttribute("content", tone === "obs" ? "#0c0e13" : "#dde4e9"); }
    var f = clamp((cam.afD != null && cam.z < .5 ? lerp(cam.afD, s.focus, clamp(cam.z * 2, 0, 1)) : s.focus) + cam.hunt, 0, 1); cam.focus = f;
    var stop = lerp(s.N, 1.4, 1), mm = 85 * lens(), dist = 1 / ((1 - f) / 12 + f / .85);
    put("t-mm", mm.toFixed(1)); put("t-f", stop.toFixed(1)); put("t-m", dist.toFixed(2)); put("t-z", (cam.z * SP / 1000).toFixed(2)); put("t-v", Math.abs(cam.v * SP / 1000).toFixed(1)); put("af-m", dist.toFixed(2) + " m");
    if (!OPT) return;
    var o = optState;
    o.px = s.px; o.py = s.py; o.sx = s.sx; o.sy = s.sy; o.zoom = s.zoom * (1 + .10 * s.travel); o.breath = lens();
    o.focus = f; o.aperture = 1.55 * (1.4 / stop) * (1 + .5 * cam.breath); o.scrim = s.scrim; o.foot = s.foot; o.tone = s.tone; o.expo = s.expo; o.fog = s.fog;
    o.vel = cam.breath; o.peak = Math.max(cam.peak, peakOn ? .9 : 0); o.camZ = cam.z * SP; o.panX = cam.px * .020; o.panY = cam.py * .013; o.dolly = .10 * s.travel * (cam.v < 0 ? -1 : 1);
    OPT.draw(o);
  }
  function tw(vars, to) { cam.tw = (cam.tw || 0) + 1; to.onComplete = to.onInterrupt = function () { cam.tw = Math.max(0, cam.tw - 1); dirty = true; }; return gsap.fromTo(cam, vars, to); }
  function lock(k) {
    var first = locked < 0 && !lock.ran; lock.ran = true; locked = k;
    var r = ROOMS[k]; r.el.classList.add("is-lock");
    if (r.w && r.w.enter) r.w.enter();
    if (!first) UI.sfx.play("lock", .8);
    if (!REDUCED && OPT) { gsap.killTweensOf(cam, "hunt,peak"); cam.tw = 0; tw({ hunt: -.14 }, { hunt: 0, duration: 1.0, ease: "focusPull" }); tw({ peak: .85 }, { peak: 0, duration: 1.25, ease: "power2.in" }); }
    route(k);
  }
  function unlock() { var r = ROOMS[locked]; if (r) { r.el.classList.remove("is-lock"); if (r.w && r.w.leave) r.w.leave(); } locked = -1; }

  /* ------------------------------------------------------------ navigation */
  function hashOf(k) { var r = ROOMS[k]; return k === 0 ? "" : r.p ? "#work/" + r.id : "#" + r.id; }
  function route(k) { try { history.replaceState(history.state, "", location.pathname + location.search + hashOf(k)); } catch (e) { /* file:// */ } }
  // #work/<id>, #offers, #contact, plus the nine rooms of the first gallery (#room-0 … #room-8).
  function parse(h) {
    h = decodeURIComponent(h || location.hash).replace(/^#/, "");
    var old = /^room-([0-8])$/.exec(h), id = old ? ["entry", "voice-edu-platform", "motion-engine", "voice-lab", "offers", "campus-meal", "dual-rag", "offers", "contact"][+old[1]] : h.replace(/^work\//, "") || "entry";
    if (h === "projects") id = ROOMS[1].id; if (h === "about") id = "offers"; if (h === "top") id = "entry";
    for (var k = 0; k < N; k++) if (ROOMS[k].id === id) return k;
    return -1;
  }
  function yOf(k) { return mode === "spatial" && deep ? (k === 0 ? 0 : segs[k].a + 2) : k === 0 ? 0 : Math.max(0, ROOMS[k].el.offsetTop - (mode === "reader" ? TOP + 8 : TOP - 20)); }
  function jump(y) { // land without playing the damped catch-up
    gsap.killTweensOf(window); window.scrollTo(0, y); dirty = true;
    if (!trig) return; ST.update(); var c = trig.scrollTrigger.getTween(); if (c) c.progress(1); trig.progress(total ? y / total : 0); head.y = y;
  }
  function go(k, instant) {
    k = clamp(k, 0, LAST); var y = yOf(k), n = Math.abs(k - cam.z);
    if (instant || REDUCED || Math.abs(y - window.scrollY) < 2) { jump(y); return; }
    gsap.to(window, { scrollTo: { y: y, autoKill: true }, duration: mode === "reader" ? .7 : clamp(.85 + n * .32, .9, 2.4), ease: "dolly", overwrite: true });
  }
  function current() {
    if (mode === "spatial") return clamp(Math.round(cam.z), 0, LAST);
    var y = window.scrollY + H * .35, k = 0; ROOMS.forEach(function (r, i) { if (r.el.offsetTop <= y) k = i; }); return k;
  }

  /* ------------------------------------------------------------- focus ring
     The room index, engraved on a lens barrel. Drag it, click a mark, or let the scroll turn it. */
  var ring = $("#ring"), cv = $("#ring-t"), STEP = 25 * Math.PI / 180, RW = 0, RH = 0, RR = 0, marks = [];
  function ringBuild() {
    $("#ring-m").innerHTML = ROOMS.map(function (r, k) { return '<button type="button" data-room="' + k + '"><b>' + pad(k) + "</b><span>" + L(r.name) + "</span></button>"; }).join("");
    marks = $$("#ring-m button"); ringSize();
  }
  function ringSize() {
    RW = ring.clientWidth; RH = cv.clientHeight || 22; RR = RW / 2 / Math.sin(1.32); var d = Math.min(2, window.devicePixelRatio || 1);
    cv.width = RW * d; cv.height = RH * d; cv.getContext("2d").setTransform(d, 0, 0, d, 0, 0); shown.ring = null;
  }
  function ringDraw() {
    var key = cam.z.toFixed(4) + html.getAttribute("data-tone") + RW; if (shown.ring === key || !RW) return; shown.ring = key;
    var c = cv.getContext("2d"), obs = html.getAttribute("data-tone") === "obs", ink = obs ? "226,232,240" : "20,24,31", sub = 10, step = RW < 500 ? STEP * 1.7 : STEP;
    c.clearRect(0, 0, RW, RH);
    for (var n = Math.floor((cam.z - 1.32 / step) * sub); n <= (cam.z + 1.32 / step) * sub; n++) {
      var th = (n / sub - cam.z) * step; if (Math.abs(th) > 1.32 || n < -6 || n > LAST * sub + 6) continue;
      var x = RW / 2 + Math.sin(th) * RR, co = Math.cos(th), major = n % sub === 0, mid = n % 5 === 0, h = major ? RH * .72 : mid ? RH * .46 : RH * .28;
      c.fillStyle = "rgba(" + ink + "," + ((major ? .95 : mid ? .6 : .38) * co).toFixed(3) + ")"; c.fillRect(x - (major ? .9 : .5) * co, 0, (major ? 1.8 : 1) * Math.max(.4, co), h);
    }
    marks.forEach(function (b, k) {
      var th = (k - cam.z) * step, co = Math.cos(th), off = Math.abs(th) > 1.3, st = b.style;
      st.visibility = off ? "hidden" : "visible"; if (off) return;
      st.transform = "translate(" + (RW / 2 + Math.sin(th) * RR).toFixed(1) + "px,0) translateX(-50%) scaleX(" + Math.max(.2, co).toFixed(3) + ")"; st.opacity = clamp(co * co * 1.1, .12, 1).toFixed(2);
    });
  }
  function mark(k) {
    html.setAttribute("data-side", k === 0 || k === LAST ? "l" : k === LAST - 1 ? "all" : k % 2 ? "l" : "r");   // which half the still plate keeps quiet
    marks.forEach(function (b, i) { if (i === k) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
    $$("#rail [data-room]").forEach(function (b) { if (+b.getAttribute("data-room") === k) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
  }
  (function () {
    var d = null;
    ring.addEventListener("pointerdown", function (e) { if (e.button > 0) return; d = { x: e.clientX, z: cam.z, y: window.scrollY, on: false, id: e.pointerId }; });
    ring.addEventListener("pointermove", function (e) {
      if (!d) return; var dx = e.clientX - d.x;
      if (!d.on && Math.abs(dx) > 5) { d.on = true; gsap.killTweensOf(window); ring.setPointerCapture(d.id); ring.classList.add("is-drag"); if (trig) trig.scrollTrigger.disable(false); }
      if (!d.on) return;
      var z = clamp(d.z - dx / (RR * (RW < 500 ? STEP * 1.7 : STEP)), 0, LAST), i = Math.min(LAST - 1, Math.floor(z)), u = z - i, y;
      if (deep) { y = u < .001 ? segs[i].a + 2 : u > .999 ? segs[i + 1].a + 2 : lerp(segs[i].b, segs[i + 1].a, u); head.y = y; } else y = lerp(yOf(i), yOf(i + 1), u);
      window.scrollTo(0, y); dirty = true;
    });
    function end() { if (!d) return; var was = d.on; d = null; ring.classList.remove("is-drag"); if (!was) return; ring.addEventListener("click", function (e) { e.stopPropagation(); e.preventDefault(); }, { capture: true, once: true }); setTimeout(function () { ring.dispatchEvent(new Event("click")); }, 0); if (trig) { trig.scrollTrigger.enable(false); } go(Math.round(cam.z)); }
    ring.addEventListener("pointerup", end); ring.addEventListener("pointercancel", end);
  })();

  /* ------------------------------------------------------------------ modes */
  function store(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }
  function setMode(m, k, quiet) {
    if (k == null) k = current();
    var r = ROOMS[k], els = !quiet && !REDUCED ? r.objs.map(function (o) { return { el: o.el, b: o.el.getBoundingClientRect() }; }) : [];
    gsap.killTweensOf(window); unlock();
    mode = m; deep = m === "spatial" && canDeep(); store("sn-view", m);
    html.classList.toggle("is-spatial", m === "spatial"); html.classList.toggle("is-reader", m === "reader"); html.classList.toggle("is-deep", deep); html.classList.toggle("is-pocket", m === "spatial" && !deep);
    $$("[data-mode]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-mode") === m)); });
    ROOMS.forEach(function (x) { x.vis = x.here = x.ped = null; x.moved = false; x.el.inert = false; x.el.style.zIndex = ""; x.el.classList.remove("is-vis", "is-here"); });
    if (m === "reader") html.setAttribute("data-tone", "mist");
    measure(); ringSize(); makeTrigger(); ST.refresh();
    ROOMS.forEach(function (x) { if (x.w && x.w.resize) x.w.resize(); });
    jump(yOf(k));
    det = k; lastZ = cam.z = k; cam.v = 0; mark(k); dirty = true;
    if (m === "spatial") frame(0, 16);
    if (m === "reader") { route(k); watch(); }
    // carry the visible room from one layout to the other
    els.forEach(function (x, i) {
      var a = x.b, b = x.el.getBoundingClientRect(); if (!b.width || !a.width || b.top > H || a.top > H) return;
      gsap.from(x.el, { x: a.left - b.left, y: a.top - b.top, scale: a.width / b.width, transformOrigin: "0 0", duration: .7, ease: "dolly", delay: i * .03, clearProps: "transform,transformOrigin" });
    });
  }
  // Reader: run a widget only while its row is on screen, and keep the side rail in step.
  var io = null;
  function watch() {
    if (io) io.disconnect(); if (!("IntersectionObserver" in window)) return;
    io = new IntersectionObserver(function (es) { if (mode !== "reader") return; es.forEach(function (e) { var r = ROOMS[+e.target.getAttribute("data-k")]; if (r.w && r.w[e.isIntersecting ? "enter" : "leave"]) r.w[e.isIntersecting ? "enter" : "leave"](); }); }, { threshold: .15 });
    ROOMS.forEach(function (r) { io.observe(r.el); });
  }

  /* --------------------------------------------------------------- palette */
  var pal = $("#pal"), pin = $("#pal-i"), pls = $("#pal-l"), pitems = [], psel = 0;
  function commands() {
    var a = ROOMS.map(function (r, k) { var c = r.p && CASE[r.id]; return { n: pad(k), v: r.p ? r.p.title : r.name, s: r.p ? r.p.short : null, k: r.id + " " + (c ? c.keywords : "home start offers contact email wechat 首页 合作 联系 邮箱 微信") + " " + (r.p ? words(r.p) : "") + " " + r.name.en + " " + r.name.zh, run: function () { go(k); } }; });
    var other = mode === "reader" ? "spatial" : "reader";
    return a.concat([
      { v: other === "reader" ? { en: "Switch to flat reader", zh: "切换到平铺速读" } : { en: "Switch to spatial depth", zh: "切换到空间景深" }, k: "mode view reader flat spatial depth 模式 速读 平铺 景深 空间", run: function () { setMode(other); } },
      { v: UI.lang === "en" ? { en: "切换到中文", zh: "切换到中文" } : { en: "Switch to English", zh: "Switch to English" }, k: "language english chinese 语言 中文 英文 en zh", run: function () { UI.setLang(UI.lang === "en" ? "zh" : "en"); } },
      { v: UI.sfx.on ? { en: "Turn sound off", zh: "关闭声音" } : { en: "Turn sound on", zh: "打开声音" }, k: "sound audio mute sfx 声音 静音", run: function () { UI.sfx.set(!UI.sfx.on); } },
      { v: peakOn ? { en: "Hide focus peaking", zh: "关闭峰值对焦" } : { en: "Show focus peaking", zh: "开启峰值对焦" }, k: "focus peaking lens shader 对焦 峰值 镜头", run: togglePeak },
      { v: { en: "Open the résumé", zh: "打开履历" }, k: "resume cv pdf print 简历 履历 打印", run: function () { location.href = "resume.html?lang=" + UI.lang; } },
      { v: { en: "Copy my email address", zh: "复制我的邮箱" }, k: "email mail copy contact 邮箱 复制 联系", run: function () { UI.copy(MAIL).then(function (ok) { toast(ok ? t("Email copied", "邮箱已复制") : MAIL); }); } }
    ]);
  }
  function palDraw() {
    var q = pin.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    pitems = commands().filter(function (c) { var hay = (c.v.en + " " + c.v.zh + " " + (c.s ? c.s.en + c.s.zh : "") + " " + c.k).toLowerCase(); return q.every(function (x) { return hay.indexOf(x) >= 0; }); });
    psel = clamp(psel, 0, Math.max(0, pitems.length - 1));
    pls.innerHTML = pitems.map(function (c, i) { return '<li id="pal-' + i + '" role="option" data-i="' + i + '" aria-selected="' + (i === psel) + '"><b>' + (c.n || "") + "</b><span>" + esc(t(c.v)) + (c.s ? "<small>" + esc(t(c.s)) + "</small>" : "") + "</span></li>"; }).join("") || '<li class="is-none">' + esc(t("No match. Try “video”, “RAG” or “contact”.", "没有结果，试试“视频”“检索”或“联系”。")) + "</li>";
    pin.setAttribute("aria-activedescendant", pitems.length ? "pal-" + psel : "");
    var s = $('[aria-selected="true"]', pls); if (s) s.scrollIntoView({ block: "nearest" });
  }
  function palOpen() { if (pal.open) return pal.close(); pin.value = ""; psel = 0; palDraw(); pal.showModal(); pin.focus(); UI.sfx.play("tap"); }
  function palRun(i) { var c = pitems[i]; pal.close(); if (c) c.run(); }
  pin.addEventListener("input", function () { psel = 0; palDraw(); });
  pin.addEventListener("keydown", function (e) {
    if (e.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); psel = (psel + (e.key === "ArrowDown" ? 1 : -1) + pitems.length) % Math.max(1, pitems.length); palDraw(); UI.sfx.play("detent", .6); }
    else if (e.key === "Enter") { e.preventDefault(); palRun(psel); }
  });
  pls.addEventListener("click", function (e) { var li = e.target.closest("[data-i]"); if (li) palRun(+li.getAttribute("data-i")); });
  pal.addEventListener("click", function (e) { if (e.target === pal) pal.close(); });

  /* ---------------------------------------------------------------- chrome */
  function toast(s) { var o = $("#toast"); o.textContent = s; o.classList.add("is-on"); clearTimeout(toast.t); toast.t = setTimeout(function () { o.classList.remove("is-on"); }, 2200); }
  function togglePeak() { peakOn = !peakOn; $("#peak").setAttribute("aria-pressed", String(peakOn)); dirty = true; UI.sfx.play("tap"); }
  function sndUI(on) { var b = $("#snd"); b.innerHTML = on ? IC.volOn : IC.volOff; b.setAttribute("aria-pressed", String(on)); b.setAttribute("aria-label", on ? t("Turn sound off", "关闭声音") : t("Turn sound on", "打开声音")); b.title = b.getAttribute("aria-label"); }
  UI.sfx.onChange(function (on) { sndUI(on); if (on) setTimeout(function () { UI.sfx.play("lock"); }, 60); });
  function resumeLinks() { $$(".js-resume").forEach(function (a) { a.href = "resume.html?lang=" + UI.lang; }); }
  var offer = 0, drafts = {};
  function brief(i) { offer = i; var b = $("#brief"); b.value = drafts[i] != null ? drafts[i] : t(SN.offers[i].message); $$("[data-of]").forEach(function (x) { x.setAttribute("aria-pressed", String(+x.getAttribute("data-of") === i)); }); }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-room],[data-mode],[data-lang],[data-case],[data-offer],[data-of],#snd,#cmd,#peak,#wx,#brief-copy"); if (!b) return;
    if (b.hasAttribute("data-room")) { e.preventDefault(); go(+b.getAttribute("data-room")); }
    else if (b.hasAttribute("data-mode")) { if (b.getAttribute("data-mode") !== mode) { UI.sfx.play("settle"); setMode(b.getAttribute("data-mode")); } }
    else if (b.hasAttribute("data-lang")) { UI.sfx.play("tap"); UI.setLang(b.getAttribute("data-lang")); }
    else if (b.hasAttribute("data-case")) { UI.sfx.play("settle"); setMode("reader", parse("work/" + b.getAttribute("data-case"))); }
    else if (b.hasAttribute("data-offer")) { brief(+b.getAttribute("data-offer")); go(LAST); }
    else if (b.hasAttribute("data-of")) { UI.sfx.play("detent"); brief(+b.getAttribute("data-of")); }
    else if (b.id === "snd") UI.sfx.set(!UI.sfx.on);
    else if (b.id === "cmd") palOpen();
    else if (b.id === "peak") togglePeak();
    else if (b.id === "wx") UI.copy(WX).then(function (ok) { toast(ok ? t("WeChat ID copied", "微信号已复制") : WX); });
    else if (b.id === "brief-copy") UI.copy($("#brief").value).then(function (ok) { if (!ok) $("#brief").select(); toast(ok ? t("Message copied", "消息已复制") : t("Selected. Copy it manually.", "已选中，请手动复制。")); });
  });
  document.addEventListener("input", function (e) { if (e.target.id === "brief") drafts[offer] = e.target.value; });
  document.addEventListener("keydown", function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); palOpen(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey || pal.open || mode !== "spatial" || !deep) return;
    var tg = e.target, tag = tg.tagName; if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || tg.getAttribute("role") === "slider" || tg.id === "af" || tag === "PRE") return;
    var k = clamp(Math.round(cam.z), 0, LAST), d = 0;
    if (e.key === "PageDown" || e.key === "ArrowDown" || (e.key === " " && !e.shiftKey && tag !== "BUTTON" && tag !== "A")) d = 1;
    else if (e.key === "PageUp" || e.key === "ArrowUp" || (e.key === " " && e.shiftKey && tag !== "BUTTON")) d = -1;
    else if (e.key === "Home") { e.preventDefault(); go(0); return; } else if (e.key === "End") { e.preventDefault(); go(LAST); return; }
    if (!d) return;
    if (/^Arrow/.test(e.key) && ROOMS[k].over > 4) { var y = window.scrollY; if (d > 0 ? y < segs[k].b - 8 : y > segs[k].a + 8) return; } // read down a tall room first
    e.preventDefault(); go(k + d);
  });

  /* ---------------------------------------------------- tap to focus (entry) */
  var af0 = { x: 0, y: 0 };
  function afPlace(x, y, quiet) {
    af0.x = x; af0.y = y; var a = $("#af"), h = ROOMS[0].el.getBoundingClientRect(), inn = $("#pull").getBoundingClientRect();
    a.style.left = x - inn.left + "px"; a.style.top = y - inn.top + "px";
    if (!OPT) return; var d = OPT.depthUnder(x, y); if (d == null) return;
    cam.tw = 1; gsap.killTweensOf(cam, "afD,peak"); if (cam.afD == null) cam.afD = cam.focus;
    gsap.to(cam, { afD: d, duration: REDUCED ? .01 : .9, ease: "focusPull", onComplete: function () { cam.tw = 0; dirty = true; UI.sfx.play(quiet ? "" : "lock"); } });
    gsap.fromTo(cam, { peak: 0 }, { peak: .9, duration: REDUCED ? .01 : .45, yoyo: true, repeat: 1, repeatDelay: .35, ease: "power1.inOut" });
    a.classList.remove("is-lock"); void a.offsetWidth; a.classList.add("is-lock");
  }
  function afHome() { var s = SHOTC[0], inn = $("#pull").getBoundingClientRect(), a = $("#af"); a.style.left = s.sx * W - inn.left + "px"; a.style.top = s.sy * H - (deep ? inn.top : ROOMS[0].el.getBoundingClientRect().top + ($("#pull").offsetTop || 0)) + "px"; af0 = { x: s.sx * W, y: s.sy * H }; }

  /* ----------------------------------------------------------------- start */
  function onResize() { var k = current(), d = canDeep(); if (mode === "spatial" && d !== deep) { setMode("spatial", k, true); afHome(); return; } var w0 = W; measure(); ringSize(); ROOMS.forEach(function (r) { if (r.w && r.w.resize) r.w.resize(); }); if (deep || w0 !== W) { makeTrigger(); ST.refresh(); if (deep) go(k, true); } afHome(); shown = {}; dirty = true; }
  build(); ringBuild();
  $("#rail").innerHTML = ROOMS.map(function (r, k) { return '<a href="' + (hashOf(k) || "#") + '" data-room="' + k + '"><b>' + pad(k) + "</b>" + L(r.name) + "</a>"; }).join("");
  brief(0);
  UI.onLang(function () { pin.placeholder = t("Search projects, stack, actions", "搜索项目、技术或操作"); sndUI(UI.sfx.on); brief(offer); resumeLinks(); if (pal.open) palDraw(); document.title = t("Sun Ning 孙柠 · AI-native products & 60fps visual engineering", "孙柠 Sun Ning · AI 原生产品与 60fps 视觉工程"); });
  UI.onLang(function () { if (!onReady.done) return; var k = current(); measure(); makeTrigger(); ST.refresh(); go(k, true); ringSize(); dirty = true; });
  SN.onExternalLang(function (l) { if (l !== UI.lang) UI.setLang(l); });
  (function () { var b = $("#cmd"), k = $("kbd", b); if (!/Mac|iP(hone|ad|od)/.test(navigator.platform || navigator.userAgent)) k.textContent = "Ctrl K"; b.setAttribute("aria-label", k.textContent + " · " + b.getAttribute("aria-label")); })();
  UI.setLang(UI.lang, true); if (/[?&]lang=/.test(location.search)) SN.saveLang(UI.lang);

  function onReady() {
    if (onReady.done) return; onReady.done = true;
    var q = new URLSearchParams(location.search).get("view"), m = q === "reader" || q === "spatial" ? q : store("sn-view") === "reader" ? "reader" : "spatial", k = parse();
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    setMode(m, Math.max(0, k), true); afHome();
    html.classList.add("is-ready");
    gsap.ticker.add(frame);
    var rt = 0; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(onResize, 120); });
    window.addEventListener("hashchange", function () { var i = parse(); if (i >= 0) go(i); });
    window.addEventListener("scroll", function () { if (mode === "reader") { var c = current(); if (c !== det) { det = c; mark(c); route(c); } } else if (!deep) dirty = true; }, { passive: true });
    if (!REDUCED) window.addEventListener("pointermove", function (e) { if (e.pointerType === "touch" || mode !== "spatial") return; cam.tx = (e.clientX / W - .5) * 2; cam.ty = (e.clientY / H - .5) * -2; }, { passive: true });
    $("#pull").addEventListener("click", function (e) { if (e.target.closest("a,.btn")) return; if (e.detail === 0) return; afPlace(e.clientX, e.clientY); });
    $("#af").addEventListener("keydown", function (e) { var d = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); afPlace(clamp(af0.x + d[0], W * .5, W - 40), clamp(af0.y + d[1], TOP + 40, H - BOT - 20)); });
    document.addEventListener("visibilitychange", function () { var r = ROOMS[locked]; if (!r || !r.w) return; if (document.hidden) r.w.leave && r.w.leave(); else r.w.enter && r.w.enter(); });
    startOptics();
  }
  async function startOptics() {
    if (location.protocol === "file:") return;
    try {
      var mod = await import(SN.resolve("js/optics.js"));
      var cs = getComputedStyle(html), o = await mod.createOptics($("#lens"), { plate: SN.resolve("arsenal/plates/cycles-85mm-color.jpg"), depth: SN.resolve("arsenal/plates/cycles-85mm-depth.jpg"), rooms: N, spacing: SP, mist: cs.getPropertyValue("--mist").trim(), obsidian: cs.getPropertyValue("--obs").trim(), peak: "#4f86ff", onLost: function () { html.classList.remove("has-optics"); OPT = null; } });
      OPT = SN.optics = o; dirty = true; frame(0, 16); html.classList.add("has-optics");
    } catch (e) { if (window.console) console.warn("Optical backdrop unavailable, using the still plate.", e); }
  }
  // Fonts change line breaks, so measure after they load, but never wait more than a moment.
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(onReady); setTimeout(onReady, 1200); } else onReady();
  SN.app = { go: go, setMode: setMode, cam: cam, rooms: ROOMS };
})();
