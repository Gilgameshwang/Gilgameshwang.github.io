/* Sun Ning (sunning.dev) — Depth Field. No dependencies, no build step. Content comes from data/profile.js
   A camera walks down the z-axis as you scroll. Every object has a world position (x, y, z) and is
   projected by hand each frame: scale = focal / distance, opacity from fog, blur from distance to
   the focal plane (with a flat, sharp reading plateau around each room). Fast scrolling widens the lens
   and streaks the dust field. Below 1024px the same nine rooms become a pocket exhibition: the field
   keeps running behind a column of cards that arrive out of the fog, rooms shift between mist and ink,
   and a docked transport bar drives the camera. */
(function () {
  "use strict";
  var SN = window.SN;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var html = document.documentElement;
  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var WIDE = window.matchMedia("(min-width: 1024px)");
  var COARSE = window.matchMedia("(hover: none)");
  var lang = SN.getLang();
  if (SN.inFrame) html.classList.add("in-frame");
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var smooth = function (a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var pad2 = function (n) { return (n < 10 ? "0" : "") + n; };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); }
  function T(v) { return SN.t(v, lang); }
  // "{…}" marks a phrase that must not break across lines (keeps CJK words whole).
  function nb(s) { return s.replace(/\{([^}]*)\}/g, '<span class="nb">$1</span>'); }
  // Data headlines: in Chinese, keep each short clause between punctuation on one line.
  function hz(s) {
    s = esc(s);
    if (lang !== "zh") return s;
    return s.split(/(?<=[，。：；、！？]|——)/).map(function (seg) { return seg.length <= 12 ? '<span class="nb">' + seg + "</span>" : seg; }).join("");
  }

  var I18N = {
    en: {
      skip: "Skip to content", avail: "Open for projects",
      mSpatial: "Spatial", mRead: "Reading", mView: "View",
      hint: "Scroll to walk in  ·  ↑ ↓ room to room",
      rooms: ["Entry", "Client work", "Video engine", "The ear", "Work with me", "Field test", "Knowledge base", "The numbers", "Contact"],
      sound: "Mute", muted: "Unmute", full: "Full screen", reelK: "Motion reel",
      playReel: "Play reel", pauseReel: "Pause reel", seekReel: "Reel position", scenes: ["Type", "Telemetry", "System", "End card"],
      share: "Copy project link", shared: "Link copied", manual: "Select and copy", start: "Discuss this project", choose: "Project type",
      draft: "Edit the message", tryTitle: "Try your title", titleHint: "Type your own headline", replay: "Replay", privacy: "Copy your draft and send it by email, WeChat or LinkedIn. Nothing is submitted here.", wechat: "WeChat", wechatCopied: "ID copied",
      compose: "Write a brief",
      age: "Age {n}", ctaWork: "See the work", ctaTalk: "Get in touch",
      inspect: "Details", illus: "illustration",
      "r1.k": "Paid client project", "r1.h": "From practice {to feedback.}",
      gateK: "Local simulation", gateRun: "Test recap", gatePass: "Local checks passed", gateAgain: "Replay",
      "r2.k": "Programmatic video", "r2.h": "60fps motion, {written as code.}",
      rigK: "Try one title in three formats", theme: "Theme", brand: "Brand colour", spring: "Motion", copy: "Copy",
      themes: { paper: "Paper", ink: "Ink" }, brands: { lime: "Lime", vir: "Viridian", cobalt: "Cobalt" }, springs: { snappy: "Snappy", soft: "Soft", bouncy: "Bouncy" },
      arUse: { "169": "Site · YouTube", "11": "Social feeds", "916": "Reels · Shorts" },
      rigNote: "Type a headline to preview all three formats. The finished video renders in Remotion.",
      "r3.k": "The edge",
      spec: "Direction sheet", play: "Hear the timing", stop: "Stop", ab: "Reference vs. synthesized take",
      "r4.k": "Work with me", "r4.h": "What I can do {for you.}", addon: "Add-on",
      "r5.k": "Field test", "r5.h": "Shipped, then {measured honestly.}",
      shipped: "Shipped", observed: "Observed", lesson: "Lesson",
      "r6.k": "Experiment", "r6.h": "Style and facts, {kept apart.}", "r6.say": "How I write <b>≠</b> what is true.",
      "r7.k": "Behind the numbers", "r7.h": "What the numbers {mean for you.}",
      lensHint: "Move the lens over a number to see what it means.",
      lensHintTouch: "Tap a number and the lens snaps to it. Drag the lime handle, or swipe sideways, to scan.",
      copyBrief: "Copy message", copied: "Message copied", showAll: "Show all", room: "Room", watchReel: "Watch the reel",
      nowAsk: "Need something like this?", nowGo: "Write a brief",
      "r8.k": "Contact", "r8.h": "What’s your {project?}",
      idx: "All work", idxSub: "Open any work for details.",
      colo: "This site is part of the work: every object is hand-projected each frame. No libraries, no trackers.",
      kinds: { client: "Paid client", engine: "Own engine", shipped: "Personal tool", experiment: "Experiment" },
      d: { close: "Close", work: "Work", facts: "Figures", surfaces: "What was delivered", features: "Features", indexes: "The two indexes", retro: "Honest retro", stack: "Stack", links: "See it live", client: "Client", prev: "← Previous", next: "Next →", go: "Go to room" },
      dock: { prev: "Previous room", next: "Next room", rail: "Rooms", menu: "Jump to a room", close: "Close", works: "All work" }
    },
    zh: {
      skip: "跳到正文", avail: "开放合作",
      mSpatial: "景深", mRead: "平铺速读", mView: "视图",
      hint: "滚动走进去  ·  ↑ ↓ 切换展厅",
      rooms: ["入口", "客户项目", "视频引擎", "专业听感", "合作", "实战复盘", "AI 知识库", "数字背后", "联系"],
      sound: "静音", muted: "取消静音", full: "全屏", reelK: "视频样片",
      playReel: "播放样片", pauseReel: "暂停样片", seekReel: "样片进度", scenes: ["动态字体", "渲染数据", "参数系统", "片尾"],
      share: "复制项目链接", shared: "链接已复制", manual: "请选中并复制", start: "聊聊类似项目", choose: "项目类型",
      draft: "编辑消息", tryTitle: "试试你的标题", titleHint: "输入你的产品标题", replay: "重播", privacy: "复制后发到微信或邮箱即可。内容只留在当前页面。", wechat: "微信", wechatCopied: "微信号已复制",
      compose: "写一份需求",
      age: "{n} 岁", ctaWork: "看作品", ctaTalk: "联系我",
      inspect: "详情", illus: "示意",
      "r1.k": "付费客户项目", "r1.h": "{课后练习，}{怎么听评？}",
      gateK: "本地流程模拟", gateRun: "测试回顾", gatePass: "本地模拟测试通过", gateAgain: "回放",
      "r2.k": "代码化视频", "r2.h": "{60fps 动效，}{用代码写成。}",
      rigK: "试试用一个标题做三种画幅", theme: "主题", brand: "品牌色", spring: "动效", copy: "文案",
      themes: { paper: "纸白", ink: "墨黑" }, brands: { lime: "荧光绿", vir: "翠绿", cobalt: "钴蓝" }, springs: { snappy: "利落", soft: "柔和", bouncy: "回弹" },
      arUse: { "169": "官网 · B 站", "11": "信息流", "916": "抖音 · 视频号" },
      rigNote: "输入标题，三种画幅同步预览。正式成片用 Remotion 渲染。",
      "r3.k": "核心优势",
      spec: "导演单", play: "听节奏", stop: "停止", ab: "真人参考与合成版本",
      "r4.k": "合作", "r4.h": "{我能为你}{做什么。}", addon: "附加",
      "r5.k": "实战复盘", "r5.h": "{上线之后，}{诚实复盘。}",
      shipped: "上线", observed: "观察", lesson: "结论",
      "r6.k": "实验", "r6.h": "{文风和事实，}{分开存放。}", "r6.say": "怎么写 <b>≠</b> 什么是真的。",
      "r7.k": "数字背后", "r7.h": "{这些数字，}{对你意味着什么。}",
      lensHint: "把镜头移到数字上，看它意味着什么。",
      lensHintTouch: "点任意数字，镜头会吸附过去；拖动荧光手柄或横向滑动，即可扫描。",
      copyBrief: "复制消息", copied: "消息已复制", showAll: "全部展开", room: "展厅", watchReel: "看样片",
      nowAsk: "有类似的需求？", nowGo: "写一份需求",
      "r8.k": "联系", "r8.h": "聊聊你的项目",
      idx: "全部作品", idxSub: "点开任一作品看详情。",
      colo: "这个网站本身也是作品：每个物体每一帧都由手写投影计算。不用第三方库，没有追踪。",
      kinds: { client: "付费客户", engine: "自研引擎", shipped: "个人工具", experiment: "实验" },
      d: { close: "关闭", work: "作品", facts: "数字", surfaces: "交付内容", features: "能力", indexes: "两个库", retro: "诚实复盘", stack: "技术栈", links: "在线查看", client: "客户", prev: "← 上一项", next: "下一项 →", go: "前往展厅" },
      dock: { prev: "上一个展厅", next: "下一个展厅", rail: "展厅", menu: "跳到展厅", close: "关闭", works: "全部作品" }
    }
  };
  function tr(k) { var d = I18N[lang]; return d[k] != null ? d[k] : (I18N.en[k] != null ? I18N.en[k] : k); }

  var ICON = {
    copy: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5" y="5" width="9" height="9" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M11 3V2.5A.5.5 0 0 0 10.5 2h-8a.5.5 0 0 0-.5.5v8a.5.5 0 0 0 .5.5H3" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
    soundOff: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M2 6h3l4-3v10L5 10H2z"/><path d="M11 6l4 4M15 6l-4 4" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>',
    soundOn: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M2 6h3l4-3v10L5 10H2z"/><path d="M11 5.5c1.2 1.3 1.2 3.7 0 5M13 3.8c2.2 2.3 2.2 6.1 0 8.4" stroke="currentColor" stroke-width="1.4" fill="none"/></svg>',
    full: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>',
    play: '<svg viewBox="0 0 12 12" aria-hidden="true"><path fill="currentColor" d="M3 1.5v9l7.5-4.5z"/></svg>',
    stop: '<svg viewBox="0 0 12 12" aria-hidden="true"><path fill="currentColor" d="M2.5 2.5h7v7h-7z"/></svg>',
    lens: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="6.5" cy="6.5" r="4.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 10l4.2 4.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M6.5 4.4v4.2M4.4 6.5h4.2" stroke="currentColor" stroke-width="1.3"/></svg>',
    github: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>',
    mail: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="3" width="13" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M2 4l6 5 6-5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
    wechat: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M6 2C2.96 2 .5 4.05.5 6.58c0 1.43.79 2.71 2.03 3.55l-.5 1.62 1.86-.98c.66.2 1.37.31 2.11.31l.32-.01a4.1 4.1 0 0 1-.16-1.12c0-2.48 2.37-4.5 5.3-4.5l.27.01C11.27 3.4 8.88 2 6 2zM4.1 5.6a.7.7 0 1 1 0-1.4.7.7 0 0 1 0 1.4zm3.8 0a.7.7 0 1 1 0-1.4.7.7 0 0 1 0 1.4z"/><path fill="currentColor" d="M15.5 9.97c0-2.07-2.04-3.75-4.55-3.75S6.4 7.9 6.4 9.97s2.04 3.75 4.55 3.75c.56 0 1.1-.08 1.6-.24l1.48.8-.4-1.32c1.14-.68 1.87-1.77 1.87-2.99zm-6.05-.6a.58.58 0 1 1 0-1.16.58.58 0 0 1 0 1.16zm3 0a.58.58 0 1 1 0-1.16.58.58 0 0 1 0 1.16z"/></svg>',
    linkedin: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M0 1.15C0 .52.52 0 1.17 0h13.66C15.48 0 16 .52 16 1.15v13.7c0 .63-.52 1.15-1.17 1.15H1.17C.52 16 0 15.48 0 14.85V1.15zm4.94 12.22V6.17H2.56v7.2h2.38zM3.75 5.18c.83 0 1.35-.55 1.35-1.24-.02-.7-.52-1.24-1.33-1.24-.82 0-1.35.54-1.35 1.24 0 .69.52 1.24 1.32 1.24h.01zm4.9 8.19V9.35c0-.21.02-.43.08-.58.17-.43.57-.88 1.23-.88.87 0 1.21.66 1.21 1.63v3.85h2.39V9.24c0-2.21-1.18-3.24-2.75-3.24-1.27 0-1.84.7-2.16 1.19v.02h-.02l.02-.02V6.17H6.27c.03.68 0 7.2 0 7.2h2.38z"/></svg>'
  };

  /* ---------------------------------------------------------------- world */
  var F = 800;          // focal distance: objects at dz = 0 sit exactly here at their room's stop
  var S = 2600;         // spacing between rooms along z
  var K = 2.6;          // world units per scrolled pixel (depth view)
  var NEAR0 = 90, NEAR1 = 330, FAR0 = 1900, FAR1 = 3900;
  var ROOMS = 9, LAST = (ROOMS - 1) * S;
  // The order answers a visitor's questions in turn: who is this, what have they shipped, what sets
  // them apart, what can they do for me — then the deeper proof, the numbers, and how to start.
  var RM = { entry: 0, client: 1, engine: 2, ear: 3, work: 4, field: 5, rag: 6, nums: 7, contact: 8 };
  // Room atmosphere: pale mist, paper, or obsidian ink for the high-drama rooms.
  var TONES = ["mist", "ink", "mist", "ink", "paper", "mist", "paper", "ink", "mist"];
  var TV = TONES.map(function (t) { return { d: t === "ink" ? 1 : 0, p: t === "paper" ? 1 : 0 }; });
  function roomZ(k) { return F + k * S; }

  var me = SN.project("motion-engine"), MEDIA = (me && me.media) || {}, REEL = MEDIA.reel || { fps: 60, frames: 1080, chapters: [] };
  var cp = SN.project("voice-edu-platform"), cm = SN.project("campus-meal"), rag = SN.project("dual-rag"), vl = SN.project("voice-lab");
  var PROJ_ROOM = { "voice-edu-platform": RM.client, "motion-engine": RM.engine, "voice-lab": RM.ear, "campus-meal": RM.field, "dual-rag": RM.rag, "resilient-ops": RM.contact };

  // The seven numbers under the lens — each one says what it means for a client and jumps to its work.
  var FIGS = [
    { id: "a", p: cp, f: 0, room: RM.client }, { id: "b", p: cp, f: 1, room: RM.client }, { id: "c", p: me, f: 0, room: RM.entry, reel: true },
    { id: "d", p: cp, f: 2, room: RM.client }, { id: "e", p: cm, f: 0, room: RM.field }, { id: "f", p: rag, f: 0, room: RM.rag }, { id: "g", p: me, f: 2, room: RM.engine }
  ].filter(function (x) { return x.p && x.p.facts && x.p.facts[x.f]; }).map(function (x) { x.fact = x.p.facts[x.f]; return x; });

  function obj(cls, p, inner) {
    return '<div class="obj ' + cls + '" data-p="' + p.join(",") + '">' + inner + "</div>";
  }
  function evLevel(p) { return p.evidence ? p.evidence.level : "private"; }
  function eyebrow(k, key) { return '<p class="eyebrow"><i></i><span class="k">' + pad2(k) + " · " + esc(tr(key)) + "</span></p>"; }
  function roomHead(k) { return '<h2 class="room__h"><b>' + pad2(k) + '</b><span class="k">' + esc(tr("rooms")[k]) + "</span></h2>"; }
  function link(href, label, cls) { return '<a class="' + (cls || "go") + '" href="' + href + '" target="_blank" rel="noopener">' + esc(label) + " ↗</a>"; }
  function insp(p) { return p ? '<button type="button" class="insp" data-inspect="' + esc(p.id) + '">' + ICON.lens + "<span>" + esc(tr("inspect")) + "</span></button>" : ""; }
  // the live proof (if the work has any) and the details drawer, in one row
  function acts(p) { return '<div class="acts">' + ((p && p.links) || []).map(function (l) { return link(l.href, T(l.label)); }).join("") + insp(p) + "</div>"; }
  function figValue(v) { var i = v.indexOf("/"); return i > 0 ? esc(v.slice(0, i)) + "<small>" + esc(v.slice(i)) + "</small>" : esc(v); }
  function ghost(v) { return esc(v).replace(/^(\d+)([a-z]+)$/i, "$1<small>$2</small>"); }
  function roomLabel(k) { return tr("room") + " " + pad2(k) + " · " + tr("rooms")[k]; }
  // A principle is shown where its proof is, never on its own.
  function prin(id) { var r = null; (SN.principles || []).forEach(function (x) { if (x.id === id) r = x; }); return r; }
  function prn(id) { var r = prin(id); return r ? '<p class="prn"><b>' + esc(T(r.title)) + "</b><span>" + esc(T(r.body)) + "</span></p>" : ""; }
  function lead(v) { return parseInt(String(v).replace(/,/g, ""), 10) || 0; }
  function fmtN(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }

  /* ---------------------------------------------- figures that move on arrival */
  var RUN = { gate: false, count: false, surf: false };
  var WAVE = [0.35, 0.62, 0.9, 0.55, 0.78, 1, 0.5, 0.3, 0.66, 0.86, 0.44, 0.72, 0.96, 0.52, 0.34, 0.6];
  var GATE_STEP = 11;   // ms between two checks lighting up
  function gateHTML() {
    var f = cp.facts[0], n = lead(f.value), r = prin("gates"), cells = "", done = RUN.gate || REDUCED;
    for (var i = 0; i < n; i++) cells += '<i style="--i:' + i + '"></i>';
    return '<div class="gate__h"><span class="k gate__st" id="gate-st">' + esc(tr(done ? "gatePass" : "gateK")) + '</span><button type="button" class="gate__re" id="gate-re">↻ ' + esc(tr("gateAgain")) + "</button></div>" +
      '<p class="v"><b id="gate-n">' + (done ? n : 0) + "</b><small>/" + n + "</small></p>" +
      '<div class="gate" aria-hidden="true">' + cells + "</div>" +
      (r ? '<p class="gate__t">' + esc(T(r.title)) + '</p><p class="l">' + esc(T(r.body)) + "</p>" : '<p class="l">' + esc(T(f.means || f.label)) + "</p>");
  }
  function runGate(force) {
    var g = $(".o-gate"); if (!g || (RUN.gate && !force)) return;
    RUN.gate = true;
    var n = $("#gate-n"), st = $("#gate-st"), total = lead(cp.facts[0].value);
    cancelAnimationFrame(runGate.raf);
    g.classList.remove("is-run", "is-done");
    if (REDUCED) { g.classList.add("is-done"); n.textContent = total; st.textContent = tr("gatePass"); return; }
    void g.offsetWidth;
    g.classList.add("is-run"); st.textContent = tr("gateRun"); n.textContent = "0";
    var t0 = performance.now(), end = total * GATE_STEP + 320;
    var step = function (now) {
      var t = now - t0;
      n.textContent = Math.min(total, Math.max(0, Math.floor(t / GATE_STEP)));
      if (t < end) { runGate.raf = requestAnimationFrame(step); return; }
      n.textContent = total; g.classList.remove("is-run"); g.classList.add("is-done"); st.textContent = tr("gatePass");
    };
    runGate.raf = requestAnimationFrame(step);
  }
  function surfHTML() {
    var wave = "";
    WAVE.forEach(function (h, i) { wave += '<i style="--k:' + i + ";--h:" + h + '"></i>'; });
    return '<p class="k">' + esc(tr("d").surfaces) + " · " + esc(tr("illus")) + "</p>" +
      '<div class="sf" aria-hidden="true">' +
      '<span class="sf__d sf__web" style="--i:0"><span class="sf__bar"><i></i><i></i><i></i></span><span class="sf__in"><b class="sf__hero"></b><i></i><i></i><i class="s"></i></span><em>1</em></span>' +
      '<span class="sf__d sf__con" style="--i:2"><span class="sf__bar"><i></i><i></i><i></i></span><span class="sf__in"><span class="sf__wave">' + wave + '</span><span class="sf__sc"><i style="--w:.82"></i><i style="--w:.56"></i><i style="--w:.7"></i></span></span><em>3</em></span>' +
      '<span class="sf__d sf__mp" style="--i:1"><span class="sf__in"><b class="sf__top"></b><i></i><i></i><i class="s"></i><b class="sf__rec"></b></span><em>2</em></span>' +
      '</div><ol class="sf__l">' + (cp.surfaces || []).map(function (x, k) { return "<li><b>" + (k + 1) + "</b><span>" + esc(T(x)) + "</span></li>"; }).join("") + "</ol>";
  }
  function runSurf() { var s = $(".o-surf"); if (!s || RUN.surf) return; RUN.surf = true; s.classList.remove("is-pre"); if (!REDUCED) s.classList.add("is-built"); }
  function playSurf(on) { var s = $(".o-surf"); if (s) s.classList.toggle("is-play", !!on && !REDUCED); }
  function rowsHTML() {
    return [me.facts[2], me.facts[1]].filter(Boolean).map(function (f) {
      var n = lead(f.value), cnt = /^[\d,]+$/.test(f.value) && n > 99;
      return '<div class="row"><p class="v"' + (cnt ? ' data-count="' + n + '"' : "") + ">" + esc(cnt && !(RUN.count || REDUCED) ? "0" : f.value) + "</p><div>" +
        (f.gist ? '<p class="g">' + esc(T(f.gist)) + "</p>" : "") + '<p class="l">' + esc(T(f.means || f.label)) + "</p></div></div>";
    }).join("");
  }
  function runCount() {
    if (RUN.count) return; RUN.count = true;
    $$("[data-count]").forEach(function (el) {
      var to = +el.getAttribute("data-count");
      if (REDUCED) { el.textContent = fmtN(to); return; }
      var t0 = performance.now(), dur = 1500;
      var step = function (now) {
        var p = clamp((now - t0) / dur, 0, 1);
        el.textContent = fmtN(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  function buildWorld() {
    var person = SN.person, h = "", R = [];
    // 00 · entry — who, what, the reel, and two ways in
    R[0] = roomHead(0) +
      obj("o-name", [-335, -110, 0, 452],
        '<p class="focus"><i aria-hidden="true"></i>' + esc(T(person.role)) + '</p>' +
        '<h1>' + esc(T(person.name)) + '<i aria-hidden="true"></i><span>' + esc(T(person.nameAlt)) + '</span></h1>' +
        '<p class="role">' + hz(T(person.headline)) + '</p>') +
      obj("o-reel card card--ink", [258, 0, 0, 680],
        '<div class="reel__head"><span>' + esc(tr("reelK")) + '</span><span>' + REEL.fps + ' FPS</span><button type="button" data-go="' + RM.engine + '">' + esc(tr("tryTitle")) + ' ↗</button></div>' +
        '<div class="reel__v" id="reel-v"></div><div class="reel__bar" id="reel-bar"></div><div class="reel__cap" id="reel-cap"></div>') +
      obj("o-intro", [-335, 130, 0, 452],
        '<p class="hook">' + esc(T(person.hook)) + '</p>' +
        '<div class="cta"><button type="button" class="btn btn--ink" data-go="' + RM.client + '">' + esc(tr("ctaWork")) + ' <span aria-hidden="true">↓</span></button><button type="button" class="btn" data-go="' + RM.contact + '">' + esc(tr("ctaTalk")) + ' <span aria-hidden="true">↗</span></button></div>');
    // 01 · paid client work — one person, three surfaces, every release behind the test gate
    R[1] = roomHead(1) +
      obj("o-num", [70, -40, 720, 0], esc(cp.facts[2].value)) +
      obj("o-title card", [-300, -50, 0, 540], eyebrow(1, "r1.k") + "<h2>" + nb(esc(tr("r1.h"))) + "</h2><p>" + esc(T(cp.summary)) + "</p>" + (cp.client ? '<p class="client">' + esc(tr("d").client) + " · " + esc(T(cp.client)) + "</p>" : "") + acts(cp)) +
      obj("o-gate card card--ink", [300, -175, -60, 340], gateHTML()) +
      obj("o-surf card" + (RUN.surf || REDUCED ? "" : " is-pre"), [330, 190, -20, 440], surfHTML());
    // 02 · programmatic video — the live LaunchFrame stage beside the proof
    R[2] = roomHead(2) +
      obj("o-num", [60, -60, 720, 0], ghost(me.facts[0].value)) +
      obj("o-title card", [-300, -130, 0, 520], eyebrow(2, "r2.k") + "<h2>" + nb(esc(tr("r2.h"))) + "</h2><p>" + esc(T(SN.pillars[0].body)) + "</p>" + acts(me)) +
      obj("o-rig card card--ink", [290, -5, -30, 600], rigShell()) +
      obj("o-fact o-fact--rows card card--ink", [-300, 200, -40, 520], rowsHTML());
    // 03 · the ear — the edge, beside the direction sheet that shows it at work
    R[3] = roomHead(3) +
      obj("o-num", [60, -60, 720, 0], pad2(3)) +
      obj("o-edge card", [-300, -40, 0, 520], eyebrow(3, "r3.k") + "<h2>" + hz(T(person.edge.title)) + "</h2><p>" + esc(T(person.edge.body)) + "</p>" + prn("rhythm") + '<p class="proof">' + esc(tr("age").replace("{n}", person.age)) + " · " + esc(T(person.study)) + "<br>" + esc(T(person.edge.proof)) + "</p>" + insp(vl)) +
      obj("o-spec card card--ink", [280, 10, -60, 520], specHTML());
    // 04 · work with me — three offers, led by how the scope is set
    var offs = [[-400, 95, 140, 330], [-20, 85, 20, 330], [350, 95, -60, 330]];
    R[4] = roomHead(4) +
      obj("o-head", [-310, -300, 60, 720], eyebrow(4, "r4.k") + "<h2>" + nb(esc(tr("r4.h"))) + "</h2>" + prn("bottleneck")) +
      SN.offers.map(function (o, k) {
        return obj("o-offer card" + (o.addon ? " o-offer--add" : ""), offs[k] || [0, 0, 0, 330], '<p class="n"><span>0' + (k + 1) + "</span>" + (o.addon ? "<em>" + esc(tr("addon")) + "</em>" : "") + "</p><h3>" + hz(T(o.title)) + '</h3><p class="tag">' + esc(T(o.tag)) + '</p><p class="b">' + esc(T(o.body)) + "</p><ul>" + o.points.map(function (p) { return "<li>" + esc(T(p)) + "</li>"; }).join("") + '</ul><button type="button" class="offer__go" data-offer="' + k + '" data-go="' + RM.contact + '">' + esc(tr("compose")) + ' ↗</button>');
      }).join("");
    // 05 · field test with an honest retro
    R[5] = roomHead(5) +
      obj("o-num", [60, -40, 720, 0], esc(cm.facts[0].value)) +
      obj("o-title card", [-300, -70, 0, 520], eyebrow(5, "r5.k") + "<h2>" + nb(esc(tr("r5.h"))) + "</h2><p><b>" + esc(T(cm.title)) + "</b> — " + esc(T(cm.summary)) + "</p>" + acts(cm)) +
      obj("o-retro card st-r", [330, -230, 150, 380], '<span class="k">' + esc(tr("shipped")) + "</span><p>" + esc(T(cm.retro.shipped)) + "</p>") +
      obj("o-retro card st-l", [360, -20, 40, 400], '<span class="k">' + esc(tr("observed")) + "</span><p>" + esc(T(cm.retro.observed)) + "</p>") +
      obj("o-retro card card--ink", [300, 215, -100, 400], '<span class="k">' + esc(tr("lesson")) + "</span><p>" + esc(T(cm.retro.lesson)) + "</p>");
    // 06 · knowledge base — two pools, a wall, and the fact chunks drawn as points in the field canvas
    R[6] = roomHead(6) +
      obj("o-say", [330, -250, 150, 0], tr("r6.say")) +
      obj("o-title card", [-290, -170, 0, 560], eyebrow(6, "r6.k") + "<h2>" + nb(esc(tr("r6.h"))) + "</h2><p>" + esc(T(rag.summary)) + "</p>" + acts(rag)) +
      obj("o-pool card st-l", [-300, 215, -60, 380], "<h3>" + esc(T(rag.indexes[0].name)) + "</h3><p>" + esc(T(rag.indexes[0].holds)) + '</p><div class="lines" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>') +
      obj("o-wall", [40, 60, 0, 2], "") +
      obj("o-pool card card--ink st-r", [330, 60, 40, 360], "<h3>" + esc(T(rag.indexes[1].name)) + '</h3><p class="n">' + esc(rag.facts[0].value) + "</p><p>" + esc(T(rag.facts[0].label)) + "</p>");
    // 07 · the numbers — under the lens, each one says what it means for you
    R[7] = roomHead(7) +
      obj("o-num o-num--q", [430, -90, 900, 0], "?") +
      obj("o-plate card", [0, 0, 0, 1080], plateHTML());
    // 08 · contact: how to start, where to write, and an index of every work
    var L = SN.links.slice().sort(function (a, b) { return (b.id === "linkedin") - (a.id === "linkedin"); });
    var C = SN.contact || {}, mail = C.email ? C.email.join("@") : "", wx = C.wechat ? C.wechat.join("") : "";
    R[8] = roomHead(8) +
      obj("o-contact card", [-250, -10, 0, 620], eyebrow(8, "r8.k") + "<h2>" + nb(esc(tr("r8.h"))) + "</h2>" + briefHTML() + '<div class="links">' +
        (mail ? '<a class="btn btn--ink" href="mailto:' + esc(mail) + '">' + ICON.mail + "<span>" + esc(mail) + "</span></a>" : "") +
        (wx ? '<div class="wx-action"><button type="button" class="btn" id="wechat-copy" aria-label="' + esc(tr("wechat") + " " + wx) + '">' + ICON.wechat + '<span aria-live="polite">' + esc(tr("wechat") + " · " + wx) + "</span></button></div>" : "") +
        L.map(function (l) { return '<a class="btn" href="' + l.href + '" target="_blank" rel="noopener">' + (ICON[l.id] || "") + esc(l.label) + " ↗</a>"; }).join("") +
        '</div><p class="mode">' + esc(T(SN.mode)) + '</p><p class="seek">' + esc(T(SN.seeking)) + '</p><p class="colo">' + esc(tr("colo")) + "</p>") +
      obj("o-index card", [370, 0, -40, 400], '<span class="k">' + esc(tr("idx")) + " · " + SN.projects.length + '</span><p class="sub">' + esc(tr("idxSub")) + "</p><ol>" +
        SN.projects.map(function (p, i) { return '<li><button type="button" data-inspect="' + esc(p.id) + '"><b>0' + (i + 1) + "</b><span>" + esc(T(p.title)) + "<small>" + esc(T(p.short)) + "</small></span>" + ICON.lens + "</button></li>"; }).join("") + "</ol>");
    R.forEach(function (r, k) { h += '<section class="room" id="room-' + k + '" data-r="' + k + '" data-tone="' + TONES[k] + '" aria-label="' + esc(tr("rooms")[k]) + '">' + r + "</section>"; });
    $("#world").innerHTML = h;

    OBJS = $$("#world .obj").map(function (el) {
      var p = el.getAttribute("data-p").split(",").map(Number), room = +el.closest(".room").getAttribute("data-r");
      return { el: el, room: room, x: p[0], y: p[1], z: roomZ(room) + p[2], dz: p[2], w: p[3], h: 0, ow: 0, st: {}, top: 0, kind: el.classList.contains("o-num") ? "num" : el.classList.contains("card") ? "card" : "type" };
    });
    PLATE = null; OBJS.forEach(function (o) { if (o.el.classList.contains("o-plate")) PLATE = o; });
    var re = $("#gate-re"); if (re) re.addEventListener("click", function () { runGate(true); });
    bindBrief();
    var wxb = $("#wechat-copy");
    if (wxb) {
      var wxLabel = $("span", wxb).textContent;
      wxb.addEventListener("click", function () { copyText(wxb, SN.contact.wechat.join(""), tr("wechatCopied"), wxLabel); });
    }
    ACT = -1;
    buildReel(); bindSpec(); bindRig(); renderRig(false); bindLens(); measure(); observeAnims();
  }

  // Private by design. Typed messages live in this tab's memory only.
  var offerIndex = 0, drafts = Object.create(null);
  function draftText(offer) {
    return T(offer.message);
  }
  function briefHTML() {
    return '<div class="brief" role="group" aria-label="' + esc(tr("choose")) + '">' +
      SN.offers.map(function (o, k) {
        return '<button type="button" data-service="' + k + '">' + esc(T(o.service)) + '</button>';
      }).join("") +
      '</div><textarea id="brief-text" rows="6" maxlength="3000" autocomplete="off" aria-label="' + esc(tr("draft")) + '"></textarea>' +
      '<div class="brief__h"><button type="button" class="brief__copy" id="brief-copy">' + ICON.copy +
      '<span aria-live="polite">' + esc(tr("copyBrief")) + '</span></button><p class="brief__k">' + esc(tr("privacy")) + '</p></div>';
  }
  function chooseOffer(k) {
    var offer = SN.offers[k];
    if (!offer) return;
    offerIndex = k;
    $$("[data-service]").forEach(function (b) { b.setAttribute("aria-pressed", String(+b.dataset.service === k)); });
    var text = $("#brief-text");
    text.value = drafts[offer.id] == null ? draftText(offer) : drafts[offer.id];
    text.scrollTop = 0;
    $("#brief-copy").disabled = !text.value.trim();
    resetCopy($("#brief-copy"), tr("copyBrief"));
  }
  function bindBrief() {
    chooseOffer(offerIndex);
    $$("[data-service]").forEach(function (b) {
      b.addEventListener("click", function () { chooseOffer(+b.dataset.service); });
    });
    var field = $("#brief-text"), copy = $("#brief-copy");
    field.addEventListener("input", function () {
      drafts[SN.offers[offerIndex].id] = field.value;
      copy.disabled = !field.value.trim();
      resetCopy(copy, tr("copyBrief"));
    });
    copy.addEventListener("click", function () {
      copyText(copy, field.value, tr("copied"), tr("copyBrief"), field);
    });
  }
  function resetCopy(button, label) {
    clearTimeout(button.timer);
    button.classList.remove("is-done");
    $("span", button).textContent = label;
  }
  async function copyText(button, text, ok, label, field) {
    var copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch (_) {
      if (!button.isConnected || (field && field.value !== text)) return;
      if (!field) {
        // Reuse a single selectable value when clipboard permissions are denied.
        field = $(".share-url", button.parentNode) || document.createElement("input");
        field.value = text;
        field.readOnly = true;
        field.className = "share-url";
        field.setAttribute("aria-label", label);
        if (!field.isConnected) button.parentNode.appendChild(field);
        if (button.id === "wechat-copy") {
          field.title = tr("manual");
          field.onfocus = field.onclick = function () { this.select(); };
          field.onblur = function () { this.remove(); };
        }
      }
      field.focus({ preventScroll: true }); field.select();
      try { copied = document.execCommand("copy"); } catch (_) { /* Leave the text selected. */ }
      if (copied) {
        if (field.readOnly) field.remove();
        button.focus({ preventScroll: true });
      }
    }
    if (!button.isConnected || (field && field.value !== text)) return;
    clearTimeout(button.timer);
    button.classList.toggle("is-done", copied);
    $("span", button).textContent = copied ? ok : tr("manual");
    button.timer = setTimeout(function () { resetCopy(button, label); }, 2500);
  }

  /* ----------------------------------------------------------------- reel */
  var mv = null, reelVis = -1, reelObserver = null;
  var reelPaused = REDUCED || !!(navigator.connection && navigator.connection.saveData);
  function waveform() {
    var samples = MEDIA.waveform || [0];
    var bars = samples.map(function (v, i) {
      var h = 3 + v * .26;
      return 'M' + (i * 4 + 1) + ' ' + (16 - h / 2) + 'v' + h;
    }).join('');
    return '<svg aria-hidden="true" viewBox="0 0 ' + (samples.length * 4) + ' 32" preserveAspectRatio="none"><path stroke="currentColor" stroke-width="2.5" d="' + bars + '"/></svg>';
  }
  function buildReel() {
    var host = $("#reel-v"), bar = $("#reel-bar"), cap = $("#reel-cap");
    if (!MEDIA.video || !host) return;
    var v = document.createElement("video");
    v.playsInline = true;
    v.loop = true;
    v.muted = mv ? mv.muted : true;
    v.preload = "metadata";
    v.setAttribute("aria-label", tr("reelK"));
    if (MEDIA.poster) v.poster = SN.resolve(MEDIA.poster);
    v.src = SN.resolve(MEDIA.video);
    mv = v;
    host.appendChild(v);
    var wave = waveform(), last = REEL.frames - 1;
    bar.innerHTML = '<button type="button" id="r-play"></button><span class="reel__f" id="r-f"><b></b> / ' + pad2(Math.round(REEL.frames / REEL.fps)) + 's</span>' +
      '<div class="reel__scrub" id="r-scrub" role="slider" tabindex="0" aria-label="' + esc(tr("seekReel")) + '" aria-valuemin="0" aria-valuemax="' + last + '">' +
      wave + '<i id="r-fill">' + wave + '</i><i id="r-head"></i></div>' +
      '<button type="button" id="r-sound"></button><button type="button" id="r-full" aria-label="' + esc(tr("full")) + '">' + ICON.full + '</button>';
    cap.innerHTML = REEL.chapters.map(function (c, k) {
      return '<button type="button" aria-label="' + esc(T(c.title)) + '" title="' + esc(T(c.title)) + '"><b>' + pad2(k + 1) + '</b>' + esc(tr("scenes")[k] || T(c.title)) + '</button>';
    }).join("");
    var sc = $("#r-scrub"), time = $("#r-f b"), play = $("#r-play"), sound = $("#r-sound");
    var buttons = $$("button", cap), current = -1, drag = false;
    function update(f) {
      f = clamp(f, 0, last);
      var ci = 0;
      REEL.chapters.forEach(function (c, i) { if (c.f <= f) ci = i; });
      if (current !== ci) {
        buttons.forEach(function (b, k) { b.setAttribute("aria-current", String(k === ci)); });
        current = ci;
      }
      time.textContent = (f / REEL.fps).toFixed(2).padStart(5, '0');
      time.title = String(f) + " / " + REEL.frames;
      sc.style.setProperty("--played", (f / last * 100).toFixed(3) + "%");
      sc.setAttribute("aria-valuenow", f);
      sc.setAttribute("aria-valuetext", T(REEL.chapters[ci].title) + " " + (f / REEL.fps).toFixed(1) + " s");
    }
    function seek(f) {
      f = clamp(Math.round(f), 0, last);
      v.currentTime = f / REEL.fps;
      update(f);
    }
    function syncPlay() {
      play.setAttribute("aria-label", tr(v.paused ? "playReel" : "pauseReel"));
      play.title = play.getAttribute("aria-label");
      host.classList.toggle("is-paused", v.paused);
      play.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="' + (v.paused ? "M3 1L15 8 3 15Z" : "M3 2H7V14H3ZM10 2H14V14H10Z") + '"/></svg>';
    }
    function syncSound() {
      sound.innerHTML = v.muted ? ICON.soundOff : ICON.soundOn;
      sound.setAttribute("aria-label", tr(v.muted ? "muted" : "sound"));
      sound.title = sound.getAttribute("aria-label");
    }
    function toggle() {
      reelPaused = !v.paused;
      if (reelPaused) v.pause(); else tryPlay();
    }
    play.addEventListener("click", toggle);
    host.addEventListener("click", toggle);
    sound.addEventListener("click", function () { v.muted = !v.muted; syncSound(); });
    v.addEventListener("play", syncPlay);
    v.addEventListener("pause", syncPlay);
    v.addEventListener("volumechange", syncSound);
    v.addEventListener("error", function () {
      if (mv !== v) return;
      bar.innerHTML = '<a class="go" href="' + esc(v.src) + '">' + esc(tr("watchReel")) + ' ↗</a>';
      cap.hidden = true;
    });
    $("#r-full").addEventListener("click", function () {
      function nativeFull() { if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); }
      if (document.fullscreenElement) { document.exitFullscreen(); return; }
      if (host.parentNode.requestFullscreen) host.parentNode.requestFullscreen().catch(nativeFull);
      else nativeFull();
    });
    buttons.forEach(function (b, k) {
      b.addEventListener("click", function () {
        seek(REEL.chapters[k].f);
        reelPaused = false;
        tryPlay();
      });
    });
    function scrub(e) {
      var r = sc.getBoundingClientRect();
      seek((e.clientX - r.left) / r.width * last);
    }
    sc.addEventListener("pointerdown", function (e) {
      if (!e.isPrimary || e.button !== 0) return;
      drag = true;
      sc.setPointerCapture(e.pointerId);
      v.pause();
      scrub(e);
    });
    sc.addEventListener("pointermove", function (e) { if (drag && e.isPrimary) scrub(e); });
    sc.addEventListener("lostpointercapture", function () {
      drag = false;
      if (!reelPaused && reelVis) tryPlay();
    });
    sc.addEventListener("keydown", function (e) {
      var step = e.shiftKey ? REEL.fps : 1, f = Math.round(v.currentTime * REEL.fps);
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); toggle(); return; }
      if (e.key === "ArrowRight") f += step;
      else if (e.key === "ArrowLeft") f -= step;
      else if (e.key === "Home") f = 0;
      else if (e.key === "End") f = last;
      else return;
      e.preventDefault();
      reelPaused = true;
      v.pause();
      seek(f);
    });
    if (v.requestVideoFrameCallback) {
      var frame = function (_, m) {
        if (v !== mv) return;
        if (!drag && !v.paused) update(Math.round(m.mediaTime * REEL.fps));
        v.requestVideoFrameCallback(frame);
      };
      v.requestVideoFrameCallback(frame);
    } else v.addEventListener("timeupdate", function () { if (!drag) update(Math.round(v.currentTime * REEL.fps)); });
    v.addEventListener("seeked", function () { if (!drag) update(Math.round(v.currentTime * REEL.fps)); });
    syncPlay(); syncSound(); update(0);
    reelVis = -1;
    if (reelObserver) reelObserver.disconnect();
    if ("IntersectionObserver" in window) {
      reelObserver = new IntersectionObserver(function (es) {
        if (!MODE3D && v === mv) setReelVisible(es[0].intersectionRatio >= .1);
      }, { threshold: .1 });
      reelObserver.observe(host);
    } else if (!MODE3D) setReelVisible(true);
  }
  function tryPlay() {
    if (!mv || document.hidden) return;
    var p = mv.play();
    if (p && p.catch) p.catch(function () { /* The play button remains available. */ });
  }
  function setReelVisible(on) {
    if (!mv || on === reelVis) return;
    reelVis = on;
    if (on && !reelPaused) tryPlay(); else mv.pause();
  }
  document.addEventListener("visibilitychange", function () {
    if (!mv) return;
    if (document.hidden) mv.pause();
    else if (reelVis && !reelPaused) tryPlay();
  });
  document.addEventListener("fullscreenchange", function () {
    if (!document.fullscreenElement) { measure(); kick(); }
  });

  /* ---------------------------------------------------------- the spec */
  function specHTML() {
    var spec = vl && vl.spec;
    if (SN.voiceReady()) {
      return '<div class="spec__h"><span class="k">' + esc(tr("ab")) + '</span></div><div class="ab">' + [[vl.media.a, vl.media.aLabel], [vl.media.b, vl.media.bLabel]].map(function (x) {
        return "<div><p>" + esc(T(x[1])) + '</p><audio controls preload="none" src="' + SN.resolve(x[0]) + '"></audio></div>';
      }).join("") + "</div>";
    }
    if (!spec) return "";
    var plan = SN.beatPlan(spec.beats), segs = "", cells = "";
    plan.items.forEach(function (it) {
      var x0 = it.t0 / plan.total * 100, x1 = it.t1 / plan.total * 100;
      segs += "M" + x0.toFixed(2) + " " + (100 - it.b.p[0] * 100).toFixed(1) + "L" + x1.toFixed(2) + " " + (100 - it.b.p[1] * 100).toFixed(1);
      cells += '<div class="beat' + (it.b.s ? " s" : "") + '" data-t0="' + it.t0 + '" data-t1="' + it.t1 + '" style="flex:' + it.b.d + ' 1 0"><span class="beat__w">' + esc(it.b.w) + '</span><span class="beat__ms">' + it.b.d + " ms</span></div>";
      if (it.b.gap) cells += '<div class="beat beat--gap" style="flex:' + it.b.gap + ' 1 0"><span class="beat__w"></span><span class="beat__ms">' + it.b.gap + "</span></div>";
    });
    return '<div class="spec__h"><span class="k">' + esc(T(spec.label)) + '</span><span class="k">' + plan.total + ' ms</span></div><p class="spec__gloss">' + esc(T(spec.gloss)) + "</p>" +
      '<div class="beats" id="beats"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="' + segs + '"/></svg>' + cells + '<i class="ph" id="beat-ph"></i></div>' +
      '<div class="spec__foot"><p>' + esc(T(spec.note)) + '</p><button type="button" class="spec__play" id="b-beats">' + ICON.play + "<span>" + esc(tr("play")) + "</span></button></div>";
  }
  var beatPlayer = null;
  function bindSpec() {
    var b = $("#b-beats"); if (!b) return;
    var cells = $$("#beats .beat[data-t0]"), ph = $("#beat-ph");
    var reset = function () { cells.forEach(function (c) { c.classList.remove("on"); }); ph.style.opacity = 0; b.innerHTML = ICON.play + "<span>" + esc(tr("play")) + "</span>"; b.setAttribute("aria-pressed", "false"); beatPlayer = null; };
    b.addEventListener("click", function () {
      if (beatPlayer) { beatPlayer.stop(); return; }
      b.innerHTML = ICON.stop + "<span>" + esc(tr("stop")) + "</span>"; b.setAttribute("aria-pressed", "true");
      beatPlayer = SN.playBeats(vl.spec.beats, function (ms, plan) {
        ph.style.opacity = 1; ph.style.left = (ms / plan.total * 100) + "%";
        cells.forEach(function (c) { c.classList.toggle("on", ms >= +c.getAttribute("data-t0") && ms < +c.getAttribute("data-t1")); });
      }, reset);
    });
  }

  /* ------------------------------------------- engine: live LaunchFrame stage */
  // One composition, rendered three times in real DOM/CSS. Change a prop and every ratio
  // wipes and re-renders together; the spring prop is an analytic spring turned into a CSS easing.
  var LF = { custom: "", theme: "paper", brand: "lime", spring: "snappy", copy: 0, played: false };
  var LF_BRAND = { lime: "#d4ff3a", vir: "#00775f", cobalt: "#3d5afe" };
  var LF_SPRING = { snappy: [420, 38], soft: [140, 24], bouncy: [300, 11] };
  var LF_FALLBACK = { snappy: "cubic-bezier(.2,.9,.25,1)", soft: "cubic-bezier(.3,.7,.2,1)", bouncy: "cubic-bezier(.34,1.56,.64,1)" };
  var LF_AR = [["169", "16:9", "1920×1080"], ["11", "1:1", "1080×1080"], ["916", "9:16", "1080×1920"]];
  var HAS_LINEAR = !!(window.CSS && CSS.supports && CSS.supports("animation-timing-function", "linear(0, 1)"));
  function springCurve(k, c) {
    var w0 = Math.sqrt(k), z = c / (2 * w0), wd = w0 * Math.sqrt(Math.max(1e-6, 1 - z * z));
    var x = function (t) {
      if (z < 1) return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + (z * w0 / wd) * Math.sin(wd * t));
      return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
    };
    var settle = 0.1;
    for (var t = 0; t < 3; t += 1 / 240) if (Math.abs(1 - x(t)) > 0.003) settle = t;
    settle = Math.min(2.4, settle + 1 / 60);
    var pts = [], peak = 0;
    for (var i = 0; i <= 48; i++) { var v = x(settle * i / 48); peak = Math.max(peak, v); pts.push(+v.toFixed(4)); }
    pts[0] = 0; pts[48] = 1;
    return { ease: "linear(" + pts.join(", ") + ")", ms: Math.round(settle * 1000), zeta: z, over: Math.max(0, peak - 1) };
  }
  function lfLines() {
    if (LF.custom.trim()) return [LF.custom.trim()];
    var o = SN.offers[0], pts = (o && o.points) || [];
    var s = T(pts[LF.copy % Math.max(1, pts.length)] || (o ? o.title : ""));
    var parts = s.split(/\s*(?:→|,|，)\s*/).filter(Boolean);
    return parts.length > 2 ? [parts[0], parts.slice(1).join(" ")] : parts;
  }
  function rigShell() {
    var o = SN.offers[0], seg = function (key, label, opts) {
      return '<div class="seg" role="group" aria-label="' + esc(label) + '"><span class="seg__k">' + esc(label) + "</span>" + opts + "</div>";
    };
    var pill = function (key, v, label, sw) { return '<button type="button" data-lf="' + key + '" data-v="' + v + '" aria-pressed="false"' + (sw ? ' aria-label="' + esc(label) + '"' : "") + ">" + (sw ? '<i class="sw" style="background:' + sw + '"></i>' : "") + (sw ? '<span class="seg__sw">' + esc(label) + "</span>" : esc(label)) + "</button>"; };
    return '<div class="rig__h"><span class="k">' + esc(tr("rigK")) + "</span></div>" +
      '<div class="rig__props">' +
      seg("theme", tr("theme"), ["paper", "ink"].map(function (v) { return pill("theme", v, tr("themes")[v]); }).join("")) +
      seg("brand", tr("brand"), Object.keys(LF_BRAND).map(function (v) { return pill("brand", v, tr("brands")[v], LF_BRAND[v]); }).join("")) +
      seg("spring", tr("spring"), Object.keys(LF_SPRING).map(function (v) { return pill("spring", v, tr("springs")[v]); }).join("")) +
      seg("copy", tr("copy"), ((o && o.points) || []).map(function (p, i) { return pill("copy", String(i), "0" + (i + 1)); }).join("")) +
      '</div><div class="rig__input"><input id="lf-title" autocomplete="off" maxlength="32" aria-label="' + esc(tr("titleHint")) +
      '" placeholder="' + esc(tr("titleHint")) + '" value="' + esc(LF.custom) + '"><button type="button" id="lf-replay">' + esc(tr("replay")) + ' ↻</button></div>' +
      '<div class="rig__stage" id="rig-stage"></div><p class="rig__note">' + esc(tr("rigNote")) + "</p>";
  }
  function bindRig() {
    var input = $("#lf-title");
    input.addEventListener("input", function () {
      LF.custom = input.value;
      renderRig(false);
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.isComposing) renderRig(true);
    });
    $("#lf-replay").addEventListener("click", function () { renderRig(true); });
  }
  function fitRig() {
    // Fit the actual typeset lines, including CJK and unbroken product names.
    $$(".lf__h").forEach(function (title) {
      var box = title.closest(".lf");
      if (!box.offsetHeight) return;
      title.style.fontSize = "";
      var size = parseFloat(getComputedStyle(title).fontSize);
      while (title.offsetHeight > box.offsetHeight * .49 && size > 4) {
        size *= .92;
        title.style.fontSize = size.toFixed(2) + "px";
      }
    });
  }
  function renderRig(play) {
    var stage = $("#rig-stage"); if (!stage) return;
    var sp = LF_SPRING[LF.spring], curve = springCurve(sp[0], sp[1]);
    var ease = HAS_LINEAR ? curve.ease : LF_FALLBACK[LF.spring];
    var col = LF_BRAND[LF.brand], lines = lfLines(), name = T(SN.person.name);
    $$("[data-lf]").forEach(function (b) { b.setAttribute("aria-pressed", String(!(LF.custom.trim() && b.getAttribute("data-lf") === "copy") && String(LF[b.getAttribute("data-lf")]) === b.getAttribute("data-v"))); });
    stage.innerHTML = LF_AR.map(function (a, i) {
      return '<figure class="lfw lfw--' + a[0] + '" style="--i:' + i + '"><div class="lf lf--' + LF.theme + '" style="--acc:' + col + ";--lf-ease:" + ease + ";--lf-dur:" + curve.ms + 'ms">' +
        '<div class="lf__hud"><span>' + a[1] + "</span><span>60 FPS</span></div>" +
        '<div class="lf__safe"><p class="lf__k"><i></i>' + esc(name) + '</p><p class="lf__h">' + lines.map(function (l, k) { return '<span class="lf__ln" style="--l:' + k + '"><span>' + esc(l) + "</span></span>"; }).join("") + "</p>" +
        '<div class="lf__ui"><span class="lf__bar"><i></i></span><span class="lf__f"></span></div></div>' +
        '<i class="lf__wipe" aria-hidden="true"></i></div><figcaption><b>' + a[1] + "</b><span>" + esc(tr("arUse")[a[0]] || a[2]) + "</span></figcaption></figure>";
    }).join("");
    fitRig();
    stage.classList.remove("play");
    if (play && !REDUCED) { void stage.offsetWidth; stage.classList.add("play"); LF.played = true; }
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-lf]");
    if (!b) return;
    var key = b.getAttribute("data-lf"), v = b.getAttribute("data-v");
    if (key === "copy") { LF.custom = ""; $("#lf-title").value = ""; }
    LF[key] = key === "copy" ? +v : v;
    renderRig(true);
  });

  /* ------------------------------------------------ figures under the lens */
  var PLATE = null;
  function figAct(x) {
    return x.reel ? { room: 0, label: tr("watchReel") } : { room: x.room, label: roomLabel(x.room) };
  }
  function plateHTML() {
    var base = "", notes = "";
    FIGS.forEach(function (x, i) {
      var f = x.fact, v = figValue(f.value), gist = T(f.gist || f.label), means = T(f.means || f.label), act = figAct(x);
      base += '<button type="button" class="fg fg--' + x.id + '" data-fig="' + i + '" aria-label="' + esc(f.value + " — " + gist + ". " + means) + '"><span class="fg__v">' + v + '</span><span class="fg__l">' + esc(gist) + "</span></button>";
      notes += '<div class="fg fg--' + x.id + '"><span class="fg__v">' + v + '</span><span class="fg__l">' + esc(gist) + '</span><span class="fg__n"><span class="fg__means">' + esc(means) + '</span><span class="fg__act" data-go="' + act.room + '">→ ' + esc(act.label) + "</span></span></div>";
    });
    return '<div class="plate__h">' + eyebrow(RM.nums, "r7.k") + "<h2>" + nb(esc(tr("r7.h"))) + '</h2><div class="plate__tools"><p id="lens-hint"></p><button type="button" class="pill pill--lens" id="b-inspect" aria-pressed="false"><i></i>' + esc(tr("showAll")) + "</button></div></div>" +
      '<div class="figs" id="figs"><div class="layer layer--base">' + base + '</div><div class="layer layer--notes" aria-hidden="true">' + notes + '<div class="figs__note" id="lens-note"></div></div>' +
      '<i class="figs__lens" aria-hidden="true"><i class="figs__handle" id="lens-handle"></i></i></div>' +
      '<div class="figs__now" id="figs-now"></div>';
  }
  var LENS = { x: 0, y: 0, r: 0, tx: 0, ty: 0, tr: 0, vx: 0, vy: 0, fig: -1, shown: -2, mode: "park", raf: 0, rects: null, hover: false, cx: 0, cy: 0, drag: null };
  function lensBox() { return $("#figs"); }
  function lensR() {
    var f = lensBox(), w = f ? f.offsetWidth : 1000;
    return w >= 860 ? clamp(w * 0.148, 96, 152) : clamp(w * 0.3, 84, 118);
  }
  function lensMeasure() {
    var figs = lensBox(); if (!figs) return null;
    var r = figs.getBoundingClientRect(), k = figs.offsetWidth / (r.width || 1);
    LENS.rects = $$(".layer--base .fg__v", figs).map(function (v) {
      var b = v.getBoundingClientRect();
      return { x: (b.left - r.left) * k, y: (b.top - r.top) * k, w: b.width * k, h: b.height * k };
    });
    LENS.W = figs.offsetWidth; LENS.H = figs.offsetHeight; LENS.nfig = -2;
    return LENS.rects;
  }
  function rects() { return LENS.rects || lensMeasure() || []; }
  function figCenter(i) { var b = rects()[i]; return b ? [b.x + b.w / 2, b.y + b.h / 2] : [0, 0]; }
  function nearestFig(x, y, lim) {
    var best = -1, bd = Infinity;
    rects().forEach(function (b, i) {
      var dx = Math.max(b.x - x, 0, x - (b.x + b.w)), dy = Math.max(b.y - y, 0, y - (b.y + b.h)), d = Math.sqrt(dx * dx + dy * dy);
      if (d < bd) { bd = d; best = i; }
    });
    return bd <= (lim == null ? Infinity : lim) ? best : -1;
  }
  function lensWrite() {
    var figs = lensBox(); if (!figs) return;
    figs.style.setProperty("--lx", LENS.x.toFixed(1) + "px");
    figs.style.setProperty("--ly", LENS.y.toFixed(1) + "px");
    figs.style.setProperty("--r", Math.max(0, LENS.r).toFixed(1) + "px");
    // keep the touch handle inside the plate
    var W = LENS.W || figs.offsetWidth, Hh = LENS.H || figs.offsetHeight, R = LENS.r;
    var side = (LENS.x > W - R - 70 ? "l" : "r") + (LENS.y > Hh - R - 70 ? "t" : "b");
    if (figs.getAttribute("data-hs") !== side) figs.setAttribute("data-hs", side);
    var under = nearestFig(LENS.x, LENS.y, R * 0.55);
    if (under !== LENS.fig) { LENS.fig = under; }
    // the proof note is pinned to its figure, not to the pointer, so the cursor can travel onto its link
    if (LENS.fig >= 0 && LENS.fig !== LENS.nfig) {
      var np = snapPoint(LENS.fig); LENS.nfig = LENS.fig;
      figs.style.setProperty("--nx", np[0].toFixed(1) + "px"); figs.style.setProperty("--ny", np[1].toFixed(1) + "px");
    }
    if (LENS.fig !== LENS.shown && !html.classList.contains("inspect-all")) figNow(LENS.fig);
  }
  function lensAnimate() {
    if (LENS.raf) return;
    var step = function () {
      LENS.raf = 0;
      var dx = LENS.tx - LENS.x, dy = LENS.ty - LENS.y, dr = LENS.tr - LENS.r;
      if (REDUCED) { LENS.x = LENS.tx; LENS.y = LENS.ty; LENS.r = LENS.tr; lensWrite(); return; }
      if (LENS.mode === "snap" || LENS.mode === "park") {
        LENS.vx = LENS.vx * 0.68 + dx * 0.2; LENS.vy = LENS.vy * 0.68 + dy * 0.2;
        LENS.x += LENS.vx; LENS.y += LENS.vy;
      }
      LENS.r += dr * 0.22;
      var done = Math.abs(dx) < 0.3 && Math.abs(dy) < 0.3 && Math.abs(LENS.vx) < 0.05 && Math.abs(LENS.vy) < 0.05 && Math.abs(dr) < 0.3;
      if (done) { LENS.r = LENS.tr; if (LENS.mode === "snap" || LENS.mode === "park") { LENS.x = LENS.tx; LENS.y = LENS.ty; } }
      lensWrite();
      if (!done) LENS.raf = requestAnimationFrame(step);
    };
    LENS.raf = requestAnimationFrame(step);
  }
  function snapPoint(i) {   // the figure's centre, pulled in so the whole loupe stays on the plate
    var c = figCenter(i), R = lensR(), figs = lensBox(), Wf = figs.offsetWidth, Hf = figs.offsetHeight, m = R + 3;
    return [Wf > 2 * m ? clamp(c[0], m, Wf - m) : Wf / 2, Hf > 2 * m ? clamp(c[1], m, Hf - m) : Hf / 2];
  }
  function lensSnap(i, instant) {
    if (i < 0 || !rects()[i]) return;
    var c = snapPoint(i), R = lensR();
    LENS.mode = "snap"; LENS.tx = c[0]; LENS.ty = c[1]; LENS.tr = R;
    if (instant) { LENS.x = c[0]; LENS.y = c[1]; LENS.r = LENS.tr; LENS.vx = LENS.vy = 0; lensWrite(); }
    else lensAnimate();
  }
  function lensLocal(cx, cy) {
    var figs = lensBox(), r = figs.getBoundingClientRect(), k = figs.offsetWidth / (r.width || 1);
    return [(cx - r.left) * k, (cy - r.top) * k];
  }
  function lensFollow() {   // re-project the pointer each frame while the camera drifts
    if (!LENS.hover || LENS.mode !== "pointer") return;
    var p = lensLocal(LENS.cx, LENS.cy); LENS.x = LENS.tx = p[0]; LENS.y = LENS.ty = p[1]; lensWrite();
  }
  function lensNote(i) {
    var n = $("#lens-note"); if (!n) return;
    if (i < 0) { n.innerHTML = ""; return; }
    var x = FIGS[i], act = figAct(x);
    n.innerHTML = '<span class="fg__means">' + esc(T(x.fact.means || x.fact.label)) + '</span><span class="fg__act" data-go="' + act.room + '">→ ' + esc(act.label) + "</span>";
  }
  function figNow(i) {
    LENS.shown = i;
    lensNote(html.classList.contains("inspect-all") ? -1 : i);
    var host = $("#figs-now"); if (!host) return;
    if (html.classList.contains("inspect-all") || i < 0) {
      host.innerHTML = '<p class="now__ask">' + esc(tr("nowAsk")) + '</p><div class="now__a"><button type="button" class="btn btn--ink" data-go="' + RM.contact + '">' + esc(tr("nowGo")) + " →</button></div>";
      host.setAttribute("data-fig", "");
      return;
    }
    var x = FIGS[i], p = x.p, f = x.fact, act = figAct(x);
    host.setAttribute("data-fig", x.id);
    host.innerHTML = '<p class="now__v">' + figValue(f.value) + '</p><div class="now__b"><p class="now__g">' + esc(T(f.gist || f.label)) + '</p><p class="now__m">' + esc(T(f.means || "")) + "</p></div>" +
      '<div class="now__a"><button type="button" class="go" data-go="' + act.room + '">→ ' + esc(act.label) + "</button>" +
      ((p.links || []).slice(0, 1).map(function (l) { return link(l.href, T(l.label)); }).join("")) +
      '<button type="button" class="insp" data-inspect="' + esc(p.id) + '">' + ICON.lens + "<span>" + esc(tr("inspect")) + "</span></button></div>";
  }
  function mirror(i) {   // keyboard focus stays visible while the obsidian layer covers the buttons
    $$(".layer--notes .fg").forEach(function (n, k) { n.classList.toggle("is-focus", k === i); });
  }
  function setInspectAll(on) {
    html.classList.toggle("inspect-all", on);
    var b = $("#b-inspect"); if (b) b.setAttribute("aria-pressed", String(on));
    LENS.shown = -2; figNow(on ? -1 : LENS.fig);
  }
  function bindLens() {
    var figs = lensBox(); if (!figs) return;
    LENS.rects = null; LENS.shown = -2;
    $("#lens-hint").textContent = COARSE.matches ? tr("lensHintTouch") : tr("lensHint");
    var b = $("#b-inspect");
    b.setAttribute("aria-pressed", String(html.classList.contains("inspect-all")));
    b.addEventListener("click", function () { setInspectAll(!html.classList.contains("inspect-all")); });
    // park the lens on the first figure (or wherever it was) so the X-ray is visible on arrival
    requestAnimationFrame(function () { lensMeasure(); lensSnap(LENS.fig >= 0 ? LENS.fig : 0, true); figNow(html.classList.contains("inspect-all") ? -1 : LENS.fig); });

    // desktop pointer: zero-lag tracking; on leave, glide to the nearest figure and stay
    figs.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch" || LENS.drag) return;
      LENS.hover = true; LENS.cx = e.clientX; LENS.cy = e.clientY; LENS.mode = "pointer";
      if (LENS.raf) { cancelAnimationFrame(LENS.raf); LENS.raf = 0; }
      var p = lensLocal(e.clientX, e.clientY); LENS.x = LENS.tx = p[0]; LENS.y = LENS.ty = p[1];
      LENS.tr = lensR(); if (Math.abs(LENS.r - LENS.tr) > 0.5) lensAnimate();
      lensWrite();
    });
    figs.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "touch") return;
      LENS.hover = false;
      var i = nearestFig(LENS.x, LENS.y); if (i >= 0) lensSnap(i);
    });
    // touch: swipe sideways anywhere on the figures to scrub (vertical swipes still scroll the page)
    var sw = null;
    figs.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "touch" || e.target.closest(".figs__handle")) return;
      sw = { x: e.clientX, y: e.clientY, on: false };
    });
    figs.addEventListener("pointermove", function (e) {
      if (!sw || e.pointerType !== "touch") return;
      if (!sw.on && Math.abs(e.clientX - sw.x) > 8 && Math.abs(e.clientX - sw.x) > Math.abs(e.clientY - sw.y)) { sw.on = true; LENS.mode = "drag"; html.classList.add("is-lensing"); }
      if (!sw.on) return;
      var p = lensLocal(e.clientX, e.clientY);
      LENS.x = LENS.tx = p[0]; LENS.y = LENS.ty = p[1] - LENS.r * 0.35; LENS.tr = lensR(); lensWrite();
    });
    var swEnd = function () {
      if (sw && sw.on) { html.classList.remove("is-lensing"); var i = nearestFig(LENS.x, LENS.y, LENS.r * 1.2); if (i >= 0) lensSnap(i); figs.setAttribute("data-swiped", "1"); setTimeout(function () { figs.removeAttribute("data-swiped"); }, 60); }
      sw = null;
    };
    figs.addEventListener("pointerup", swEnd); figs.addEventListener("pointercancel", function () { sw = null; html.classList.remove("is-lensing"); });
    // the lime handle: free 2-D drag of the loupe
    var hd = $("#lens-handle");
    hd.addEventListener("pointerdown", function (e) {
      e.preventDefault(); e.stopPropagation();
      hd.setPointerCapture(e.pointerId);
      var p = lensLocal(e.clientX, e.clientY);
      LENS.drag = { dx: LENS.x - p[0], dy: LENS.y - p[1] }; LENS.mode = "drag";
      if (LENS.raf) { cancelAnimationFrame(LENS.raf); LENS.raf = 0; }
      html.classList.add("is-lensing");
    });
    hd.addEventListener("pointermove", function (e) {
      if (!LENS.drag) return;
      var p = lensLocal(e.clientX, e.clientY), W = LENS.W || figs.offsetWidth, Hh = LENS.H || figs.offsetHeight;
      LENS.x = LENS.tx = clamp(p[0] + LENS.drag.dx, 0, W); LENS.y = LENS.ty = clamp(p[1] + LENS.drag.dy, 0, Hh); lensWrite();
    });
    var hdEnd = function () {
      if (!LENS.drag) return;
      LENS.drag = null; html.classList.remove("is-lensing");
      var i = nearestFig(LENS.x, LENS.y, LENS.r * 1.2); if (i >= 0) lensSnap(i);
    };
    hd.addEventListener("pointerup", hdEnd); hd.addEventListener("pointercancel", hdEnd);
    // tap / click / keyboard: magnetic snap onto the figure
    $$(".layer--base .fg", figs).forEach(function (btn) {
      var i = +btn.getAttribute("data-fig");
      btn.addEventListener("click", function () { if (figs.hasAttribute("data-swiped")) return; if (html.classList.contains("inspect-all")) setInspectAll(false); LENS.hover = false; lensSnap(i); figNow(i); });
      btn.addEventListener("focus", function () { mirror(i); if (!LENS.hover) { lensSnap(i); figNow(i); } });
      btn.addEventListener("blur", function () { mirror(-1); });
    });
  }
  // jump actions from the lens, the readout and the drawer
  document.addEventListener("click", function (e) {
    var g = e.target.closest && e.target.closest("[data-go]");
    if (!g) return;
    e.preventDefault();
    if (!drawer.hidden) closeWork(true);
    if (g.hasAttribute("data-offer")) chooseOffer(+g.dataset.offer);
    if (!MODE3D && g.closest(".reel__head")) {
      var rig = $(".o-rig");
      glideTo(docTop(rig) - Math.max(72, (H - rig.offsetHeight) / 2));
      return;
    }
    goRoom(+g.getAttribute("data-go"));
  });

  /* -------------------------------------------------------- inspection drawer */
  var drawer = $("#drawer"), lastFocus = null, curWork = -1;
  function workHTML(i) {
    var p = SN.projects[i], d = tr("d"), s = "", room = PROJ_ROOM[p.id];
    s += '<p class="dr__no" aria-hidden="true">0' + (i + 1) + '</p><p class="k dr__kind">' + esc(tr("kinds")[p.kind] || p.kind) + (p.status ? " · " + esc(T(p.status)) : "") + "</p>";
    s += '<h2 class="dr__h" id="dr-h">' + hz(T(p.title)) + "</h2>";
    if (p.client) s += '<p class="dr__client"><span class="k">' + esc(d.client) + "</span> " + esc(T(p.client)) + "</p>";
    s += '<p class="dr__p">' + esc(T(p.summary)) + "</p>";
    var offer = p === me ? 0 : p === vl ? 2 : 1;
    s += '<div class="work-actions"><button type="button" class="btn btn--ink" data-go="' + RM.contact + '" data-offer="' + offer + '">' +
      esc(tr("start")) + ' ↗</button><button type="button" class="brief__copy" id="share-work">' + ICON.copy +
      '<span aria-live="polite">' + esc(tr("share")) + '</span></button></div>';
    if (p.facts && p.facts.length) s += '<section class="dr__sec"><h3 class="k">' + esc(d.facts) + '</h3><ul class="dr__facts">' + p.facts.map(function (f) { return '<li><b>' + figValue(f.value) + "</b><span>" + esc(T(f.means || f.label)) + "</span></li>"; }).join("") + "</ul></section>";
    if (p.surfaces) s += '<section class="dr__sec"><h3 class="k">' + esc(d.surfaces) + '</h3><ul class="dr__list">' + p.surfaces.map(function (x) { return "<li>" + esc(T(x)) + "</li>"; }).join("") + "</ul></section>";
    if (p.features) s += '<section class="dr__sec"><h3 class="k">' + esc(d.features) + '</h3><ul class="dr__list">' + p.features.map(function (x) { return "<li>" + esc(T(x)) + "</li>"; }).join("") + "</ul></section>";
    if (p.indexes) s += '<section class="dr__sec"><h3 class="k">' + esc(d.indexes) + '</h3><ul class="dr__list">' + p.indexes.map(function (x) { return "<li><b>" + esc(T(x.name)) + "</b>" + (lang === "zh" ? "：" : ": ") + esc(T(x.holds)) + "</li>"; }).join("") + "</ul></section>";
    if (p.retro) s += '<section class="dr__sec"><h3 class="k">' + esc(d.retro) + '</h3><ol class="dr__retro"><li><span class="k">01 · ' + esc(tr("shipped")) + "</span><p>" + esc(T(p.retro.shipped)) + '</p></li><li><span class="k">02 · ' + esc(tr("observed")) + "</span><p>" + esc(T(p.retro.observed)) + '</p></li><li class="les"><span class="k">03 · ' + esc(tr("lesson")) + "</span><p>" + esc(T(p.retro.lesson)) + "</p></li></ol></section>";
    if (p.spec) s += '<section class="dr__sec"><h3 class="k">' + esc(T(p.spec.label)) + '</h3><p class="dr__p dr__p--s">' + esc(T(p.spec.note)) + "</p></section>";
    if (p.stack) s += '<section class="dr__sec"><h3 class="k">' + esc(d.stack) + '</h3><div class="dr__stack">' + p.stack.map(function (x) { return "<span>" + esc(T(x)) + "</span>"; }).join("") + "</div></section>";
    var reel = p.media && p.media.video, live = (p.links || []).map(function (l) { return link(l.href, T(l.label)); }).join("");
    if (reel) live = (evLevel(p) === "public" && p.evidence ? '<p class="dr__p dr__p--s">' + esc(T(p.evidence.how)) + "</p>" : "") + '<button type="button" class="go" data-go="' + RM.entry + '">→ ' + esc(tr("watchReel")) + "</button>" + live;
    if (live) s += '<section class="dr__sec"><h3 class="k">' + esc(d.links) + '</h3><div class="dr__links">' + live + "</div></section>";
    s += '<div class="dr__nav"><button type="button" data-step="-1">' + esc(d.prev) + "</button>" + (room != null ? '<button type="button" class="dr__room" data-go="' + room + '">' + esc(d.go) + " " + pad2(room) + " →</button>" : "") + '<button type="button" data-step="1">' + esc(d.next) + "</button></div>";
    return s;
  }
  function renderWork(i) {
    var n = SN.projects.length;
    curWork = (i + n) % n;
    $("#dr-k").textContent = tr("d").work + " 0" + (curWork + 1) + " / 0" + n;
    $("#dr-x").textContent = tr("d").close + " ✕";
    var body = $("#dr-body"); body.innerHTML = workHTML(curWork); body.scrollTop = 0;
    $("#share-work").addEventListener("click", function () {
      // Share the public permalink even when previewing a file from disk.
      var url = new URL("./", $('link[rel="canonical"]').href);
      url.searchParams.set("lang", lang);
      url.hash = "work/" + SN.projects[curWork].id;
      var fallback = $(".share-url", body);
      if (fallback) fallback.remove();
      copyText(this, url.href, tr("shared"), tr("share"));
    });
    $$("[data-step]", body).forEach(function (b) { b.addEventListener("click", function () { renderWork(curWork + +b.getAttribute("data-step")); }); });
  }
  function openWork(i, from) {
    lastFocus = from || document.activeElement;
    cancelGlide();
    renderWork(i);
    drawer.hidden = false;
    html.classList.add("has-drawer");
    requestAnimationFrame(function () { drawer.classList.add("is-open"); $(".drawer__panel").focus(); });
  }
  function closeWork(noFocus) {
    if (drawer.hidden) return;
    drawer.classList.remove("is-open");
    html.classList.remove("has-drawer");
    setTimeout(function () { if (!drawer.classList.contains("is-open")) drawer.hidden = true; }, REDUCED ? 0 : 460);
    curWork = -1;
    if (location.hash.indexOf("#work/") === 0) replaceURL("");
    if (!noFocus && lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }
  $$("[data-close]", drawer).forEach(function (el) { el.addEventListener("click", function () { closeWork(); }); });
  function trap(e, root) {
    var f = $$("button, a[href], [tabindex='0']", root).filter(function (x) { return x.offsetParent !== null; });
    if (!f.length) return;
    if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === root)) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }
  drawer.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { e.preventDefault(); closeWork(); return; }
    if (e.key === "Tab") trap(e, $(".drawer__panel"));
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); renderWork(curWork + (e.key === "ArrowRight" ? 1 : -1)); }
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-inspect]");
    if (!b) return;
    var id = b.getAttribute("data-inspect"), i = -1;
    SN.projects.forEach(function (p, k) { if (p.id === id) i = k; });
    if (i >= 0) { closeMenu(true); openWork(i, b); }
  });

  /* --------------------------------------------------------- projection */
  var OBJS = [], W = 0, H = 0, U = 1, UP = 1, CX = 0, CY = 0, MODE = "3d", MODE3D = false, DOF = !REDUCED;
  var cam = { z: 0, x: 0, y: 0, v: 0, tx: 0, ty: 0 }, running = false, nFrame = 0, curRoom = -1;
  var ROOMTOP = [], DOCH = 0;
  function pref(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function setPref(key, v) { try { localStorage.setItem(key, v); } catch (e) { /* ignore */ } }
  function wantMode() {
    if (WIDE.matches) return pref("sn4-view") === "flat" ? "flat" : "3d";
    return pref("sn4-mview") === "flat" ? "flat" : "pocket";
  }
  function docTop(el) { var y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; }
  function measure() {
    W = window.innerWidth; H = window.innerHeight;
    U = Math.min(W / 1440, H / 900);
    UP = W / 820;
    CX = W / 2 + 64 * U; CY = H / 2 + 16 * U;
    OBJS.forEach(function (o) {
      if (MODE3D) {
        o.el.style.width = o.w ? o.w + "px" : "";
        if (!o.w) o.el.style.whiteSpace = "nowrap";
      } else { o.el.style.width = ""; o.el.style.whiteSpace = ""; }
      o.ow = o.el.offsetWidth; o.h = o.el.offsetHeight; o.st = {};
      if (!MODE3D) o.top = docTop(o.el);
    });
    if (MODE3D) {
      // Treat the two entry labels as one centred column in both languages.
      var name = OBJS[0], intro = OBJS[2], gap = 24;
      name.y = -(intro.h + gap) / 2;
      intro.y = (name.h + gap) / 2;
    }
    ROOMTOP = $$("#world .room").map(function (r) { return MODE3D ? 0 : docTop(r); });
    var sp = $("#spacer"); if (sp) sp.style.height = MODE3D ? (LAST / K + H) + "px" : "0px";
    fitRig();
    DOCH = document.documentElement.scrollHeight;
    LENS.rects = null;
    buildSegs();
  }
  function maxScroll() { return Math.max(0, document.documentElement.scrollHeight - window.innerHeight); }
  function roomScrollY(k) {
    if (MODE3D) return Math.round(k * S / K);
    var top = ROOMTOP[k] || 0;
    return k === 0 ? 0 : Math.max(0, top - (MODE === "pocket" ? 0 : 56));
  }
  function setMode(m, keepRoom) {
    var room = curRoom < 0 ? 0 : curRoom;
    MODE = m; MODE3D = m === "3d";
    html.classList.toggle("is-3d", MODE3D);
    html.classList.toggle("is-pocket", m === "pocket");
    html.classList.toggle("is-flat", m === "flat");
    OBJS.forEach(function (o) { var s = o.el.style; s.transform = ""; s.opacity = ""; s.filter = ""; s.zIndex = ""; o.el.classList.remove("is-on", "is-live"); o.on = null; o.live = null; });
    measure();
    syncViewButtons();
    if (MODE3D) reelVis = -1;
    else if (mv && reelObserver) { reelObserver.disconnect(); reelObserver.observe($("#reel-v")); }
    if (keepRoom) goRoom(room, true);
    curRoom = -1; LENS.rects = null; ACT = -1;
    observeAnims();
    requestAnimationFrame(function () { lensMeasure(); if (LENS.mode !== "pointer") lensSnap(LENS.fig >= 0 ? LENS.fig : 0, true); });
    kick();
  }
  function syncViewButtons() {
    $$("#mseg [data-mv]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-mv") === (MODE === "flat" ? "flat" : "pocket"))); });
  }
  function goRoom(k, instant) {
    k = clamp(k, 0, ROOMS - 1);
    var y = roomScrollY(k);
    if (instant || REDUCED) { cancelGlide(); window.scrollTo(0, y); if (MODE3D) { cam.z = clamp(y * K, 0, LAST); cam.v = 0; GL.anchor = k; } }
    else glideTo(y);
    kick();
  }

  function apply(o, key, val) { if (o.st[key] !== val) { o.st[key] = val; o.el.style[key] = val; } }
  // The focal plane locks onto the nearest room while you are within a comfortable reading range of it,
  // so a whole room stays razor-sharp; between rooms it follows the camera (the focus pull).
  var PLAT0 = 460, PLAT1 = 980;
  function project() {
    var warp = REDUCED ? 0 : clamp((Math.abs(cam.v) - 4) / 66, 0, 1);
    var f = F * (1 - 0.2 * warp);
    var kf = Math.round(cam.z / S), off = cam.z - kf * S, lock = 1 - smooth(PLAT0, PLAT1, Math.abs(off));
    var focusZ = cam.z - off * lock;
    var reelOn = false;
    for (var i = 0; i < OBJS.length; i++) {
      var o = OBJS[i], d = o.z - cam.z;
      var a = d < NEAR0 || d > FAR1 ? 0 : smooth(NEAR0, NEAR1, d) * (1 - smooth(FAR0, FAR1, d));
      // Leave clean negative space behind the opening typography until the camera moves.
      if (o.room === 1 && cam.z < 520) a *= smooth(0, 520, cam.z);
      var s = f / Math.max(1, d), sc = s * U;
      var sx = CX + (o.x - cam.x) * sc, sy = CY + (o.y - cam.y) * sc;
      var half = o.ow * sc / 2, halfh = o.h * sc / 2;
      if (a < 0.01 || sx + half < -40 || sx - half > W + 40 || sy + halfh < -40 || sy - halfh > H + 40) {
        if (o.on !== false) { o.on = false; o.el.classList.remove("is-on", "is-live"); }
        continue;
      }
      if (o.on !== true) { o.on = true; o.el.classList.add("is-on"); }
      apply(o, "transform", "translate3d(" + (sx - o.ow / 2).toFixed(1) + "px," + (sy - o.h / 2).toFixed(1) + "px,0) scale(" + sc.toFixed(4) + ")");
      apply(o, "opacity", a > 0.995 ? "1" : a.toFixed(2));
      apply(o, "zIndex", String(100000 - Math.round(d)));
      var dd = Math.abs(o.z - focusZ - F), slack = o.room === kf ? 340 : 240;
      var blur = DOF ? Math.min(7, Math.max(0, dd - slack) / F * 6 + warp * 2.5) : 0;
      apply(o, "filter", blur < 0.35 ? "none" : "blur(" + (Math.round(blur * 2) / 2) + "px)");
      var live = a > 0.75 && sc > 0.55 * U && sc < 1.9 * U;
      if (o.live !== live) { o.live = live; o.el.classList.toggle("is-live", live); }
      if (o.el.classList.contains("o-reel")) reelOn = a > 0.15;
    }
    setReelVisible(reelOn);
    return f;
  }
  // Pocket mode: the camera's z follows the column, one room per room — the field stays in sync.
  function pocketZ(y) {
    var probe = y + H * 0.45, k = 0;
    for (var i = 0; i < ROOMTOP.length; i++) if (ROOMTOP[i] <= probe) k = i;
    var a = ROOMTOP[k] || 0, b = k < ROOMTOP.length - 1 ? ROOMTOP[k + 1] : Math.max(a + 1, DOCH - H * 0.55);
    return clamp((k + clamp((probe - a) / Math.max(1, b - a), 0, 1)) * S, 0, LAST + S * 0.6);
  }
  function pocketFrame() {
    if (REDUCED) return;
    var y = window.scrollY;
    for (var i = 0; i < OBJS.length; i++) {
      var o = OBJS[i], top = o.top - y, bot = top + o.h;
      if (bot < -H * 0.3 || top > H * 1.25) continue;
      var c = top + o.h / 2 - H / 2;
      var e = clamp((H * 1.02 - top) / (H * 0.4), 0, 1), ee = 1 - Math.pow(1 - e, 3);
      var ty, sc, op;
      if (o.kind === "num") {
        ty = c * 0.24; sc = 0.86 + 0.14 * ee; op = 0.2 + 0.8 * ee;
      } else {
        var par = c * clamp(o.dz / 900, -0.35, 1) * 0.05;
        ty = (1 - ee) * 46 + par; sc = 0.9 + 0.1 * ee; op = ee;
      }
      var rest = ee > 0.999 && Math.abs(ty) < 0.75;
      apply(o, "transform", rest ? "none" : "translate3d(0," + ty.toFixed(1) + "px,0) scale(" + sc.toFixed(4) + ")");
      apply(o, "opacity", op > 0.995 ? "1" : op.toFixed(3));
    }
  }

  /* ------------------------------------------------------------ atmosphere */
  var TONE = { d: 0, p: 0, dark: null };
  function toneAt() {
    var d = TV[0].d, p = TV[0].p;
    for (var j = 1; j < ROOMS; j++) {
      var m;
      if (MODE3D) { var u = cam.z / S; m = smooth(j - 1 + 0.4, j - 1 + 0.84, u); }
      else { var band = H * 0.22, probe = window.scrollY + H * 0.5; m = smooth(-band, band, probe - (ROOMTOP[j] || 0)); }
      d += (TV[j].d - TV[j - 1].d) * m; p += (TV[j].p - TV[j - 1].p) * m;
    }
    return { d: clamp(d, 0, 1), p: clamp(p, 0, 1) };
  }
  var metaTheme = $('meta[name="theme-color"]');
  function toneUpdate() {
    var t = toneAt();
    if (Math.abs(t.d - TONE.d) > 0.002 || TONE.dark === null) { TONE.d = t.d; $("#atmos-ink").style.opacity = t.d.toFixed(3); }
    if (Math.abs(t.p - TONE.p) > 0.002 || TONE.dark === null) { TONE.p = t.p; $("#atmos-paper").style.opacity = (t.p * (1 - t.d)).toFixed(3); }
    var dark = t.d > 0.5;
    if (dark !== TONE.dark) {
      TONE.dark = dark;
      html.setAttribute("data-tone", dark ? "dark" : "light");
      if (metaTheme) metaTheme.setAttribute("content", dark ? "#111315" : "#e9ece8");
    }
  }

  /* --------------------------------------------------------- dust field */
  var cv = $("#field"), cx2 = cv.getContext("2d"), DPR = 1, DUST = [], RAG = [];
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  (function seedField() {
    var r = rng(42);
    for (var i = 0; i < 900; i++) {
      var x = (r() * 2 - 1) * 3200, y = (r() * 2 - 1) * 1900;
      if (Math.abs(x) < 820 && Math.abs(y) < 520) x += x < 0 ? -820 : 820;
      DUST.push([x, y, r() * (LAST + F + 3600)]);
    }
    var nPts = rag && rag.facts && rag.facts[0] ? lead(rag.facts[0].value) : 0, q = rng(531), zr = roomZ(RM.rag);
    for (var j = 0; j < nPts; j++) RAG.push([560 + (q() * 2 - 1) * 330, 60 + (q() * 2 - 1) * 300, zr + 120 + q() * 900]);
  })();
  function sizeCanvas() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  }
  function mixc(a, b, t) { return "rgb(" + Math.round(a[0] + (b[0] - a[0]) * t) + "," + Math.round(a[1] + (b[1] - a[1]) * t) + "," + Math.round(a[2] + (b[2] - a[2]) * t) + ")"; }
  var C_INK = [17, 19, 21], C_PAPER = [226, 230, 224], C_VIR = [0, 119, 95], C_LIME = [212, 255, 58];
  function drawField(f) {
    var c = cx2; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, W, H);
    if (MODE === "flat") return;
    var P3 = MODE3D, td = TONE.d;
    var camz = cam.z, fl = P3 ? f : F, uu = P3 ? U : UP, cxx = P3 ? CX : W / 2, cyy = P3 ? CY : H * 0.44;
    var camx = P3 ? cam.x : 0, camy = P3 ? cam.y : 0, xs = P3 ? 1 : 0.5;
    var streak = REDUCED ? 0 : clamp(cam.v * 9, -900, 900);
    var proj = function (x, y, z) { var d = z - camz; if (d < NEAR0) return null; var s = fl / d * uu; return [cxx + (x - camx) * s, cyy + (y - camy) * s, s, d]; };
    var fog = function (d) { return smooth(NEAR0, NEAR1 + 200, d) * (1 - smooth(FAR0 - 400, FAR1 + 1200, d)); };
    var line = mixc(C_INK, C_PAPER, td), accent = mixc(C_VIR, C_LIME, td);
    c.lineWidth = 1; c.strokeStyle = line;
    // floor grid: cross lines every 400 units, plus rails converging on the vanishing point
    var z0 = Math.floor(camz / 400) * 400 + 400;
    for (var zz = z0; zz < camz + FAR1 + 1000; zz += 400) {
      var p0 = proj(-3200, 1150, zz), p1 = proj(3200, 1150, zz);
      if (!p0) continue;
      c.globalAlpha = (0.16 + 0.05 * td) * fog(p0[3]); c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke();
    }
    [-2600, -1400, 1400, 2600].forEach(function (x) {
      var a = proj(x, 1150, camz + NEAR1), b = proj(x, 1150, camz + FAR1 + 1200);
      if (a && b) { c.globalAlpha = 0.1 + 0.05 * td; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      var a2 = proj(x, -1150, camz + NEAR1), b2 = proj(x, -1150, camz + FAR1 + 1200);
      if (a2 && b2) { c.globalAlpha = 0.05 + 0.04 * td; c.beginPath(); c.moveTo(a2[0], a2[1]); c.lineTo(b2[0], b2[1]); c.stroke(); }
    });
    // room portals, receding — each labelled with its room
    var hw = P3 ? 1500 : 1300, hh = P3 ? 880 : 1900;
    var park = smooth(0.06, 0.2, Math.abs(camz / S - Math.round(camz / S)));
    for (var k = 1; k < ROOMS; k++) {
      var zp = roomZ(k) - 520, a1 = proj(-hw, -hh, zp), b1 = proj(hw, hh, zp);
      if (!a1) continue;
      var al = fog(a1[3]); if (al < 0.01) continue;
      c.globalAlpha = (0.14 + 0.08 * td) * al; c.strokeStyle = line;
      c.strokeRect(a1[0], a1[1], b1[0] - a1[0], b1[1] - a1[1]);
      // in the pocket the near portal's corner slides under the ghost numerals: fade its label out there
      var la = P3 ? park : clamp((a1[1] - 170) / 90, 0, 1); if (la < 0.02) continue;
      c.globalAlpha = 0.85 * al * la; c.fillStyle = accent;
      c.font = "500 " + Math.max(9, Math.min(P3 ? 40 : 22, 13 * a1[2] / (P3 ? 1 : 0.55))).toFixed(1) + "px 'IBM Plex Mono', monospace";
      c.fillText(pad2(k) + " · " + tr("rooms")[k].toUpperCase(), a1[0] + 8 * a1[2] + 6, a1[1] + 20 * a1[2] + (P3 ? 0 : 16));
    }
    // dust (velocity streaks on fast moves)
    c.fillStyle = line; c.strokeStyle = line;
    var step = P3 ? 1 : 2;
    for (var i = 0; i < DUST.length; i += step) {
      var p = DUST[i], q = proj(p[0] * xs, p[1], p[2]);
      if (!q || q[0] < -20 || q[0] > W + 20 || q[1] < -20 || q[1] > H + 20) continue;
      var al2 = fog(q[3]) * (0.5 + 0.15 * td); if (al2 < 0.02) continue;
      c.globalAlpha = al2;
      if (Math.abs(streak) > 30) {
        var t = proj(p[0] * xs, p[1], p[2] + streak);
        if (t) { c.lineWidth = Math.max(0.6, 1.6 * q[2] / (P3 ? 1 : 0.6)); c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(t[0], t[1]); c.stroke(); continue; }
      }
      var r = Math.max(0.6, 2.2 * q[2] / (P3 ? 1 : 0.6));
      c.fillRect(q[0] - r / 2, q[1] - r / 2, r, r);
    }
    // the fact chunks, one point each
    if (RAG.length && Math.abs(camz - RM.rag * S) < S * 1.6) {
      var vir = mixc(C_VIR, [40, 190, 150], td), lime = mixc([120, 200, 40], C_LIME, 0.5 + 0.5 * td);
      for (var j = 0; j < RAG.length; j++) {
        var g = RAG[j], gx = P3 ? g[0] : (g[0] - 560) * 0.62, gy = P3 ? g[1] : g[1] * 0.9;
        var h2 = proj(gx, gy, g[2]);
        if (!h2 || h2[0] < -10 || h2[0] > W + 10 || h2[1] < -10 || h2[1] > H + 10) continue;
        var al3 = fog(h2[3]); if (al3 < 0.02) continue;
        var rr = Math.max(1, 5 * h2[2] / (P3 ? 1 : 0.6));
        if (rr > 3.2) { c.globalAlpha = al3 * 0.18; c.fillStyle = lime; c.fillRect(h2[0] - rr * 1.1, h2[1] - rr * 1.1, rr * 2.2, rr * 2.2); }
        c.globalAlpha = al3 * 0.9; c.fillStyle = j % 7 === 0 ? lime : vir;
        c.fillRect(h2[0] - rr / 2, h2[1] - rr / 2, rr, rr);
      }
    }
    c.globalAlpha = 1;
  }

  /* --------------------------------------------------------------- HUD */
  function buildHUD() {
    $("#gauge").innerHTML = '<i class="gauge__needle" id="needle"></i>' + tr("rooms").map(function (r, k) { return '<button type="button" data-room="' + k + '" data-tone="' + TONES[k] + '"><b>' + pad2(k) + "</b><span>" + esc(r) + "</span></button>"; }).join("");
    $$("#gauge [data-room]").forEach(function (b) { b.addEventListener("click", function () { goRoom(+b.getAttribute("data-room")); }); });
    $("#mseg").setAttribute("aria-label", tr("mView"));
    $('#mseg [data-mv="pocket"]').textContent = tr("mSpatial"); $('#mseg [data-mv="flat"]').textContent = tr("mRead");
    syncViewButtons();
    $("#hint").textContent = tr("hint");
    var dk = tr("dock");
    $("#dock").setAttribute("aria-label", dk.rail);
    $("#dock-rail").setAttribute("aria-label", dk.rail);
    $("#dock-prev").setAttribute("aria-label", dk.prev); $("#dock-next").setAttribute("aria-label", dk.next);
    $("#dock-now").setAttribute("aria-label", dk.menu);
    $("#dmenu-h").textContent = dk.menu; $("#dmenu-x").textContent = dk.close + " ✕";
    $("#dmenu-list").innerHTML = tr("rooms").map(function (r, k) { return '<li><button type="button" data-room="' + k + '" data-tone="' + TONES[k] + '"><b>' + pad2(k) + "</b><span>" + esc(r) + '</span><i aria-hidden="true"></i></button></li>'; }).join("");
    $$("#dmenu-list [data-room]").forEach(function (b) { b.addEventListener("click", function () { closeMenu(true); goRoom(+b.getAttribute("data-room")); }); });
    $("#dmenu-foot").innerHTML = '<button type="button" class="pill" data-inspect="' + esc(SN.projects[0].id) + '">' + ICON.lens + esc(dk.works) + "</button>";
    buildSegs();
    curRoom = -1;
  }
  function buildSegs() {
    var host = $("#dock-segs"); if (!host) return;
    var hs = ROOMTOP.map(function (t, k) { return (k < ROOMTOP.length - 1 ? ROOMTOP[k + 1] : DOCH) - t; });
    if (MODE3D || !hs.length) hs = TONES.map(function () { return 1; });
    host.innerHTML = TONES.map(function (t, k) { return '<i class="dock__seg" data-tone="' + t + '" style="flex:' + Math.max(1, hs[k] || 1) + ' 1 0"><i></i></i>'; }).join("");
  }
  function roomNow() {
    if (MODE3D) return clamp(Math.round(cam.z / S), 0, ROOMS - 1);
    var k = 0, probe = window.scrollY + H * 0.45;
    for (var i = 0; i < ROOMTOP.length; i++) if (ROOMTOP[i] <= probe) k = i;
    return k;
  }
  function hud(f) {
    var k = roomNow();
    if (k !== curRoom) {
      curRoom = k;
      $$("#gauge [data-room], #dmenu-list [data-room]").forEach(function (b) { b.setAttribute("aria-current", String(+b.getAttribute("data-room") === k)); });
      $("#dock-no").textContent = pad2(k) + "/" + pad2(ROOMS);
      $("#dock-name").textContent = tr("rooms")[k];
      $("#dock-rail").setAttribute("aria-valuenow", k); $("#dock-rail").setAttribute("aria-valuetext", pad2(k) + " · " + tr("rooms")[k]);
      $$(".dock__seg").forEach(function (s, i) { s.classList.toggle("is-on", i === k); });
    }
    if (MODE3D) {
      var g = $("#gauge"), first = g.children[1], last = g.children[g.children.length - 1];
      if (first && last) { var t = clamp(cam.z / LAST, 0, 1), y0 = first.offsetTop + first.offsetHeight / 2, y1 = last.offsetTop + last.offsetHeight / 2; $("#needle").style.top = (y0 + (y1 - y0) * t - 3.5).toFixed(1) + "px"; }
      // moving figures start once the camera has settled into their room
      var kk = clamp(Math.round(cam.z / S), 0, ROOMS - 1);
      actRoom(Math.abs(cam.z - kk * S) < S * 0.24 ? kk : -1);
      return;
    }
    // dock: playhead, per-room fill, live z
    var ms = maxScroll(), pos = ms > 0 ? window.scrollY / ms : 0, rail = $("#dock-rail"), rw = rail.clientWidth;
    $("#dock-head").style.transform = "translate3d(" + (pos * rw).toFixed(1) + "px,0,0)";
    var probe = window.scrollY + H * pos;
    $$(".dock__seg").forEach(function (s, i) {
      var a = ROOMTOP[i] || 0, b = i < ROOMTOP.length - 1 ? ROOMTOP[i + 1] : DOCH;
      s.firstChild.style.transform = "scaleX(" + clamp((probe - a) / Math.max(1, b - a), 0, 1).toFixed(3) + ")";
    });
  }
  var ACT = -1;
  function actRoom(k) {
    if (k === ACT) return;
    if (ACT === RM.client) playSurf(false);
    ACT = k;
    if (k === RM.client) { runGate(); runSurf(); playSurf(true); }
    if (k === RM.engine) { if (!LF.played) renderRig(true); runCount(); }
  }
  // In the column views the same figures start when their card is on screen.
  var IO = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    if (MODE3D) return;
    es.forEach(function (en) {
      var el = en.target, on = en.isIntersecting && en.intersectionRatio >= 0.3;
      if (el.classList.contains("o-gate")) { if (on) runGate(); }
      else if (el.classList.contains("o-surf")) { if (on) runSurf(); playSurf(en.isIntersecting); }
      else if (el.classList.contains("o-fact--rows")) { if (on) runCount(); }
      else if (el.id === "rig-stage" && on && !LF.played) renderRig(true);
    });
  }, { threshold: [0, 0.3] }) : null;
  function observeAnims() {
    if (!IO) { if (!MODE3D) { runGate(); runSurf(); runCount(); } return; }
    IO.disconnect();
    $$(".o-gate, .o-surf, .o-fact--rows, #rig-stage").forEach(function (el) { IO.observe(el); });
  }

  /* -------------------------------------------------- glide + idle room settle */
  var GL = { raf: 0, timer: 0, active: false, anchor: 0 };
  function easeIO(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function glideTo(y, dur) {
    cancelGlide();
    y = clamp(Math.round(y), 0, maxScroll());
    var y0 = window.scrollY; if (Math.abs(y - y0) < 1) return;
    if (REDUCED) { window.scrollTo(0, y); kick(); return; }
    dur = dur || clamp(380 + Math.abs(y - y0) * 0.3, 460, 1250);
    var t0 = performance.now(); GL.active = true;
    var step = function (now) {
      var p = clamp((now - t0) / dur, 0, 1);
      window.scrollTo(0, Math.round(y0 + (y - y0) * easeIO(p)));
      if (p < 1) GL.raf = requestAnimationFrame(step);
      else { GL.active = false; GL.raf = 0; if (MODE3D) GL.anchor = Math.round(y * K / S); }
    };
    GL.raf = requestAnimationFrame(step);
  }
  function cancelGlide() { if (GL.raf) cancelAnimationFrame(GL.raf); GL.raf = 0; GL.active = false; clearTimeout(GL.timer); }
  function userInput(e) {
    if (e.type === "pointerdown" && e.target.closest && e.target.closest(".gauge, .dock, .dmenu, [data-go], [data-room]")) return;
    if (GL.active) cancelGlide();
    if (MODE3D) scheduleSettle();
  }
  ["wheel", "touchstart", "pointerdown", "keydown"].forEach(function (t) { window.addEventListener(t, userInput, { passive: true, capture: true }); });
  // A short wheel gesture advances one room. Longer travel lands on the nearest
  // focal plane. Reading and pocket views always use native continuous scrolling.
  function scheduleSettle() {
    clearTimeout(GL.timer);
    GL.timer = setTimeout(trySettle, 200);
  }
  function trySettle() {
    if (!MODE3D || GL.active || !drawer.hidden || LENS.drag || html.classList.contains("is-lensing")) return;
    var pos = window.scrollY * K / S, k = Math.round(pos), offset = pos - k;
    if (Math.abs(offset) < .002) { GL.anchor = k; return; }
    if (k === GL.anchor && Math.abs(offset) > .075) k += Math.sign(offset);
    glideTo(roomScrollY(clamp(k, 0, ROOMS - 1)), 410);
  }

  /* -------------------------------------------------------------- loop */
  var lastTick = 0;
  function kick() { if (!running) { running = true; lastTick = 0; requestAnimationFrame(loop); } }
  function loop(now) {
    // Normalise easing to elapsed time so slow GPUs and 120 Hz displays agree.
    var dt = lastTick ? clamp((now - lastTick) * .06, .25, 6) : 1;
    lastTick = now;
    nFrame++;
    var f = F, moving;
    if (MODE3D) {
      var target = clamp(window.scrollY * K, 0, LAST), pz = cam.z;
      cam.z = REDUCED || GL.active ? target : cam.z + (target - cam.z) * (1 - Math.pow(.89, dt));
      if (Math.abs(target - cam.z) < 0.05) cam.z = target;
      var decay = Math.pow(.82, dt);
      cam.v = REDUCED ? 0 : cam.v * decay + (cam.z - pz) * (1 - decay) / dt;
      if (Math.abs(cam.v) < 0.01) cam.v = 0;
      var follow = REDUCED ? 1 : 1 - Math.pow(.94, dt);
      cam.x += (cam.tx - cam.x) * follow; cam.y += (cam.ty - cam.y) * follow;
      f = project();
      lensFollow();
      moving = Math.abs(target - cam.z) > 0.05 || Math.abs(cam.v) > 0.01 || Math.abs(cam.tx - cam.x) > 0.1 || Math.abs(cam.ty - cam.y) > 0.1;
    } else {
      var tz = pocketZ(window.scrollY), pz2 = cam.z;
      var hold = Math.pow(.8, dt);
      cam.z = REDUCED || MODE === "flat" ? tz : cam.z + (tz - cam.z) * (1 - hold);
      if (Math.abs(tz - cam.z) < 0.5) cam.z = tz;
      cam.v = REDUCED || MODE === "flat" ? 0 : cam.v * hold + (cam.z - pz2) * (1 - hold) / dt;
      if (Math.abs(cam.v) < 0.02) cam.v = 0;
      if (MODE === "pocket") pocketFrame();
      moving = MODE === "pocket" && (Math.abs(tz - cam.z) > 0.5 || Math.abs(cam.v) > 0.02);
    }
    toneUpdate(); drawField(f); hud(f);
    if (moving) requestAnimationFrame(loop); else running = false;
  }

  window.addEventListener("scroll", function () {
    var y = window.scrollY;
    if (y > 160) $("#hint").classList.add("is-off");
    if (MODE3D && !GL.active) scheduleSettle();
    kick();
  }, { passive: true });
  window.addEventListener("pointermove", function (e) {
    if (!MODE3D || REDUCED || e.pointerType === "touch") return;
    cam.tx = (e.clientX / W - 0.5) * 60; cam.ty = (e.clientY / H - 0.5) * 40; kick();
  }, { passive: true });
  document.addEventListener("keydown", function (e) {
    if (!drawer.hidden || !dmenu.hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target, tag = t && t.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "AUDIO" || tag === "VIDEO" || (t.getAttribute && t.getAttribute("role") === "slider")) return;
    if (!MODE3D) {
      if (e.key === "]" || e.key === "j") { e.preventDefault(); goRoom(roomNow() + 1); }
      else if (e.key === "[" || e.key === "k") { e.preventDefault(); goRoom(roomNow() - 1); }
      return;
    }
    var k = clamp(Math.round(cam.z / S), 0, ROOMS - 1);
    if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === "j") { e.preventDefault(); goRoom(k + 1); }
    else if (e.key === "ArrowUp" || e.key === "PageUp" || e.key === "k") { e.preventDefault(); goRoom(k - 1); }
    else if (e.key === "Home") { e.preventDefault(); goRoom(0); }
    else if (e.key === "End") { e.preventDefault(); goRoom(ROOMS - 1); }
  });
  // keyboard focus flies the camera to the room that holds the focused control
  // belt and braces for engines without overflow: clip — the projected world must never scroll itself
  $("#world").addEventListener("scroll", function () { var w = $("#world"); if (w.scrollLeft || w.scrollTop) { w.scrollLeft = 0; w.scrollTop = 0; } });
  document.addEventListener("focusin", function (e) {
    if (!MODE3D) return;
    var o = e.target.closest && e.target.closest(".obj"); if (!o) return;
    var k = +o.closest(".room").getAttribute("data-r");
    if (k !== clamp(Math.round(cam.z / S), 0, ROOMS - 1)) goRoom(k, REDUCED);
  });

  // Spatial or reading: remembered separately for wide screens (depth view) and narrow ones (pocket).
  $$("#mseg [data-mv]").forEach(function (b) {
    b.addEventListener("click", function () {
      var flat = b.getAttribute("data-mv") === "flat";
      if (WIDE.matches) setPref("sn4-view", flat ? "flat" : "depth"); else setPref("sn4-mview", flat ? "flat" : "pocket");
      var m = flat ? "flat" : WIDE.matches ? "3d" : "pocket";
      if (m !== MODE) setMode(m, true);
    });
  });

  /* ------------------------------------------------------- dock transport */
  var dmenu = $("#dmenu");
  (function () {
    var rail = $("#dock-rail"), drag = false;
    function at(e) { var r = rail.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1) * maxScroll(); }
    rail.addEventListener("pointerdown", function (e) { e.preventDefault(); cancelGlide(); drag = true; rail.setPointerCapture(e.pointerId); rail.classList.add("is-drag"); window.scrollTo(0, at(e)); });
    rail.addEventListener("pointermove", function (e) { if (drag) window.scrollTo(0, at(e)); });
    var end = function (e) {
      if (!drag) return; drag = false; rail.classList.remove("is-drag");
      var y = at(e), best = 0, bd = Infinity;
      for (var k = 0; k < ROOMS; k++) { var d = Math.abs(roomScrollY(k) - y); if (d < bd) { bd = d; best = k; } }
      if (bd < H * 0.3) goRoom(best);
    };
    rail.addEventListener("pointerup", end);
    rail.addEventListener("pointercancel", function () { drag = false; rail.classList.remove("is-drag"); });
    rail.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); goRoom(roomNow() + 1); }
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); goRoom(roomNow() - 1); }
      if (e.key === "Home") { e.preventDefault(); goRoom(0); }
      if (e.key === "End") { e.preventDefault(); goRoom(ROOMS - 1); }
    });
    $("#dock-prev").addEventListener("click", function () { var k = roomNow(), y = window.scrollY; goRoom(y > roomScrollY(k) + 40 ? k : k - 1); });
    $("#dock-next").addEventListener("click", function () { goRoom(roomNow() + 1); });
    $("#dock-now").addEventListener("click", function () { if (dmenu.hidden) openMenu(); else closeMenu(); });
    $$("[data-dclose]", dmenu).forEach(function (el) { el.addEventListener("click", function () { closeMenu(); }); });
    dmenu.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); closeMenu(); }
      if (e.key === "Tab") trap(e, $(".dmenu__panel"));
    });
  })();
  function openMenu() {
    dmenu.hidden = false; $("#dock-now").setAttribute("aria-expanded", "true");
    requestAnimationFrame(function () { dmenu.classList.add("is-open"); var cur = $('#dmenu-list [aria-current="true"]') || $("#dmenu-list button"); if (cur) cur.focus(); });
  }
  function closeMenu(noFocus) {
    if (dmenu.hidden) return;
    dmenu.classList.remove("is-open"); $("#dock-now").setAttribute("aria-expanded", "false");
    setTimeout(function () { if (!dmenu.classList.contains("is-open")) dmenu.hidden = true; }, REDUCED ? 0 : 260);
    if (!noFocus) $("#dock-now").focus({ preventScroll: true });
  }

  var rz = 0;
  window.addEventListener("resize", function () {
    cancelAnimationFrame(rz);
    rz = requestAnimationFrame(function () {
      var m = wantMode();
      if (m !== MODE) setMode(m, true); else measure();
      sizeCanvas(); kick();
      requestAnimationFrame(function () { lensMeasure(); if (LENS.mode !== "pointer" && LENS.fig >= 0) lensSnap(LENS.fig, true); });
    });
  });
  if ("ResizeObserver" in window) {
    var roT = 0;
    new ResizeObserver(function () { if (MODE3D) return; clearTimeout(roT); roT = setTimeout(function () { measure(); kick(); }, 120); }).observe($("#world"));
  }

  /* -------------------------------------------------------------- boot */
  function renderAll() {
    document.title = T(SN.person.name) + " · " + T(SN.person.role);
    $$("[data-i18n]").forEach(function (el) { var v = tr(el.getAttribute("data-i18n")); if (typeof v === "string") el.textContent = v; });
    $$("[data-sn]").forEach(function (el) { el.textContent = T(SN.person[el.getAttribute("data-sn")]); });
    if (beatPlayer) beatPlayer.stop();
    var t = mv ? mv.currentTime : 0, open = curWork;
    if (mv) mv.pause();
    buildWorld(); buildHUD();
    if (mv && t) { try { mv.currentTime = t; } catch (e) { /* ignore */ } }
    OBJS.forEach(function (o) { o.on = null; o.live = null; });
    if (open >= 0) renderWork(open);
    TONE.dark = null;
    kick();
  }
  function setLang(next, persist) {
    var anchor = !MODE3D && ROOMTOP.length ? roomNow() : -1;
    var offset = anchor >= 0 ? window.scrollY - roomScrollY(anchor) : 0;
    lang = next;
    html.lang = lang === "zh" ? "zh-Hans" : "en";
    $$(".lang button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang)); });
    if (persist) {
      SN.saveLang(lang);
      replaceURL(curWork >= 0 ? "#work/" + SN.projects[curWork].id : location.hash);
    }
    renderAll();
    if (anchor >= 0) window.scrollTo(0, roomScrollY(anchor) + offset);
  }
  $$(".lang button").forEach(function (b) { b.addEventListener("click", function () { setLang(b.getAttribute("data-lang"), true); }); });
  SN.onExternalLang(function (l) { if (l !== lang) setLang(l, false); });

  function replaceURL(hash) {
    var url = new URL(location.href);
    url.hash = hash;
    url.searchParams.set("lang", lang);
    try { history.replaceState(null, "", url.href); } catch (_) { /* Local files may block History. */ }
  }
  function visitLink() {
    var match = /^#(?:room-([0-8])|work\/([a-z0-9-]+))$/.exec(location.hash);
    if (!match) return;
    if (match[1]) {
      closeWork(true);
      goRoom(+match[1], true);
      return;
    }
    var i = SN.projects.findIndex(function (p) { return p.id === match[2]; });
    if (i < 0) return;
    var room = PROJ_ROOM[match[2]];
    goRoom(room, true);
    openWork(i, $("#room-" + room + " [data-inspect]") || $("#mark"));
  }
  $("#mark").addEventListener("click", function () {
    this.href = "index.html?lang=" + lang;
  });
  window.addEventListener("hashchange", visitLink);

  MODE = wantMode(); MODE3D = MODE === "3d";
  html.classList.toggle("is-3d", MODE3D); html.classList.toggle("is-pocket", MODE === "pocket"); html.classList.toggle("is-flat", MODE === "flat");
  setLang(lang, false);
  measure(); sizeCanvas();
  cam.z = MODE3D ? clamp(window.scrollY * K, 0, LAST) : pocketZ(window.scrollY);
  GL.anchor = Math.round(cam.z / S);
  visitLink();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); OBJS.forEach(function (o) { o.st = {}; }); lensMeasure(); if (LENS.mode !== "pointer") lensSnap(LENS.fig >= 0 ? LENS.fig : 0, true); kick(); });
  kick();
})();
