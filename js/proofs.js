/* Interactive proofs. Each entry is mount(host, project) → { enter, leave, resize } and is looked up
   by the `proof` key of a project in data/profile.js. To add one, add a function here and name it there. */
(function () {
  "use strict";
  var SN = window.SN, UI = SN.ui, D = window.SN_PROOFS, $ = UI.$, $$ = UI.$$, L = UI.L, LA = UI.LA, esc = UI.esc, t = UI.t, IC = UI.icon, pad = UI.pad, clamp = UI.clamp;
  var NOOP = function () {};
  var PROOFS = SN.proofs = {};
  function on(el, ev, fn, o) { el.addEventListener(ev, fn, o); }
  function press(list, el) { list.forEach(function (b) { b.setAttribute("aria-pressed", String(b === el)); }); }
  function head(title, tail) { return '<header class="pf__h"><h3>' + title + "</h3>" + (tail || "") + "</header>"; }

  /* ================================================================ motion
     60fps master for playback, all-intra copy for scrubbing, and a title that re-lays itself out. */
  PROOFS.motion = function (host, p) {
    var M = p.media, R = M.reel, last = R.frames - 1, bars = M.waveform || [];
    var wave = '<svg aria-hidden="true" viewBox="0 0 ' + bars.length * 4 + ' 40" preserveAspectRatio="none"><path vector-effect="non-scaling-stroke" d="' + bars.map(function (v, i) { var h = 2 + v * .34; return "M" + (i * 4 + 2) + " " + (20 - h / 2).toFixed(1) + "v" + h.toFixed(1); }).join("") + '"/></svg>';
    host.innerHTML =
      '<div class="bay"><div class="bay__mon"><video class="bay__v" muted loop playsinline preload="none" poster="' + SN.resolve(M.poster) + '"' + LA({ "aria-label": ["18-second motion reel", "18 秒动效样片"] }) + '></video><video class="bay__s" muted playsinline preload="none" aria-hidden="true" tabindex="-1"></video></div>' +
      '<div class="bay__side"><p class="bay__f"><b>0000</b><span>/ ' + R.frames + " " + L("frames", "帧") + '</span></p>' +
      '<dl class="bay__src"><div><dt>' + L("Source", "片源") + '</dt><dd class="bay__name"></dd></div><div><dt>' + L("Last seek", "上次定位") + '</dt><dd class="bay__seek">' + L("drag the waveform", "拖动波形试试") + "</dd></div></dl>" +
      '<ol class="bay__ch">' + R.chapters.map(function (c, i) { return '<li><button type="button" data-ch="' + i + '"><b>' + (c.f / R.fps).toFixed(1) + "s</b>" + L(c.title) + "</button></li>"; }).join("") + "</ol></div>" +
      '<div class="bay__bar"><button type="button" class="ib bay__play"></button><div class="bay__track" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="' + last + '"' + LA({ "aria-label": ["Scrub the reel, frame by frame", "逐帧拖动样片"] }) + '><span class="bay__w">' + wave + '</span><span class="bay__w bay__w--on">' + wave + '</span><i class="bay__head"></i></div><button type="button" class="ib bay__snd"></button><button type="button" class="ib bay__full"' + LA({ "aria-label": ["Full screen", "全屏"], title: ["Full screen", "全屏"] }) + ">" + IC.full + "</button></div></div>" +
      '<div class="rig"><div class="rig__stage"><div class="rig__frame" data-ar="169"><i class="rig__bg"></i><span class="rig__mk"><i></i>' + L(SN.person.name) + '</span><div class="rig__title"></div><i class="rig__bar"></i><span class="rig__ar"></span></div></div>' +
      '<div class="rig__ctl"><div class="seg" role="group"' + LA({ "aria-label": ["Aspect ratio", "画幅"] }) + '><button type="button" data-ar="169" aria-pressed="true">16:9</button><button type="button" data-ar="11" aria-pressed="false">1:1</button><button type="button" data-ar="916" aria-pressed="false">9:16</button></div>' +
      '<label class="fld"><span>' + L("Your title", "你的标题") + '</span><input type="text" class="rig__in" maxlength="36" autocomplete="off" spellcheck="false"' + LA({ placeholder: ["Write once. Render every ratio.", "写一次，渲染每种画幅。"] }) + "></label>" +
      '<div class="rig__spring"><svg viewBox="0 0 120 64" preserveAspectRatio="none" aria-hidden="true"><path class="g" d="M0 16H120"/><path class="c" vector-effect="non-scaling-stroke"/></svg><div class="rig__knobs"><label><span>' + L("Stiffness", "刚度") + ' <b class="kv"></b></span><input type="range" class="kk" min="60" max="600" step="10" value="260"></label><label><span>' + L("Damping", "阻尼") + ' <b class="cv"></b></span><input type="range" class="cc" min="6" max="60" step="1" value="16"></label></div></div>' +
      '<p class="rig__out"></p></div></div>';

    /* -- transport -- */
    var v = $(".bay__v", host), s = $(".bay__s", host), track = $(".bay__track", host), play = $(".bay__play", host), snd = $(".bay__snd", host);
    var fEl = $(".bay__f b", host), name = $(".bay__name", host), seekEl = $(".bay__seek", host), chs = $$("[data-ch]", host), mon = $(".bay__mon", host);
    var want = !UI.REDUCED && !(navigator.connection && navigator.connection.saveData), active = false, drag = false, wantF = 0, busy = false, asked = 0;
    // Hold a clip in memory so a seek never waits on the network, and works on servers without byte ranges.
    function inMemory(el, path, then) {
      var url = SN.resolve(path);
      return fetch(url).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { el.src = URL.createObjectURL(b); }).catch(function () { if (!el.src) el.src = url; }).then(function () { el.preload = "auto"; if (then) then(); });
    }
    function load() {
      if (!v.src) { v.src = SN.resolve(M.video); v.preload = "auto"; }
      if (M.scrub && !s.ask) { s.ask = true; if (location.protocol === "file:") { s.src = SN.resolve(M.scrub); s.preload = "auto"; } else inMemory(s, M.scrub); }
    }
    on(v, "loadedmetadata", function () { // plain dev servers can't seek a stream: swap the master for a blob once
      if (v.kept || (v.seekable.length && v.seekable.end(v.seekable.length - 1) > 1)) return;
      v.kept = true; var at0 = v.currentTime, on0 = !v.paused; inMemory(v, M.video, function () { v.currentTime = at0; if (on0 && active) go(); });
    });
    on(s, "loadeddata", function () { pump(); });
    function show(f) {
      f = clamp(Math.round(f), 0, last);
      fEl.textContent = pad(f, 4); track.style.setProperty("--p", (f / last * 100).toFixed(3) + "%");
      track.setAttribute("aria-valuenow", f); track.setAttribute("aria-valuetext", (f / R.fps).toFixed(2) + " s");
      var k = 0; R.chapters.forEach(function (c, i) { if (c.f <= f) k = i; });
      chs.forEach(function (b, i) { b.setAttribute("aria-current", String(i === k)); });
    }
    function label() {
      var sc = mon.classList.contains("is-scrub");
      name.textContent = sc ? "1280×720 · all-intra" : R.width + "×" + R.height + " · " + R.fps + " fps";
      play.innerHTML = v.paused ? IC.play : IC.pause; play.setAttribute("aria-label", v.paused ? t("Play", "播放") : t("Pause", "暂停"));
      snd.innerHTML = v.muted ? IC.volOff : IC.volOn; snd.setAttribute("aria-label", v.muted ? t("Turn reel sound on", "打开样片声音") : t("Mute reel", "样片静音")); snd.title = snd.getAttribute("aria-label");
    }
    function go() { load(); var q = v.play(); if (q && q.catch) q.catch(NOOP); }
    // One seek in flight at a time: the newest wanted frame goes out as soon as the last one lands.
    function pump() {
      if (busy || !drag || s.readyState < 1) return;
      var tm = Math.min(wantF / R.fps, (s.duration || 18) - .001);
      if (Math.abs(s.currentTime - tm) < .012) return;
      busy = true; asked = performance.now(); s.currentTime = tm;
    }
    on(s, "seeked", function () { if (!busy) return; busy = false; seekEl.textContent = (performance.now() - asked).toFixed(0) + " ms"; pump(); });
    function toF(e) { var r = track.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1) * last; }
    on(track, "pointerdown", function (e) {
      if (!e.isPrimary || e.button > 0) return;
      load(); drag = true; track.setPointerCapture(e.pointerId); v.pause(); mon.classList.add("is-scrub"); wantF = toF(e); show(wantF); label(); UI.sfx.play("detent", .5); pump();
    });
    on(track, "pointermove", function (e) { if (!drag) return; wantF = toF(e); show(wantF); pump(); });
    on(track, "lostpointercapture", function () {
      if (!drag) return; drag = false; busy = false;
      v.currentTime = wantF / R.fps;
      var back = function () { mon.classList.remove("is-scrub"); label(); if (want && active) go(); };
      v.addEventListener("seeked", back, { once: true });
      if (v.readyState < 1) back();
    });
    on(track, "keydown", function (e) {
      var f = Math.round(v.currentTime * R.fps), st = e.shiftKey ? R.fps : 1;
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); toggle(); return; }
      if (e.key === "ArrowRight") f += st; else if (e.key === "ArrowLeft") f -= st; else if (e.key === "Home") f = 0; else if (e.key === "End") f = last; else return;
      e.preventDefault(); e.stopPropagation(); load(); want = false; v.pause(); f = clamp(f, 0, last); v.currentTime = f / R.fps + .001; show(f);
    });
    function toggle() { if (v.paused) { want = true; go(); } else { want = false; v.pause(); } }
    on(play, "click", toggle); on(v, "click", toggle);
    on(snd, "click", function () { v.muted = !v.muted; label(); });
    on($(".bay__full", host), "click", function () { load(); if (v.requestFullscreen) v.requestFullscreen().catch(NOOP); else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); });
    ["play", "pause", "volumechange"].forEach(function (e) { on(v, e, label); });
    chs.forEach(function (b) { on(b, "click", function () { load(); var f = R.chapters[+b.getAttribute("data-ch")].f; v.currentTime = f / R.fps + .001; show(f); want = true; go(); }); });
    if (v.requestVideoFrameCallback) { var tick = function (n, m) { if (!drag) show(m.mediaTime * R.fps); v.requestVideoFrameCallback(tick); }; v.requestVideoFrameCallback(tick); }
    else on(v, "timeupdate", function () { if (!drag) show(v.currentTime * R.fps); });

    /* -- title rig: measure the new layout, then let one spring carry every part there -- */
    var stage = $(".rig__stage", host), frame = $(".rig__frame", host), title = $(".rig__title", host), input = $(".rig__in", host), kk = $(".kk", host), cc = $(".cc", host), ar = "169", sp;
    var NAMES = { "169": ["16:9", 16 / 9], "11": ["1:1", 1], "916": ["9:16", 9 / 16] };
    function words() {
      var str = input.value.trim() || t("Write once. Render every ratio.", "写一次，渲染每种画幅。");
      return /[\u3400-\u9fff]/.test(str) ? UI.phrases(str) : str.split(/\s+/);
    }
    function setWords() { var cjk = /[\u3400-\u9fff]/.test(input.value || t("a", "中")); title.classList.toggle("is-cjk", cjk); title.innerHTML = words().map(function (w) { return '<span class="rig__w">' + esc(w) + "</span>"; }).join(""); }
    function lay() {
      var SW = stage.clientWidth, SH = stage.clientHeight, r = NAMES[ar][1], h = Math.min(SH, SW / r), w = h * r;
      if (!SW || !SH) return;
      frame.style.width = Math.round(w) + "px"; frame.style.height = Math.round(h) + "px"; frame.setAttribute("data-ar", ar);
      $(".rig__ar", host).textContent = NAMES[ar][0];
      var lo = 8, hi = h * .5, maxH = h * (ar === "916" ? .6 : .56), maxW = title.clientWidth;
      for (var i = 0; i < 9; i++) { var mid = (lo + hi) / 2; title.style.fontSize = mid + "px"; if (title.scrollHeight <= maxH && title.scrollWidth <= maxW + 1) lo = mid; else hi = mid; }
      title.style.fontSize = lo.toFixed(1) + "px";
    }
    function spring() {
      sp = UI.spring(+kk.value, +cc.value);
      $(".kv", host).textContent = kk.value; $(".cv", host).textContent = cc.value;
      $(".rig__spring .c", host).setAttribute("d", sp.pts.map(function (y, i) { return (i ? "L" : "M") + (i * 2) + " " + (62 - y * 46).toFixed(1); }).join(""));
      $(".rig__out", host).innerHTML = "<span>ζ <b>" + sp.zeta.toFixed(2) + "</b></span><span>" + t("overshoot", "过冲") + " <b>" + Math.round(sp.over * 100) + "%</b></span><span>" + t("settles in", "稳定用时") + " <b>" + sp.ms + " ms</b></span>";
    }
    function relayout(change) {
      if (UI.REDUCED || !window.Flip || !window.CustomEase) { change(); lay(); return; }
      var parts = $$(".rig__bg, .rig__mk, .rig__w, .rig__bar, .rig__ar", frame), st = window.Flip.getState(parts);
      window.Flip.killFlipsOf(parts, true); change(); lay();
      window.Flip.from(st, { duration: sp.ms / 1000, ease: window.CustomEase.create("rig", sp.path), scale: true, stagger: .022 });
    }
    $$("[data-ar]", $(".rig__ctl", host)).forEach(function (b, i, all) { on(b, "click", function () { if (ar === b.getAttribute("data-ar")) return; press(all, b); UI.sfx.play("tap"); relayout(function () { ar = b.getAttribute("data-ar"); }); }); });
    on(input, "input", function () { setWords(); lay(); });
    [kk, cc].forEach(function (x) { on(x, "input", spring); on(x, "change", function () { var o = ["169", "11", "916"], n = o[(o.indexOf(ar) + 1) % 3]; press($$(".rig__ctl [data-ar]", host), $('.rig__ctl [data-ar="' + n + '"]', host)); relayout(function () { ar = n; }); }); });
    UI.onLang(function () { label(); spring(); setWords(); lay(); });
    spring(); setWords(); label(); show(0);
    return {
      enter: function () { active = true; load(); if (want) go(); lay(); },
      leave: function () { active = false; v.pause(); },
      resize: lay
    };
  };

  /* =============================================================== grading
     Append-only: a review is written against take n and nothing can address it again. */
  PROOFS.grading = function (host) {
    var G = D.grading, S;
    var STATES = [["Draft", "草稿"], ["Submitted", "已提交"], ["Graded", "已评"]];
    function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return ("0000000" + (h >>> 0).toString(16)).slice(-8); }
    function glyph(n) { var d = ""; for (var i = 0; i < 44; i++) { var gap = n === 2 && i > 18 && i < 25, h = gap ? 1.5 : 3 + 15 * Math.abs(Math.sin(i * .62 + n) * Math.cos(i * .21)); d += "M" + (i * 4 + 2) + " " + (11 - h / 2).toFixed(1) + "v" + h.toFixed(1); } return '<svg class="tk__w" viewBox="0 0 176 22" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="' + d + '"/></svg>'; }
    function reset() { S = { takes: [{ n: 1, state: 0, review: null }], log: [], grade: "S3", note: null, refused: 0 }; }
    host.innerHTML = head(L("Submit, grade, resubmit. Then try to break it.", "提交、听评、再提交，然后试试能不能改坏它。"), '<button type="button" class="tb gr__reset">' + IC.replay + L("Start over", "重来") + "</button>") +
      '<div class="gr__lanes"></div><div class="gr__panes"><section class="gr__p gr__stu"><h4>' + L("Student · Mini Program", "学生 · 小程序") + '</h4><div class="gr__takes"></div><div class="gr__act"></div></section><section class="gr__p gr__tea"><h4>' + L("Teacher · grading console", "老师 · 听评后台") + '</h4><div class="gr__desk"></div></section></div>' +
      '<div class="gr__log"><h4>' + L("Review ledger, append-only", "评语账本，只增不改") + '</h4><ol aria-live="polite"></ol></div>';
    var lanes = $(".gr__lanes", host), takes = $(".gr__takes", host), act = $(".gr__act", host), desk = $(".gr__desk", host), log = $(".gr__log ol", host);
    function pending() { return S.takes.filter(function (k) { return k.state === 1; })[0]; }
    function write(kind, who, what, tail) { S.log.push({ kind: kind, who: who, what: what, tail: tail || "" }); }
    function submit() {
      var k = S.takes[S.takes.length - 1];
      if (k.state === 2) { k = { n: k.n + 1, state: 0, review: null }; S.takes.push(k); }
      k.state = 1; S.note = null; S.grade = k.n > 1 ? "S5" : "S3";
      write("in", ["student", "学生"], ["submits take #" + k.n, "提交第 " + k.n + " 次练习"], "take/" + k.n);
      UI.sfx.play("settle"); draw();
    }
    function grade() {
      var k = pending(); if (!k) return;
      var note = S.note == null ? null : S.note.trim(), n = note ? [note, note] : G.notes[Math.min(k.n, 2) - 1];
      // Frozen, on a property that can't be reassigned: later code has no way to write here.
      Object.defineProperty(k, "review", { value: Object.freeze({ grade: S.grade, note: Object.freeze(n), fp: hash("take/" + k.n + "|" + S.grade + "|" + n[0]) }), writable: false });
      k.state = 2; S.note = null;
      write("ok", ["teacher", "老师"], ["grades take #" + k.n + " " + S.grade, "给第 " + k.n + " 次练习评 " + S.grade], "take/" + k.n + " ← " + k.review.fp);
      UI.sfx.play("tap"); draw();
    }
    function attack() {
      var k = S.takes[0]; if (!k.review) return;
      var before = k.review.fp, refused = 0;
      try { k.review.grade = "S1"; } catch (e) { refused++; }          // both writes really run, and throw
      try { k.review = { grade: "S1", note: ["", ""] }; } catch (e) { refused++; }
      var after = hash("take/1|" + k.review.grade + "|" + k.review.note[0]); // recomputed from what is stored now
      S.refused += refused;
      write("no", ["system", "系统"], ["overwrite of take #1 refused, fingerprint " + (before === after ? "unchanged" : "CHANGED"), "拒绝覆盖第 1 次评语，指纹" + (before === after ? "未变" : "已变")], before + " = " + after);
      UI.sfx.play("detent"); draw("shake");
    }
    function draw(fx) {
      var cur = S.takes[S.takes.length - 1], pend = pending();
      lanes.innerHTML = [1, 2].map(function (n) {
        var k = S.takes.filter(function (x) { return x.n === n; })[0];
        return '<div class="ln' + (k ? "" : " is-off") + '"><b>' + t("Take #" + n, "第 " + n + " 次") + "</b>" + STATES.map(function (st, i) { return '<span class="ln__s' + (k && k.state === i ? " is-on" : k && k.state > i ? " is-past" : "") + '"><i></i>' + esc(t(st)) + "</span>"; }).join("") + '<em>' + (k && k.review ? IC.lock + "<code>" + k.review.fp + "</code>" : "") + "</em></div>";
      }).join("");
      takes.innerHTML = S.takes.slice(0, 3).map(function (k) {
        return '<div class="tk tk--' + k.state + '"><p class="tk__h"><b>' + esc(t("Take #" + k.n, "第 " + k.n + " 次练习")) + "</b><span>" + (k.state === 2 ? '<strong>' + k.review.grade + "</strong>" : esc(k.state === 1 ? t("waiting for review", "等待听评") : t("not sent yet", "尚未提交"))) + "</span></p>" + glyph(k.n) + (k.review ? '<p class="tk__n">' + esc(t(k.review.note)) + "</p>" : k.state === 0 ? '<p class="tk__q">' + esc(t(G.line)) + "</p>" : "") + "</div>";
      }).join("");
      var canSend = !pend && S.takes.length < 3 && !(S.takes.length === 2 && cur.state === 2);
      act.innerHTML = canSend ? '<button type="button" class="btn btn--p gr__send">' + esc(cur.state === 0 ? t("Submit take #1", "提交第 1 次练习") : t("Submit take #2", "提交第 2 次练习")) + "</button>" : '<p class="gr__hint">' + esc(pend ? (pend.n > 1 ? t("Take #1 keeps its grade while #2 waits.", "第 2 次还在等，第 1 次的评级一直都在。") : t("Sent. Grade it in the console.", "已提交，去后台听评吧。")) : t("Two takes, two reviews, nothing lost.", "两次练习，两条评语，一条没丢。")) + "</p>";
      desk.innerHTML = pend ?
        '<p class="gr__now">' + esc(t("In the queue: take #" + pend.n, "待听评：第 " + pend.n + " 次练习")) + '</p><div class="seg seg--g" role="group" aria-label="' + esc(t("Grade", "评级")) + '">' + G.grades.map(function (g) { return '<button type="button" data-g="' + g + '" aria-pressed="' + (g === S.grade) + '">' + g + "</button>"; }).join("") + '</div><label class="fld"><span>' + esc(t("Note for take #" + pend.n, "给第 " + pend.n + " 次的评语")) + '</span><textarea rows="2" maxlength="80">' + esc(S.note == null ? t(G.notes[Math.min(pend.n, 2) - 1]) : S.note) + '</textarea></label><button type="button" class="btn btn--p gr__ret">' + esc(t("Return feedback", "发回评语")) + "</button>" :
        '<p class="gr__now">' + esc(t("Queue is empty", "没有待听评的练习")) + '</p><p class="gr__hint">' + esc(S.takes[0].review ? t("Take #1 is graded and locked.", "第 1 次练习已评级并锁定。") : t("Waiting for the student’s first take.", "等学生提交第一次练习。")) + "</p>";
      if (S.takes[0].review) desk.innerHTML += '<button type="button" class="btn gr__atk' + (fx === "shake" ? " is-no" : "") + '">' + IC.lock + esc(t("Try to overwrite take #1’s review", "试着覆盖第 1 次的评语")) + "</button>";
      log.innerHTML = S.log.length ? S.log.slice(-4).map(function (x, i, a) { return '<li class="lg--' + x.kind + (i === a.length - 1 ? " is-new" : "") + '"><b>' + pad(S.log.length - a.length + i + 1, 3) + "</b><span>" + esc(t(x.who)) + "</span><span>" + esc(t(x.what)) + "</span><code>" + esc(x.tail) + "</code></li>"; }).join("") : '<li class="lg--e"><span>' + esc(t("No entries yet. Submit the first take.", "还没有记录，先提交第一次练习。")) + "</span></li>";
    }
    on(host, "click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.matches(".gr__send")) submit(); else if (b.matches(".gr__ret")) grade(); else if (b.matches(".gr__atk")) attack();
      else if (b.matches(".gr__reset")) { reset(); draw(); UI.sfx.play("tap"); }
      else if (b.hasAttribute("data-g")) { S.grade = b.getAttribute("data-g"); press($$("[data-g]", host), b); UI.sfx.play("detent"); return; }
      else return;
      var nx = $(".gr__send, .gr__ret, .gr__atk", host); if (nx && !host.contains(document.activeElement)) nx.focus({ preventScroll: true });
    });
    on(host, "input", function (e) { if (e.target.matches("textarea")) S.note = e.target.value; });
    UI.onLang(function () { draw(); });
    reset(); draw();
    return { enter: NOOP, leave: NOOP, resize: NOOP };
  };

  /* =============================================================== cadence
     Same words, same total length. A spreads the time evenly, B spends it. */
  PROOFS.cadence = function (host, p) {
    var base = p.spec.beats, gap = base[1].gap, depth = 1, mode = "b", player = null;
    host.innerHTML = head('<span lang="zh-Hans" class="cd__line">一套代码，渲染到每一块屏幕。</span><small class="cd__gloss" data-only="en">' + esc(p.spec.gloss.en) + "</small>", '<button type="button" class="tb cd__snd"></button>') +
      '<div class="cd__top"><div class="seg" role="group"' + LA({ "aria-label": ["Version", "版本"] }) + '><button type="button" data-m="a" aria-pressed="false">A · ' + L("Uniform", "均匀停顿") + '</button><button type="button" data-m="b" aria-pressed="true">B · ' + L("Directed", "导演过的") + '</button></div><button type="button" class="btn btn--p cd__play"></button><p class="cd__sum"></p></div>' +
      '<div class="cd__tracks"><div class="cd__t" data-t="a"></div><div class="cd__t" data-t="b"></div><i class="cd__ph"></i></div><div class="cd__axis"></div>' +
      '<div class="cd__ctl"><label><span>' + L("Pause after 代码", "“代码”后停顿") + ' <b class="gv"></b></span><input type="range" class="gg" min="0" max="480" step="20" value="' + gap + '"></label><label><span>' + L("Pitch contour", "音高起伏") + ' <b class="dv"></b></span><input type="range" class="dd" min="0" max="140" step="10" value="100"></label></div>' +
      (p.media && p.media.a && p.media.b ? '<div class="cd__rec">' + ["a", "b"].map(function (k) { return "<div><p>" + L(p.media[k + "Label"]) + '</p><audio controls preload="none" src="' + SN.resolve(p.media[k]) + '"></audio></div>'; }).join("") + "</div>" : "") +   // real recordings, once data/profile.js has both paths
      '<div class="cd__ssml"><div><span>' + L("What the TTS engine receives (SSML)", "发给 TTS 引擎的标记（SSML）") + '</span><button type="button" class="tb cd__copy">' + IC.copy + '<span class="cd__cl"></span></button></div><pre tabindex="0"></pre></div>';
    var tr = { a: $('[data-t="a"]', host), b: $('[data-t="b"]', host) }, ph = $(".cd__ph", host), playB = $(".cd__play", host), snd = $(".cd__snd", host);
    function directed() { return base.map(function (b, i) { var m = (b.p[0] + b.p[1]) / 2, c = .5; return { w: b.w, d: b.d, gap: i === 1 ? gap : b.gap, s: b.s, p: [c + (b.p[0] - c) * depth, c + (b.p[1] - c) * depth], m: m }; }); }
    function uniform() { // the same total, divided evenly between words and between pauses
      var pl = SN.beatPlan(directed()), words = base.reduce(function (n, b) { return n + b.d; }, 0), n = base.length;
      return base.map(function (b) { return { w: b.w, d: words / n, gap: (pl.total - words) / n, s: false, p: [.5, .5] }; });
    }
    function beats(m) { return m === "a" ? uniform() : directed(); }
    function row(m) {
      var pl = SN.beatPlan(beats(m)), T = pl.total, path = "", cells = "";
      pl.items.forEach(function (it) {
        var x0 = it.t0 / T * 1000, x1 = it.t1 / T * 1000, y0 = 54 - it.b.p[0] * 44, y1 = 54 - it.b.p[1] * 44;
        path += "M" + x0.toFixed(1) + " " + y0.toFixed(1) + "C" + (x0 + (x1 - x0) * .4).toFixed(1) + " " + y0.toFixed(1) + " " + (x0 + (x1 - x0) * .6).toFixed(1) + " " + y1.toFixed(1) + " " + x1.toFixed(1) + " " + y1.toFixed(1);
        cells += '<span class="cd__b' + (it.b.s ? " is-s" : "") + '" data-a="' + it.t0 + '" data-z="' + it.t1 + '" style="left:' + (it.t0 / T * 100).toFixed(3) + "%;width:" + (it.b.d / T * 100).toFixed(3) + '%"><b lang="zh-Hans">' + it.b.w + "</b><small>" + Math.round(it.b.d) + "</small></span>";
        if (it.b.gap >= 30) cells += '<span class="cd__g' + (m === "b" && it.i === 1 ? " is-k" : "") + '" style="left:' + (it.t1 / T * 100).toFixed(3) + "%;width:" + (it.b.gap / T * 100).toFixed(3) + '%"><small>' + Math.round(it.b.gap) + "</small></span>";
      });
      return '<p class="cd__tl"><b>' + m.toUpperCase() + "</b>" + esc(m === "a" ? t("Uniform", "均匀停顿") : t("Directed", "导演过的")) + '</p><div class="cd__row"><svg viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="' + path + '"/></svg>' + cells + "</div>";
    }
    function ssml() {
      var pl = beats(mode), out = "<speak>\n";
      if (mode === "a") return "<speak>\n  " + pl.map(function (b) { return b.w; }).join('<break time="' + Math.round(pl[0].gap) + 'ms"/>') + "\n</speak>";
      out += pl.map(function (b) {
        var st = Math.round((((b.p[0] + b.p[1]) / 2) - .5) * 60), rate = Math.round(430 / b.d * 100), at = ' pitch="' + (st >= 0 ? "+" : "") + st + '%" rate="' + rate + '%"';
        return "  <prosody" + at + ">" + (b.s ? '<emphasis level="moderate">' + b.w + "</emphasis>" : b.w) + "</prosody>" + (b.gap ? '\n  <break time="' + b.gap + 'ms"/>' : "");
      }).join("\n");
      return out + "\n</speak>";
    }
    function draw() {
      ["a", "b"].forEach(function (m) { tr[m].innerHTML = row(m); tr[m].classList.toggle("is-on", m === mode); });
      var T = SN.beatPlan(beats("b")).total;
      $(".gv", host).textContent = gap + " ms"; $(".dv", host).textContent = Math.round(depth * 100) + "%";
      $(".cd__axis", host).innerHTML = [0, 500, 1000, 1500, 2000, 2500, 3000].filter(function (x) { return x <= T; }).map(function (x) { return '<span style="left:' + (x / T * 100).toFixed(2) + '%">' + (x / 1000).toFixed(1) + "s</span>"; }).join("");
      $(".cd__sum", host).textContent = t("Both run " + T.toLocaleString("en") + " ms", "两版总长同为 " + T.toLocaleString("en") + " ms");
      $(".cd__ssml pre", host).textContent = ssml();
      ui();
    }
    function ui() {
      playB.innerHTML = (player ? IC.pause : IC.play) + "<span>" + esc(player ? t("Stop", "停止") : t("Play the beat", "播放节奏")) + "</span>";
      snd.innerHTML = (UI.sfx.on ? IC.volOn : IC.volOff) + "<span>" + esc(UI.sfx.on ? t("Beats audible", "节拍有声") : t("Sound is off", "声音已关")) + "</span>"; snd.setAttribute("aria-pressed", String(UI.sfx.on));
      $(".cd__cl", host).textContent = t("Copy", "复制");
      $$("[data-only]", host).forEach(function (x) { x.hidden = x.getAttribute("data-only") !== UI.lang; });
    }
    function stop() { if (player) player.stop(); }
    function run() {
      var m = mode, cells = $$(".cd__b", tr[m]), T = SN.beatPlan(beats(m)).total;
      player = SN.playBeats(beats(m), function (ms) {
        var r = $(".cd__row", tr[m]), w = r.offsetWidth;
        ph.style.opacity = 1; ph.style.transform = "translate(" + (r.offsetLeft + ms / T * w).toFixed(1) + "px," + r.offsetTop + "px)"; ph.style.height = r.offsetHeight + "px";
        cells.forEach(function (c) { c.classList.toggle("is-now", ms >= +c.getAttribute("data-a") && ms < +c.getAttribute("data-z")); });
      }, function () { player = null; ph.style.opacity = 0; cells.forEach(function (c) { c.classList.remove("is-now"); }); ui(); }, function (it) { UI.sfx.play(it.b.s ? "tap" : "detent", it.b.s ? 1.6 : 1); });
      ui();
    }
    on(playB, "click", function () { if (player) stop(); else run(); });
    on(snd, "click", function () { UI.sfx.set(!UI.sfx.on); });
    UI.sfx.onChange(ui);
    $$("[data-m]", host).forEach(function (b, i, all) { on(b, "click", function () { stop(); mode = b.getAttribute("data-m"); press(all, b); UI.sfx.play("tap"); draw(); }); });
    on($(".gg", host), "input", function (e) { stop(); gap = +e.target.value; draw(); });
    on($(".dd", host), "input", function (e) { stop(); depth = +e.target.value / 100; draw(); });
    on($(".cd__copy", host), "click", async function () { var ok = await UI.copy($(".cd__ssml pre", host).textContent); $(".cd__cl", host).textContent = ok ? t("Copied", "已复制") : t("Select the text to copy", "请手动选中复制"); });
    UI.onLang(function () { stop(); draw(); });
    draw();
    return { enter: NOOP, leave: stop, resize: NOOP };
  };

  /* ============================================================= guardrail */
  PROOFS.guardrail = function (host) {
    var P = D.policy, SP = P.spend, V = { deny: [IC.no, ["Blocked", "拦截"]], ask: [IC.ask, ["Asks first", "先确认"]], allow: [IC.ok, ["Allowed", "放行"]] };
    function judge(cmd) { for (var i = 0; i < P.rules.length; i++) if (P.rules[i].re.test(cmd)) return { v: P.rules[i].verdict, r: P.rules[i], n: i + 1 }; return { v: "allow", r: null, n: P.rules.length }; }
    host.innerHTML = '<section class="gd__pol">' + head(L("Give the agent a command", "替智能体下一条命令")) +
      '<form class="gd__f"><span aria-hidden="true">$</span><input type="text" value="' + esc(P.presets[0]) + '" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="120"' + LA({ "aria-label": ["Command to check", "要检查的命令"] }) + '><button type="submit" class="btn btn--p">' + L("Judge", "判定") + '</button></form><div class="gd__pre">' + P.presets.map(function (c) { return '<button type="button" data-c="' + esc(c) + '">' + esc(c.length > 30 ? c.slice(0, 15) + "…" : c) + "</button>"; }).join("") + '</div><div class="gd__v" aria-live="polite"></div>' +
      '<div class="gd__suite"><div class="gd__sh"><b class="gd__n"></b><span class="gd__sl"></span><button type="button" class="btn gd__run">' + IC.replay + L("Run all 34", "跑完 34 项") + '</button></div><div class="gd__cells">' + P.cases.map(function (c, i) { return '<button type="button" data-i="' + i + '" class="is-' + c[1] + '" title="' + esc(c[0]) + '"><span class="vh">' + esc(c[0]) + "</span></button>"; }).join("") + "</div></div></section>" +
      '<section class="gd__sp">' + head(L("Spend breaker drill", "账单熔断演练"), '<span class="gd__st"></span>') + '<div class="gd__plot"><svg viewBox="0 0 300 150" preserveAspectRatio="none" aria-hidden="true"><path class="wl"/><path class="cl"/><path class="ar"/><path class="ln" vector-effect="non-scaling-stroke"/></svg><span class="gd__cap"></span><span class="gd__warn"></span><i class="gd__dot"></i></div><p class="gd__read"></p>' +
      '<label class="gd__rate"><span>' + L("Burn rate", "烧钱速度") + ' <b class="rv"></b></span><input type="range" class="rr" min="' + SP.min + '" max="' + SP.max + '" step="1" value="' + SP.rate + '"></label><button type="button" class="btn btn--p gd__go"></button><p class="gd__note">' + L("Sample amounts, simulated clock: one second is ten minutes.", "金额为示例，时钟为模拟：1 秒等于 10 分钟。") + "</p></section>";
    var inp = $(".gd__f input", host), out = $(".gd__v", host), cells = $$(".gd__cells button", host), nEl = $(".gd__n", host), sl = $(".gd__sl", host), res = null, timer = 0;
    function showV(cmd) {
      var j = judge(cmd), v = V[j.v];
      out.className = "gd__v is-" + j.v;
      out.innerHTML = '<p class="gd__vh"><i>' + v[0] + "</i><b>" + esc(t(v[1])) + "</b><code>" + (j.r ? j.r.id + " · " + j.r.hook : t("no rule matched", "没有命中规则")) + "</code></p><p>" + (j.r ? "<strong>" + esc(t(j.r.name)) + "</strong> " + esc(t(j.r.why)) : esc(t("Checked against all " + P.rules.length + " rules, then handed to the tool.", "对照全部 " + P.rules.length + " 条规则检查后，交给工具执行。"))) + "</p>";
    }
    function suite() { nEl.textContent = (res ? res.ok : "–") + "/" + P.cases.length; sl.textContent = res ? t("sample cases as expected, " + res.ms + " ms", "项示例符合预期，用时 " + res.ms + " ms") : t("sample cases, press run", "项示例，点击运行"); }
    function runAll(quiet) {
      var t0 = performance.now(), got = P.cases.map(function (c) { return judge(c[0]).v === c[1]; }), ms = (performance.now() - t0).toFixed(2);
      clearInterval(timer); cells.forEach(function (c) { c.classList.remove("is-done", "is-bad"); });
      var i = 0, mark = function () { cells[i].classList.add(got[i] ? "is-done" : "is-bad"); i++; };
      if (UI.REDUCED || quiet) { while (i < cells.length) mark(); } else timer = setInterval(function () { mark(); if (i % 6 === 0) UI.sfx.play("detent", .5); if (i >= cells.length) { clearInterval(timer); UI.sfx.play("lock"); } }, 22);
      res = { ok: got.filter(Boolean).length, ms: ms }; suite();
    }
    on($(".gd__f", host), "submit", function (e) { e.preventDefault(); showV(inp.value.trim()); UI.sfx.play("tap"); });
    on(inp, "input", function () { showV(inp.value.trim()); });
    on(host, "click", function (e) { var b = e.target.closest("button"); if (!b) return; if (b.hasAttribute("data-c")) inp.value = b.getAttribute("data-c"); else if (b.hasAttribute("data-i")) inp.value = P.cases[+b.getAttribute("data-i")][0]; else return; showV(inp.value); UI.sfx.play("detent"); });
    on($(".gd__run", host), "click", function () { runAll(); });

    /* -- breaker -- */
    var raf = 0, sim, MAXY = 24;
    function fresh() { sim = { h: 0, usd: 0, pts: [[0, 0]], open: false, warned: false, run: false, refused: 0 }; }
    var go = $(".gd__go", host), st = $(".gd__st", host), rr = $(".rr", host), plot = $(".gd__plot", host);
    function X(h) { return h / span() * 300; } function Y(u) { return 146 - u / MAXY * 140; } function span() { return Math.max(1.6, sim.h * 1.12, 1.35 * SP.cap / +rr.value); }
    function paint() {
      var line = sim.pts.map(function (q, i) { return (i ? "L" : "M") + X(q[0]).toFixed(1) + " " + Y(q[1]).toFixed(1); }).join("");
      $(".ln", host).setAttribute("d", line); $(".ar", host).setAttribute("d", line + "L" + X(sim.h).toFixed(1) + " 146L0 146Z");
      $(".cl", host).setAttribute("d", "M0 " + Y(SP.cap) + "H300"); $(".wl", host).setAttribute("d", "M0 " + Y(SP.cap * SP.warn) + "H300");
      var cap = $(".gd__cap", host), wn = $(".gd__warn", host), dot = $(".gd__dot", host);
      cap.style.top = Y(SP.cap) / 1.5 + "%"; wn.style.top = Y(SP.cap * SP.warn) / 1.5 + "%"; dot.style.left = X(sim.h) / 3 + "%"; dot.style.top = Y(sim.usd) / 1.5 + "%";
      cap.textContent = t("cutoff", "熔断线") + " $" + SP.cap; wn.textContent = t("warning", "预警线") + " $" + SP.cap * SP.warn;
      host.classList.toggle("is-open", sim.open);
      st.className = "gd__st is-" + (sim.open ? "deny" : sim.warned ? "ask" : "allow");
      st.innerHTML = (sim.open ? IC.no : sim.warned ? IC.ask : IC.ok) + esc(sim.open ? t("Tripped", "已熔断") : sim.warned ? t("Warning", "预警") : t("Armed", "待命"));
      $(".rv", host).textContent = "$" + rr.value + t("/h", "/小时");
      $(".gd__read", host).innerHTML = "<b>$" + sim.usd.toFixed(2) + "</b> " + esc(sim.open ? t("stopped after " + hm(sim.h) + ". " + sim.refused + " later requests refused.", "用时 " + hm(sim.h) + " 切断，之后拒绝了 " + sim.refused + " 次请求。") : t("spent in " + hm(sim.h), "已花费，用时 " + hm(sim.h)));
      go.textContent = sim.run ? t("Stop the drill", "停止演练") : sim.open ? t("Re-arm and drill again", "复位并再演练一次") : t("Start the drill", "开始演练");
    }
    function hm(h) { var m = Math.round(h * 60); return Math.floor(m / 60) + "h " + pad(m % 60) + "m"; }
    function drill() {
      fresh(); sim.run = true; rr.disabled = true; var prev = performance.now(), after = 0;
      (function step(now) {
        now = performance.now(); var dt = Math.min(.1, (now - prev) / 1000); prev = now;
        var steps = Math.max(1, Math.round(dt * 10)); // the breaker polls once per simulated minute
        if (!sim.open) for (var i = 0; i < steps && !sim.open; i++) {
          sim.h += 1 / 60; sim.usd += +rr.value / 60;
          if (!sim.warned && sim.usd >= SP.cap * SP.warn) { sim.warned = true; UI.sfx.play("detent"); }
          if (sim.usd >= SP.cap) { sim.open = true; UI.sfx.play("lock"); }
          sim.pts.push([sim.h, sim.usd]);
        } else { after += dt; sim.h += dt / 6; sim.pts.push([sim.h, sim.usd]); sim.refused = Math.min(9, Math.floor(after * 5)); }
        if (after > 1.9) { sim.run = false; rr.disabled = false; paint(); return; }
        paint(); if (sim.run) raf = requestAnimationFrame(step);
      })();
    }
    function halt() { cancelAnimationFrame(raf); if (sim.run) { sim.run = false; rr.disabled = false; paint(); } }
    on(go, "click", function () { UI.sfx.play("tap"); if (sim.run) halt(); else drill(); });
    on(rr, "input", function () { if (!sim.run) { fresh(); paint(); } });
    UI.onLang(function () { showV(inp.value.trim()); suite(); paint(); });
    var first = true; fresh(); paint(); showV(inp.value); suite();
    return { enter: function () { if (first) { first = false; runAll(); } }, leave: halt, resize: NOOP };
  };

  /* ============================================================= retrieval */
  PROOFS.retrieval = function (host, p) {
    var R = D.retrieval, split = true, q = null, qi = 0, TOTAL = parseInt(p.facts[0].value, 10) || 531;
    host.innerHTML = head(L("Ask for a paragraph", "让它写一段"), '<div class="seg" role="group"' + LA({ "aria-label": ["Index layout", "索引结构"] }) + '><button type="button" data-sp="1" aria-pressed="true">' + L("Two indexes", "双库分离") + '</button><button type="button" data-sp="0" aria-pressed="false">' + L("One mixed index", "混在一库") + "</button></div>") +
      '<div class="rt__q"><label class="vh" for="rt-q">' + L("Writing query", "写作需求") + '</label><input id="rt-q" type="text" maxlength="60" autocomplete="off" spellcheck="false"' + LA({ placeholder: ["What do you want to write about?", "想写什么？"] }) + '><div class="rt__ps">' + R.queries.map(function (x, i) { return '<button type="button" data-q="' + i + '">' + L(x.q) + "</button>"; }).join("") + "</div></div>" +
      '<div class="rt__pools"><section class="rt__p rt__p--s"><h4><i></i>' + L("Style index", "风格库") + "<small>" + L("how I write", "我怎么写") + '</small></h4><div class="rt__hits"></div></section><div class="rt__wall" aria-hidden="true"></div><section class="rt__p rt__p--f"><h4><i></i>' + L("Fact index", "事实库") + "<small>" + L(TOTAL + " passages", TOTAL + " 段资料") + '</small></h4><canvas class="rt__dots" height="44" aria-hidden="true"></canvas><div class="rt__hits"></div></section></div>' +
      '<div class="rt__d" aria-live="polite"></div>';
    var inp = $("#rt-q", host), hs = $(".rt__p--s .rt__hits", host), hf = $(".rt__p--f .rt__hits", host), out = $(".rt__d", host), dots = $(".rt__dots", host), lit = [];
    function terms(s) {
      s = s.toLowerCase(); var w = (s.match(/[a-z0-9]+/g) || []).filter(function (x) { return x.length > 2 && !/^(the|and|for|new|with|about|this|that)$/.test(x); });
      (s.match(/[\u3400-\u9fff]+/g) || []).forEach(function (run) { for (var i = 0; i < run.length - 1; i++) w.push(run.slice(i, i + 2)); }); return w;
    }
    // Keyword overlap, normalised by query length. The real system embeds with bge-m3; this keeps the split honest and visible.
    function rank(list, extra) {
      var ts = terms(q);
      return list.map(function (d, i) { var bag = (d.keys + " " + (extra ? extra(d) : "")).toLowerCase(), n = 0; ts.forEach(function (x) { if (bag.indexOf(x) >= 0) n++; }); return { d: d, i: i, s: ts.length ? n / ts.length : 0 }; }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s || a.i - b.i; });
    }
    function bar(s) { return '<span class="rt__s"><i style="width:' + Math.round(s * 100) + '%"></i></span><b>' + s.toFixed(2) + "</b>"; }
    function drawDots() {
      var w = dots.clientWidth, dpr = Math.min(2, window.devicePixelRatio || 1); if (!w) return;
      var h = 44, cols = 59, rows = Math.ceil(TOTAL / cols), c = dots.getContext("2d"), cs = getComputedStyle(host), g = w / cols, r = Math.min(g * .56, h / rows * .56);
      dots.width = w * dpr; dots.height = h * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (var i = 0; i < TOTAL; i++) { var x = (i % cols) * g + g / 2, y = Math.floor(i / cols) * (h / rows) + h / rows / 2, on = lit.indexOf(i) >= 0; c.globalAlpha = on ? 1 : .3; c.fillStyle = cs.getPropertyValue(on ? "--fact" : "--fg-2"); var k = on ? r * 1.5 : r; c.fillRect(x - k / 2, y - k / 2, k, k); }
    }
    function draw() {
      var ss = rank(R.styles), fs = rank(R.facts, function (d) { return d.text[0]; }), sHit = ss[0], fHit = fs.slice(0, 2);
      host.classList.toggle("is-mixed", !split);
      if (!ss.length && !fs.length) { lit = []; hs.innerHTML = hf.innerHTML = ""; out.innerHTML = '<p class="rt__none">' + esc(t("Nothing in the sample notes. Try “reel”, “meal picker”, “tests” or “pause”.", "示例笔记里没有相关内容，试试“样片”“选餐”“测试”或“停顿”。")) + "</p>"; drawDots(); return; }
      if (!sHit) sHit = { d: R.styles[2], s: 0 };
      var sd = sHit.d;
      hs.innerHTML = '<div class="rt__h">' + bar(sHit.s) + "<p><strong>" + esc(t(sd.habit)) + '</strong><del>' + esc(t(sd.before)) + "</del><ins>" + esc(t(sd.after)) + "</ins></p></div>" + '<p class="rt__old' + (split ? "" : " is-leak") + '"><span>' + esc(t("Old draft it came from", "出自旧稿")) + "</span>" + esc(t(sd.old)) + "</p>";
      hf.innerHTML = fHit.length ? fHit.map(function (h) { return '<div class="rt__h">' + bar(h.s) + "<p><code>#" + h.d.at + "</code> " + esc(t(h.d.text)) + "</p></div>"; }).join("") : '<p class="rt__none">' + esc(t("No passage on this. The draft has to say so.", "没有对应资料，成稿里必须说明。")) + "</p>";
      lit = fHit.map(function (h) { return h.d.at; });
      var f0 = fHit[0], f1 = fHit[1], sep = UI.lang === "zh" ? "" : " ", span = function (c, s, tag) { var at = UI.lang === "zh" ? s.length - UI.phrases(s).pop().length : s.lastIndexOf(" ") + 1; return '<span class="' + c + '">' + (tag ? UI.fmt(s.slice(0, at)) + '<em>' + esc(s.slice(at)) + "<sup>" + tag + "</sup></em>" : esc(s)) + "</span>"; };   // the source tag stays with its last word
      if (split) out.innerHTML = '<p class="rt__dh"><b>' + esc(t("Draft", "成稿")) + "</b><span class=\"ok\">" + IC.ok + esc(t("Voice from one index, claims from the other", "语气来自一库，事实来自另一库")) + '</span></p><p class="rt__txt">' + span("s", t(sd.after)) + sep + (f0 ? span("f", t(f0.d.text), "#" + f0.d.at) : "") + (f1 ? sep + span("f", t(f1.d.text), "#" + f1.d.at) : "") + "</p>";
      else out.innerHTML = '<p class="rt__dh"><b>' + esc(t("Draft", "成稿")) + '</b><span class="no">' + IC.no + esc(t("1 invented fact, 1 borrowed tone", "1 处捏造事实，1 处文风串味")) + '</span></p><p class="rt__txt">' + span("s", t(sd.before)) + sep + span("x", t(sd.old), t("no source", "无出处")) + (f0 ? sep + span("f", t(f0.d.text), "#" + f0.d.at) : "") + '</p><p class="rt__why">' + esc(t("In one pool, the old draft matches the topic as well as the facts do, so its claim and its clichés both come back as context.", "混在一库时，旧稿和资料同样切题，于是旧稿里的说法和套话都被当成上下文取了回来。")) + "</p>";
      drawDots();
    }
    function set(i) { qi = i; q = t(R.queries[i].q); inp.value = q; press($$("[data-q]", host), $('[data-q="' + i + '"]', host)); draw(); }
    $$("[data-q]", host).forEach(function (b) { on(b, "click", function () { UI.sfx.play("detent"); set(+b.getAttribute("data-q")); }); });
    $$("[data-sp]", host).forEach(function (b, i, all) { on(b, "click", function () { split = b.getAttribute("data-sp") === "1"; press(all, b); UI.sfx.play("tap"); draw(); }); });
    on(inp, "input", function () { qi = -1; q = inp.value; press($$("[data-q]", host), null); if (terms(q).length) draw(); });
    UI.onLang(function () { if (qi >= 0) set(qi); else draw(); });
    set(1);
    return { enter: drawDots, leave: NOOP, resize: drawDots };
  };

  /* ============================================================ postmortem */
  PROOFS.postmortem = function (host, p) {
    var N = p.deploys.length, ev = [
      { k: "counter", name: ["At the counter", "到了窗口前"], text: p.retro.observed },
      { k: "lesson", name: ["The lesson", "结论"], text: p.retro.lesson },
      { k: "next", name: ["Next version", "下一版"], text: p.retro.next }
    ], at = N, flow = "old", step = -1, t0 = 0, done = { old: null, next: null };
    var FLOW = { old: [["Open the browser", "打开浏览器"], ["Load the page", "加载网页"], ["Set the filters", "点筛选条件"], ["Read the answer", "看到结果"]], next: [["Open to a recommendation", "打开就是推荐"]] };
    host.innerHTML = head(L("Seven deploys, then one lunch queue", "七次部署，然后是一次排队")) +
      '<div class="pm__rail" role="group"' + LA({ "aria-label": ["Timeline", "时间线"] }) + '><div class="pm__wk"><span>' + L("One week", "一周之内") + "</span>" + p.deploys.map(function (d, i) { return '<button type="button" data-n="' + i + '"><i></i><b>D' + d.n + "</b></button>"; }).join("") + '</div><div class="pm__ev">' + ev.map(function (e, i) { return '<button type="button" data-n="' + (N + i) + '" class="is-' + e.k + '"><i></i><b>' + L(e.name) + "</b></button>"; }).join("") + "</div></div>" +
      '<div class="pm__body"><div class="pm__txt" aria-live="polite"></div><div class="pm__q"><div class="pm__qh"><h4>' + L("You’re next in line. Get an answer.", "下一个就轮到你，快拿到答案。") + '</h4><div class="seg" role="group"' + LA({ "aria-label": ["Flow", "流程"] }) + '><button type="button" data-fl="old" aria-pressed="true">' + L("As shipped", "已上线版") + '</button><button type="button" data-fl="next" aria-pressed="false">' + L("Next version", "下一版") + '</button></div></div><ol class="pm__steps"></ol><button type="button" class="btn btn--p pm__tap"></button><dl class="pm__res"></dl></div></div>';
    var txt = $(".pm__txt", host), steps = $(".pm__steps", host), tap = $(".pm__tap", host), res = $(".pm__res", host), btns = $$("[data-n]", host);
    function story() {
      btns.forEach(function (b, i) { b.setAttribute("aria-current", String(i === at)); b.classList.toggle("is-past", i < at); });
      if (at < N) { var d = p.deploys[at]; txt.innerHTML = '<p class="pm__k">' + esc(t("Deploy " + d.n + " of " + N, "第 " + d.n + " 次部署，共 " + N + " 次")) + '</p><p class="pm__p">' + esc(d.note ? t(d.note) : t(p.facts[0].means)) + "</p>"; }
      else { var e = ev[at - N]; txt.innerHTML = '<p class="pm__k">' + esc(t(e.name)) + '</p><p class="pm__p">' + esc(t(e.text)) + "</p>"; }
    }
    function bench() {
      var f = FLOW[flow], fin = done[flow] && step === f.length;
      steps.innerHTML = f.map(function (s, i) { return '<li class="' + (i < step ? "is-past" : i === step ? "is-on" : "") + '"><i>' + (i < step ? IC.ok : i + 1) + "</i>" + esc(t(s)) + "</li>"; }).join("");
      tap.textContent = fin ? t("Try it again", "再试一次") : step < 0 ? t("Start the clock", "开始计时") : t(f[step]);
      res.innerHTML = [["old", ["As shipped", "已上线版"]], ["next", ["Next version", "下一版"]]].map(function (r) { var d = done[r[0]], w = d ? clamp(d.ms / Math.max(done.old ? done.old.ms : 0, done.next ? done.next.ms : 0, 1) * 100, 3, 100) : 0; return "<div><dt>" + esc(t(r[1])) + '</dt><dd><span class="pm__bar"><i style="width:' + w.toFixed(1) + '%"></i></span><b>' + (d ? esc(t(d.taps + (d.taps > 1 ? " taps" : " tap"), d.taps + " 次点击")) + " · " + (d.ms / 1000).toFixed(1) + "s" : esc(t("your time", "你的用时"))) + "</b></dd></div>"; }).join("");
    }
    on(tap, "click", function () {
      var f = FLOW[flow];
      if (step < 0 || step >= f.length) { step = 0; t0 = performance.now(); UI.sfx.play("detent"); bench(); return; }
      step++; UI.sfx.play(step === f.length ? "settle" : "tap");
      if (step === f.length) { done[flow] = { taps: f.length, ms: performance.now() - t0 }; at = flow === "old" ? N : N + 2; story(); }
      bench();
    });
    $$("[data-fl]", host).forEach(function (b, i, all) { on(b, "click", function () { flow = b.getAttribute("data-fl"); step = done[flow] ? FLOW[flow].length : -1; press(all, b); UI.sfx.play("tap"); bench(); }); });
    btns.forEach(function (b, i) { on(b, "click", function () { at = i; story(); UI.sfx.play("detent"); }); on(b, "keydown", function (e) { var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return; e.preventDefault(); e.stopPropagation(); at = clamp(at + d, 0, btns.length - 1); btns[at].focus(); story(); UI.sfx.play("detent"); }); });
    UI.onLang(function () { story(); bench(); });
    story(); bench();
    return { enter: NOOP, leave: NOOP, resize: NOOP };
  };
})();
