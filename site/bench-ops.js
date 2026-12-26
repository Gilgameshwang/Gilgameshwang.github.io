/* resilient-ops: a deterministic command gate, a spend-cutoff drill and a real
   AES-256 round trip. Rules and spend are samples; the evaluation is live. */
(function () {
  "use strict";
  var KD = window.KD, h = KD.h, S = window.SITE.ops, U = window.SITE.ui;

  // First match wins. No model in the loop, so the verdict cannot drift.
  var RULES = [
    { id: "path", v: "deny", re: /\brm\s+(-[a-z]*\s+)*-?[a-z]*\s*(~|\/|\.\.|\$HOME)(?!\/workspace\/)/i },
    { id: "branch", v: "deny", re: /\bgit\s+push\b.*(--force\b|-f\b|\b(main|master|production)\b)/i },
    { id: "pipe", v: "deny", re: /\b(curl|wget)\b.*\|\s*(sudo\s+)?(ba|z)?sh\b/i },
    { id: "secret", v: "deny", re: /(\.env\b|id_rsa|\.pem\b|credentials|secrets?\.(json|ya?ml))/i },
    { id: "spend", v: "ask", re: /\b(gcloud|aws|az|terraform|kubectl)\b.*\b(deploy|create|apply|run|scale)\b/i }
  ];
  function judge(cmd) {
    for (var i = 0; i < RULES.length; i++) if (RULES[i].re.test(cmd)) return { v: RULES[i].v, id: RULES[i].id };
    return { v: "allow", id: "none" };
  }
  var LABEL = { deny: S.blocked, ask: S.held, allow: S.allowed };

  function guard() {
    var log = h("ol.gate__log"), input = h("input.field.mono", { type: "text", spellcheck: "false", autocomplete: "off", autocapitalize: "off", "aria-label": S.input, maxlength: 80 });
    var tally = h("p.gate__tally.mono", { role: "status" }), busy = 0;
    function send(cmd, quiet) {
      cmd = cmd.trim(); if (!cmd) return null;
      var r = judge(cmd), tok = h("i.gate__tok"), run = h("i.gate__run");
      var row = h("li", { "data-v": r.v }, h("code", cmd), h("span.gate__path", { "aria-hidden": "true" }, run, tok), h("span.gate__v", h("strong", LABEL[r.v]), h("span", S.rules[r.id])));
      log.prepend(row); while (log.children.length > 8) log.lastChild.remove();
      var end = r.v === "allow" ? 100 : 50;
      if (KD.reduced) { tok.style.left = run.style.width = end + "%"; row.classList.add("is-done"); }
      else {
        gsap.fromTo([tok, run], { "--x": 0 }, { "--x": end, duration: r.v === "allow" ? 0.6 : 0.3, ease: r.v === "allow" ? "carry" : "power2.in", onComplete: function () { row.classList.add("is-done"); if (!quiet || r.v !== "allow") KD.sfx(r.v === "allow" ? "tick" : "tap", { gain: r.v === "allow" ? 0.25 : 0.5, force: true }); if (r.v !== "allow") gsap.fromTo(tok, { x: -5 }, { x: 0, duration: 0.4, ease: "elastic.out(1.2,0.35)" }); } });
        gsap.from(row, { height: 0, opacity: 0, duration: 0.3 });
      }
      return r;
    }
    function all() {
      var my = ++busy, ok = 0; tally.textContent = ""; log.replaceChildren();
      S.samples.forEach(function (s, i) { setTimeout(function () { if (my !== busy) return; var r = send(s[0], true); if (r.v === s[1]) ok++; tally.textContent = ok + "/" + (i + 1) + " " + KD.t(S.asExpected); }, KD.reduced ? 0 : i * 170); });
    }
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") { busy++; send(input.value); } });
    input.value = "git push --force origin main";
    var chips = h("div.chips", S.samples.slice(0, 7).map(function (s) { return h("button.chip.mono", { type: "button", onclick: function () { busy++; input.value = s[0]; send(s[0]); } }, s[0]); }));
    KD.onLang(function () { if (tally.textContent) tally.textContent = tally.textContent.split(" ")[0] + " " + KD.t(S.asExpected); });
    return {
      el: h("section.cell.gate", h("h3.bench__h", S.guardH),
        h("div.gate__in", h("span.mono", { "aria-hidden": "true" }, "$"), input, KD.btn(S.run, function () { busy++; send(input.value); }, ".btn--solid")),
        chips, log, h("div.gate__foot", KD.btn(S.runAll, all), tally), h("p.note", S.guardNote)),
      start: all
    };
  }

  function breaker() {
    var W = 560, H = 300, L = 40, R = 14, T = 18, B = 30, HOURS = 24, TOP = 250;
    var st = { cut: 80, every: 30, t: -1, trip: null };
    function spend(x) { return x < 6 ? 2 * x : 12 + 2 * (x - 6) + 1.42 * Math.pow(x - 6, 1.7); }
    function X(x) { return L + x / HOURS * (W - L - R); }
    function Y(v) { return H - B - v / TOP * (H - T - B); }
    function path(a, b) { var d = ""; for (var x = a; x < b; x += 0.25) d += (d ? "L" : "M") + X(x).toFixed(1) + " " + Y(spend(x)).toFixed(1); return d + (d ? "L" : "M") + X(b).toFixed(1) + " " + Y(spend(b)).toFixed(1); }
    function tripAt() { var s = st.every / 60; for (var x = s; x <= HOURS; x += s) if (spend(x) >= st.cut) return x; return null; }

    var ghost = h("path.ch__ghost"), live = h("path.ch__live"), flat = h("path.ch__live"), limit = h("line.ch__limit", { x1: L, x2: W - R }), mark = h("rect.ch__mark", { width: 11, height: 11 }), cross = h("line.ch__cross", { y1: T, y2: H - B });
    var grid = h("g", [0, 50, 100, 150, 200, 250].map(function (v) { return [h("line.ch__grid", { x1: L, x2: W - R, y1: Y(v), y2: Y(v) }), h("text.ch__t", { x: L - 8, y: Y(v) + 4, "text-anchor": "end" }, String(v))]; }),
      [0, 6, 12, 18, 24].map(function (x) { return h("text.ch__t", { x: X(x), y: H - 9, "text-anchor": x === 24 ? "end" : "middle" }, String(x)); }));
    var g1 = h("text.ch__l", { x: X(20.6), y: Y(212), "text-anchor": "end" }, S.uncapped), g2 = h("text.ch__l", { "text-anchor": "end" }, S.capped);
    var svg = h("svg.ch", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": S.breakH }, grid, ghost, live, flat, limit, cross, g1, g2, mark);
    var grip = h("div.ch__grip", { "aria-hidden": "true" }, h("span")), tip = h("div.ch__tip", { "aria-hidden": "true" });
    var plot = h("div.ch__box", svg, grip, tip), say = h("p.verdict", { role: "status" });
    var cutR = KD.range({ label: S.cutoff, min: 40, max: 160, step: 5, value: 80, detent: 100, format: function (v) { return v + "%"; }, onInput: function (v) { st.cut = v; reset(); } });
    var evR = KD.range({ label: S.interval, min: 5, max: 120, step: 5, value: 30, format: function (v) { return v + " " + KD.t(S.min); }, onInput: function (v) { st.every = v; reset(); } });
    var tw = null;
    function paint() {
      var x = st.t < 0 ? 0 : st.t, tr = tripAt(), hit = tr != null && x >= tr, stop = hit ? tr : x;
      limit.setAttribute("y1", Y(st.cut)); limit.setAttribute("y2", Y(st.cut));
      grip.style.top = Y(st.cut) / H * 100 + "%"; grip.firstChild.textContent = st.cut + "%";
      ghost.setAttribute("d", x > 0 ? path(0, x) : ""); live.setAttribute("d", x > 0 ? path(0, stop) : "");
      flat.setAttribute("d", hit ? "M" + X(tr) + " " + Y(spend(tr)) + "H" + X(x) : "");
      var my = Y(spend(stop)); mark.setAttribute("x", X(stop) - 5.5); mark.setAttribute("y", my - 5.5); mark.style.opacity = st.t < 0 ? 0 : 1;
      var done = x >= HOURS;
      g1.style.opacity = done ? 1 : 0; g2.style.opacity = done && hit ? 1 : 0; g2.setAttribute("x", X(HOURS)); g2.setAttribute("y", my + 20);
      svg.classList.toggle("is-hit", hit);
      say.textContent = KD.t(st.t < 0 ? S.idle : done || hit ? (tr == null ? S.idle : S.result(Math.round(spend(tr)), (Math.round(tr * 10) / 10).toString(), Math.round(spend(HOURS)))) : S.idle);
      if (hit && !st.hit) { st.hit = true; if (tw) KD.sfx("tap", { gain: 0.7 }); }
    }
    function reset() { if (tw) tw.kill(); tw = null; st.t = HOURS; st.hit = true; paint(); }
    function run() {
      if (tw) tw.kill(); st.t = 0; st.hit = false;
      if (KD.reduced) { st.t = HOURS; return paint(); }
      tw = gsap.to(st, { t: HOURS, duration: 2.6, ease: "none", onUpdate: paint });
    }
    // Crosshair readout
    plot.addEventListener("pointermove", function (e) {
      if (st.t < HOURS) return;
      var r = svg.getBoundingClientRect(), x = KD.clamp(((e.clientX - r.left) / r.width * W - L) / (W - L - R) * HOURS, 0, HOURS), tr = tripAt(), v = spend(x), c = tr != null && x > tr ? spend(tr) : v;
      cross.setAttribute("x1", X(x)); cross.setAttribute("x2", X(x)); plot.classList.add("is-hover");
      tip.style.left = X(x) / W * 100 + "%"; tip.classList.toggle("is-left", x > 14);
      tip.replaceChildren(h("b", Math.round(x) + " " + KD.t(S.hours)), h("span", KD.t(S.capped) + "  ", h("b", Math.round(c) + "%")), h("span", KD.t(S.uncapped) + "  ", h("b", Math.round(v) + "%")));
    });
    plot.addEventListener("pointerleave", function () { plot.classList.remove("is-hover"); });
    KD.onLang(paint); paint();
    return {
      el: h("section.cell.breaker", h("h3.bench__h", S.breakH), h("p.ch__axis", S.budget), plot, h("p.ch__axis.ch__axis--x", S.hours), say,
        h("div.two", cutR.el, evR.el), KD.btn(S.drill, run, ".btn--solid"), h("p.note", S.breakNote)),
      start: run,
      mount: function () {
        var from = 0;
        Draggable.create(document.createElement("div"), {
          type: "y", trigger: grip, cursor: "ns-resize", activeCursor: "ns-resize",
          onPress: function () { from = st.cut; gsap.set(this.target, { y: 0 }); this.update(); },
          onDrag: function () {
            var v = KD.clamp(Math.round((from - this.y / svg.getBoundingClientRect().height * H / (H - T - B) * TOP) / 5) * 5, 40, 160);
            if (v !== st.cut) { st.cut = v; cutR.set(v); KD.sfx("tick", { gain: 0.25, rate: 0.8 + v / 300 }); reset(); }
          }
        });
      }
    };
  }

  function roam() {
    var a = h("textarea.field", { rows: 3, maxlength: 90, "aria-label": S.roamA }), cipher = h("p.cipher.mono"), b = h("p.roam__b"), key = null, iv = null, data = null, typed = false, seq = 0;
    var sub = window.crypto && crypto.subtle, open = false;
    function hex(buf) { return [].map.call(new Uint8Array(buf), function (x) { return (x < 16 ? "0" : "") + x.toString(16); }).join(" "); }
    function seal() {
      if (!sub) { cipher.textContent = "AES-256"; return Promise.resolve(); }
      var my = ++seq;
      return Promise.resolve(key || sub.generateKey({ name: "AES-CTR", length: 256 }, false, ["encrypt", "decrypt"])).then(function (k) {
        key = k; var v = crypto.getRandomValues(new Uint8Array(16));
        return sub.encrypt({ name: "AES-CTR", counter: v, length: 64 }, k, new TextEncoder().encode(a.value)).then(function (d) { if (my !== seq) return; iv = v; data = d; cipher.textContent = hex(d); });
      });
    }
    function restore() {
      if (!data) return;
      sub.decrypt({ name: "AES-CTR", counter: iv, length: 64 }, key, data).then(function (d) {
        var s = new TextDecoder().decode(d); open = true; b.classList.add("is-open"); b.textContent = s; KD.sfx("lock", { gain: 0.4 });
        if (!KD.reduced) { var sp = SplitText.create(b, { type: "chars" }); gsap.from(sp.chars, { opacity: 0, stagger: 0.012, duration: 0.01, onComplete: function () { sp.revert(); } }); }
      });
    }
    function lock() { open = false; b.classList.remove("is-open"); b.textContent = KD.t(S.roamWait); }
    a.addEventListener("input", function () { typed = true; lock(); seal(); });
    function lang() { if (!typed) { a.value = KD.t(S.roamText); seal(); } if (!open || !typed) lock(); }
    KD.onLang(lang);
    return {
      el: h("section.cell.roam", h("h3.bench__h", S.roamH),
        h("div.roam__row", h("label.stack", h("span.lab", S.roamA), a), h("div.stack", h("span.lab", S.roamR), cipher), h("div.stack", h("span.lab", S.roamB), b, KD.btn(S.roamGo, restore))),
        h("p.note", S.roamNote)),
      mount: lang
    };
  }

  KD.bench("resilient-ops", function () {
    var g = guard(), b = breaker(), r = roam();
    return {
      body: h("div.bench.ops", g.el, b.el, r.el),
      mount: function () {
        b.mount(); r.mount();
        ScrollTrigger.create({ trigger: g.el, start: "top 65%", once: true, onEnter: g.start });
        ScrollTrigger.create({ trigger: b.el, start: "top 60%", once: true, onEnter: b.start });
      }
    };
  });
  KD.judge = judge;
})();
