/* Sun Ning (sunning.dev): a spatial gallery you walk through along the z-axis.
   Classic script, no build step. Content comes from data/profile.js, benches from benches.js and benches-media.js, and
   the corridor behind the rooms from field.js and take.js (WebGL2, optional: the page works without it).

   The walk
     Seven stops. A flagship has a room of its own. The works of a wing that names a `room` share one: one piece is out,
     its siblings wait on the shelf below, and the room's portal, skirting and wall pictures change with the piece.
     Every work has one address, #work/<id>, whichever room it stands in.

   The camera
     Position is measured in rooms. Wheel, drag, keys and the rail only ever move a goal. One critically
     damped spring carries the camera to it, so a 120px mouse notch and a trackpad glide arrive as the same smooth
     velocity. Nothing snaps mid-gesture. After 480ms without input, and only once the velocity has died, the goal
     eases to the next focal plane.

   The cards
     Each card is laid out at its resting size and place. Moving writes transform and opacity, nothing else, so the
     compositor does the work. At rest the transform is the identity and the text lies flat and sharp. Once the camera
     is through a room its cards fold out of the way, each room in its own manner (folds.js). There is no CSS filter
     anywhere: softness belongs to the shaders in field.js. On a fast dolly the cards stay out of the way altogether
     and come up once the camera slows, so no text is rasterised in the middle of a run. */
(function () {
  "use strict";
  var SN = window.SN;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var html = document.documentElement, hudEl = $("#hud");
  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var WIDE = window.matchMedia("(min-width: 1120px) and (min-height: 600px)");
  var lang = SN.getLang();
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var smooth = function (a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var pad2 = function (n) { return (n < 10 ? "0" : "") + n; };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); }
  function T(v) { return SN.t(v, lang); }
  function L(en, zh) { return lang === "zh" ? zh : en; }
  // "{…}" marks a phrase that must not break across lines, which keeps Chinese words whole.
  function nb(s) { return esc(s).replace(/\{([^}]*)\}/g, '<span class="nb">$1</span>'); }
  // Chinese breaks between clauses instead of inside a word.
  function clauses(s) { return lang === "zh" ? s.replace(/[^，。]+[，。]?/g, function (c) { return c.length < 16 ? '<span class="nb">' + esc(c) + "</span>" : esc(c); }) : esc(s); }
  function plain(s) { return s.replace(/[{}]/g, ""); }
  function fig(v) { var i = v.indexOf("/"); return i > 0 ? esc(v.slice(0, i)) + "<small>" + esc(v.slice(i)) + "</small>" : esc(v); }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }

  var ICON = {
    copy: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5" y="5" width="9" height="9" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M11 3V2.5A.5.5 0 0 0 10.5 2h-8a.5.5 0 0 0-.5.5v8a.5.5 0 0 0 .5.5H3" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
    off: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M2 6h3l4-3v10L5 10H2z"/><path d="M11 6l4 4M15 6l-4 4" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>',
    on: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M2 6h3l4-3v10L5 10H2z"/><path d="M11 5.5c1.2 1.3 1.2 3.7 0 5M13 3.8c2.2 2.3 2.2 6.1 0 8.4" stroke="currentColor" stroke-width="1.4" fill="none"/></svg>',
    full: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>',
    play: '<svg viewBox="0 0 12 12" aria-hidden="true"><path fill="currentColor" d="M3 1.5v9l7.5-4.5z"/></svg>',
    stop: '<svg viewBox="0 0 12 12" aria-hidden="true"><path fill="currentColor" d="M2.5 2.5h7v7h-7z"/></svg>',
    pause: '<svg viewBox="0 0 12 12" aria-hidden="true"><path fill="currentColor" d="M2.5 1.5h2.6v9H2.5zM6.9 1.5h2.6v9H6.9z"/></svg>',
    space: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M1.5 2.5h13v11h-13zM5.5 6h5v4h-5zM1.5 2.5l4 3.5M14.5 2.5l-4 3.5M1.5 13.5l4-3.5M14.5 13.5l-4-3.5"/></svg>',
    flat: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M2 3.5h12M2 8h12M2 12.5h8"/></svg>',
    down: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1.5v8.4M2.4 6.6L6 10.2l3.6-3.6" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    github: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>',
    mail: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="3" width="13" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M2 4l6 5 6-5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
    wechat: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M6 2C2.96 2 .5 4.05.5 6.58c0 1.43.79 2.71 2.03 3.55l-.5 1.62 1.86-.98c.66.2 1.37.31 2.11.31l.32-.01a4.1 4.1 0 0 1-.16-1.12c0-2.48 2.37-4.5 5.3-4.5l.27.01C11.27 3.4 8.88 2 6 2zM4.1 5.6a.7.7 0 1 1 0-1.4.7.7 0 0 1 0 1.4zm3.8 0a.7.7 0 1 1 0-1.4.7.7 0 0 1 0 1.4z"/><path fill="currentColor" d="M15.5 9.97c0-2.07-2.04-3.75-4.55-3.75S6.4 7.9 6.4 9.97s2.04 3.75 4.55 3.75c.56 0 1.1-.08 1.6-.24l1.48.8-.4-1.32c1.14-.68 1.87-1.77 1.87-2.99zm-6.05-.6a.58.58 0 1 1 0-1.16.58.58 0 0 1 0 1.16zm3 0a.58.58 0 1 1 0-1.16.58.58 0 0 1 0 1.16z"/></svg>',
    linkedin: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M0 1.15C0 .52.52 0 1.17 0h13.66C15.48 0 16 .52 16 1.15v13.7c0 .63-.52 1.15-1.17 1.15H1.17C.52 16 0 15.48 0 14.85V1.15zm4.94 12.22V6.17H2.56v7.2h2.38zM3.75 5.18c.83 0 1.35-.55 1.35-1.24-.02-.7-.52-1.24-1.33-1.24-.82 0-1.35.54-1.35 1.24 0 .69.52 1.24 1.32 1.24h.01zm4.9 8.19V9.35c0-.21.02-.43.08-.58.17-.43.57-.88 1.23-.88.87 0 1.21.66 1.21 1.63v3.85h2.39V9.24c0-2.21-1.18-3.24-2.75-3.24-1.27 0-1.84.7-2.16 1.19v.02h-.02l.02-.02V6.17H6.27c.03.68 0 7.2 0 7.2h2.38z"/></svg>'
  };

  /* ---------------------------------------------------------------- sound: recorded foley, off until asked for */
  var SFX = { on: false, ctx: null, buf: {}, files: { detent: "detent-click", lock: "focus-lock", paper: "paper-settle", tap: "switch-tap" } };
  function sfx(name, gain) {
    if (!SFX.on || !SFX.buf[name] || document.hidden) return;
    var now = performance.now(); if (now - (SFX.last || 0) < 28) return; SFX.last = now;
    var s = SFX.ctx.createBufferSource(), g = SFX.ctx.createGain(); s.buffer = SFX.buf[name]; g.gain.value = .5 * (gain == null ? 1 : gain); s.connect(g); g.connect(SFX.ctx.destination); s.start();
  }
  function setSound(on) {
    SFX.on = on; $$(".snd").forEach(function (b) { b.textContent = on ? L("Turn sounds off", "关闭音效") : L("Turn sounds on", "打开音效"); });
    if (!on) return;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (!SFX.ctx) {
      SFX.ctx = new AC();
      Object.keys(SFX.files).forEach(function (k) { fetch(SN.resolve("arsenal/sfx/" + SFX.files[k] + ".mp3")).then(function (r) { return r.arrayBuffer(); }).then(function (b) { return SFX.ctx.decodeAudioData(b); }).then(function (b) { SFX.buf[k] = b; if (k === "tap") sfx("tap"); }).catch(function () { /* sound is optional */ }); });
    } else { SFX.ctx.resume(); sfx("tap"); }
  }

  /* ---------------------------------------------------------------- rooms, generated from the data */
  var WORKS = SN.projects.map(function (p, i) {
    var r = p.room || {}; return { p: p, i: i, wing: p.wing, motif: r.motif || "frames", count: r.count || parseInt(String(((p.facts || [])[0] || {}).value).replace(/,/g, ""), 10) || 0, profile: r.profile, name: r.name || p.title, headline: r.headline || p.title };
  });
  var ROOMS = [{ kind: "entry", tone: "mist", name: { en: "Entrance", zh: "入口" } }];
  (SN.wings || []).forEach(function (w) {
    var set = WORKS.filter(function (x) { return x.wing === w.id; }), own = w.room;
    (own ? [set] : set.map(function (x) { return [x]; })).forEach(function (works) { var r = own || works[0].p.room || {}; if (works.length) ROOMS.push({ kind: "project", works: works, at: 0, name: own ? own.name : works[0].name, tone: r.tone || "paper", side: r.side || "right" }); });
    if (SN.easel === w.id) ROOMS.push({ kind: "atelier", tone: "paper", motif: "studio", warm: .55, count: WORKS.length, name: { en: "The atelier", zh: "画室" } });
  });
  ROOMS.push({ kind: "contact", tone: "mist", motif: "none", name: { en: "Work with me", zh: "合作" } });
  var N = ROOMS.length, LAST = N - 1;
  var FOLDS = window.SNFolds, PLAN = FOLDS ? FOLDS.plan(ROOMS) : [];
  function roomOf(kind) { for (var i = 0; i < N; i++) if (ROOMS[i].kind === kind) return i; return 0; }
  var RM = { contact: roomOf("contact"), atelier: roomOf("atelier") };
  var WINGS = (SN.wings || []).map(function (w) { return { id: w.id, name: w.name, works: WORKS.filter(function (x) { return x.wing === w.id; }) }; }).filter(function (w) { return w.works.length; });
  function wingOf(id) { return WINGS.filter(function (w) { return w.id === id; })[0]; }
  ROOMS.forEach(function (r, k) { (r.works || []).forEach(function (w, n) { w.room = k; w.n = n; }); });
  function workOf(id) { return WORKS.filter(function (w) { return w.p.id === id; })[0]; }
  function shown(r) { return r.works ? r.works[r.at] : r; }                     // the piece that is out, or the room itself
  // Addresses. A room with works answers to the one that is out, so a link keeps its meaning when rooms move.
  function hashOf(k) { var r = ROOMS[k]; return !k ? "" : r.works ? "#work/" + shown(r).p.id : "#" + r.kind; }
  // Before this version rooms were numbered, one per work. Those links still arrive, each at what stood there.
  var NUMBERED = ["entry", "voice-edu-platform", "chinatour-promo-v2", "campus-twin", "naiguang", "homespun", "inkbloom", "atelier", "ai-atelier", "yifang", "motion-engine", "voice-lab", "resilient-ops", "dual-rag", "campus-meal", "contact", "contact", "contact"];
  /* What hangs in the bay before each room: the chalk and the oil of the piece that is out, in the atelier the whole
     collection, and at the end two details. Plates come in pairs, chalk first, in the order of SN.projects. */
  var PLATES = SN.projects.reduce(function (a, p) { return a.concat(["line", "paint"].map(function (k) { return "media/gallery/" + p.id + "-" + k + ".webp?v=20270102v45"; })); }, []);
  function hang(r) {
    var chalk = L("Chalk on graphite", "石墨底，粉笔"), oil = L("Impasto on graphite", "石墨底，厚涂"), n = WORKS.length, grid = n > 8 ? [5, Math.ceil(n / 5)] : [2, Math.ceil(n / 2)];
    function one(w, k, crop) { return { plate: w.i * 2 + k, frame: k, crop: crop, go: w.i, plaque: { no: pad2(w.room), name: T(w.name), note: crop ? L("Detail, ", "局部，") + (k ? oil : chalk) : k ? oil : chalk } }; }
    if (r.works) return { left: one(shown(r), 0), right: one(shown(r), 1) };
    if (r.kind === "atelier") return { left: { plate: 0, grid: grid, frame: 0, go: 0, all: 1, plaque: { no: String(n), name: L("The line sheets", "全部线稿"), note: chalk } }, right: { plate: 1, grid: grid, frame: 1, go: 0, all: 1, plaque: { no: String(n), name: L("The paintings", "全部画作"), note: oil } } };
    if (r.kind === "contact") return { left: one(workOf("voice-edu-platform") || WORKS[0], 0, [.36, .42, .58, .58]), right: one(workOf("homespun") || WORKS[1], 1, [.22, .14, .58, .58]) };
  }
  var TV = ROOMS.map(function (r) { return { d: r.tone === "ink" ? 1 : 0, p: r.kind === "atelier" ? 2 : r.tone === "paper" ? 1 : 0 }; });

  var F = 800;                                   // focal distance: a card with dz 0 rests exactly here
  var S = 2600;                                  // corridor length from one room to the next
  function roomZ(k) { return F + k * S; }

  var FIELD = null, LIT = false, EASEL = null;   // LIT: every WebGL program on the page is linked and has drawn once
  /* One GPU, one worker. Two contexts can draw: the corridor and the easel in the atelier. The corridor draws only while
     something in it moves, and the easel only while the camera rests in its room. SN.gpu keeps the ledger: a frame in
     which both drew would count as an overlap, and scripts/perf-scroll.mjs fails on the first one. */
  var GPU = SN.gpu = { corridor: 0, atelier: 0, overlaps: 0, litAt: 0, at: -1, who: "", mark: function (who) { var t = frameNow(); if (t === GPU.at && who !== GPU.who) GPU.overlaps++; GPU.at = t; GPU.who = who; GPU[who]++; } };
  function frameNow() { return document.timeline && document.timeline.currentTime != null ? +document.timeline.currentTime : performance.now(); }
  function corridorBusy() { return MODE !== "flat" && (running || (GPU.who === "corridor" && GPU.at === frameNow())); }
  var ctx = { L: L, T: T, esc: esc, fmt: fmt, fig: fig, ICON: ICON, REDUCED: REDUCED, sfx: sfx, lang: function () { return lang; }, field: function () { return FIELD; }, kick: function () { kick(); }, is3d: function () { return MODE3D; }, quiet: function () { return MOVING; }, moving: function () { return MOVING; }, busy: corridorBusy, mark: GPU.mark, studio: function () { studio(); }, onRest: function () {}, goWork: function (id) { goWork(id); }, refit: function () { refit(); }, thumb: thumb, pauseReel: function () { reelPaused = true; if (mv) mv.pause(); } };
  // One tile of the strip of painted thumbnails, as a background. r: the tile's width, as a share of a whole thumbnail. Without it the tile is wider than a thumbnail and crops it top and bottom
  function thumb(i, r) { var n = SN.projects.length; if (!r) return "background:#221e1a url('" + SN.resolve("media/gallery/thumbs.webp?v=20270102v45") + "') " + (i / (n - 1) * 100).toFixed(3) + "% 50% / " + n * 100 + "% auto no-repeat"; return "background:#221e1a url('" + SN.resolve("media/gallery/thumbs.webp?v=20270102v45") + "') " + ((i + (1 - r) / 2) / (n - r || 1) * 100).toFixed(3) + "% 0 / auto 100% no-repeat"; }
  WORKS.forEach(function (w) { w.bench = (SN.benches[w.p.bench] || SN.benches.proof)(ctx, w.p); });
  if (SN.atelier) EASEL = ROOMS[RM.atelier].bench = SN.atelier.room(ctx);
  function benchOf(k) { return ROOMS[k] && shown(ROOMS[k]).bench; }

  /* ---------------------------------------------------------------- building the world */
  function obj(o) { return '<div class="obj ' + o.cls + '" data-col="' + (o.col || "b") + '" data-row="' + (o.row || 0) + '" data-p="' + [o.x || 0, o.dz || 0, o.w || 0].join(",") + '"' + (o.of ? ' data-of="' + o.of + '"' : "") + ">" + o.html + "</div>"; }
  function link(l) { return '<a class="go" href="' + esc(l.href) + '" target="_blank" rel="noopener">' + esc(T(l.label)) + " ↗</a>"; }
  function roomHead(k) { return '<p class="room__no"><b>' + pad2(k) + "</b>" + esc(T(ROOMS[k].name)) + "</p>"; }

  function projectRoom(r, k) {
    var left = r.side === "left", tx = left ? 407 : -372, bx = left ? -227 : 262, many = r.works.length > 1, out = "";
    r.works.forEach(function (w, n) {
      var p = w.p, facts = (p.facts || []).slice(w.bench.gate ? 1 : 0, 3).map(function (f) { return "<li><b>" + fig(f.value) + "</b><span>" + esc(T(f.label)) + "</span></li>"; }).join("");
      var title = roomHead(k) + '<h2 id="h-' + k + (n ? "-" + n : "") + '">' + nb(T(w.headline)) + '</h2><p class="lead">' + esc(T(p.intro || p.summary)) + (p.room && p.room.note ? '<span class="sp">' + L(" ", "") + esc(T(p.room.note)) + "</span>" : "") + "</p>" + (facts ? '<ul class="facts">' + facts + "</ul>" : "") + '<div class="acts">' + (p.links || []).map(link).join("") + '<button type="button" class="go go--q" data-inspect="' + esc(p.id) + '">' + L("How it was made", "看制作细节") + "</button></div>";
      var away = n === r.at ? "" : " is-shelved";
      out += obj({ cls: "o-title" + away, col: "t", row: 0, x: tx, w: 410, dz: 0, of: many && p.id, html: title });
      if (many && !n) out += obj({ cls: "o-shelf", col: "s", row: 0, x: 18, w: 1190, dz: 30, html: shelf(r, k) });
      w.bench.objs().forEach(function (o) { o.x = (o.col === "t" ? tx : bx) + (o.x || 0); o.cls += away; o.of = many && p.id; out += obj(o); });
    });
    return out;
  }
  // The works that share a room: one is out, the others are a press away.
  function shelf(r, k) {
    return '<div class="shelf" role="group" aria-label="' + esc(T(r.name)) + '" style="--n:' + r.works.length + '">' + r.works.map(function (w, n) { return '<button type="button" data-pick="' + esc(w.p.id) + '" aria-pressed="' + (n === r.at) + '"><i style="' + thumb(w.i, .8) + '"></i><span>' + esc(T(w.name)) + "</span></button>"; }).join("") + "</div>";
  }
  function entryRoom() {
    var P = SN.person;
    return obj({ cls: "o-name", col: "t", row: 0, x: -372, w: 430, html: '<p class="role">' + esc(T(P.role)) + "</p><h1>" + esc(T(P.name)) + '<i aria-hidden="true"></i></h1><p class="say">' + clauses(T(P.headline)) + "</p>" }) +
      obj({ cls: "o-intro", col: "t", row: 1, x: -372, w: 430, html: '<p class="hook">' + esc(T(P.hook)) + '</p><div class="cta"><button type="button" class="btn btn--ink" data-go="1">' + L("Walk in", "走进展厅") + ICON.down + "</button><span>" + L("or just scroll", "或者直接滚动") + "</span></div>" }) +
      obj({ cls: "o-take", row: 0, x: 250, w: 730, html: '<h2 class="vh">' + L("Motion reel", "动效样片") + '</h2><div class="take" id="take"><div class="take__v" id="reel-v"></div><pre class="take__code" id="take-code" aria-hidden="true"></pre>' +
        '<div class="take__m"><p class="take__t"><b>' + L("Motion reel", "动效样片") + "</b><span>" + L("Rendered from code, 1080p60", "由代码渲染，1080p60") + '</span></p><p class="take__f" aria-hidden="true"><b id="reel-f">0001</b><span>/ ' + ((MEDIA.reel || {}).frames || "") + '</span></p><div class="take__b" id="reel-btn"></div></div><div class="take__w" id="reel-w"></div><div class="take__c" id="reel-bar" aria-hidden="true"></div></div>' });
  }
  function atelierRoom(k) { return EASEL ? EASEL.parts(k, roomHead(k)).map(obj).join("") : ""; }
  function contactRoom(k) {
    var C = SN.contact, mail = C.email.join("@"), wx = C.wechat.join(""), P = SN.person;
    return obj({ cls: "card o-contact", col: "b", row: 0, x: -243, w: 660, html: roomHead(k) + '<h2 id="h-' + k + '">' + nb(L("What’s your {project?}", "聊聊你的项目")) + '</h2><div class="brief" role="group" aria-label="' + L("Project type", "项目类型") + '">' +
        SN.offers.map(function (o, i) { return '<button type="button" data-service="' + i + '">' + esc(T(o.service)) + "</button>"; }).join("") + '</div><textarea id="brief-text" rows="7" maxlength="3000" autocomplete="off" aria-label="' + L("Edit the message", "编辑消息") + '"></textarea>' +
        '<div class="brief__h"><button type="button" class="btn btn--ink" id="brief-copy">' + ICON.copy + '<span aria-live="polite">' + L("Copy message", "复制消息") + "</span></button><p>" + L("Then send it by email or WeChat. Nothing is submitted here.", "复制后发到邮箱或微信即可，内容只留在当前页面。") + "</p></div>" +
        '<div class="links"><a href="mailto:' + esc(mail) + '">' + ICON.mail + "<span>" + esc(mail) + '</span></a><div class="wx"><button type="button" id="wechat-copy">' + ICON.wechat + '<span aria-live="polite">' + L("WeChat ", "微信 ") + esc(wx) + "</span></button></div>" +
        SN.links.map(function (l) { return '<a href="' + esc(l.href) + '" target="_blank" rel="noopener">' + (ICON[l.id] || "") + "<span>" + esc(l.label) + "</span></a>"; }).join("") + "</div>" }) +
      obj({ cls: "o-offer", col: "t", row: 0, x: 358, w: 440, dz: -50, html: '<div id="offer" aria-live="polite"></div>' }) +
      obj({ cls: "o-about", col: "t", row: 1, x: 358, w: 440, dz: 60, html: "<p>" + esc(T(P.method)) + '</p><p><b>' + L("Background", "背景") + "</b> " + esc(T(P.study)) + L(". ", "。") + esc(T(P.ear)) + "</p><p>" + esc(T(SN.mode)) + L(". ", "。") + esc(T(SN.seeking)) + "</p>" });
  }

  var OBJS = [];
  function buildWorld() {
    $("#world").innerHTML = ROOMS.map(function (r, k) {
      var inner = r.kind === "entry" ? entryRoom() : r.kind === "project" ? projectRoom(r, k) : r.kind === "atelier" ? atelierRoom(k) : contactRoom(k);
      return '<section class="room room--' + r.kind + (r.side === "left" ? " room--flip" : "") + (r.works && r.works.length > 1 ? " room--shelf" : "") + '" id="stop-' + k + '" data-r="' + k + '" data-tone="' + r.tone + '"' + (k ? ' aria-labelledby="h-' + k + '"' : ' aria-label="' + esc(T(r.name)) + '"') + '><div class="room__in">' + inner + "</div></section>";
    }).join("");
    OBJS = $$("#world .obj").map(function (el) {
      var q = el.dataset.p.split(",").map(Number), room = +el.closest(".room").dataset.r;
      return { el: el, room: room, col: el.dataset.col, row: +el.dataset.row, x: q[0], y: 0, dz: q[1], w: q[2], z: roomZ(room) + q[1], ow: 0, oh: 0, card: el.classList.contains("card"), on: null, live: null, st: {}, of: el.dataset.of || "", take: el.classList.contains("o-take"), fold: PLAN[room] || null, box: { l: 0, t: 0, w: 0, h: 0, cx: 0, cy: 0, i: 0, n: 1, u: 1 } };
    });
    // Paint order never changes while moving: cards hung deeper go first.
    OBJS.slice().sort(function (a, b) { return b.z - a.z; }).forEach(function (o, i) { o.el.style.zIndex = i + 1; });
    bindBrief(); buildReel();
    WORKS.forEach(function (w) { w.bench.bind(); }); if (EASEL) EASEL.bind();
    ACT = -1; observe();
  }

  /* ---------------------------------------------------------------- brief. Typed text stays in this tab's memory */
  var offer = 0, drafts = Object.create(null);
  function chooseOffer(k) {
    var o = SN.offers[k]; if (!o) return; offer = k; var t = $("#brief-text"), c = $("#brief-copy");
    $$("[data-service]").forEach(function (b) { b.setAttribute("aria-pressed", String(+b.dataset.service === k)); });
    t.value = drafts[o.id + lang] == null ? T(o.message) : drafts[o.id + lang]; t.scrollTop = 0; c.disabled = !t.value.trim();
    $("#offer").innerHTML = "<h3>" + esc(T(o.title)) + '</h3><p class="tag">' + esc(T(o.tag)) + '</p><p class="b">' + esc(T(o.body)) + "</p><ul>" + o.points.map(function (q) { return "<li>" + esc(T(q)) + "</li>"; }).join("") + "</ul>";
  }
  function bindBrief() {
    chooseOffer(offer); var t = $("#brief-text"), c = $("#brief-copy"), w = $("#wechat-copy");
    $$("[data-service]").forEach(function (b) { b.addEventListener("click", function () { sfx("tap"); chooseOffer(+b.dataset.service); refit(); }); });
    t.addEventListener("input", function () { drafts[SN.offers[offer].id + lang] = t.value; c.disabled = !t.value.trim(); });
    c.addEventListener("click", function () { copyText(c, t.value, L("Message copied", "消息已复制"), t); });
    w.addEventListener("click", function () { copyText(w, SN.contact.wechat.join(""), L("ID copied", "微信号已复制")); });
  }
  function copyText(btn, text, ok, field) {
    var s = $("span", btn); if (!btn.label) btn.label = s.textContent; paper();
    function done(yes) { clearTimeout(btn.t); btn.classList.toggle("is-done", yes); s.textContent = yes ? ok : L("Select and copy", "请选中并复制"); btn.t = setTimeout(function () { btn.classList.remove("is-done"); s.textContent = btn.label; }, 2400); }
    function manual() {
      var f = field || $(".share-url", btn.parentNode); if (!f) { f = document.createElement("input"); f.className = "share-url"; f.readOnly = true; f.setAttribute("aria-label", btn.label); btn.parentNode.appendChild(f); f.addEventListener("blur", function () { f.remove(); }); }
      if (!field) f.value = text; f.focus({ preventScroll: true }); f.select(); var y = false; try { y = document.execCommand("copy"); } catch (e) { /* the text stays selected */ } if (y && !field) { f.remove(); btn.focus({ preventScroll: true }); } done(y);
    }
    function paper() { sfx("paper"); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, manual); else manual();
  }

  /* ---------------------------------------------------------------- entry: the reel and its layers
     The markup lays the four layers out and carries the controls. In the corridor take.js draws them as plates of
     glass in the same places; everywhere else this markup is the picture. */
  var mv = null, reelVis = false, reelPaused = REDUCED || !!(navigator.connection && navigator.connection.saveData), engine = SN.project("motion-engine"), MEDIA = (engine && engine.media) || {}, reelPlace = null;
  function buildReel() {
    var host = $("#reel-v"), bar = $("#reel-bar"), wv = $("#reel-w"), R = MEDIA.reel; if (!host || !MEDIA.video) return;
    var v = document.createElement("video"), keep = mv ? { t: mv.currentTime, m: mv.muted } : { t: 0, m: true }; if (mv) mv.pause();
    v.playsInline = true; v.loop = true; v.muted = keep.m; v.preload = "metadata"; v.poster = SN.resolve(MEDIA.poster); v.setAttribute("aria-label", L("18-second motion reel", "18 秒动效样片")); v.src = SN.resolve(MEDIA.video); if (keep.t) v.addEventListener("loadedmetadata", function () { v.currentTime = keep.t; }, { once: true });
    mv = v; host.appendChild(v);
    function chapter(n) { var c = 0; R.chapters.forEach(function (x, i) { if (x.f <= n) c = i; }); return c; }
    var bars = '<svg aria-hidden="true" viewBox="0 0 ' + MEDIA.waveform.length * 4 + ' 60" preserveAspectRatio="none"><path vector-effect="non-scaling-stroke" d="' + MEDIA.waveform.map(function (a, i) { var h = 2 + a * .54; return "M" + (i * 4 + 2) + " " + (30 - h / 2).toFixed(1) + "v" + h.toFixed(1); }).join("") + '"/></svg>', film = MEDIA.strip ? '<i class="film" style="background-image:url(' + SN.resolve(MEDIA.strip) + ')"></i>' : "";
    wv.innerHTML = film + bars + '<div class="take__on"><div>' + film + bars + '</div></div>';
    $("#reel-btn").innerHTML = '<button type="button" id="r-play"></button><button type="button" id="r-snd"></button>';
    bar.innerHTML = R.chapters.map(function (c, i) { return '<span style="left:' + (c.f / R.frames * 100).toFixed(2) + '%">' + esc(T(c.short)) + "</span>"; }).join("");
    var num = $("#reel-f"), on = $(".take__on", wv), inner = on.firstChild, code = $("#take-code"), chap = -1, marks = $$("span", bar);
    // f: the frame on show. pic: there is a new picture for the plates
    function paint(f, pic) {
      f = clamp(Math.floor(f), 0, R.frames - 1); num.textContent = String(f + 1).padStart(4, "0"); if (v.paused) wv.setAttribute("aria-valuenow", f + 1); var c = chapter(f), take = FIELD && FIELD.take;
      if (c !== chap) { chap = c; code.innerHTML = window.SNTake ? window.SNTake.html(R, c) : ""; marks.forEach(function (b, i) { b.classList.toggle("is-on", i === c); }); }
      if (!html.classList.contains("is-gl")) { var p = f / R.frames * 100; on.style.transform = "translate3d(" + (p - 100).toFixed(2) + "%,0,0)"; inner.style.transform = "translate3d(" + (100 - p).toFixed(2) + "%,0,0)"; }
      if (take) { if (pic && v.readyState >= 2) take.frame(v, f); else take.seek(f); }
    }
    function sync() { var b = $("#r-play"); b.innerHTML = v.paused ? ICON.play : ICON.pause; b.setAttribute("aria-label", v.paused ? L("Play reel", "播放样片") : L("Pause reel", "暂停样片")); }
    function sound() { var b = $("#r-snd"); b.innerHTML = v.muted ? ICON.off : ICON.on; b.setAttribute("aria-label", v.muted ? L("Unmute", "取消静音") : L("Mute", "静音")); }
    function toggle() { reelPaused = !v.paused; if (reelPaused) v.pause(); else playReel(); }
    host.addEventListener("click", toggle); $("#r-play").addEventListener("click", toggle); $("#r-snd").addEventListener("click", function () { v.muted = !v.muted; sound(); });
    // the sound is the reel's scrubber, for the pointer and for the keyboard
    wv.tabIndex = 0; wv.setAttribute("role", "slider"); wv.setAttribute("aria-label", L("Position in the reel", "样片位置")); wv.setAttribute("aria-valuemin", 1); wv.setAttribute("aria-valuemax", R.frames);
    wv.addEventListener("keydown", function (e) { var d = { ArrowRight: 30, ArrowLeft: -30 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); v.pause(); reelPaused = true; want = clamp(v.currentTime + d / R.fps, 0, R.frames / R.fps - .02); seek(); });
    // drag anywhere on the sound to scrub: the next seek waits for the last one, so a drag never queues up
    var want = -1, held = false, seek = function () { if (want < 0 || v.seeking || !v.readyState) return; v.currentTime = want; want = -1; };
    function at(e) { var b = wv.getBoundingClientRect(), t = clamp((e.clientX - b.left) / b.width, 0, .9995) * R.frames; want = (Math.floor(t) + .5) / R.fps; paint(t); seek(); }
    wv.addEventListener("pointerdown", function (e) { if (e.button) return; e.preventDefault(); wv.setPointerCapture(e.pointerId); held = true; v.pause(); at(e); }); wv.addEventListener("pointermove", function (e) { if (held) at(e); });
    var drop = function () { if (!held) return; held = false; seek(); if (!reelPaused) playReel(); }; wv.addEventListener("pointerup", drop); wv.addEventListener("pointercancel", drop);
    host.addEventListener("pointermove", function (e) { if (e.pointerType === "touch" || !FIELD || !FIELD.take || !MODE3D) return; var b = host.getBoundingClientRect(); FIELD.take.point((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height); });
    host.addEventListener("pointerleave", function () { if (FIELD && FIELD.take) FIELD.take.point(null); });
    v.addEventListener("play", sync); v.addEventListener("pause", sync); v.addEventListener("seeked", function () { if (want >= 0) seek(); if (!MOVING) paint(v.currentTime * R.fps, true); }); v.addEventListener("loadeddata", function () { if (!MOVING && v.currentTime > 0) paint(v.currentTime * R.fps, true); });
    if (v.requestVideoFrameCallback) { var tick = function (_, m) { if (v !== mv) return; if (!MOVING && !held) paint(m.mediaTime * R.fps + .01, true); v.requestVideoFrameCallback(tick); }; v.requestVideoFrameCallback(tick); } else v.addEventListener("timeupdate", function () { if (!MOVING) paint(v.currentTime * R.fps, true); });
    sync(); sound(); paint(keep.t * R.fps); reelVis = false;
    // hand the resting places to the plates, in page pixels from the corridor's axis
    reelPlace = function () {
      var take = FIELD && FIELD.take, o = OBJS.filter(function (x) { return x.take; })[0]; if (!take || !o || !MODE3D) return;
      function box(e) { return inside(o, e); }
      take.place({ pic: box(host), code: box(code), wave: box(wv), u: U });
    };
  }
  var reelTimer = 0;
  function playReel() { if (!mv || document.hidden) return; var q = mv.play(); if (q && q.catch) q.catch(function () { /* the play button stays available */ }); }
  function reelVisible(on) {
    if (!mv || on === reelVis) return; reelVis = on; clearTimeout(reelTimer);
    if (on && !reelPaused) {
      reelTimer = setTimeout(function () { if (reelVis && !reelPaused && !MOVING) playReel(); else if (reelVis && !reelPaused) { reelVis = false; } }, MOVING ? 220 : 0);
    } else {
      reelTimer = setTimeout(function () { if (!reelVis && mv && !mv.paused) mv.pause(); }, MOVING ? 180 : 0);
    }
  }
  document.addEventListener("visibilitychange", function () { studio(); if (!mv) return; if (document.hidden) mv.pause(); else if (reelVis && !reelPaused) playReel(); });

  /* ---------------------------------------------------------------- jumps */
  document.addEventListener("click", function (e) {
    var g = e.target.closest && e.target.closest("[data-go]"); if (!g) return;
    e.preventDefault(); if (!drawer.hidden) closeWork(true); closeDir(true); sfx("tap"); goRoom(+g.dataset.go);
  });

  /* A shared room has one piece out. Taking another from the shelf changes the cards, and with them the room: its
     portal, its skirting and the two pictures on its walls are the piece's own. Only buffers are refilled for that. */
  function pick(k, n, quiet) {
    var r = ROOMS[k]; if (!r || !r.works || n === r.at || !r.works[n]) return false; var old = benchOf(k), sec = $("#stop-" + k), live = MODE3D ? ACT === k : sec.inview, dir = n > r.at ? 1 : -1;
    if (live && old) old.leave(); r.at = n; var id = shown(r).p.id;
    OBJS.forEach(function (o) { if (o.room === k && o.of) o.el.classList.toggle("is-shelved", o.of !== id); }); sec.setAttribute("aria-labelledby", "h-" + k + (n ? "-" + n : ""));
    $$("[data-pick]", sec).forEach(function (b) { var me = b.dataset.pick === id, s = b.parentElement; b.setAttribute("aria-pressed", String(me)); if (me && !MODE3D) s.scrollLeft = b.offsetLeft - (s.clientWidth - b.offsetWidth) / 2; });
    dress(); refit(); if (live) benchOf(k).enter(); curRoom = -1; if (MODE3D) { if (!quiet) remember(k); } else if (!quiet) replaceURL(hashOf(k));
    if (!quiet && !REDUCED) OBJS.forEach(function (o) { if (o.room === k && o.of === id && o.oh && o.el.animate) { var u = MODE3D ? 16 * U : 16; o.el.animate([{ opacity: 0, transform: "perspective(1400px) translate3d(" + dir * (o.col === "t" ? 1 : 3) * u + "px,0," + (-9 * u) + "px) rotateY(" + (o.col === "t" ? 0 : dir * -11) + "deg)" }, { opacity: 1, transform: "perspective(1400px) translate3d(0,0,0) rotateY(0deg)" }], { duration: 420, delay: o.row * 50, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" }); } });
    return true;
  }
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-pick]"); if (!b) return; var w = workOf(b.dataset.pick); if (pick(w.room, w.n)) sfx("detent"); });
  function goWork(id, now) { var w = workOf(id); if (!w) return; pick(w.room, w.n, true); goRoom(w.room, now); }

  // A picture on the wall, or its button in a project's details, leads to the easel with that drawing on it.
  function toEasel(id) { if (!EASEL) return; SN.atelier.show(id); sfx("tap"); goRoom(RM.atelier); }
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-paint]"); if (!b) return; closeWork(true); toEasel(b.dataset.paint); });
  // The easel's one switch. In the corridor it is on while the camera rests in the room, in a column while it is in view.
  function studio() { if (EASEL) SN.atelier.wake(!covered() && !document.hidden && (MODE3D ? !MOVING && Math.round(nav.p) === RM.atelier : EASEL.inview)); }

  // Something lies over the page and takes the wheel, the keys and the drag: the drawer, the directory or the viewer.
  function covered() { return !drawer.hidden || !dir.hidden || SN.viewer.on; }

  /* ---------------------------------------------------------------- project drawer */
  var drawer = $("#drawer"), lastFocus = null, cur = -1;
  function sec(t, body) { return '<section class="dr__sec"><h3>' + t + "</h3>" + body + "</section>"; }
  function workHTML(i) {
    var p = SN.projects[i], M = p.media || {}, notes = (M.screen || {}).notes, s = p.cover ? '<img class="dr__c" src="' + SN.resolve(p.cover) + '" alt="" decoding="async">' : "";
    s += '<p class="dr__k">' + esc(T(p.status || p.short || "")) + '</p><h2 class="dr__h" id="dr-h">' + esc(T(p.title)) + "</h2>" + (p.client ? '<p class="dr__k">' + L("Client: ", "客户：") + esc(T(p.client)) + "</p>" : "") + '<p class="dr__p">' + esc(T(p.summary)) + "</p>";
    if (notes) s += sec(L("How it was made", "制作细节"), "<ul>" + notes.map(function (n) { return "<li><b>" + esc(T(n.k)) + "</b>" + L(": ", "：") + esc(T(n.v)) + "</li>"; }).join("") + "</ul>");
    if (p.facts) s += sec(L("Figures", "数字"), '<ul class="dr__facts">' + p.facts.map(function (f) { return "<li><b>" + fig(f.value) + "</b><span>" + esc(T(f.means || f.label)) + "</span></li>"; }).join("") + "</ul>");
    if (p.provenance) s += sec(L("Status and demo data", "使用状态与演示数据"), "<ul><li>" + esc(T(p.provenance.live)) + "</li><li>" + esc(T(p.provenance.demo)) + "</li></ul>");
    if (p.surfaces) s += sec(L("What is live", "已上线"), "<ul>" + p.surfaces.map(function (x) { return "<li>" + esc(T(x)) + "</li>"; }).join("") + "</ul>");
    if (p.features) s += sec(L("What it does", "它做什么"), "<ul>" + p.features.map(function (x) { return "<li>" + esc(T(x)) + "</li>"; }).join("") + "</ul>");
    if (p.indexes) s += sec(L("The two indexes", "两个库"), "<ul>" + p.indexes.map(function (x) { return "<li><b>" + esc(T(x.name)) + "</b>" + L(": ", "：") + esc(T(x.holds)) + "</li>"; }).join("") + "</ul>");
    if (p.retro) s += sec(L("Honest retro", "诚实复盘"), "<ul>" + [["Shipped", "上线", "shipped"], ["Observed", "观察", "observed"], ["Lesson", "结论", "lesson"]].map(function (x) { return "<li><b>" + L(x[0], x[1]) + "</b>" + L(": ", "：") + esc(T(p.retro[x[2]])) + "</li>"; }).join("") + "</ul>");
    if (p.evidence) s += sec(L("What you can check", "你能验证什么"), "<p>" + esc(T(p.evidence.how)) + "</p>" + (p.links ? '<div class="acts">' + p.links.map(link).join("") + "</div>" : ""));
    if (p.stack) s += sec(L("Stack", "技术栈"), '<p class="dr__stack">' + p.stack.map(esc).join(", ") + "</p>");
    return s + '<div class="acts dr__end"><button type="button" class="go" data-paint="' + esc(p.id) + '">' + L("Paint its drawing", "给它的图稿上色") + ' →</button><button type="button" class="go go--q" id="share-work"><span>' + L("Copy link", "复制链接") + "</span></button></div>";
  }
  function renderWork(i) {
    var body = $("#dr-body"); cur = i; $("#dr-k").textContent = T(wingOf(SN.projects[i].wing).name); $("#dr-x").textContent = L("Close", "关闭"); body.innerHTML = workHTML(i); body.scrollTop = 0;
    $("#share-work").addEventListener("click", function () { var u = new URL("./", $('link[rel="canonical"]').href); u.searchParams.set("lang", lang); u.hash = "work/" + SN.projects[cur].id; copyText(this, u.href, L("Link copied", "链接已复制")); });
  }
  function openWork(i, from) { lastFocus = from || document.activeElement; renderWork(i); drawer.hidden = false; studio(); html.classList.add("has-drawer"); sfx("paper"); requestAnimationFrame(function () { drawer.classList.add("is-open"); $(".drawer__panel").focus({ preventScroll: true }); }); }
  function closeWork(quiet) {
    if (drawer.hidden) return; drawer.classList.remove("is-open"); html.classList.remove("has-drawer"); setTimeout(function () { if (!drawer.classList.contains("is-open")) { drawer.hidden = true; studio(); } }, REDUCED ? 0 : 320);
    cur = -1; if (!quiet && lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }
  $$("[data-close]", drawer).forEach(function (e) { e.addEventListener("click", function () { closeWork(); }); });
  function trap(e, root) { var f = $$("button, a[href], input, [tabindex='0']", root).filter(function (x) { return x.offsetParent && !x.disabled; }); if (!f.length) return; var a = document.activeElement; if (e.shiftKey && (a === f[0] || a === root)) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } }
  drawer.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.preventDefault(); closeWork(); } else if (e.key === "Tab") trap(e, $(".drawer__panel")); });
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-inspect]"); if (!b) return; var i = SN.projects.findIndex(function (p) { return p.id === b.dataset.inspect; }); if (i >= 0) openWork(i, b); });

  /* ---------------------------------------------------------------- measuring */
  var TOP = 56, FOOT = 64, W = 0, H = 0, U = 1, CX = 0, CY = 0, MODE = "", MODE3D = false, ROOMTOP = [], DOCH = 0;
  function pref(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function setPref(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage may be blocked */ } }
  function wantMode() { var w = WIDE.matches, p = pref(w ? "sn4-view" : "sn4-mview"); if (p === "flat" || (!p && REDUCED)) return "flat"; return w ? "3d" : "pocket"; }
  // In the column views the light changes between the last loose text of one room and the first of the next.
  var SWITCH = [];
  function switches() {
    SWITCH = ROOMS.map(function (r, j) {
      var top = ROOMTOP[j], end = -1e9; OBJS.forEach(function (o) { if (!o.oh) return; if (o.room === j) top = Math.min(top === ROOMTOP[j] ? 1e9 : top, o.top); if (o.room === j - 1 && !o.card) end = Math.max(end, o.top + o.oh); });
      return { top: top, at: Math.min(H * .88, H * .5 + (top - end) / 2) };
    });
  }
  function docTop(el) { var y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; }
  function measure() {
    W = window.innerWidth; H = window.innerHeight; U = clamp(Math.min(W / 1360, (H - 72) / 800), .5, 1.6);
    html.style.fontSize = MODE3D ? (16 * U).toFixed(3) + "px" : "";                 // the rooms are set in rem, so they scale by layout and stay sharp
    CX = W / 2; CY = TOP + (H - TOP - FOOT) / 2;
    OBJS.forEach(function (o) { var s = o.el.style; s.width = MODE3D && o.w ? o.w / 16 + "rem" : ""; s.minHeight = ""; s.left = s.top = s.transformOrigin = ""; });
    ROOMS.forEach(function (r, k) { var b = benchOf(k); if (b && b.fit) b.fit(); });
    OBJS.forEach(function (o) { o.ow = o.el.offsetWidth; o.oh = o.el.offsetHeight; });
    if (MODE3D) for (var k = 0; k < N; k++) hangRoom(OBJS.filter(function (o) { return o.room === k && o.oh; }));    // a card that is switched off takes no room
    else OBJS.forEach(function (o) { o.top = docTop(o.el); });
    ROOMTOP = $$("#world .room").map(function (r) { return MODE3D ? 0 : docTop(r); });
    if (!MODE3D) switches();
    $("#spacer").style.height = MODE3D ? LAST * SCROLL + H + "px" : "0";
    DOCH = html.scrollHeight;
    if (reelPlace) reelPlace();
    if (FIELD) { FIELD.resize(W, H); plates(); }
  }
  // Rows of one column are stacked with an even gap and centred on the axis. Cards in a row share its height.
  function hangRoom(all) {
    var on = function (c) { return all.filter(function (o) { return o.col === c; }); }, low = on("s"), band = low.length ? low[0].oh + 18 * U : 0;
    all.forEach(function (o, i) { o.box.i = i; o.box.n = all.length; }); stack(on("t"), band); stack(on("b"), band); if (band) stack(low, 0, H - FOOT - CY - low[0].oh);
  }
  // band: what the shelf takes off the bottom. at: a fixed top edge instead of the middle
  function stack(list, band, at) {
    if (!list.length) return; var gap = 20 * U, rows = [];
    list.forEach(function (o) { (rows[o.row] = rows[o.row] || []).push(o); }); rows = rows.filter(Boolean);
    var hs = rows.map(function (r) { return Math.max.apply(0, r.map(function (o) { return o.oh; })); }), y = -(hs.reduce(function (a, b) { return a + b; }, 0) + gap * (rows.length - 1) + band) / 2;
    y = at == null ? Math.max(y, TOP + 10 - CY) : at;
    rows.forEach(function (r, i) {
      r.forEach(function (o) { if (r.length > 1) { o.el.style.minHeight = hs[i] + "px"; o.oh = hs[i]; } o.y = (y + hs[i] / 2) / U; if (r.length > 1 || o.oh === hs[i]) o.y = (y + o.oh / 2) / U; o.left = Math.round(CX + o.x * U - o.ow / 2); o.topPx = Math.round(CY + y); o.el.style.left = o.left + "px"; o.el.style.top = o.topPx + "px"; o.el.style.transformOrigin = (CX - o.left) + "px " + (CY - o.topPx) + "px";
        var b = o.box; b.l = o.left - CX; b.t = o.topPx - CY; b.w = o.ow; b.h = o.oh; b.cx = b.l + b.w / 2; b.cy = b.t + b.h / 2; b.u = U; });
      y += hs[i] + gap;
    });
  }
  // Where a part of an object sits, from the corridor's axis, without reading a transform.
  function inside(o, e) { var w = e.offsetWidth, h = e.offsetHeight, x = o.left, y = o.topPx; for (var n = e; n && n !== o.el; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return { x: Math.round(x) + w / 2 - CX, y: Math.round(y) + h / 2 - CY, w: w, h: h }; }
  function plates() {
    if (!FIELD) return; if (!MODE3D) { FIELD.setPlates([]); FIELD.setClearings([]); return; }
    var fixed = [$("#rail"), $(".top")].map(function (e) { var b = e.getBoundingClientRect(), low = e.id === "rail"; return { fixed: 1, x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width * (low ? .7 : 1), h: b.height * (low ? .6 : 1), a: low ? .74 : .92 }; });
    FIELD.setClearings(OBJS.filter(function (o) { return !o.card && !o.take && o.oh; }).map(function (o) { var q = (F + o.dz) / F; return { x: o.x * q, y: o.y * q, z: o.z, w: o.ow / U * q, h: o.oh / U * q, rest: F + o.dz }; }).concat(fixed, OBJS.filter(function (o) { return o.take && o.left != null; }).map(function (o) { var b = inside(o, $(".take__m", o.el)); return { x: b.x / U, y: b.y / U, z: o.z, w: b.w / U, h: b.h / U, rest: F }; })));
    FIELD.setPlates(OBJS.filter(function (o) { return o.card && o.oh; }).map(function (o) { var q = (F + o.dz) / F; return { room: o.room, x: o.x * q, y: o.y * q, z: o.z, w: o.ow / U * q, h: o.oh / U * q, ink: o.el.classList.contains("card--ink"), rest: F + o.dz }; }));
  }
  function refit() { measure(); OBJS.forEach(function (o) { o.st = {}; o.on = null; }); REST = null; kick(); }

  /* ---------------------------------------------------------------- the camera */
  // p: position in rooms · v: velocity in rooms per second · t: goal · s: the goal after a short low-pass
  var nav = { p: 0, v: 0, t: 0, s: 0, w: 9, mode: "rest", last: -1e9, dir: 0, timer: 0 }, IDLE = 480, GAIN = 1 / 480, SCROLL = 640;
  var cam = { z: 0, x: 0, y: 0, tx: 0, ty: 0, f: F, breath: 0 }, MOVING = false, DETENT = .5;
  // Rooms are wells in the track: the same travel moves the camera less near a focal plane and more in between.
  function track(p) { var k = Math.round(p), u = p - k; return (k + u - DETENT * Math.sin(6.283185 * u) / 6.283185) * S; }
  function integrate(dt) {
    var n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, arriving = nav.mode === "settle" || nav.mode === "go";
    for (var i = 0; i < n; i++) { nav.s += (nav.t - nav.s) * (1 - Math.exp(-h / .045)); var x = nav.p - nav.s, w = nav.w; if (arriving && nav.v * x <= 0) { var c = Math.max(0, 1 - Math.abs(nav.t - nav.p) / .16); w *= 1 + 1.3 * c * c; } /* stiffer over the last sixth, so text comes to rest without a long tail */ var e = Math.exp(-w * h), q = (nav.v + w * x) * h; nav.p = nav.s + (x + q) * e; nav.v = (nav.v - w * q) * e; }
    if (Math.abs(nav.t - nav.p) < 5e-4 && Math.abs(nav.v) < 6e-3) { nav.p = nav.s = nav.t; nav.v = 0; }
  }
  function push(d, rate) {
    // Taking over from a glide starts from where the camera would coast to, so there is no jump.
    if (nav.mode !== "free") { nav.t = nav.s = nav.p + nav.v / nav.w; nav.mode = "free"; }
    nav.w = rate || 9; nav.dir = d > 0 ? 1 : -1; nav.last = performance.now(); nav.t = clamp(clamp(nav.t + d, nav.p - 2.6, nav.p + 2.6), 0, LAST); armSettle(); kick();
  }
  function armSettle() { clearTimeout(nav.timer); nav.timer = setTimeout(settle, IDLE); }
  function settle() {
    if (!MODE3D || nav.mode === "go" || nav.hold) return; var idle = performance.now() - nav.last;
    if (idle < IDLE - 2 || Math.abs(nav.v) > .03) { clearTimeout(nav.timer); nav.timer = setTimeout(settle, Math.max(40, IDLE - idle)); return; }
    var k = Math.round(nav.p), u = nav.p - k; if (Math.abs(u) < 1e-3) return;
    if (Math.abs(u) > .1 && u * nav.dir > 0) k += nav.dir;                          // carry on the way the visitor was heading
    nav.mode = "settle"; nav.t = clamp(k, 0, LAST); nav.w = 4.4; kick();
  }
  // In a column a room on the way can still grow while its data arrives, so a jump is held to its room until it has settled
  // or the visitor takes over.
  var landing = null;
  function land(now) { var k = landing.k, off = landing.off == null ? MODE === "flat" ? -55 : -14 : landing.off; window.scrollTo({ top: k || landing.off ? Math.max(0, ROOMTOP[k] + off) : 0, behavior: now || REDUCED ? "auto" : "smooth" }); kick(); }
  ["wheel", "touchstart", "pointerdown", "keydown"].forEach(function (e) { window.addEventListener(e, function () { landing = null; }, { passive: true, capture: true }); });
  function goRoom(k, now) {
    k = clamp(Math.round(k), 0, LAST);
    if (!MODE3D) { landing = { k: k, now: now, until: performance.now() + 5000 }; land(now); return; }
    clearTimeout(nav.timer); nav.mode = "go"; nav.t = k; nav.w = 6 / (1 + .12 * Math.max(0, Math.abs(k - nav.p) - 1));
    if (now || REDUCED) { nav.p = nav.s = k; nav.v = 0; cam.z = track(k); } kick();
  }
  function goal() { return clamp(Math.round(nav.mode === "free" ? nav.p : nav.t), 0, LAST); }

  function scrollable(el, dy) { for (; el && el !== document.body; el = el.parentElement) { if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY) && (dy < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1)) return true; } return false; }
  window.addEventListener("wheel", function (e) {
    if (!MODE3D || e.ctrlKey || covered()) return; var d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX; if (scrollable(e.target, d)) return;
    e.preventDefault(); if (!d) return; d *= e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? 600 : 1; d = clamp(d, -220, 220);
    if (REDUCED) { nav.acc = (performance.now() - nav.last > 300 ? 0 : nav.acc || 0) + d; nav.last = performance.now(); if (Math.abs(nav.acc) > 90) { goRoom(goal() + (nav.acc > 0 ? 1 : -1)); nav.acc = 0; } return; }
    push(d * GAIN);
  }, { passive: false });
  // Native scrolling still works for touch, scrollbars and assistive tech. The page offset maps to the same goal.
  var own = -1;
  function syncScroll() { if (!MODE3D) return; var y = Math.round(nav.p * SCROLL); if (Math.abs(window.scrollY - y) > 1) { own = y; window.scrollTo(0, y); } }
  window.addEventListener("scroll", function () {
    if (!MODE3D) { kick(); return; } var y = window.scrollY; if (Math.abs(y - own) < 2) return; own = y;
    var d = y / SCROLL - nav.t; if (Math.abs(d) > .002) { nav.mode = "free"; nav.w = 12; nav.dir = d > 0 ? 1 : -1; nav.last = performance.now(); nav.t = clamp(y / SCROLL, 0, LAST); armSettle(); kick(); }
  }, { passive: true });
  // Drag the empty space to push the camera.
  (function () {
    var from = null;
    window.addEventListener("pointerdown", function (e) { if (!MODE3D || REDUCED || e.button || e.pointerType === "touch" || covered() || (e.target.closest && e.target.closest(".obj, #hud"))) return; from = { x: e.clientX, y: e.clientY, l: e.clientY, t: performance.now(), t0: performance.now(), v: 0, far: 0 }; nav.hold = true; html.classList.add("is-drag"); e.preventDefault(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); });
    window.addEventListener("pointermove", function (e) { if (!from) return; var n = performance.now(), d = from.l - e.clientY; from.v = from.v * .7 + d / Math.max(4, n - from.t) * .3; from.l = e.clientY; from.t = n; from.far = Math.max(from.far, Math.abs(e.clientX - from.x) + Math.abs(e.clientY - from.y)); if (from.far > 5 && d) push(d / 420, 14); });
    var end = function (e) {
      if (!from) return; var g = from, v = g.v; from = null; nav.hold = false; html.classList.remove("is-drag");
      if (g.far <= 5) { if (e.type === "pointerup" && performance.now() - g.t0 < 600) { var w = frameAt(e.clientX, e.clientY); if (w) { toEasel(SN.projects[w.go].id); return; } } armSettle(); return; }
      push(clamp(v * .5, -.9, .9) || 1e-6, 7);
    }; window.addEventListener("pointerup", end); window.addEventListener("pointercancel", end); window.addEventListener("blur", end);
  })();
  // Which picture on the wall is under this point, if the page has nothing in front of it.
  var SNAP = null;
  function frameAt(x, y) { return MODE3D && LIT && SNAP && FIELD && FIELD.wall && FIELD.wall.ready && EASEL ? FIELD.wall.hit(SNAP, x, y) : null; }
  function hover(w) {
    var t = w ? SN.projects[w.go] : null; if (!FIELD || !FIELD.wall || !FIELD.wall.hover(w)) return; html.classList.toggle("is-frame", !!w); kick();
    tip(!t ? "" : w.all ? L("Click to open the atelier", "点击走进画室") : L("Click to paint it: ", "点击去上色：") + T(WORKS[w.go].name));
  }
  window.addEventListener("pointermove", function (e) {
    if (!MODE3D || e.pointerType === "touch") return; if (!nav.hold && !covered()) hover(Math.abs(nav.v) < 1.2 && !(e.target.closest && e.target.closest(".obj, #hud, .drawer")) ? frameAt(e.clientX, e.clientY) : null);
    if (REDUCED) return;
    // while the easel is being painted the corridor holds still, so the two never share a frame
    if (EASEL && SN.atelier.holding()) { if (cam.tx !== cam.x || cam.ty !== cam.y) { cam.tx = cam.x; cam.ty = cam.y; } return; }
    cam.tx = (e.clientX / W - .5) * 90; cam.ty = (e.clientY / H - .5) * 56; kick();
  }, { passive: true });
  document.addEventListener("keydown", function (e) {
    if (covered() || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return; var t = e.target, tag = t.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t.getAttribute && /^(slider|radio)$/.test(t.getAttribute("role") || ""))) return;
    var k = MODE3D ? goal() : roomNow(), d = { j: 1, "]": 1, k: -1, "[": -1 }[e.key]; if (MODE3D) d = d || { ArrowDown: 1, PageDown: 1, ArrowRight: 1, ArrowUp: -1, PageUp: -1, ArrowLeft: -1 }[e.key] || (e.key === " " && tag !== "BUTTON" && tag !== "A" ? (e.shiftKey ? -1 : 1) : 0);
    if (d) { e.preventDefault(); if (e.repeat && MODE3D && Math.abs(nav.p - nav.t) > .55) return; goRoom(k + d); } else if (MODE3D && e.key === "Home") { e.preventDefault(); goRoom(0); } else if (MODE3D && e.key === "End") { e.preventDefault(); goRoom(LAST); }
  });
  // Keyboard focus carries the camera to the room that holds the focused control.
  document.addEventListener("focusin", function (e) { if (!MODE3D) return; var o = e.target.closest && e.target.closest(".room"); if (o && +o.dataset.r !== goal()) goRoom(+o.dataset.r); });
  $("#world").addEventListener("scroll", function () { if (MODE3D) this.scrollTop = this.scrollLeft = 0; });

  /* ---------------------------------------------------------------- projection: transform and opacity only */
  function put(o, k, v) { if (o.st[k] !== v) { o.st[k] = v; o.el.style[k] = v; } }
  // Leaving takes PASS units of travel. The cards drift along with the camera for a third of it, so the fold has time to be seen.
  var FLAT = "translate3d(0px,0px,0) rotateX(0deg) rotateY(0deg) scale(1)", PASS = 560, DRIFT = .34;
  function pose(x, y, q) { return FOLDS ? FOLDS.flat(x, y, q) : "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0) scale(" + q.toFixed(5) + ")"; }
  function project() {
    var near = Math.round(nav.p), off = cam.z - near * S, lock = 1 - smooth(140, 900, Math.abs(off)), calm = REDUCED ? 1 : 1 - smooth(2.5, 4.4, Math.abs(nav.v)), gl = html.classList.contains("is-gl");
    for (var i = 0; i < OBJS.length; i++) {
      var o = OBJS[i], rem = o.room * S - cam.z, a = 0, d = 0, e = 0;
      if (rem > -620 && rem < 1700) {
        d = o.z - cam.z;
        if (rem > 0) { a = 1 - smooth(240, 1500, rem + o.dz * 1.4); if (o.fold && !REDUCED && o.room === LAST) e = smooth(80, 1050, rem); }
        else if (o.fold && !REDUCED) { e = clamp((-rem - 18) / (PASS - 18), 0, 1); d -= rem * DRIFT; a = 1 - smooth(.62, 1, e); }
        else a = 1 - smooth(120, 520, -rem - o.dz * .5);
        a *= calm; if (o.take && gl) a *= 1 - smooth(8, 130, Math.abs(rem));
      }
      // a card out of range keeps its layer and its raster: nearly clear, never gone, and back at its resting size
      if (a < .012 || d < 120) { if (o.on !== false) { o.on = false; o.el.classList.remove("is-on", "is-live"); o.live = false; put(o, "opacity", ".0004"); put(o, "transform", FLAT); } continue; }
      if (o.on !== true) { o.on = true; o.el.classList.add("is-on"); }
      var q = cam.f / F * (F + o.dz) / d, px = -cam.x * (1 - lock) * U * q, py = -cam.y * (1 - lock) * U * q;
      put(o, "transform", e > 0 ? FOLDS.folded(o.fold, o.box, e, px, py, q, Math.max(d, 460) * U * F / (F + o.dz)) : pose(px, py, q));
      put(o, "opacity", a > .996 ? "1" : a.toFixed(3));
      var live = Math.abs(rem) < 240; if (live !== o.live) { o.live = live; o.el.classList.toggle("is-live", live); }
    }
    return lock;
  }
  var REST = null;
  function rest(on) {
    if (REST === on) return; REST = on; html.classList.toggle("is-moving", !on || (MODE3D && Math.abs(nav.p - Math.round(nav.p)) > .02));   // held still between two rooms counts as on the way
    if (on) { var k = Math.round(nav.p); if (Math.abs(nav.p - k) < 1e-3) OBJS.forEach(function (o) { if (o.room === k) { put(o, "transform", FLAT); put(o, "opacity", "1"); } }); syncScroll(); if (MODE3D) remember(k); }
  }

  /* pocket: the page scrolls natively, the camera follows, and cards arrive out of the fog */
  function pocketZ(y) { var q = y + H * .45, k = 0; for (var i = 0; i < N; i++) if (ROOMTOP[i] <= q) k = i; var a = ROOMTOP[k] || 0, b = k < LAST ? ROOMTOP[k + 1] : Math.max(a + 1, DOCH - H * .55); return (k + clamp((q - a) / Math.max(1, b - a), 0, 1)) * S; }
  function pocketFrame() {
    if (REDUCED) return; var y = window.scrollY;
    OBJS.forEach(function (o) { var top = o.top - y; if (top > H * 1.2 || top + o.oh < -80) return; var e = clamp((H * 1.02 - top) / (H * .3), 0, 1), q = 1 - Math.pow(1 - e, 3); put(o, "transform", q > .999 ? "none" : "translate3d(0," + ((1 - q) * 34).toFixed(1) + "px,0) scale(" + (.955 + .045 * q).toFixed(4) + ")"); put(o, "opacity", q > .996 ? "1" : q.toFixed(3)); });
  }

  // On a phone the clearings follow the text up the screen, so words never sit on top of the drawing.
  function pocketClear() { var y = window.scrollY, out = []; OBJS.forEach(function (o) { var t = o.top - y; if (t < H + 60 && t + o.oh > -60 && !o.card) out.push({ fixed: 1, a: .7, x: W / 2, y: t + o.oh / 2, w: W + 80, h: o.oh }); }); FIELD.setClearings(out); }

  /* ---------------------------------------------------------------- atmosphere */
  var TONE = { d: 0, p: 0, set: false }, theme = $('meta[name="theme-color"]');
  function toneAt() {
    var d = TV[0].d, p = TV[0].p; for (var j = 1; j < N; j++) { var m = MODE3D ? smooth(j - .74, j - .36, cam.z / S) : smooth(-H * .06, H * .06, SWITCH[j].at + window.scrollY - SWITCH[j].top); d += (TV[j].d - TV[j - 1].d) * m; p += (TV[j].p - TV[j - 1].p) * m; } return { d: clamp(d, 0, 1), p: clamp(p, 0, 2) };
  }
  // A room's tone only shades the haze at the end of the corridor, and never faster than about one change a second.
  function tone(dt) {
    var t = toneAt(), m = dt * 1.4; if (!TONE.set) { TONE.set = true; TONE.d = t.d; TONE.p = t.p; }
    TONE.d += clamp(t.d - TONE.d, -m, m); TONE.p += clamp(t.p - TONE.p, -m, m); return MODE !== "flat" && (Math.abs(t.d - TONE.d) > .002 || Math.abs(t.p - TONE.p) > .002);
  }

  /* ---------------------------------------------------------------- the rail: where you are, and what comes next
     One line at the foot of the corridor. Above it stands the one thing to press, the name of the next stop. While the
     pointer is on a mark of the line, or on a picture on the wall, that line says what a click would do instead. */
  var ACT = -1, curRoom = -1;
  function buildHUD() {
    $("#rail").setAttribute("aria-label", L("Stops", "站点")); $("#rail-t").innerHTML = ROOMS.map(function (r, k) { return '<button type="button" data-room="' + k + '" aria-label="' + esc(pad2(k) + " " + T(r.name)) + '"></button>'; }).join("");
    $$("#rail-t button").forEach(function (b) { b.addEventListener("click", function () { sfx("tap"); goRoom(+b.dataset.room); }); b.addEventListener("pointerenter", function () { tip(T(ROOMS[+b.dataset.room].name)); }); b.addEventListener("pointerleave", function () { tip(""); }); });
    $("#dir-open span").textContent = L("All works", "全部作品"); $("#cv").textContent = L("Résumé", "履历"); $("#cv").href = "resume.html?lang=" + lang; $("#hire").textContent = L("Contact", "联系"); $("#skip").textContent = L("Skip to content", "跳到正文"); $("#view-b").textContent = L("Back to the gallery", "回到展厅");
    var l = $("#lang"); l.textContent = L("中文", "English"); l.lang = L("zh-Hans", "en"); l.setAttribute("aria-label", L("切换到中文", "Switch to English")); SN.viewer.label(L("Close", "关闭")); buildDir();
    setSound(SFX.on && !!SFX.ctx); curRoom = -1; viewButtons();
  }
  function tip(s) { var e = $("#rail-tip"); if (e.textContent !== s) e.textContent = s; $("#rail").classList.toggle("is-tip", !!s); }
  function viewButtons() { var flat = MODE === "flat", b = $("#view-t"); if (b) b.textContent = flat ? L("Back to the gallery", "回到展厅") : L("Reading view", "阅读视图"); $("#view-b").hidden = !flat; }
  function roomNow() { if (MODE3D) return clamp(Math.round(nav.p), 0, LAST); var k = 0, q = window.scrollY + H * .42; for (var i = 0; i < N; i++) if (ROOMTOP[i] <= q) k = i; if (window.scrollY + H >= DOCH - 4) k = LAST; return k; }
  function hud() {
    var k = roomNow();
    if (k !== curRoom) {
      if (curRoom >= 0 && MODE3D && nav.v) sfx("detent"); curRoom = k; $$("#rail-t [data-room]").forEach(function (b) { b.setAttribute("aria-current", String(+b.dataset.room === k)); });
      var w = shown(ROOMS[k]).p, n = $("#rail-next"); $$(".dt", dir).forEach(function (b) { b.setAttribute("aria-current", String(!!w && b.dataset.work === w.id)); });
      n.hidden = !k || k === LAST; if (!n.hidden) n.innerHTML = "<small>" + L("Next", "下一站") + "</small><b>" + esc(T(ROOMS[k + 1].name)) + "</b>" + ICON.down;
    }
    if (!MODE3D) { var ms = Math.max(1, DOCH - H); $("#top-bar").style.transform = "scaleX(" + clamp(window.scrollY / ms, 0, 1).toFixed(4) + ")"; return; }
    act(Math.abs(nav.p - k) < .1 && Math.abs(nav.v) < .6 ? k : -1);
  }
  function act(k) { if (k === ACT || (k < 0 && ACT >= 0 && Math.abs(nav.p - ACT) < .12)) return; if (ACT >= 0 && benchOf(ACT)) benchOf(ACT).leave(); ACT = k; if (k >= 0 && benchOf(k)) benchOf(k).enter(); }
  $("#rail-next").addEventListener("click", function () { sfx("tap"); goRoom(goal() + 1); });

  /* in the column views a bench wakes when it scrolls into view */
  var IO = "IntersectionObserver" in window ? new IntersectionObserver(function (es) { if (MODE3D) return; es.forEach(function (e) { if (e.target.id === "reel-v") { reelVisible(e.isIntersecting); return; } var b = benchOf(+e.target.dataset.r); if (!b || !!e.target.inview === e.isIntersecting) return; e.target.inview = e.isIntersecting; b[e.isIntersecting ? "enter" : "leave"](); }); }, { threshold: 0, rootMargin: "0px 0px -22% 0px" }) : null;
  function observe() { if (!IO) return; IO.disconnect(); if (MODE3D) return; $$("#world .room").forEach(function (r) { r.inview = false; IO.observe(r); }); var v = $("#reel-v"); if (v) IO.observe(v); }

  /* ---------------------------------------------------------------- one loop, stopped whenever nothing moves */
  var running = false, lastT = 0, F2 = null, NOGL = false;
  function kick() { if (!running) { running = true; lastT = 0; requestAnimationFrame(loop); } }
  function loop(now) {
    var raw = lastT ? now - lastT : 16.7, dt = clamp(raw / 1000, .001, .1), more = false, lock = 1; lastT = now;
    if (MODE3D) {
      integrate(dt); cam.z = track(nav.p); var speed = REDUCED ? 0 : Math.abs(nav.v), b = smooth(.35, 5, speed);
      cam.breath += (b - cam.breath) * (1 - Math.exp(-dt * 9)); if (Math.abs(b - cam.breath) < 1e-3) cam.breath = b; cam.f = F * (1 - .2 * cam.breath);     // the lens widens on a fast dolly and closes as it settles
      var g = REDUCED ? 1 : 1 - Math.exp(-dt * 7); cam.x += (cam.tx - cam.x) * g; cam.y += (cam.ty - cam.y) * g; if (Math.abs(cam.tx - cam.x) + Math.abs(cam.ty - cam.y) < .12) { cam.x = cam.tx; cam.y = cam.ty; }
      MOVING = nav.v !== 0 || nav.p !== nav.t || cam.breath > 0; if (MOVING) rest(false); lock = project(); reelVisible(cam.z < 420);
      more = MOVING || cam.x !== cam.tx || cam.y !== cam.ty; if (!MOVING && REST !== true) { rest(true); if (nav.mode === "settle" || nav.mode === "go") sfx("lock", .45); nav.mode = "rest"; }
    } else {
      MOVING = false; if (MODE === "pocket") { var z = pocketZ(window.scrollY), pz = cam.z; cam.z = REDUCED ? z : cam.z + (z - cam.z) * (1 - Math.exp(-dt * 13)); if (Math.abs(z - cam.z) < 1) cam.z = z; nav.v = (cam.z - pz) / S / dt; pocketFrame(); more = cam.z !== z || Math.abs(nav.v) > .01; if (!more) nav.v = 0; }
    }
    if (tone(dt)) more = true; studio();
    if (MODE !== "flat") {
      var P3 = MODE3D, st = { narrow: !P3, x: P3 ? cam.x * .8 : 0, y: P3 ? cam.y * .8 : 0, z: cam.z, f: P3 ? cam.f : F, u: P3 ? U : W / 900, cx: P3 ? CX : W / 2, cy: P3 ? CY : H * .47, wx: P3 ? 1 : .5, wy: P3 ? 1 : 1.25, deep: TONE.d, warm: TONE.p, gal: P3 ? gallery() : 0, rush: REDUCED ? 0 : smooth(.6, 5.6, Math.abs(nav.v)), moving: MOVING, streak: REDUCED ? 0 : clamp(nav.v * (P3 ? 62 : 40), -620, 620), lock: P3 ? lock : 1, ret: P3 && !REDUCED ? smooth(.02, .16, Math.abs(nav.v)) * .9 : 0, split: P3 ? 1 - lock : 0 };
      SNAP = st; if (FIELD && LIT) { if (!P3) pocketClear(); GPU.mark("corridor"); if (FIELD.draw(st, dt)) more = true; if (MOVING && lastT) FIELD.pace(raw); } else if (NOGL) sketch(st);
    }
    hud(); if (more) requestAnimationFrame(loop); else running = false;
  }
  // The lamps are down in the entry, low while a room is being read, and come up as the camera walks.
  function gallery() { var k = Math.round(cam.z / S), a = smooth(40, 480, Math.abs(cam.z - k * S)), b = k ? .34 : .05; return b + (1 - b) * a; }
  // Without WebGL2 the portals are still drawn, as plain lines.
  function sketch(st) {
    var cv = $("#field"), c = F2 || (F2 = cv.getContext("2d")); if (!c) return; cv.classList.add("is-on"); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } c.clearRect(0, 0, W, H); c.strokeStyle = "#a9d4ff"; c.lineWidth = 1;
    for (var k = 1; k < N; k++) { var d = roomZ(k) - 520 - st.z; if (d < 200 || d > 9000) continue; var s = st.f / d * st.u; c.globalAlpha = .3 * Math.exp(-d / 5200) * smooth(200, 700, d); c.strokeRect(st.cx - 2250 * st.wx * s, st.cy - 1240 * st.wy * s, 4500 * st.wx * s, 2480 * st.wy * s); }
  }

  /* ---------------------------------------------------------------- views */
  function setMode(m, keep) {
    var room = curRoom < 0 ? 0 : curRoom; if (ACT >= 0 && benchOf(ACT)) benchOf(ACT).leave(); ACT = -1;
    MODE = m; MODE3D = m === "3d"; html.classList.toggle("is-3d", MODE3D); html.classList.toggle("is-pocket", m === "pocket"); html.classList.toggle("is-flat", m === "flat"); html.classList.remove("is-moving");
    OBJS.forEach(function (o) { o.el.style.transform = o.el.style.opacity = ""; o.el.classList.remove("is-on", "is-live"); o.on = o.live = null; o.st = {}; }); REST = null; TONE.set = false; hudEl.dataset.tone = m === "flat" ? "light" : "dark"; if (theme) theme.content = m === "flat" ? "#e9ece8" : "#0a0f15"; glOn();
    measure(); viewButtons(); observe(); hangPlates(); reelVis = false; if (keep) goRoom(room, true); if (MODE3D) syncScroll(); curRoom = -1; kick();
  }
  function toggleView() { var flat = MODE !== "flat"; setPref(WIDE.matches ? "sn4-view" : "sn4-mview", flat ? "flat" : "space"); sfx("tap"); setMode(flat ? "flat" : WIDE.matches ? "3d" : "pocket", true); }
  $("#view-b").addEventListener("click", toggleView);

  /* the directory: every work with its picture, by wing. One list for all three views */
  var dir = $("#dir"), dirFrom = null;
  function buildDir() {
    $("#dir-open b").textContent = WORKS.length; $("#dir-h").textContent = L("All works", "全部作品"); $("#dir-x").textContent = L("Close", "关闭");
    $("#dir-b").innerHTML = WINGS.map(function (w) {
      return '<section class="dw dw--' + w.id + '" style="--n:' + w.works.length + '"><header><h3>' + esc(T(w.name)) + "</h3></header><ul>" + w.works.map(function (x) {
        var p = x.p; return '<li><a class="dt" href="#work/' + esc(p.id) + '" data-work="' + esc(p.id) + '"><span class="dt__p" ' + (p.cover ? 'data-cover="' + SN.resolve(p.cover) + '"' : 'style="' + thumb(x.i) + '"') + '></span><span class="dt__n">' + esc(T(p.title)) + "</span><small>" + esc(T(p.short || p.summary)) + "</small></a></li>";
      }).join("") + "</ul></section>";
    }).join("") + '<section class="dw dw--more"><ul><li><button type="button" class="go go--q" data-go="' + RM.atelier + '">' + L("Paint in the atelier", "去画室上色") + '</button></li><li><a class="go go--q" href="resume.html?lang=' + lang + '">' + L("One-page résumé", "一页履历") + '</a></li><li><button type="button" class="go go--q" id="view-t"></button></li><li><button type="button" class="go go--q snd"></button></li></ul></section>';
    $("#view-t").addEventListener("click", function () { closeDir(true); toggleView(); }); $(".snd", dir).addEventListener("click", function () { setSound(!SFX.on); }); if (!dir.hidden) covers();
  }
  document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest("[data-work]"); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); closeDir(true); closeWork(true); sfx("tap"); goWork(a.dataset.work); });
  // the pictures load when the directory is first opened
  function covers() { $$("[data-cover]", dir).forEach(function (s) { s.style.backgroundImage = "url('" + s.dataset.cover + "')"; s.removeAttribute("data-cover"); }); }
  function openDir(from) { dirFrom = from || document.activeElement; if (!drawer.hidden) closeWork(true); covers(); dir.hidden = false; studio(); html.classList.add("has-drawer"); $("#dir-open").setAttribute("aria-expanded", "true"); sfx("paper"); requestAnimationFrame(function () { dir.classList.add("is-open"); $(".dir__panel").focus({ preventScroll: true }); var c = $('#dir-b .dt[aria-current="true"]'); if (c) c.scrollIntoView({ block: "center" }); }); }
  function closeDir(quiet) {
    if (dir.hidden) return; dir.classList.remove("is-open"); html.classList.remove("has-drawer"); $("#dir-open").setAttribute("aria-expanded", "false");
    setTimeout(function () { if (!dir.classList.contains("is-open")) { dir.hidden = true; studio(); } }, REDUCED ? 0 : 220); if (!quiet && dirFrom && document.contains(dirFrom)) dirFrom.focus({ preventScroll: true });
  }
  $("#dir-open").addEventListener("click", function () { openDir(this); });
  $$("[data-dclose]", dir).forEach(function (e) { e.addEventListener("click", function () { closeDir(); }); });
  dir.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.preventDefault(); closeDir(); } else if (e.key === "Tab") trap(e, $(".dir__panel")); });

  var rz = 0, seenW = 0;
  window.addEventListener("resize", function () { cancelAnimationFrame(rz); rz = requestAnimationFrame(function () { var m = wantMode(); if (m !== MODE) setMode(m, true); else if (MODE3D || window.innerWidth !== seenW) refit(); else { H = window.innerHeight; if (FIELD) FIELD.resize(W, H); } seenW = window.innerWidth; kick(); }); });
  if ("ResizeObserver" in window) { var roT = 0; new ResizeObserver(function () { if (MODE3D || !MODE) return; clearTimeout(roT); roT = setTimeout(function () { ROOMTOP = $$("#world .room").map(docTop); OBJS.forEach(function (o) { o.top = docTop(o.el); o.oh = o.el.offsetHeight; }); DOCH = html.scrollHeight; switches(); if (landing && performance.now() < landing.until) land(landing.now); kick(); }, 100); }).observe($("#world")); }

  /* ---------------------------------------------------------------- language and links */
  function setLang(next, save) {
    var room = MODE ? roomNow() : -1, off = room >= 0 && !MODE3D ? window.scrollY - ROOMTOP[room] : 0; lang = next; html.lang = lang === "zh" ? "zh-Hans" : "en";
    if (save) { SN.saveLang(lang); replaceURL(location.hash); }
    document.title = T(SN.person.name) + L(": ", "：") + plain(T(SN.person.role)); $("#mark-n").textContent = T(SN.person.name); $("#mark-a").textContent = T(SN.person.nameAlt);
    buildWorld(); buildHUD(); if (cur >= 0) renderWork(cur); if (FIELD) labels();
    if (MODE) { REST = null; measure(); if (!MODE3D && room >= 0) { landing = { k: room, off: off, now: true, until: performance.now() + 5000 }; land(true); } kick(); }
  }
  $("#lang").addEventListener("click", function () { sfx("tap"); setLang(lang === "zh" ? "en" : "zh", true); });
  SN.onExternalLang(function (l) { if (l !== lang) setLang(l, false); });
  function replaceURL(hash) { var u = new URL(location.href); u.hash = hash; u.searchParams.set("lang", lang); try { history.replaceState(null, "", u.href); } catch (e) { /* file:// may refuse */ } }
  function remember(k) { if (!remember.on || covered()) return; var h = hashOf(k); if (location.hash !== h) { var u = new URL(location.href); u.hash = h; try { history.replaceState(null, "", u.href); } catch (e) { /* file:// may refuse */ } } }
  function visit(now) {
    var h = location.hash.slice(1), m = /^(?:work\/([a-z0-9-]+)|room-(\d+)|(atelier|contact))$/.exec(h); if (!m) return; closeWork(true); closeDir(true);
    var to = m[1] || m[3] || NUMBERED[+m[2]]; if (workOf(to)) goWork(to, now); else if (to) goRoom(RM[to] || 0, now);
  }
  window.addEventListener("hashchange", function () { visit(false); }); $("#mark").addEventListener("click", function (e) { e.preventDefault(); closeWork(true); goRoom(0); });
  $("#hire").addEventListener("click", function (e) { e.preventDefault(); sfx("tap"); goRoom(RM.contact); });

  /* ---------------------------------------------------------------- WebGL corridor */
  function plan() { return ROOMS.map(function (r, k) { var x = shown(r); return { label: T(r.name), motif: x.motif, count: x.count, profile: x.profile, warm: r.warm || 0, hang: k ? hang(r) : null, flip: r.side === "left" }; }); }
  function labels() { var c = getComputedStyle(document.body); FIELD.build(plan()); FIELD.drawLabels({ sans: c.fontFamily, mono: '"IBM Plex Mono", monospace' }); plates(); stars(); }
  // a room changes its clothes with the piece that is out: the same buffers with other contents, nothing to compile
  function dress() { if (!FIELD) return; FIELD.dress(plan()); stars(); }
  // the 531 passages hang in the air only while the bench that searches them is out
  function stars() { if (!LIT) return; var k = ROOMS.findIndex(function (r) { return shown(r).motif === "points"; }); FIELD.stars(k > 0); if (k > 0 && benchOf(k).relink) benchOf(k).relink(); }
  // The entry's layers belong to WebGL from the start, so the plain version never flashes up first. On a machine that
  // needs longer than a second to compile, the plain version stands in until the corridor is ready.
  var SLOW = false;
  function glOn() { html.classList.toggle("is-gl", !!(FIELD && FIELD.take && MODE === "3d" && (LIT || !SLOW))); }
  // Nothing is shown before every program on the page, the corridor's and the easel's, is linked and has drawn once.
  // After that there is nothing left to compile, however fast the visitor scrolls.
  function light(corridor) {
    var easel = EASEL ? SN.atelier.boot(ctx) : null, late = setTimeout(function () { SLOW = true; glOn(); }, 1000);
    Promise.all([corridor, Promise.race([easel, new Promise(function (ok) { setTimeout(ok, 12000); })])]).then(function () { clearTimeout(late); LIT = true; GPU.litAt = Math.round(performance.now()); if (FIELD) { stars(); $("#field").classList.add("is-on"); } glOn(); if (MODE3D) refit(); else kick(); });
  }
  // The pictures are fetched once the corridor is on show. The column views have no walls to hang them on.
  function hangPlates() { if (hangPlates.d || !MODE3D || !FIELD || !FIELD.wall || (navigator.connection && navigator.connection.saveData)) return; hangPlates.d = 1; FIELD.wall.hang(PLATES.map(function (x) { return SN.resolve(x); })); }
  function initField() {
    var done, corridor = new Promise(function (ok) { done = ok; }); if (window.SNField) try {
      FIELD = window.SNField.create($("#field"), { F: F, S: S, roomZ: roomZ, waveform: MEDIA.waveform, reel: location.protocol === "file:" ? null : MEDIA.reel, reduced: REDUCED, verdicts: SN.samples.guard.cases.map(function (c) { return c[1]; }), kick: kick, mark: function () { GPU.mark("corridor"); },
        ready: function () { done(); if (LIT) { if (MODE3D) refit(); else kick(); } }, fail: function () { FIELD = null; NOGL = true; done(); glOn(); kick(); } });
    } catch (e) { FIELD = null; }
    light(corridor); if (!FIELD) { NOGL = true; done(); kick(); return; }
    glOn(); labels(); var w = WORKS.filter(function (x) { return x.motif === "points"; })[0]; hangPlates(); if (w) FIELD.constellation(w.room, w.count || 531, 72);
    FIELD.resize(W, H); if (reelPlace) reelPlace(); FIELD.start(); SN.stage = { field: FIELD, nav: nav, cam: cam, rooms: N, get lit() { return LIT; } };
    [["uMural", MEDIA.strip], ["", MEDIA.poster]].forEach(function (m) { if (!m[1]) return; var im = new Image(); im.onload = function () { if (!FIELD) return; if (m[0]) FIELD.image(m[0], im); else if (FIELD.take) FIELD.take.poster(im); kick(); }; im.src = SN.resolve(m[1]); });
  }

  /* ---------------------------------------------------------------- boot */
  setLang(lang, false); setMode(wantMode(), false); seenW = window.innerWidth;
  if (MODE3D && !location.hash && window.scrollY > 40) { nav.p = nav.t = nav.s = clamp(Math.round(window.scrollY / SCROLL), 0, LAST); cam.z = track(nav.p); }
  visit(true); TONE.set = false; remember.on = true; kick();
  initField();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { refit(); if (FIELD) labels(); });
  if (/[?&]perf\b/.test(location.search)) { var s = document.createElement("script"); s.src = "perf.js?v=20270102v45"; document.body.appendChild(s); }
})();
