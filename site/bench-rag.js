/* dual-rag: the same prompt against facts only, one merged index, and two split indexes.
   Passages move between columns with Flip so the ranking change is visible. */
(function () {
  "use strict";
  var KD = window.KD, h = KD.h, S = window.SITE.rag;
  var STOP = /^(the|a|an|is|did|how|go|it|of|in|and|on|at|i|me|to|was|then)$/;

  function tokens(s) {
    s = s.toLowerCase();
    var out = (s.match(/[a-z0-9]+/g) || []).filter(function (w) { return !STOP.test(w); }).map(function (w) { return w.replace(/(ed|s)$/, ""); });
    (s.match(/[\u3400-\u9fff]+/g) || []).forEach(function (run) { for (var i = 0; i < run.length - 1; i++) out.push(run.slice(i, i + 2)); });
    return out;
  }
  KD.bench("dual-rag", function () {
    var st = { q: 0, mode: "split" };
    var docs = S.styleDocs.map(function (d) { return { id: d.id, kind: "s", d: d }; }).concat(S.factDocs.map(function (d) { return { id: d.id, kind: "f", d: d }; }));
    docs.forEach(function (x) {
      x.bar = h("i"); x.num = h("span.mono");
      x.el = h("li.doc", { "data-kind": x.kind, "data-flip-id": x.id },
        x.kind === "s" ? h("div.doc__t", h("p.doc__cut", h("s", x.d.before)), h("p", x.d.after)) : h("div.doc__t", h("p", x.d.text)),
        h("div.doc__s", { "aria-hidden": "true" }, x.bar, x.num));
    });
    function text(x) { return x.kind === "s" ? KD.t(x.d.before) + " " + KD.t(x.d.after) : KD.t(x.d.text); }
    function score() {
      var bags = docs.map(function (x) { return tokens(text(x)); }), q = tokens(KD.t(S.queries[st.q].q));
      docs.forEach(function (x, i) {
        var set = new Set(bags[i]), v = 0, max = 0;
        new Set(q).forEach(function (w) { var df = bags.filter(function (b) { return b.indexOf(w) >= 0; }).length, idf = Math.log(1 + docs.length / (df || 1)); max += df ? idf : 0; if (set.has(w)) v += idf; });
        x.score = max ? v / max : 0;
      });
    }
    var left = h("ol.docs"), right = h("ol.docs"), lh = h("div.idx__h"), rh = h("div.idx__h"), li = h("section.idx", lh, left), ri = h("section.idx", rh, right);
    var out = h("p.draft__out"), marks = h("dl.draft__marks"), say = h("p.verdict", { role: "status" });
    var chips = h("div.chips", { role: "group", "aria-label": S.ask }, S.queries.map(function (q, i) { return h("button.chip", { type: "button", onclick: function () { st.q = i; KD.sfx("tap", { gain: 0.35 }); update(true); } }, q.q); }));
    var mode = KD.seg(S.mode, ["facts", "merged", "split"].map(function (m) { return { v: m, label: S.modes[m] }; }), st.mode, function (v) { st.mode = v; update(true); });

    function lay() {
      var by = function (a, b) { return b.score - a.score; };
      var s = docs.filter(function (x) { return x.kind === "s"; }).sort(by), f = docs.filter(function (x) { return x.kind === "f"; }).sort(by), all = docs.slice().sort(by);
      var merged = st.mode === "merged";
      grid.dataset.mode = st.mode;
      if (merged) { left.replaceChildren.apply(left, all.slice(0, 6).map(el)); right.replaceChildren(); }
      else { left.replaceChildren.apply(left, s.slice(0, 3).map(el)); right.replaceChildren.apply(right, f.slice(0, 3).map(el)); }
      lh.replaceChildren(h("strong", merged ? S.both : S.style), h("span", merged ? S.bothSub : st.mode === "facts" ? S.off : S.styleSub));
      rh.replaceChildren(h("strong", S.fact), h("span", S.factSub));
      li.classList.toggle("is-off", st.mode === "facts");
      docs.forEach(function (x) { x.bar.style.setProperty("--v", x.score); x.num.textContent = x.score.toFixed(2); x.el.classList.remove("is-used", "is-hot"); });
    }
    function el(x) { return x.el; }
    function write() {
      var q = S.queries[st.q][st.mode][KD.lang];
      out.replaceChildren.apply(out, q.map(function (seg) {
        if (!seg[1]) return document.createTextNode(seg[0]);
        var d = seg[2] && docs.find(function (x) { return x.id === seg[2]; });
        if (d) d.el.classList.add("is-used");
        return h("span.src", { "data-k": seg[1], title: S.legend[seg[1]], onpointerenter: function () { if (d) d.el.classList.add("is-hot"); }, onpointerleave: function () { if (d) d.el.classList.remove("is-hot"); } }, KD.phrase(seg[0]));
      }));
      var V = { facts: ["generic", "ok"], merged: ["mine", "bad"], split: ["mine", "ok"] }[st.mode];
      marks.replaceChildren(h("div", { "data-ok": String(V[0] === "mine") }, h("dt", S.voice), h("dd", S.v[V[0]])), h("div", { "data-ok": String(V[1] === "ok") }, h("dt", S.facts), h("dd", S.v[V[1]])));
      say.textContent = KD.t(S.say[st.mode]);
      var used = {}; S.queries[st.q][st.mode].en.forEach(function (s) { if (s[1]) used[s[1]] = 1; });
      legend.replaceChildren.apply(legend, ["f", "s", "x", "g"].filter(function (k) { return used[k]; }).map(function (k) { return h("li", { "data-k": k }, h("i", { "aria-hidden": "true" }), S.legend[k]); }));
    }
    function update(anim) {
      [].forEach.call(chips.children, function (c, i) { c.setAttribute("aria-pressed", String(i === st.q)); });
      score();
      var before = anim && !KD.reduced ? Flip.getState(docs.map(el)) : null;
      lay(); write();
      if (before) {
        Flip.from(before, { targets: docs.map(el), duration: 0.7, ease: "carry", stagger: 0.02, absolute: false, nested: true, onEnter: function (e) { return gsap.fromTo(e, { opacity: 0 }, { opacity: 1, duration: 0.4, delay: 0.25 }); } });
        var sp = out.querySelectorAll(".src"); gsap.fromTo(sp, { opacity: 0, y: 8 }, { opacity: 1, y: 0, stagger: 0.09, delay: 0.3, duration: 0.5 });
      }
    }
    var legend = h("ul.legend"), grid = h("div.rag__grid", li, ri);
    var body = h("div.bench.rag",
      h("div.bench__top", h("h3.bench__h", S.h), h("div.stack", h("span.lab", S.mode), mode.el)),
      h("div.rag__ask", h("span.lab", S.ask), chips),
      grid,
      h("div.draft", h("div.draft__main", h("span.lab", S.draft), out, legend), h("div.draft__side", marks, say)),
      h("p.note", S.note));
    KD.onLang(function () { update(false); }); update(false);
    return { body: body };
  });
})();
