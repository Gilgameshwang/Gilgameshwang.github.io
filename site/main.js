/* Page assembly: header, hero timing sheet, six slots from SN.projects, method,
   services, the page timeline at the bottom, and the command palette. */
(function () {
  "use strict";
  var KD = window.KD, SN = window.SN, SITE = window.SITE, U = SITE.ui, h = KD.h, $ = function (s, r) { return (r || document).querySelector(s); };
  var person = SN.person, mail = SN.contact.email.join("@"), wechat = SN.contact.wechat.join("");
  var CASES = {}, HIDE = {}; (window.PORTFOLIO || []).forEach(function (c) { if (c.draft) HIDE[c.id] = 1; else CASES[c.id] = c; });
  // The six slots come from SN.projects, in its order. Copy an object there to add a seventh.
  // ?focus=id,id,id moves up to three of them to the front.
  var front = (new URLSearchParams(location.search).get("focus") || "").split(",").filter(function (id, i, a) { return SN.project(id) && a.indexOf(id) === i; }).slice(0, 3);
  function rank(p) { var i = front.indexOf(p.id); return i < 0 ? front.length : i; }
  var slots = SN.projects.filter(function (p) { return !HIDE[p.id]; }).map(function (p, i) { return { p: p, i: i }; }).sort(function (a, b) { return rank(a.p) - rank(b.p) || a.i - b.i; }).map(function (s) {
    var p = s.p;
    var c = CASES[p.id];
    return c ? { p: p, c: c } : { p: p, c: { id: p.id, title: [p.title.en, p.title.zh], role: null, category: null, pitch: p.short, built: p.summary, evidence: p.evidence && p.evidence.how } };
  });
  var resumeHref = function (l) { return "resume.html?lang=" + l; };

  /* ---------- headings: line-masked SplitText that survives a language switch ---------- */
  function heading(tag, value, cls) {
    var el = h(tag + (cls || "")), split = null, shown = KD.reduced;
    function set() { if (split) { split.revert(); split = null; } el.textContent = KD.phrase(value); }
    KD.onLang(set); set();
    el._mount = function () {
      if (KD.reduced) return;
      ScrollTrigger.create({ trigger: el, start: "top 88%", once: true, onEnter: function () {
        if (shown) return; shown = true;
        split = SplitText.create(el, { type: "lines", mask: "lines", linesClass: "ln" });
        el.style.visibility = "";
        gsap.from(split.lines, { yPercent: 112, duration: 1.1, stagger: 0.09, onComplete: function () { if (split) { split.revert(); split = null; } } });
      } });
      if (el.getBoundingClientRect().top > innerHeight) el.style.visibility = "hidden";
    };
    return el;
  }
  var mounts = [];
  function H(tag, v, cls) { var e = heading(tag, v, cls); mounts.push(e._mount); return e; }

  /* ---------- header ---------- */
  var lang = h("div.langs", { role: "group", "aria-label": U.language }, ["en", "zh"].map(function (l) {
    return h("button", { type: "button", lang: l === "zh" ? "zh-Hans" : "en", "data-l": l, onclick: function () { if (KD.lang !== l) { KD.sfx("tap", { gain: 0.4 }); KD.setLang(l); } } }, l === "zh" ? "中文" : "EN");
  }));
  function paintLang() { [].forEach.call(lang.children, function (b) { b.setAttribute("aria-pressed", String(b.dataset.l === KD.lang)); }); document.title = KD.lang === "zh" ? "孙柠 Sun Ning · " + person.role.zh : "Sun Ning 孙柠 · " + person.role.en; }
  KD.onLang(paintLang); paintLang();
  var snd = h("button.snd", { type: "button", role: "switch", "aria-checked": "false", "aria-label": U.sound, onclick: function () { KD.setSound(!KD.sound); } }, h("span", U.sound), h("i.sw", { "aria-hidden": "true" }, h("i")));
  KD.onSound(function (on) { snd.setAttribute("aria-checked", String(on)); });
  var mac = /Mac|iPhone|iPad/.test(navigator.platform || "");
  $("#bar").append(
    h("a.name", { href: "#top", onclick: function (e) { e.preventDefault(); KD.glide(0); } }, h("b", person.name), " ", h("span", person.nameAlt)),
    h("nav.nav", { "aria-label": U.menu }, [["work", U.work], ["method", U.method], ["contact", U.services]].map(function (n) { return h("a", { href: "#" + n[0], onclick: function (e) { e.preventDefault(); goId(n[0]); } }, n[1]); }), h("a", { href: resumeHref }, U.resume)),
    h("div.tools", snd, lang, h("button.cmd", { type: "button", "aria-label": SITE.palette.title, onclick: function () { openPalette(); } }, h("kbd", mac ? "⌘K" : "Ctrl K"), h("span", U.menu))));

  /* ---------- hero: the sentence and its own timing sheet ---------- */
  function hero() {
    var h1 = h("h1.hero__h"), row = h("div.sheet__row"), ruler = h("div.ruler", { "aria-hidden": "true" }), ph = h("i.ph", { "aria-hidden": "true" }), read = h("span.sheet__read.mono");
    var track = h("div.sheet__track", { "aria-label": U.playhead }, row, ruler, ph);
    var playL = h("span", U.replay), btn = h("button.lane__play", { type: "button", onclick: function () { run ? stop() : play(); } }, h("i.tri", { "aria-hidden": "true" }), playL);
    var narrow = matchMedia("(max-width:760px),(max-width:1024px) and (orientation:portrait)");
    var chars = [], plan = null, splits = [], ms = -1, run = 0, hit = -1, blocks = [];
    var el = h("section.hero.wrap#top", h1,
      h("div.hero__mid", h("p.hero__p", person.intro),
        h("p.hero__s", h("i.sq", { "aria-hidden": "true" }), h("span.keep", person.status)),
        h("p.hero__a", h("a.btn.btn--solid", { href: "#work/" + slots[0].p.id, onclick: function (e) { e.preventDefault(); goId("work"); } }, U.see), h("a.btn", { href: resumeHref }, U.resume))),
      h("div.sheet", h("div.sheet__top", btn, h("p", KD.touch ? U.heroHintTouch : U.heroHint), read), track));

    function build() {
      splits.forEach(function (s) { s.revert(); }); splits = []; chars = []; blocks = [];
      var beats = person.headlineBeats[KD.lang], text = person.headline[KD.lang], at = 0;
      plan = SN.beatPlan(beats); h1.replaceChildren(); row.replaceChildren(); ruler.replaceChildren();
      h1.setAttribute("aria-label", text);
      // Walk the headline by non-space characters so the data stays the only copy of the sentence.
      var start = 0, order = [];
      beats.forEach(function (b, i) {
        var need = b.w.replace(/\s/g, "").length; while (need > 0 && at < text.length) { if (/\S/.test(text[at])) { need--; order.push(i); } at++; }
        if ((narrow.matches ? b.brm : b.br) || i === beats.length - 1) { h1.appendChild(h("span.hero__l", { "aria-hidden": "true" }, h("span", text.slice(start, at).trim()))); start = at; }
      });
      [].forEach.call(h1.children, function (l) {
        var s = SplitText.create(l.firstChild, { type: "words,chars", tag: "span", aria: "none", charsClass: "chr" });
        splits.push(s); s.chars.forEach(function (c) { chars.push({ el: c, s: false }); });
      });
      chars.forEach(function (c, i) { var it = plan.items[order[i]], n = order.filter(function (o) { return o === order[i]; }).length, k = i - order.indexOf(order[i]); c.at = it.t0 + (k + 0.5) / n * it.b.d; c.s = !!it.b.s; });
      plan.items.forEach(function (it) {
        var b = h("span.sheet__b", { "data-s": it.b.s ? "1" : null, style: { left: it.t0 / plan.total * 100 + "%", width: it.b.d / plan.total * 100 + "%" } }, h("span", it.b.w));
        blocks.push(b); row.appendChild(b);
        if (it.b.gap) row.appendChild(h("span.sheet__gap", { style: { left: it.t1 / plan.total * 100 + "%", width: it.b.gap / plan.total * 100 + "%" } }, h("span", String(it.b.gap))));
      });
      for (var t = 0; t <= plan.total; t += 100) ruler.appendChild(h("i", { style: { left: t / plan.total * 100 + "%" }, "data-major": t % 500 === 0 }, t % 500 === 0 ? h("b", { "data-half": t % 1000 !== 0 }, String(t)) : null));
    }
    function paint(t, quiet) {
      ms = t; var i = -1; plan.items.forEach(function (it, k) { if (t >= it.t0) i = k; });
      KD.swell(chars, t, { base: 330, width: 165, track: KD.lang === "zh" ? 0 : -0.036 });
      ph.style.left = KD.clamp(t, 0, plan.total) / plan.total * 100 + "%";
      read.textContent = KD.pad(KD.clamp(t, 0, plan.total), 4) + " / " + plan.total + " ms";
      blocks.forEach(function (b, k) { b.classList.toggle("is-on", k === i && t < plan.items[k].t1); });
      if (i !== hit) { hit = i; if (!quiet && i >= 0) KD.sfx("tick", { gain: plan.items[i].b.s ? 0.8 : 0.3, rate: plan.items[i].b.s ? 1.15 : 0.9 }); }
      ctl.value(KD.clamp(t, 0, plan.total), Math.round(t) + " ms");
    }
    // Park on the closing stress, so the sentence at rest still shows how it is weighted.
    function parked() {
      var w = plan.items[plan.items.length - 1].b.w.split(" ").pop(), tail = chars.slice(-w.length).filter(function (c) { return /[\w\u3400-\u9fff]/.test(c.el.textContent); });
      return tail.reduce(function (a, c) { return a + c.at; }, 0) / tail.length;
    }
    function stop(end) { cancelAnimationFrame(run); run = 0; playL.textContent = KD.t(U.replay); btn.classList.remove("is-on"); if (end) { goal = parked(); if (!chase) chase = requestAnimationFrame(follow); } }
    function play() {
      var t0 = performance.now(); hit = -1; playL.textContent = KD.t(U.stop); btn.classList.add("is-on");
      (function f() { var t = performance.now() - t0; paint(t); if (t < plan.total + 320) run = requestAnimationFrame(f); else stop(true); })();
    }
    var ctl = KD.scrub(track, {
      max: 100, start: function () { stop(); cancelAnimationFrame(chase); chase = 0; }, move: function (q) { paint(q * plan.total); },
      key: function (d, big) { stop(); paint(KD.clamp(ms > plan.total ? plan.total : ms, 0, plan.total) + d * (big ? 100 : 20)); }
    });
    // Reading with the cursor is scrubbing too.
    if (!KD.touch) {
      h1.addEventListener("pointermove", function (e) {
        if (run || intro) return; var best = null, d = 1e9;
        chars.forEach(function (c) { var r = c.el.getBoundingClientRect(), x = e.clientX - (r.left + r.right) / 2, y = (e.clientY - (r.top + r.bottom) / 2) * 3, q = x * x + y * y; if (q < d) { d = q; best = c; } });
        if (best) { goal = best.at; if (!chase) chase = requestAnimationFrame(follow); }
      });
      h1.addEventListener("pointerleave", function () { if (!run && !intro) { goal = parked(); if (!chase) chase = requestAnimationFrame(follow); } });
    }
    var goal = 0, chase = 0, intro = true;
    function follow() { var n = ms + (goal - ms) * 0.2; if (run) { chase = 0; return; } if (Math.abs(goal - n) < 2) { paint(goal, true); chase = 0; return; } paint(n); chase = requestAnimationFrame(follow); }
    build(); paint(parked(), true);
    function rebuild() { stop(); cancelAnimationFrame(chase); chase = 0; build(); paint(parked(), true); }
    KD.onLang(rebuild); narrow.addEventListener("change", rebuild);
    return { el: el, mount: function () {
      if (KD.reduced) { intro = false; return; }
      var lines = h1.querySelectorAll(".hero__l > span");
      h1.classList.add("is-in");
      gsap.timeline({ onComplete: function () { intro = false; h1.classList.remove("is-in"); } })
        .from(lines, { yPercent: 118, duration: 1.15, stagger: 0.1 }, 0.05)
        .from(row.children, { scaleX: 0, transformOrigin: "0 50%", duration: 0.7, stagger: 0.04 }, 0.35)
        .from(ruler.children, { scaleY: 0, transformOrigin: "0 0", duration: 0.4, stagger: 0.008 }, 0.4)
        .from(".hero__mid > *", { opacity: 0, y: 12, duration: 0.7, stagger: 0.07 }, 0.5)
        .call(function () { if (scrollY < 40) play(); }, null, 1.05);
    } };
  }

  /* ---------- slots ---------- */
  function figure(v) { return h("b.fig", v); }
  function slot(s) {
    var p = s.p, c = s.c, make = KD.benches[p.id], b = make ? make(p, c) : null, P = KD.pair;
    var foot = h("div.slot__foot",
      p.facts && p.facts.length ? h("ul.facts", p.facts.map(function (f) { return h("li", figure(f.value), h("strong", f.label), f.means ? h("p", f.means) : null); })) : null,
      h("div.slot__meta",
        c.evidence ? h("div", h("span.lab", U.evidence), h("p", P(c.evidence))) : null,
        p.stack ? h("div", h("span.lab", U.stack), h("p", KD.stack(p.stack))) : null,
        (p.links || []).length ? h("p.slot__links", p.links.map(function (l) { return h("a.link", { href: l.href, target: "_blank", rel: "noopener" }, l.label, h("span", { "aria-hidden": "true" }, " ↗")); })) : null));
    var head = h("header.slot__head",
      b && b.bare ? null : H("h2", P(c.title), ".slot__t"),
      h("p.slot__pitch", P(c.pitch)),
      h("p.slot__built", P(c.built)),
      h("p.slot__role", c.role ? h("span", P(c.role)) : null, p.status ? h("span.live", h("i.sq", { "aria-hidden": "true" }), p.status) : null));
    var el = h("section.slot" + (b && b.dark ? ".slot--dark" : ""), { id: "work/" + p.id, "data-id": p.id, "aria-label": P(c.title) }, b && b.before, h("div.wrap", head, b ? b.body : null, foot));
    return { el: el, id: "work/" + p.id, label: P(c.title), mount: function () {
      if (b && b.mount) b.mount();
      if (b && b.dark) ScrollTrigger.create({ trigger: el, start: "top 52%", end: "bottom 48%", onToggle: function (s) { if (s.isActive) KD.ground.navy(); else KD.ground.set(null); } });
    } };
  }

  /* ---------- method ---------- */
  function method() {
    var M = SITE.method, soft = h("img.plate__soft", { src: "arsenal/plates/cycles-85mm-color.jpg", alt: "", "aria-hidden": "true", loading: "lazy" });
    var pic = h("div.plate", h("img", { src: "arsenal/plates/cycles-85mm-color.jpg", width: 1600, height: 900, loading: "lazy", alt: { en: "Path-traced brass clockwork and letter blocks, shot at 85mm with a shallow depth of field", zh: "路径追踪渲染的黄铜齿轮与字母块，85mm 镜头，浅景深" } }), soft);
    var focus = { v: 1 }, last = -1;
    var ring = KD.range({ label: M.focus, min: 0, max: 100, step: 1, value: 0, detent: 100, cls: ".ring", format: function (v) { return KD.t(v > 60 ? M.near : v < 40 ? M.far : { en: "–", zh: "–" }); }, onInput: function (v) { touched = true; blur(v / 100); } }), touched = false;
    function blur(v) { focus.v = v; soft.style.opacity = 1 - v; }
    blur(KD.reduced ? 1 : 0); if (KD.reduced) ring.set(100);
    var big = h("p.method__big"), split = null, tween = null;
    function setBig() {
      if (tween) { tween.scrollTrigger.kill(); tween.kill(); tween = null; } if (split) { split.revert(); split = null; }
      big.textContent = KD.phrase(person.method);
      if (KD.reduced || !big.isConnected) return;
      split = SplitText.create(big, { type: KD.lang === "zh" ? "chars" : "words", tag: "span", wordsClass: "w" });
      tween = gsap.fromTo(KD.lang === "zh" ? split.chars : split.words, { opacity: 0.16 }, { opacity: 1, stagger: 0.05, duration: 0.2, ease: "none", scrollTrigger: { trigger: big, start: "top 82%", end: "bottom 55%", scrub: true } });
    }
    var el = h("section.method#method", { "aria-label": U.method },
      h("div.plate__wrap", pic, h("div.wrap.plate__ctl", ring.el)),
      h("div.wrap", big,
        h("ul.principles", SN.principles.map(function (x) { return h("li", h("h3", x.title), h("p", x.body)); })),
        h("div.edge", h("div", h("span.lab", M.edge), h("h3", person.edge.title), h("p", person.edge.body)), h("p.edge__n", person.notCS))));
    return { el: el, id: "method", label: U.method, mount: function () {
      KD.onLang(setBig); setBig();
      if (!KD.reduced) {
        ScrollTrigger.create({ trigger: pic, start: "top 75%", end: "top 8%", onUpdate: function (s) {
          if (touched) return; var v = Math.round(s.progress * 100); if (v === last) return;
          if (last < 98 && v >= 98) KD.sfx("lock", { gain: 0.5 }); else if (v % 6 === 0) KD.sfx("tick", { gain: 0.12, rate: 0.8 });
          last = v; ring.set(v); blur(s.progress);
        } });
        gsap.fromTo(pic.children, { scale: 1.08 }, { scale: 1, ease: "none", scrollTrigger: { trigger: pic, start: "top bottom", end: "bottom top", scrub: true } });
      }
    } };
  }

  /* ---------- services and contact ---------- */
  function contact() {
    var C = SITE.contact, sel = 0, typed = false, status = h("p.contact__st", { role: "status" });
    var ta = h("textarea.field", { rows: 8, "aria-label": C.draft });
    ta.addEventListener("input", function () { typed = true; });
    var list = h("ul.offers", SN.offers.map(function (o, i) {
      return h("li", h("button", { type: "button", onclick: function () { pick(i); } }, h("span.offers__t", o.service), h("span.offers__tag", o.tag)),
        h("div.offers__b", h("div", h("p", o.body), h("ul", o.points.map(function (x) { return h("li", x); })))));
    }));
    function pick(i) { sel = i; typed = false; KD.sfx("tap", { gain: 0.4 }); paint(); KD.refresh(); }
    function paint() {
      [].forEach.call(list.children, function (li, i) { li.classList.toggle("is-on", i === sel); li.firstChild.setAttribute("aria-expanded", String(i === sel)); li.lastChild.inert = i !== sel; });
      if (!typed) ta.value = KD.t(SN.offers[sel].message);
    }
    KD.onLang(function () { typed = false; paint(); }); paint();
    function send() { location.href = "mailto:" + mail + "?subject=" + encodeURIComponent(KD.t(C.subject) + ": " + KD.t(SN.offers[sel].service)) + "&body=" + encodeURIComponent(ta.value); }
    var big = h("a.mail", { href: "mailto:" + mail, "aria-label": mail }, mail.split("").map(function (c) { return h("span", { "aria-hidden": "true" }, c); }));
    var letters = [].slice.call(big.children);
    big.addEventListener("pointermove", function (e) { letters.forEach(function (l) { var r = l.getBoundingClientRect(), x = (e.clientX - (r.left + r.right) / 2) / 110; l.style.fontWeight = Math.round(330 + 520 * Math.exp(-x * x)); }); });
    big.addEventListener("pointerleave", function () { letters.forEach(function (l) { l.style.fontWeight = ""; }); });
    var el = h("section.contact.wrap#contact", { "aria-label": U.services },
      H("h2", C.h, ".slot__t"),
      h("div.contact__grid",
        h("div", h("span.lab", C.choose), list),
        h("div.brief", h("label.stack", h("span.lab", C.draft), ta),
          h("div.brief__a", KD.btn(C.send, send, ".btn--solid"), KD.btn(C.copy, function () { KD.copy(ta.value, status).then(function (ok) { if (!ok) ta.select(); }); })), status, h("p.dim", SN.mode))),
      big,
      h("div.contact__foot",
        h("p", h("span.lab", C.wechat), h("button.link", { type: "button", onclick: function () { KD.copy(wechat, status); } }, wechat)),
        SN.links.map(function (l) { return h("p", h("span.lab", l.label), h("a.link", { href: l.href, target: "_blank", rel: "noopener me" }, l.handle, h("span", { "aria-hidden": "true" }, " ↗"))); }),
        h("p.contact__seek", SN.seeking)));
    return { el: el, id: "contact", label: U.services, mount: function () {} };
  }

  /* ---------- assemble ---------- */
  var top = hero(), parts = slots.map(slot), work = h("div#work", parts.map(function (x) { return x.el; })), me = method(), end = contact();
  $("#app").replaceChildren(top.el, work, me.el, end.el);
  var sections = [{ id: "top", label: U.intro, el: top.el }].concat(parts, [me, end]);

  if (!KD.reduced && !KD.touch) KD.smoother = ScrollSmoother.create({ wrapper: "#smooth-wrapper", content: "#smooth-content", smooth: 0.9, effects: false });
  top.mount(); parts.forEach(function (x) { x.mount(); }); me.mount(); mounts.forEach(function (m) { m(); });

  /* ---------- the page as a timeline ---------- */
  var dock = $("#dock"), dtrack = h("div.dock__track", { "aria-label": U.pageTimeline }), dph = h("i.ph", { "aria-hidden": "true" }), dnow = h("p.dock__now", { "aria-hidden": "true" }), current = -1;
  sections.forEach(function (s) { s.clip = dtrack.appendChild(h("span.clip", h("span", s.label))); });
  dtrack.appendChild(dph); dock.append(dnow, dtrack);
  var marks = sections.map(function (s) { return ScrollTrigger.create({ trigger: s.el, start: function () { return "top top+=" + KD.barH(); }, end: function () { return "bottom top+=" + KD.barH(); }, refreshPriority: -10 }); });
  function measure() {
    var max = ScrollTrigger.maxScroll(window) || 1;
    // A section owns the timeline from the moment it fills half the window.
    sections.forEach(function (s, i) { s.at = i ? Math.min(max, marks[i].start) : 0; s.y0 = i ? Math.max(0, s.at - innerHeight * 0.45) : 0; });
    // Every clip first gets the width of its name, then the rest is shared by scroll length.
    var x = 0, W = dtrack.offsetWidth || 1, need = sections.map(function (s) { return s.clip.firstChild.offsetWidth ? s.clip.firstChild.scrollWidth * 1.05 + 18 : 0; });
    var sum = need.reduce(function (a, b) { return a + b; }, 0), even = 0.38 / sections.length, free = sum && sum < W ? 1 - sum / W : 0;
    sections.forEach(function (s, i) {
      s.y1 = i < sections.length - 1 ? sections[i + 1].y0 : max;
      var part = Math.max(0, s.y1 - s.y0) / max;
      s.x0 = x; x += free ? need[i] / W + part * free : part * 0.62 + even; s.x1 = x;
      s.clip.style.left = s.x0 * 100 + "%"; s.clip.style.width = (s.x1 - s.x0) * 100 + "%";
    });
    follow();
  }
  function remap(v, i, a, b) { var s = sections[i], d = s[a + 1] - s[a + 0]; return s[b + 0] + (d ? KD.clamp((v - s[a + 0]) / d, 0, 1) : 0) * (s[b + 1] - s[b + 0]); }
  function follow() {
    var max = ScrollTrigger.maxScroll(window) || 1, y = KD.scrollY(), i = 0;
    sections.forEach(function (s, k) { if (y >= s.y0 - 2) i = k; });
    dph.style.left = KD.clamp(remap(y, i, "y", "x"), 0, 1) * 100 + "%";
    dock.classList.toggle("is-up", y > innerHeight * 0.45);
    if (i !== current) {
      if (current >= 0 && dctl.down) KD.sfx("tick", { gain: 0.6, rate: 1.1 });
      current = i; sections.forEach(function (s, k) { s.clip.classList.toggle("is-on", k === i); });
      dnow.textContent = KD.t(sections[i].label);
    }
    dctl.value(y / max * 100, KD.t(sections[i].label));
  }
  var dctl = KD.scrub(dtrack, { max: 100, move: function (q) { var i = 0; sections.forEach(function (s, k) { if (q >= s.x0) i = k; }); var y = remap(q, i, "x", "y"); if (KD.smoother) KD.smoother.scrollTo(y, true); else window.scrollTo(0, y); }, key: function (d, big) { var k = KD.clamp(current + d, 0, sections.length - 1); KD.glide(sections[k].at + 1); } });
  ScrollTrigger.create({ start: 0, end: "max", onUpdate: follow });
  ScrollTrigger.addEventListener("refresh", measure);
  KD.onLang(function () { dnow.textContent = KD.t(sections[Math.max(0, current)].label); });

  function goId(id) {
    if (id === "work") id = sections[1].id;
    var s = sections.find(function (x) { return x.id === id; }); if (!s) return false;
    KD.glide(s.at + 1); return true;
  }
  KD.go = goId;
  function fromHash(jump) { var id = decodeURIComponent(location.hash.slice(1)); if (!id) return; if (id === "projects") id = "work"; if (id === "about") id = "method"; if (id === "work") id = sections[1].id; var s = sections.find(function (x) { return x.id === id; }); if (s) { if (jump) KD.jump(s.at + 1); else KD.glide(s.at + 1); } }
  window.addEventListener("hashchange", function () { fromHash(false); });
  $(".skip").addEventListener("click", function (e) { e.preventDefault(); goId("work"); });

  /* ---------- command palette ---------- */
  var P = SITE.palette, dlg = $("#palette"), q = h("input", { type: "text", role: "combobox", "aria-expanded": "true", "aria-controls": "pal-list", "aria-autocomplete": "list", placeholder: P.placeholder, "aria-label": P.title, spellcheck: "false", autocomplete: "off" });
  var list = h("div.pal__list#pal-list", { role: "listbox", "aria-label": P.title }), hot = 0, shown = [];
  function both(v) { v = KD.pair(v); return typeof v === "string" ? v : v.en + " " + v.zh; }
  function commands() {
    var out = slots.map(function (s) { return { g: "work", t: KD.pair(s.c.title), sub: KD.pair(s.c.category), k: both(s.c.title) + " " + (s.c.keywords || "") + " " + (s.p.stack || []).join(" "), run: function () { goId("work/" + s.p.id); } }; });
    out.push({ g: "act", t: P.playReel, k: "video film 视频 样片 play reel", run: function () { KD.playReel(null); } });
    slots.forEach(function (s) { (s.p.links || []).forEach(function (l) { out.push({ g: "act", t: U.openLive, sub: KD.pair(s.c.title), k: both(l.label) + both(s.c.title), ext: true, run: function () { window.open(l.href, "_blank", "noopener"); } }); }); });
    out.push({ g: "act", t: P.toLang, k: "language chinese english 中文 英文 语言 lang", run: function () { KD.setLang(KD.lang === "en" ? "zh" : "en"); } });
    out.push({ g: "act", t: KD.sound ? P.soundOff : P.soundOn, k: "sound audio mute 声音 静音", run: function () { KD.setSound(!KD.sound); } });
    out.push({ g: "act", t: P.copyMail, sub: mail, k: "email mail contact 邮箱 联系", run: function () { KD.copy(mail, toast); } });
    out.push({ g: "act", t: P.copyWechat, sub: wechat, k: "wechat weixin contact 微信 联系", run: function () { KD.copy(wechat, toast); } });
    out.push({ g: "act", t: document.body.classList.contains("show-grid") ? P.gridOff : P.grid, k: "grid columns swiss 网格 栏", run: function () { document.body.classList.toggle("show-grid"); } });
    out.push({ g: "page", t: U.resume, k: "resume cv 简历 履历", run: function () { location.href = resumeHref(KD.lang); } });
    out.push({ g: "page", t: U.method, k: "about method how 方法 关于", run: function () { goId("method"); } });
    out.push({ g: "page", t: U.services, k: "contact hire services brief 合作 联系 报价", run: function () { goId("contact"); } });
    SN.links.forEach(function (l) { out.push({ g: "page", t: { en: l.label, zh: l.label }, sub: l.handle, k: l.id, ext: true, run: function () { window.open(l.href, "_blank", "noopener"); } }); });
    return out;
  }
  function filter() {
    var s = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    var all = commands().filter(function (c) { var hay = (both(c.t) + " " + (c.sub ? both(c.sub) : "") + " " + c.k).toLowerCase(); return s.every(function (w) { return hay.indexOf(w) >= 0; }); });
    shown = []; list.replaceChildren(); hot = 0;
    ["work", "act", "page"].forEach(function (g) {
      var items = all.filter(function (c) { return c.g === g; }); if (!items.length) return;
      var box = h("div", { role: "group", "aria-label": P.groups[g] }, h("p.pal__g", P.groups[g]));
      items.forEach(function (c) { var i = shown.length; shown.push(c); c.el = h("div.pal__i", { role: "option", id: "pal-" + i, onpointermove: function () { if (hot !== i) { hot = i; light(); } }, onclick: function () { exec(i); } }, h("span", c.t), c.sub ? h("small", c.sub) : null, c.ext ? h("i", { "aria-hidden": "true" }, "↗") : null); box.appendChild(c.el); });
      list.appendChild(box);
    });
    if (!shown.length) list.appendChild(h("p.pal__e", P.empty));
    light();
  }
  function light(scroll) { shown.forEach(function (c, i) { c.el.setAttribute("aria-selected", String(i === hot)); }); if (shown[hot]) { q.setAttribute("aria-activedescendant", "pal-" + hot); if (scroll) shown[hot].el.scrollIntoView({ block: "nearest" }); } else q.removeAttribute("aria-activedescendant"); }
  function exec(i) { var c = shown[i]; if (!c) return; dlg.close(); KD.sfx("tap", { gain: 0.4 }); c.run(); }
  function openPalette() { if (dlg.open) return dlg.close(); q.value = ""; filter(); if (KD.smoother) KD.smoother.paused(true); dlg.showModal(); q.focus(); if (!KD.reduced) gsap.from(".pal", { y: 14, opacity: 0, duration: 0.28 }); }
  dlg.appendChild(h("div.pal", h("div.pal__q", h("i.sq", { "aria-hidden": "true" }), q, h("button.pal__x", { type: "button", onclick: function () { dlg.close(); } }, "Esc")), list, h("p.pal__h", P.hints)));
  dlg.addEventListener("close", function () { if (KD.smoother && !$("#player").open) KD.smoother.paused(false); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  q.addEventListener("input", filter);
  q.addEventListener("keydown", function (e) {
    if (e.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (shown.length) { hot = (hot + (e.key === "ArrowDown" ? 1 : -1) + shown.length) % shown.length; KD.sfx("tick", { gain: 0.2 }); light(true); } }
    else if (e.key === "Enter") { e.preventDefault(); exec(hot); }
  });
  document.addEventListener("keydown", function (e) { if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "k") { e.preventDefault(); openPalette(); } });
  var toast = h("p.toast", { "aria-hidden": "true" }); document.body.appendChild(toast);

  SN.onExternalLang(function (l) { if (l !== KD.lang) KD.setLang(l, true); });

  function settle() { ScrollTrigger.sort(); ScrollTrigger.refresh(); measure(); }
  settle(); fromHash(true);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { settle(); if (location.hash) fromHash(true); });
  document.documentElement.classList.add("ready");
})();
