/* The résumé page. All facts come from data/profile.js, sample data from data/samples.js, and interface labels
 * from the JSON block in resume.html. Nothing here states a number of its own.
 *
 *   render()      fills every section for the current language, including the A4 sheet used for print
 *   route()       #work/<id> opens that project's case file, anything else closes it
 *   WIDGETS       one small proof per project, keyed by the project's `bench` in profile.js
 *   watch()       the films and stills a project carries in `media`, in one player
 *   picture()     a project's picture: its real `cover`, or for the engineering wing the drawing in covers.js
 */
(function () {
  "use strict";
  const SITE = "https://sunning.dev/";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = v => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const icon = n => '<svg class="i" aria-hidden="true"><use href="#i-' + n + '"/></svg>';
  const pad = n => String(n).padStart(2, "0");
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const UI = JSON.parse($("#ui").textContent);
  const P = SN.person, mail = SN.contact.email.join("@"), wechat = SN.contact.wechat.join("");
  const engine = SN.project("motion-engine"), film = engine.media, reel = film.reel;

  let lang = SN.getLang();
  const t = v => SN.t(v, lang);
  const h = v => esc(t(v));
  const ui = (k, vars) => Object.entries(vars || {}).reduce((s, [a, b]) => s.replaceAll("{" + a + "}", b), t(UI[k]));
  const uh = (k, vars) => esc(ui(k, vars));
  const gallery = id => "./?lang=" + lang + (id ? "#room-" + roomOf(id) : "");
  // The gallery keeps one room for the atelier, so every work behind it sits one door further on.
  const roomOf = id => { const n = SN.projects.findIndex(p => p.id === id) + 1; return n < SN.easel ? n : n + 1; };
  const factByFig = fig => { for (const p of SN.projects) for (const f of p.facts || []) if (f.fig === fig) return { p, f }; return null; };

  /* ------------------------------------------------------------ project groups and retros */

  // The same four wings as the gallery.
  const wing = id => SN.wings.find(w => w.id === id), inWing = id => SN.projects.filter(p => p.wing === id);
  const picture = (p, cls) => p.cover && p.wing !== "bench" ? '<img class="' + (cls || "") + '" src="' + SN.resolve(p.cover) + '" alt="" loading="lazy" decoding="async">' : '<canvas class="' + (cls || "") + '" data-cover="' + p.id + '" aria-hidden="true"></canvas>';

  // A project's own `retro` always wins. Without one, the retro quotes sentences that already stand in profile.js:
  // [field, sentence number]. Negative numbers count from the end; no number takes the whole field.
  const RETRO = {
    "motion-engine": { shipped: ["intro", -1], observed: ["facts.2.means"], lesson: ["@rhythm"] },
    "voice-edu-platform": { shipped: ["facts.5.means"], observed: ["facts.4.means"], lesson: ["summary", -1] },
    "voice-lab": { shipped: ["intro", -1], observed: ["intro", 0], lesson: ["summary", -1] },
    "resilient-ops": { shipped: ["facts.0.means"], observed: ["evidence.how", -1], lesson: ["intro", 0] },
    "dual-rag": { shipped: ["intro"], observed: ["facts.0.means"], lesson: ["summary", -1] }
  };
  // No lookbehind here: older Safari refuses to parse it, and with it the whole file.
  const sentences = s => (s.match(lang === "zh" ? /[^。！？]+[。！？]?/g : /.+?[.!?](?=\s|$)/g) || [s]).map(x => x.trim());
  function quote(p, ref) {
    if (!ref) return "";
    const v = ref[0][0] === "@" ? SN.principles.find(x => x.id === ref[0].slice(1))?.body : ref[0].split(".").reduce((o, k) => o?.[k], p);
    const s = t(v); if (ref[1] == null) return s;
    const all = sentences(s); return all[ref[1] < 0 ? all.length + ref[1] : ref[1]] || "";
  }
  // Evidence notes are written for the gallery. Sentences about a room there don't apply on this page.
  const proofNote = p => { const all = sentences(t(p.evidence.how)), here = all.filter(x => !/this room|bench|展厅|工作台/.test(x)); return (here.length ? here : all).join(lang === "zh" ? "" : " "); };
  function retro(p) {
    return ["shipped", "observed", "lesson"].map(k => [k, p.retro ? t(p.retro[k]) : quote(p, RETRO[p.id]?.[k])]).filter(x => x[1]);
  }

  /* ------------------------------------------------------------ copy, toast */

  let toastTimer = 0;
  function toast(html, keep) {
    const e = $("#toast"); clearTimeout(toastTimer);
    // An open dialog covers the page, so the toast has to live inside it to be seen and announced.
    ($$("dialog[open]").pop() || document.body).append(e);
    e.innerHTML = html; e.hidden = false; if (!keep) toastTimer = setTimeout(() => { e.hidden = true; }, 2600);
  }
  async function copy(text, done) {
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
      const a = document.createElement("textarea"), back = document.activeElement; a.value = text; a.className = "vh"; ($$("dialog[open]").pop() || document.body).append(a); a.select();
      try { ok = document.execCommand("copy"); } catch (e2) { /* fall through to the manual box */ }
      a.remove(); back?.focus?.({ preventScroll: true });
    }
    if (ok) return toast(icon("check") + "<span>" + uh(done) + "</span>");
    toast('<label><span>' + uh("copyFail") + '</span><textarea rows="4" readonly>' + esc(text) + '</textarea></label><button type="button" data-act="untoast" aria-label="' + uh("close") + '">' + icon("close") + "</button>", true);
    const a = $("#toast textarea"); a.focus(); a.select();
  }
  const bio = () => t(P.name) + (lang === "en" ? " (" : "（") + t(P.nameAlt) + (lang === "en" ? ")" : "）") + " · AI Builder\n" + t(P.role) + "\n" + t(P.headline) + (lang === "en" ? " " : "") + t(P.method) + "\n" + SITE + "resume.html?lang=" + lang;
  const ACT = {
    find: () => openFind(),
    bio: () => copy(bio(), "bioCopied"),
    print: () => window.print(),
    mail: () => copy(mail, "mailCopied"),
    wechat: () => copy(wechat, "wechatCopied"),
    brief: b => copy(t(SN.offers.find(o => o.id === b.dataset.offer).message), "briefCopied"),
    untoast: () => { $("#toast").hidden = true; }
  };

  /* ------------------------------------------------------------ small drawings */

  // Marks under a figure are literal: one mark per test, million rays, thousand plays or megabyte.
  function marks(n, cols, dx, dy, w, hh, cls) {
    let d = ""; for (let i = 0; i < n; i++) d += "M" + (i % cols * dx + .5).toFixed(1) + " " + (Math.floor(i / cols) * dy + .5).toFixed(1) + "h" + w + "v" + hh + "h-" + w + "z";
    return '<svg class="mk ' + (cls || "") + '" viewBox="0 0 ' + (cols * dx) + ' 52" aria-hidden="true"><path d="' + d + '"/></svg>';
  }
  const FORMATS = '<svg class="mk mk--o" viewBox="0 0 196 52" aria-hidden="true"><path d="M1 1h89v50H1zM100 1h50v50h-50zM160 1h28v50h-28z"/></svg>';
  // Chinese labels open with a measure word that belongs right after the number. On its own line it reads as a typo.
  const label = v => h(v).replace(/^[项段个次版]/, "");
  const num = v => parseInt(String(v).replace(/^\D*(\d+).*/, "$1"), 10);
  function metrics() {
    const a = factByFig("a"), b = factByFig("b"), e = factByFig("e"), f = factByFig("f");
    return [
      a && { p: a.p, v: a.f.value, l: a.f.label, m: marks(num(a.f.value), 24, 7.6, 7.6, 5, 5) },
      b && { p: b.p, v: b.f.value, l: b.f.label, m: marks(num(b.f.value), 22, 8.6, 13, 5.6, 10) },
      { p: engine, v: reel.height + "p" + reel.fps, l: engine.features[engine.features.length - 1], m: FORMATS },
      e && { p: e.p, v: e.f.value, l: e.f.label, m: marks(num(e.f.value), 15, 12.4, 27, 7, 50) },
      f && { p: f.p, v: f.f.value, l: f.f.label, m: marks(num(f.f.value), 13, 13.6, 13.6, 10, 10, "mk--o") }
    ].filter(Boolean);
  }
  const FLOW = [
    // a queue with one long step
    '<svg viewBox="0 0 120 72" aria-hidden="true"><path class="a" d="M2 8h26M2 22h38M2 50h20M2 64h32"/><path class="b" d="M2 36h112"/></svg>',
    // one brief, several agents
    '<svg viewBox="0 0 120 72" aria-hidden="true"><path class="a" d="M14 36h20c26 0 14-28 44-28h20M34 36c26 0 18-9.3 44-9.300h20M34 36c26 0 18 9.3 44 9.300h20M34 36c26 0 14 28 44 28h20"/><path class="b" d="M4 36h14"/><path class="d" d="M97 4h8v8h-8zM97 22.700h8v8h-8zM97 41.300h8v8h-8zM97 60h8v8h-8z"/></svg>',
    // a row of checks, then the way out
    '<svg viewBox="0 0 120 72" aria-hidden="true"><path class="a" d="M4 14v44M14 14v44M24 14v44M34 14v44M44 14v44M54 14v44"/><path class="b" d="M4 36h108M100 25l12 11-12 11"/></svg>'
  ];

  /* ------------------------------------------------------------ render */

  function render() {
    const zh = lang === "zh", alt = zh ? "en" : "zh";
    document.documentElement.lang = zh ? "zh-Hans" : "en";
    document.title = ui("title", { name: t(P.name) });
    $$("[data-ui]").forEach(e => { e.textContent = ui(e.dataset.ui); });
    $$("[data-home]").forEach(e => { e.href = gallery(); });
    $$("[data-lang]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
    $("#nav").setAttribute("aria-label", ui("nav"));
    // On narrow screens the tools shrink to icons, so their names have to be on the buttons as well.
    $$(".tool").forEach(b => { const s = $("span", b).textContent; b.setAttribute("aria-label", s); b.title = s; });

    $("#status").textContent = t(P.status);
    $("#name-main").textContent = t(P.name); $("#name-alt").textContent = t(P.nameAlt); $("#name-alt").lang = zh ? "en" : "zh-Hans";
    $("#headline").textContent = t(P.headline); $("#role").textContent = t(P.role);
    $("#headline-alt").textContent = SN.t(P.headline, alt); $("#headline-alt").lang = zh ? "en" : "zh-Hans";
    $("#rec b").textContent = "REC · " + reel.width + "x" + reel.height + " · " + reel.fps + " FPS";
    reelLabels();

    $("#metrics").innerHTML = metrics().map(m => '<li><a href="#work/' + m.p.id + '"><b>' + esc(m.v) + "</b>" + m.m + "<span>" + label(m.l) + "</span></a></li>").join("");
    const clauses = t(P.method).split(/[,，]\s*/);
    $("#flow").innerHTML = clauses.map((c, i) => "<li>" + (FLOW[i] || "") + "<p>" + esc(c.replace(/^(I|and) /, "").replace(/^./, x => x.toUpperCase()).replace(/[.。]$/, "")) + "</p></li>").join("");
    $("#offers").innerHTML = SN.offers.map(o => "<li><div><h4>" + h(o.title) + "</h4><p>" + h(o.tag) + '</p></div><button type="button" class="mini" data-act="brief" data-offer="' + o.id + '" aria-label="' + uh("copyBrief") + ": " + h(o.title) + '">' + icon("copy") + "<span>" + uh("copyBrief") + "</span></button></li>").join("");

    $("#work-n").textContent = pad(SN.projects.length);
    pills(); cards();

    $("#method").innerHTML = SN.principles.map(x => "<li><h3>" + h(x.title) + "</h3><p>" + h(x.body) + "</p></li>").join("");
    $("#bg").innerHTML = background().map(([k, v]) => "<div><dt>" + uh(k) + "</dt><dd>" + v + "</dd></div>").join("");

    $("#foot-s").textContent = t(P.status);
    $("#mail").innerHTML = esc(SN.contact.email[0]) + "<wbr>@" + esc(SN.contact.email[1]);
    $("#mailto").href = "mailto:" + mail;
    $("#foot-r").innerHTML =
      '<button type="button" class="link" data-act="wechat" aria-label="' + uh("wechatCopy") + '">' + icon("copy") + "<span>" + uh("wechat") + " <b>" + esc(wechat) + "</b></span></button>" +
      SN.links.map(l => '<a class="link" href="' + esc(l.href) + '" target="_blank" rel="noopener me"><span>' + esc(l.label) + "</span>" + icon("out") + "</a>").join("") +
      '<a class="link" href="' + gallery() + '"><i class="sq" aria-hidden="true"></i><span>' + uh("gallery") + "</span></a>" +
      '<span class="foot__u">' + uh("updated", { d: SN.updated }) + '</span><a class="link" href="#top"><span>' + uh("toTop") + "</span>" + icon("up") + "</a>";
    sheet();
  }
  function background() {
    return [["education", h(P.study)], ["timing", h(P.ear)], ["mode", h(SN.mode)], ["also", h(SN.seeking).replace(/^Also open to (.)/, (m, a) => a.toUpperCase()).replace(/^同时欢迎\s*/, "")]];
  }

  /* One A4 page. Client and 3D work gets a full entry, the other two wings a short one.
     Links are absolute, because a PDF travels without the site. */
  const LEAD = ["client", "twin"];
  function sheet() {
    const link = (href, s) => '<a href="' + esc(href) + '">' + esc(s || href.replace(/^https:\/\/(www\.)?/, "")) + "</a>";
    $("#sheet").innerHTML =
      '<header><div><p class="sh__n"><b>' + h(P.name) + "</b><span>" + h(P.nameAlt) + '</span><em lang="en">AI Builder.</em></p><p class="sh__r">' + h(P.role) + "</p></div><address>" +
      link("mailto:" + mail, mail) + "<span>" + uh("wechat") + " " + esc(wechat) + "</span>" + link(SITE + "resume.html?lang=" + lang, "sunning.dev") + SN.links.map(l => link(l.href)).join("") + "</address></header>" +
      '<p class="sh__l">' + h(P.headline) + (lang === "en" ? " " : "") + h(P.method) + "</p>" +
      '<ul class="sh__m">' + metrics().map(m => "<li><b>" + esc(m.v) + "</b><span>" + label(m.l) + "</span></li>").join("") + "</ul>" +
      "<h2>" + uh("sWork") + "</h2><ol>" + SN.projects.filter(p => LEAD.includes(p.wing)).map(p =>
        "<li><div><h3>" + link(SITE + "?lang=" + lang + "#work/" + p.id, t(p.title)) + "</h3><p>" + ([p.client, p.status].filter(Boolean).map(h).join(" · ") || h(p.short)) + "</p></div><div><p>" + h(p.intro || p.summary) + (p.retro ? (lang === "en" ? " " : "") + h(p.retro.lesson) : "") + "</p><p class=\"sh__f\">" +
        [(p.facts || []).slice(0, 4).map(f => "<b>" + esc(f.value) + "</b> " + h(f.label)).join(lang === "en" ? ", " : "，"), esc((p.stack || []).join(" · "))].filter(Boolean).join('<i></i>') + "</p></div></li>").join("") + "</ol>" +
      '<div class="sh__w">' + SN.wings.filter(w => !LEAD.includes(w.id)).map(w => "<section><h2>" + h(w.name) + "</h2><ul>" + inWing(w.id).map(p =>
        "<li><h3>" + link(SITE + "?lang=" + lang + "#work/" + p.id, t(p.title)) + "</h3><p>" + h(p.short) + (lang === "en" ? ". " : "。") + (p.facts || []).slice(0, 1).map(f => "<b>" + esc(f.value) + "</b> " + h(f.label)).join("") + "</p></li>").join("") + "</ul></section>").join("") + "</div>" +
      '<div class="sh__b"><section><h2>' + uh("sMethod") + "</h2>" + SN.principles.map(x => "<p><b>" + h(x.title) + "</b> " + h(x.body) + "</p>").join("") + "</section>" +
      "<section><h2>" + uh("offersTitle") + "</h2>" + SN.offers.map(o => "<p><b>" + h(o.title) + "</b> " + h(o.tag) + "</p>").join("") + "<p>" + h(SN.mode) + "</p></section>" +
      "<section><h2>" + uh("sBackground") + "</h2><p><b>" + h(P.study) + "</b> " + h(P.ear) + "</p><p>" + h(SN.seeking) + "</p></section></div>";
  }

  /* ------------------------------------------------------------ grid and filters */

  let group = "all";
  function pills() {
    $("#pills").setAttribute("aria-label", ui("filterBy"));
    $("#pills").innerHTML = ["all"].concat(SN.wings.map(w => w.id)).map(g =>
      '<button type="button" data-group="' + g + '" aria-pressed="' + (g === group) + '">' + (g === "all" ? uh(g) : h(wing(g).short)) + " <span>" + (g === "all" ? SN.projects.length : inWing(g).length) + "</span></button>").join("");
  }
  function cards() {
    // A wing opens with its larger cards: one alone takes the full row, otherwise two lead and the rest sit in threes.
    const size = (i, n) => n === 1 ? "xl" : n % 3 === 0 || (n % 3 === 2 && i > 1) || (n % 3 === 1 && i > 3) ? "" : "lg";
    $("#grid").innerHTML = SN.wings.map(w => {
      const list = inWing(w.id);
      return '<section class="wg" data-wing="' + w.id + '" aria-labelledby="wg-' + w.id + '"' + (group === "all" || group === w.id ? "" : " hidden") + '><header><h3 id="wg-' + w.id + '">' + h(w.name) + "</h3><p>" + h(w.line) + '</p></header><ul class="grid">' + list.map((p, k) => {
        const f = p.facts && p.facts[0], z = size(k, list.length);
        return '<li class="card' + (z ? " card--" + z : "") + '" data-id="' + p.id + '"><a href="#work/' + p.id + '"><div class="card__c' + (p.wing === "bench" ? "" : " card__c--film") + '">' + picture(p) + "</div><div>" +
          '<div class="card__t"><span class="card__n" aria-hidden="true">' + pad(SN.projects.indexOf(p) + 1) + "</span><h4>" + h(p.title) + "</h4></div>" +
          '<p class="card__s">' + h(z === "xl" ? p.intro || p.short : p.short) + '</p><p class="card__m">' + (z === "xl" ? p.facts.slice(0, 3).map(x => "<span><b>" + esc(x.value) + "</b> " + h(x.label) + "</span>").join("") : f ? "<b>" + esc(f.value) + "</b> " + h(f.label) : esc((p.stack || []).join(" · "))) + "</p></div></a></li>";
      }).join("") + "</ul></section>";
    }).join("");
    covers($("#grid"));
  }
  function filter(g) {
    if (g === group) return;
    const items = $$(".card"), shown = e => !e.closest(".wg").hidden, from = new Map(items.filter(shown).map(e => [e, e.getBoundingClientRect()]));
    group = g; $$(".wg").forEach(s => { s.hidden = g !== "all" && s.dataset.wing !== g; });
    $$("#pills button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.group === g)));
    const seen = items.filter(shown); $("#grid-s").textContent = ui("shown", { n: seen.length });
    if (still.matches) return;
    seen.forEach(e => {
      const a = from.get(e), b = e.getBoundingClientRect();
      e.animate(a ? [{ transform: "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px)" }, { transform: "none" }] : [{ opacity: 0, transform: "scale(.97)" }, { opacity: 1, transform: "none" }], { duration: a ? 420 : 260, easing: "cubic-bezier(.2,.8,.2,1)" });
    });
  }

  // Covers redraw at the size and density they are shown at, and lean into their idea while hovered.
  const fonts = Promise.all(["700 40px \"Instrument Sans\"", "600 40px \"Sun CJK\""].map(f => document.fonts.load(f).catch(() => 0)));
  const sized = new ResizeObserver(list => list.forEach(e => { if (e.contentRect.width) draw(e.target); else if (!e.target.isConnected) sized.unobserve(e.target); }));
  function draw(c) { renderCover(c, c.dataset.cover, c._h || 0); }
  function covers(root) { fonts.then(() => $$("canvas[data-cover]", root).forEach(c => sized.observe(c))); }
  function lean(c, to) {
    if (!c || still.matches) return; const from = c._h || 0, t0 = performance.now(); cancelAnimationFrame(c._r);
    (function step(now) { const k = clamp((now - t0) / 420, 0, 1); c._h = from + (to - from) * (1 - Math.pow(1 - k, 3)); draw(c); if (k < 1) c._r = requestAnimationFrame(step); })(t0);
  }

  /* ------------------------------------------------------------ reel */

  const V = $("#reel-v"), R = { user: false, seen: false, last: -1 };
  if (V.getAttribute("src") !== film.video) V.src = film.video;
  if (V.getAttribute("poster") !== film.poster) V.poster = film.poster;
  $("#strip").style.backgroundImage = 'url("' + film.strip + '")';
  $("#strip-r").max = reel.frames - 1; $("#reel-n").textContent = reel.frames;
  const chapter = f => reel.chapters.filter(c => c.f <= f).pop() || reel.chapters[0];
  function reelLabels() {
    const on = !V.paused, m = V.muted, p = $("#reel-play"), s = $("#reel-mute");
    $("use", p).setAttribute("href", on ? "#i-pause" : "#i-play"); p.setAttribute("aria-label", ui(on ? "pause" : "play")); p.title = ui(on ? "pause" : "play");
    $("use", s).setAttribute("href", m ? "#i-mute" : "#i-sound"); s.setAttribute("aria-label", ui(m ? "unmute" : "mute")); s.title = ui(m ? "unmute" : "mute");
    $("#strip-r").setAttribute("aria-label", ui("seek")); $("#reel").classList.toggle("is-on", on); R.last = -1; tick();
  }
  function tick() {
    const f = clamp(Math.round(V.currentTime * reel.fps), 0, reel.frames - 1); if (f === R.last) return; R.last = f;
    $("#reel-f").textContent = String(f).padStart(4, "0"); $("#strip-p").style.transform = "translateX(" + (f / (reel.frames - 1) * 100).toFixed(2) + "%)";
    const r = $("#strip-r"); if (document.activeElement !== r || V.paused) { r.value = f; r.setAttribute("aria-valuetext", ui("frameOf", { n: f, m: reel.frames, c: t(chapter(f).title) })); }
  }
  function follow() { if (V.requestVideoFrameCallback) V.requestVideoFrameCallback(() => { tick(); if (!V.paused) follow(); }); else requestAnimationFrame(() => { tick(); if (!V.paused) follow(); }); }
  function autoplay() { const busy = !!$("dialog[open]"); if (R.seen && !R.user && !still.matches && !busy) V.play().catch(() => {}); else if (!R.seen || busy) V.pause(); }
  V.addEventListener("play", () => { reelLabels(); follow(); }); V.addEventListener("pause", reelLabels); V.addEventListener("seeked", tick);
  $("#reel-play").addEventListener("click", () => { if (V.paused) { R.user = false; V.play().catch(() => {}); } else { R.user = true; V.pause(); } });
  $("#reel-mute").addEventListener("click", () => { V.muted = !V.muted; if (!V.muted && V.paused) { R.user = false; V.play().catch(() => {}); } reelLabels(); });
  $("#strip-r").addEventListener("input", e => { V.currentTime = (+e.target.value + .5) / reel.fps; $("#strip-p").style.transform = "translateX(" + (e.target.value / (reel.frames - 1) * 100) + "%)"; });
  new IntersectionObserver(l => { R.seen = l[l.length - 1].isIntersecting; autoplay(); }, { threshold: .3 }).observe(V);

  /* ------------------------------------------------------------ case file */

  const D = $("#case"); let open = null, leave = null;
  function showCase(id) {
    const p = SN.project(id), i = SN.projects.indexOf(p), n = SN.projects.length;
    if (leave) leave(); leave = null; open = id;
    const row = (k, v) => v ? "<div><dt>" + uh(k) + "</dt><dd>" + v + "</dd></div>" : "";
    const step = (d, k, ic) => { const q = SN.projects[(i + d + n) % n]; return '<a class="round" href="#work/' + q.id + '" data-step aria-label="' + uh(k) + '" title="' + uh(k) + '">' + icon(ic) + "</a>"; };
    const W = WIDGETS[p.bench], back = retro(p), reels = footage(p);
    D.innerHTML =
      '<div class="case__bar"><span class="case__no">' + pad(i + 1) + " / " + pad(n) + "</span>" + step(-1, "prev", "back") + step(1, "next", "next") +
      '<a class="btn btn--ink case__go" href="' + gallery(id) + '"><i class="sq" aria-hidden="true"></i><span>' + uh("openGallery") + '</span></a><button type="button" class="round" data-close aria-label="' + uh("close") + '" title="' + uh("close") + '">' + icon("close") + "</button></div>" +
      '<div class="case__in"><div class="case__h">' + picture(p, "case__p0") + "<div>" +
      '<h2 id="case-t" tabindex="-1" autofocus>' + h(p.title) + '</h2>' + (p.client || p.status ? '<p class="case__s">' + [p.client, p.status].filter(Boolean).map(h).join(" · ") + "</p>" : "") + '<p class="case__p">' + h(p.summary) + "</p>" + (p.provenance ? '<p class="case__v"><i class="sq" aria-hidden="true"></i>' + h(p.provenance.live) + "</p>" : "") +
      (p.links ? '<p class="case__l">' + p.links.map(l => '<a class="btn" href="' + esc(l.href) + '" target="_blank" rel="noopener"><span>' + h(l.label) + "</span>" + icon("out") + "</a>").join("") + "</p>" : "") + "</div></div>" +
      (reels.length ? '<section class="watch" aria-labelledby="watch-t"><h3 id="watch-t">' + uh("onScreen") + '</h3><div class="watch__b"></div></section>' : "") +
      (W ? '<section class="try" aria-labelledby="try-t"><h3 id="try-t">' + uh("tryIt") + '</h3><div class="try__b"></div></section>' : "") +
      '<div class="case__2">' + (p.facts ? "<section><h3>" + uh("numbers") + '</h3><ul class="case__f">' + p.facts.map(f => "<li><b>" + esc(f.value) + "</b><span>" + h(f.label) + "</span></li>").join("") + "</ul></section>" : "") +
      "<section><h3>" + uh("arch") + '</h3><dl class="case__a">' +
      row("stack", (p.stack || []).map(s => "<span>" + esc(s) + "</span>").join("")) + row("surfaces", (p.surfaces || []).map(s => "<span>" + h(s) + "</span>").join("")) +
      row("indexes", (p.indexes || []).map(x => "<p>" + h(x.name) + (lang === "zh" ? "：" : ": ") + h(x.holds) + "</p>").join("")) + row("features", (p.features || []).map(s => "<span>" + h(s) + "</span>").join("")) +
      row("evidence", p.evidence ? "<p>" + esc(proofNote(p)) + "</p>" : "") + "</dl></section></div>" +
      (back.length ? '<section><h3>' + uh("retro") + '</h3><dl class="retro">' + back.map(([k, v]) => "<div><dt>" + uh(k) + "</dt><dd>" + esc(v) + "</dd></div>").join("") + "</dl></section>" : "") + "</div>";
    if (!D.open) { D.showModal(); lock(); } else $("#case-t").focus({ preventScroll: true });
    D.scrollTop = 0; covers(D); if (reels.length) watch($(".watch__b", D), reels, tagOf(p)); if (W) leave = W($(".try__b", D), p) || null;
  }
  /* What a project can show on screen, as one flat list. A scene with a time jumps into its film. */
  function footage(p) {
    const M = p.media || {}, S = M.surfaces, out = [];
    if (S) [["tour", "mTour"], ["site", "mSite"], ["app", "mApp"], ["desk", "mDesk"], ["map", "mMap"]].forEach(([k, name]) => S[k] && out.push({ ...S[k], label: UI[name] }));
    if (M.screen) { const clip = filmOf(M.screen); M.screen.scenes.forEach(s => out.push(clip && s.t != null ? { clip, poster: M.screen.poster, still: s.still, t: s.t, label: s.label } : { still: s.still, label: s.label })); if (clip && !out.some(x => x.clip)) out.unshift({ clip, still: out[0].still, label: M.screen.clipTag || M.screen.tag }); }
    if (M.flights) M.flights.forEach(f => out.push({ clip: f.clip, poster: f.poster, label: f.label }));
    (M.light || []).concat(M.stills || []).forEach(s => out.push({ still: s.src, label: s.label }));
    if (M.passes) M.passes.scenes.forEach(s => out.push({ still: s.still, label: s.label }));
    return out;
  }
  const filmOf = m => m.clip || (m.slot || []).find(f => (SN.slots || []).includes(f));
  const tagOf = p => { const m = p.media?.screen; return m ? (!m.clip && filmOf(m) && m.clipTag) || m.tag : null; };
  function watch(root, list, tag) {
    root.innerHTML = '<figure><div class="watch__m"></div><figcaption><b></b>' + (tag ? "<span>" + h(tag) + "</span>" : "") + '</figcaption></figure><div class="watch__s">' + list.map((x, i) => '<button type="button" data-i="' + i + '"><img src="' + SN.resolve(x.still || x.poster) + '" alt="" loading="lazy" decoding="async"><span>' + h(x.label) + "</span></button>").join("") + "</div>";
    const box = $(".watch__m", root), cap = $("figcaption b", root);
    function put(i, go) {
      const x = list[i], v = $("video", box); cap.textContent = t(x.label); $$("[data-i]", root).forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
      if (!x.clip) { box.innerHTML = '<img src="' + SN.resolve(x.still) + '" alt="' + h(x.label) + '">'; return; }
      if (!v || v.dataset.c !== x.clip) box.innerHTML = '<video controls playsinline preload="none" data-c="' + esc(x.clip) + '" src="' + SN.resolve(x.clip) + '" poster="' + SN.resolve(x.poster || x.still) + '"></video>';
      const n = $("video", box); if (go) { if (x.t != null) n.currentTime = x.t; n.play().catch(() => {}); }
    }
    root.addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b) put(+b.dataset.i, true); }); put(0);
  }
  function closeCase() { if (D.open) D.close(); }
  function lock() { const on = !!$("dialog[open]"), root = document.documentElement; if (on && !root.classList.contains("has-dlg")) root.style.setProperty("--sb", window.innerWidth - root.clientWidth + "px"); root.classList.toggle("has-dlg", on); autoplay(); }
  D.addEventListener("close", () => {
    if (leave) leave(); leave = null; open = null; $("#toast").hidden = true; document.body.append($("#toast")); D.innerHTML = ""; lock();
    if (location.hash.startsWith("#work/")) history.replaceState(null, "", location.pathname + location.search);
  });
  D.addEventListener("click", e => {
    if (e.target === D || e.target.closest("[data-close]")) return closeCase();
    const s = e.target.closest("[data-step]"); if (s) { e.preventDefault(); location.replace(s.getAttribute("href")); }
  });
  D.addEventListener("keydown", e => { if (e.target.closest("input,textarea") || e.altKey || e.ctrlKey || e.metaKey) return; const i = { ArrowLeft: 0, ArrowRight: 1 }[e.key]; if (i != null) $$("[data-step]", D)[i]?.click(); });
  function route() {
    const id = location.hash.startsWith("#work/") ? decodeURIComponent(location.hash.slice(6)) : "";
    if (id && SN.project(id)) { if (id !== open) showCase(id); } else closeCase();
  }

  /* ------------------------------------------------------------ quick search */

  const F = $("#find"), Q = $("#find-q"); let hits = [], at = 0;
  function index() {
    const both = v => v ? (v.en || v) + " " + (v.zh || "") : "", go = href => () => { F.close(); if (location.hash === href) route(); else location.hash = href; };
    const act = (k, run, ic, words, sub) => ({ g: "groupActions", label: ui(k), run: () => { F.close(); run(); }, ic, words: both(UI[k]) + " " + words, sub });
    return SN.projects.map(p => ({ g: "groupProjects", id: p.id, label: t(p.title), sub: t(p.short), run: go("#work/" + p.id), words: [both(p.title), both(p.short), both(p.room?.name), (p.stack || []).join(" "), (p.facts || []).map(f => f.value + " " + both(f.label)).join(" "), (p.features || []).concat(p.surfaces || []).map(both).join(" "), both(wing(p.wing).name) + " " + both(wing(p.wing).short), both(p.summary)].join(" ") }))
      .concat([["navProof", "#proof"], ["navWork", "#work"], ["navAbout", "#about"], ["navContact", "#contact"]].map(([k, href]) => ({ g: "groupPage", label: ui(k), ic: "down", words: both(UI[k]), run: go(href) })))
      .concat([
        act("mailHint", ACT.mail, "copy", "email mail contact " + mail, mail), act("wechatCopy", ACT.wechat, "copy", "wechat contact " + wechat, wechat), act("copyBio", ACT.bio, "copy", "about intro"),
        act("print", () => setTimeout(ACT.print, 60), "print", "a4 pdf resume cv"), act("switchLang", () => setLang(lang === "zh" ? "en" : "zh"), "next", "language english chinese 中文"),
        act("galleryLong", () => { location.href = gallery(); }, "next", "3d corridor rooms")
      ], SN.links.map(l => ({ g: "groupActions", label: l.label, sub: l.handle, ic: "out", words: l.label + " " + l.handle, run: () => { F.close(); window.open(l.href, "_blank", "noopener"); } })));
  }
  function search() {
    const q = Q.value.trim().toLowerCase(), parts = q.split(/\s+/).filter(Boolean);
    hits = index().map((x, i) => {
      const w = x.words.toLowerCase(), l = x.label.toLowerCase(); if (!parts.every(s => w.includes(s) || l.includes(s))) return null;
      return { x, s: (q && l.startsWith(q) ? 0 : parts.every(s => l.includes(s)) ? 1 : 2) * 100 + i };
    }).filter(Boolean).sort((a, b) => ["groupProjects", "groupPage", "groupActions"].indexOf(a.x.g) - ["groupProjects", "groupPage", "groupActions"].indexOf(b.x.g) || a.s - b.s).map(o => o.x);
    let g = ""; at = 0;
    $("#find-l").innerHTML = hits.map((x, i) => (x.g !== g ? '<li class="find__g" role="presentation">' + uh(g = x.g) + "</li>" : "") +
      '<li role="option" id="hit-' + i + '" data-hit="' + i + '" aria-selected="false">' + (x.id ? picture(SN.project(x.id)) : '<span class="find__i">' + icon(x.ic) + "</span>") + "<span><b>" + esc(x.label) + "</b>" + (x.sub ? "<small>" + esc(x.sub) + "</small>" : "") + "</span></li>").join("") ||
      '<li class="find__0" role="presentation">' + uh("searchNone", { q: Q.value.trim() }) + "</li>";
    covers($("#find-l")); pick(0);
  }
  function pick(i) {
    at = hits.length ? (i + hits.length) % hits.length : 0; $$("[data-hit]", F).forEach((e, k) => { e.setAttribute("aria-selected", String(k === at)); if (k === at) e.scrollIntoView({ block: "nearest" }); });
    if (hits.length) Q.setAttribute("aria-activedescendant", "hit-" + at); else Q.removeAttribute("aria-activedescendant");
    if (at === 0) $("#find-l").scrollTop = 0;
  }
  function openFind() {
    if (F.open) return Q.select(); Q.value = ""; Q.placeholder = ui("searchPh"); Q.setAttribute("aria-label", ui("searchPh")); $("#find-l").setAttribute("aria-label", ui("search"));
    F.setAttribute("aria-label", ui("search")); F.showModal(); lock(); search(); Q.focus();
  }
  Q.addEventListener("input", search);
  F.addEventListener("close", lock);
  F.addEventListener("keydown", e => {
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (d) { e.preventDefault(); pick(at + d); } else if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); hits[at]?.run(); }
  });
  F.addEventListener("pointermove", e => { const o = e.target.closest("[data-hit]"); if (o && +o.dataset.hit !== at) pick(+o.dataset.hit); });
  F.addEventListener("click", e => { if (e.target === F) return F.close(); const o = e.target.closest("[data-hit]"); if (o) hits[+o.dataset.hit].run(); });

  /* ------------------------------------------------------------ the proofs */

  const WIDGETS = {
    /* One title on one spring, laid out for three formats. */
    frames(root) {
      const LEN = 90; let f = LEN, raf = 0;
      root.innerHTML = '<div class="w-row"><label class="field"><span>' + uh("wTitle") + '</span><input type="text" maxlength="28" value="' + uh("wTitleText") + '" autocomplete="off" spellcheck="false"></label><button type="button" class="btn btn--ink" data-p></button></div>' +
        '<div class="w-fr">' + [["16:9", 16 / 9], ["1:1", 1], ["9:16", 9 / 16]].map(a => '<figure style="--r:' + a[1].toFixed(4) + '"><div class="w-fr__s"><p></p><i></i></div><figcaption>' + a[0] + "</figcaption></figure>").join("") + "</div>" +
        '<label class="slide"><span>' + uh("wFrame") + ' <b data-f></b></span><input type="range" min="0" max="' + LEN + '" value="' + LEN + '"></label><p class="note">' + uh("wFramesNote") + "</p>";
      const input = $("input[type=text]", root), range = $("input[type=range]", root), play = $("[data-p]", root), stages = $$(".w-fr__s", root);
      const spring = x => x <= 0 ? 0 : 1 - Math.exp(-7.5 * x) * Math.cos(11 * x);
      function words() {
        const w = input.value.match(/[\u3400-\u9fff]{1,2}[，。！？]?|[^\s\u3400-\u9fff]+/g) || [];
        stages.forEach(s => { $("p", s).innerHTML = w.map(x => "<span><b>" + esc(x) + "</b></span>").join(" "); }); fit(); paint();
      }
      // The largest size at which the same words still fit each frame. Oversized text can stretch a frame, so it
      // is taken out of the way before anything is measured.
      function fit() { stages.forEach(s => { $("p", s).style.fontSize = "8px"; }); stages.forEach(s => { const p = $("p", s), W = s.clientWidth * .82, H = s.clientHeight * .6; let a = 8, b = 200; while (b - a > .5) { const m = (a + b) / 2; p.style.fontSize = m + "px"; if (p.scrollWidth <= W + 1 && p.offsetHeight <= H) a = m; else b = m; } p.style.fontSize = a + "px"; }); }
      function paint() {
        range.value = f; $("[data-f]", root).textContent = String(Math.round(f)).padStart(2, "0") + " / " + LEN;
        stages.forEach(s => { $$("b", s).forEach((e, i) => { const v = spring((f - 4 - i * 6) / 60); e.style.transform = "translateY(" + ((1 - v) * 105).toFixed(2) + "%)"; }); $("i", s).style.transform = "scaleX(" + clamp(f / LEN, 0, 1) + ")"; });
      }
      function label() { play.innerHTML = icon(raf ? "pause" : "play") + "<span>" + uh(raf ? "wPause" : "wPlay") + "</span>"; }
      function stop() { cancelAnimationFrame(raf); raf = 0; label(); }
      function run() { const from = f >= LEN ? 0 : f, t0 = performance.now(); (function step(now) { f = clamp(from + (now - t0) * .06, 0, LEN); paint(); if (f < LEN) raf = requestAnimationFrame(step); else stop(); })(t0); label(); }
      play.addEventListener("click", () => raf ? stop() : run()); range.addEventListener("input", () => { stop(); f = +range.value; paint(); }); input.addEventListener("input", words);
      const ro = new ResizeObserver(() => { fit(); paint(); }); ro.observe(root); label(); document.fonts.ready.then(words); if (!still.matches) run();
      return () => { cancelAnimationFrame(raf); ro.disconnect(); };
    },

    /* The release gate: every smoke test is a cell, and one failure is enough to stop a release. */
    ledger(root, p) {
      const N = num(p.facts[0].value), bad = new Set();
      root.innerHTML = '<div class="w-gate"><div class="w-cells" aria-hidden="true">' + "<i></i>".repeat(N) + '</div><div class="w-gate__s"><p role="status"><b></b><span></span></p><div class="w-row"><button type="button" class="btn" data-b>' + uh("wBreak") + '</button><button type="button" class="btn" data-x>' + uh("wFix") + '</button></div></div></div><p class="note">' + uh("wLedgerNote") + "</p>";
      const cells = $$(".w-cells i", root);
      function paint() {
        cells.forEach((c, i) => c.classList.toggle("no", bad.has(i))); $(".w-gate", root).classList.toggle("is-shut", bad.size > 0);
        $("p b", root).textContent = ui(bad.size ? "wGateShut" : "wGateOpen"); $("p span", root).textContent = ui("wTests", { n: N - bad.size, m: N }); $("[data-x]", root).disabled = !bad.size;
      }
      $(".w-cells", root).addEventListener("click", e => { const i = cells.indexOf(e.target); if (i < 0) return; bad.has(i) ? bad.delete(i) : bad.add(i); paint(); });
      $("[data-b]", root).addEventListener("click", () => { if (bad.size < N) { let i; do i = Math.floor(Math.random() * N); while (bad.has(i)); bad.add(i); paint(); } });
      $("[data-x]", root).addEventListener("click", () => { bad.clear(); paint(); $("[data-b]", root).focus(); }); paint();
    },

    /* The sample line, flat and directed. One pause is on a slider. */
    prosody(root) {
      const S = SN.samples.prosody, W = S.words.map(w => ({ ...w })), k = W.reduce((m, w, i) => w.gap > W[m].gap ? i : m, 0); let raf = 0;
      const spoken = W.reduce((n, w) => n + w.d, 0), total = () => spoken + W.reduce((n, w) => n + w.gap, 0), MAX = spoken + W.reduce((n, w, i) => n + (i === k ? 600 : w.gap), 0), pc = v => (v / MAX * 100).toFixed(3) + "%";
      const lane = (flat) => '<div class="w-lane"><p><span>' + uh(flat ? "wFlat" : "wDirected") + "</span><b>" + (flat ? spoken.toLocaleString("en") + " ms" : "") + '</b></p><div lang="zh-Hans">' + W.map((w, i) => '<i class="' + (!flat && w.s ? "s" : "") + '" style="width:' + pc(w.d) + '">' + w.w + "</i>" + (!flat && w.gap ? '<em data-g="' + i + '"></em>' : "")).join("") + (flat ? "" : "<u></u>") + "</div></div>";
      root.innerHTML = '<p class="w-gloss">' + h(S.gloss) + "</p>" + lane(true) + lane(false) + '<div class="w-row"><label class="slide"><span>' + uh("wPauseAfter", { w: W[k].w }) + ' <b data-v></b></span><input type="range" min="0" max="600" step="10"></label><button type="button" class="btn btn--ink" data-p></button></div><code class="w-code"></code><p class="note">' + uh("wProsodyNote") + "</p>";
      const range = $("input", root), btn = $("[data-p]", root), head = $("u", root); range.value = W[k].gap;
      function paint() {
        $$("[data-g]", root).forEach(e => { const g = W[e.dataset.g].gap; e.style.width = pc(g); e.textContent = g >= 140 ? g : ""; }); $("[data-v]", root).textContent = W[k].gap + " ms"; $$(".w-lane b", root)[1].textContent = total().toLocaleString("en") + " ms";
        $(".w-code", root).innerHTML = W.map(w => (w.s ? "<b>" + w.w + "</b>" : w.w) + (w.gap ? ' <em>&lt;break time="' + w.gap + 'ms"/&gt;</em> ' : " ")).join("");
      }
      function label() { btn.innerHTML = icon(raf ? "pause" : "play") + "<span>" + uh(raf ? "wPause" : "wPlay") + "</span>"; }
      function stop() { cancelAnimationFrame(raf); raf = 0; head.style.opacity = 0; label(); }
      btn.addEventListener("click", () => { if (raf) return stop(); const t0 = performance.now(), w = head.parentNode.clientWidth; head.style.opacity = 1; (function step(now) { const ms = now - t0; head.style.transform = "translateX(" + (Math.min(ms, total()) / MAX * w).toFixed(1) + "px)"; if (ms < total()) raf = requestAnimationFrame(step); else stop(); })(t0); label(); });
      range.addEventListener("input", () => { W[k].gap = +range.value; paint(); }); label(); paint(); return () => cancelAnimationFrame(raf);
    },

    /* The policy gate. Rules and cases come from samples.js and are evaluated for real. */
    guard(root) {
      const G = SN.samples.guard, rules = G.rules.map(r => ({ ...r, x: new RegExp(r.re, "i") })), judge = c => rules.find(r => r.x.test(c)) || G.fallback;
      root.innerHTML = '<label class="cmd"><span aria-hidden="true">$</span><input type="text" maxlength="80" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="' + uh("wCmd") + '" value="' + esc(G.chips[1]) + '"></label><div class="chips">' + G.chips.map(c => '<button type="button" data-c="' + esc(c) + '">' + esc(c) + "</button>").join("") + '</div><p class="w-verdict" role="status"></p>' +
        '<div class="w-cases"><div aria-hidden="true">' + G.cases.map(c => '<i title="' + esc(c[0]) + '"></i>').join("") + '</div><button type="button" class="btn" data-r>' + uh("wRun", { n: G.cases.length }) + '</button><span role="status"></span></div><p class="note">' + uh("wGuardNote") + "</p>";
      const input = $("input", root), v = $(".w-verdict", root), cells = $$(".w-cases i", root); let timers = [];
      function show() {
        const c = input.value.trim(); $$("[data-c]", root).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.c === c))); v.className = "w-verdict";
        if (!c) { v.textContent = ui("wEmpty"); return; } const r = judge(c); v.classList.add("is-" + r.v); v.innerHTML = "<b>" + uh(r.v) + "</b><span>" + h(r.why) + "</span><code>" + uh("wRule", { r: r.id }) + "</code>";
      }
      input.addEventListener("input", show); $(".chips", root).addEventListener("click", e => { const b = e.target.closest("[data-c]"); if (b) { input.value = b.dataset.c; show(); } });
      $("[data-r]", root).addEventListener("click", () => {
        timers.forEach(clearTimeout); const got = G.cases.map(c => judge(c[0]).v === c[1]); cells.forEach(c => { c.className = ""; });
        timers = cells.map((c, i) => setTimeout(() => { c.className = got[i] ? G.cases[i][1] : "miss"; if (i === cells.length - 1) $(".w-cases span", root).textContent = ui("wRan", { n: got.filter(Boolean).length, m: got.length }); }, still.matches ? 0 : i * 18));
      }); show(); return () => timers.forEach(clearTimeout);
    },

    /* Two indexes against one. Same ranking as the bench in the gallery: keyword overlap, body before search terms. */
    retrieval(root, p) {
      const S = SN.samples.retrieval; let qi = 0, mode = "split";
      const stop = /^(the|a|an|is|are|it|to|of|does|do|what|how|and|in|for|with|i)$/;
      function toks(s) { s = s.toLowerCase(); const out = (s.match(/[a-z0-9.]+/g) || []).filter(w => !stop.test(w)).map(w => w.replace(/(ing|ded|s)$/, "")); (s.match(/[\u4e00-\u9fff]+/g) || []).forEach(r => { for (let i = 0; i < r.length - 1; i++) out.push(r.slice(i, i + 2)); }); return out; }
      function score(q, d) { const a = toks(q), body = toks(t(d)), more = toks(d.k + " " + (d.k.match(/[\u4e00-\u9fff]+/g) || []).join(" ")); const n = a.reduce((s, w) => s + (body.includes(w) ? 1 : more.includes(w) ? .55 : 0), 0); return a.length ? n / a.length / (1 + Math.max(0, body.length - 9) * .012) : 0; }
      root.innerHTML = '<label class="field"><span>' + uh("wAsk") + '</span><input type="text" maxlength="80" autocomplete="off"></label><div class="chips">' + S.queries.map((q, i) => '<button type="button" data-q="' + i + '">' + h(q) + '</button>').join("") + '</div><div class="seg" role="group"><button type="button" data-m="split">' + uh("wSplit") + '</button><button type="button" data-m="one">' + uh("wMixed") + '</button></div><div class="w-hits" aria-live="polite"></div><p class="note"></p>';
      const input = $("input", root);
      const list = (r) => "<ol>" + (r.map(x => '<li class="' + x.d.t + '"><b>' + uh(x.d.t === "style" ? "wDraft" : "wFact") + "</b><span>" + h(x.d) + "</span></li>").join("") || '<li class="none"><span>' + uh("wNoHit") + "</span></li>") + "</ol>";
      function show() {
        const r = S.docs.map((d, i) => ({ d, i, s: score(input.value, d) })).filter(x => x.s > .12).sort((a, b) => b.s - a.s || a.i - b.i), one = r.slice(0, 3), old = one.filter(x => x.d.t === "style").length, of = (k, n) => r.filter(x => x.d.t === k).slice(0, n);
        $$("[data-m]", root).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.m === mode))); $$("[data-q]", root).forEach(b => b.setAttribute("aria-pressed", String(input.value === t(S.queries[+b.dataset.q]))));
        const name = id => h(p.indexes.find(x => x.id === id).name); $(".w-hits", root).className = "w-hits " + mode;
        $(".w-hits", root).innerHTML = mode === "split" ? "<div><h4>" + name("fact") + "</h4>" + list(of("fact", 2)) + "</div><div><h4>" + name("style") + "</h4>" + list(of("style", 1)) + "</div>" : "<div>" + list(one) + "</div>";
        $(".note", root).textContent = !r.length ? "" : mode === "split" ? ui("wSplitNote") : old ? ui("wMixedNote", { n: old, m: one.length }) : ui("wMixedClean");
      }
      input.value = t(S.queries[qi]); input.addEventListener("input", show);
      root.addEventListener("click", e => { const q = e.target.closest("[data-q]"), m = e.target.closest("[data-m]"); if (q) { qi = +q.dataset.q; input.value = t(S.queries[qi]); show(); } if (m) { mode = m.dataset.m; show(); } }); show();
    },

    /* Hunger to answer, counted in steps. */
    counter(root) {
      const S = SN.samples.counter; let path = "path", n = 0;
      root.innerHTML = '<div class="seg" role="group"><button type="button" data-w="path">' + uh("wBrowser") + '</button><button type="button" data-w="direct">' + uh("wDirect") + '</button></div><ol class="w-steps"></ol><div class="w-row"><button type="button" class="btn btn--ink" data-n></button><p class="w-count" role="status"></p></div><p class="note">' + uh("wCounterNote") + "</p>";
      function show() {
        const s = S[path], done = n >= s.length; $$("[data-w]", root).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.w === path)));
        $(".w-steps", root).innerHTML = s.map((x, i) => '<li class="' + (i < n ? "done" : i === n ? "now" : "") + '"><i>' + (i < n ? icon("check") : i + 1) + "</i><span>" + h(x) + "</span></li>").join("") + '<li class="pick' + (done ? " done" : "") + '"><b>' + uh("wPick") + "</b><span>" + (done ? h(S.pick) : "…") + "</span></li>";
        $("[data-n]", root).textContent = ui(done ? "wAgain" : "wTap"); $(".w-count", root).textContent = n === 1 ? ui("wStep1") : ui("wSteps", { n });
      }
      root.addEventListener("click", e => { const w = e.target.closest("[data-w]"); if (w) { path = w.dataset.w; n = 0; show(); } if (e.target.closest("[data-n]")) { n = n >= S[path].length ? 0 : n + 1; show(); } }); show();
    }
  };

  /* ------------------------------------------------------------ events */

  function setLang(next, quiet) {
    if (next === lang) return; const focus = document.activeElement?.closest?.("[data-lang]"); lang = next;
    if (!quiet) { SN.saveLang(lang); const u = new URL(location.href); u.searchParams.set("lang", lang); try { history.replaceState(null, "", u.href); } catch (e) { /* local files may refuse */ } }
    render(); if (open) showCase(open); if (focus) focus.focus();
  }
  document.addEventListener("click", e => {
    const a = e.target.closest("[data-act]"); if (a) return ACT[a.dataset.act](a);
    const l = e.target.closest("[data-lang]"); if (l) return setLang(l.dataset.lang);
    const g = e.target.closest("[data-group]"); if (g) filter(g.dataset.group);
  });
  document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") { e.preventDefault(); openFind(); }
    else if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest?.("input,textarea,[contenteditable]")) { e.preventDefault(); openFind(); }
  });
  const grid = $("#grid"), cover = e => { const a = e.target.closest?.(".card a"); return a && $("canvas", a); };
  if (window.matchMedia("(hover: hover)").matches) {
    grid.addEventListener("pointerover", e => { const a = e.target.closest(".card a"); if (a && !a.contains(e.relatedTarget)) lean($("canvas", a), 1); });
    grid.addEventListener("pointerout", e => { const a = e.target.closest(".card a"); if (a && !a.contains(e.relatedTarget)) lean($("canvas", a), 0); });
  }
  grid.addEventListener("focusin", e => { if (e.target.matches(":focus-visible")) lean(cover(e), 1); });
  grid.addEventListener("focusout", e => { const c = cover(e); if (c && c._h) lean(c, 0); });
  window.addEventListener("hashchange", route);
  SN.onExternalLang(l => setLang(l, true));

  if (/Mac|iPhone|iPad/.test(navigator.platform)) $$("kbd").forEach(k => { k.textContent = k.textContent.replace("Ctrl K", "⌘ K"); });
  render(); route();
})();
