/* Moving covers, painted on a 2D canvas. Eight of the thirteen works are drawn here: the five engineering systems, the
 * three InkBloom passes, the four path-traced worlds and the three macro squares. The films have footage of their own.
 * The résumé grid, the folded screen in the gallery and the phone layout all use the same painters.
 *
 *   SN.covers.draw(canvas, id, state)   one frame, covering the canvas and centred. Works for 4:3 and 16:9
 *   SN.covers.has(id)                   true when a painter exists for this work
 *   SN.covers.load(id)                  resolves once the pictures a painter needs have arrived
 *   renderCover(canvas, id, hover)      a still, for lists and older callers
 *
 *   state = { h      0 at rest, 1 while someone is on it. Everything a painter does to its resting picture scales with h
 *             x, y   where the hand is, 0 to 1, already smoothed by the caller
 *             vx     how fast the hand moves sideways, in frame widths per second
 *             t, dt  seconds awake and seconds since the last frame
 *             on     true while the hand is there, m the painter's own memory, an object the caller keeps }
 *
 * At h = 0 every painter gives one fixed, finished picture, so a cover at rest needs no frames at all.
 * Counts come from the project's facts and the prosody cover from the sample line, so a picture can't disagree with
 * the page. No text is needed to read them. */
(function () {
  "use strict";
  var W = 960, H = 720, PI = Math.PI, SN = window.SN = window.SN || {};
  var SANS = '"Instrument Sans", "Helvetica Neue", Arial, "Sun CJK", "Microsoft YaHei", "PingFang SC", sans-serif', MONO = '"IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace';
  // Names used by the earlier homepage (portfolio.js).
  var OLD = { type: "motion-engine", phone: "voice-edu-platform", signal: "voice-lab", blocks: "resilient-ops", field: "dual-rag", meal: "campus-meal" };
  var PICS = {
    inkbloom: ["media/inkbloom-pass-graphite.webp", "media/inkbloom-pass-pigment.webp", "media/inkbloom-pass-oil.webp"],
    "ai-atelier": ["media/atelier-clockwork.webp", "media/atelier-prism.webp", "media/atelier-knit.webp", "media/atelier-walnut-seal.webp"],
    yifang: ["media/yifang-type.webp", "media/yifang-ramie.webp", "media/yifang-cell.webp"]
  };

  function count(id, i, fallback) {
    var p = SN.project && SN.project(id), f = p && p.facts && p.facts[i], n = f && parseInt(String(f.value).replace(/[^\d]*(\d+).*/, "$1"), 10);
    return n || fallback;
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  function hex(c) { return [1, 3, 5].map(function (i) { return parseInt(c.slice(i, i + 2), 16); }); }
  function mix(a, b, t, o) {
    var x = hex(a), y = hex(b), v = x.map(function (q, i) { return Math.round(q + (y[i] - q) * t); }).join(",");
    return o == null ? "rgb(" + v + ")" : "rgba(" + v + "," + o + ")";
  }
  function noise(seed) { return function () { return (seed = seed * 48271 % 2147483647) / 2147483647; }; }

  function kit(c) {
    return {
      fill: function (col) { c.fillStyle = col; c.fillRect(-W, -H, W * 3, H * 3); },
      box: function (x, y, w, h, r, col) { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); },
      ring: function (x, y, w, h, r, col, lw) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.roundRect(x, y, w, h, r); c.stroke(); },
      dot: function (x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fill(); },
      text: function (s, x, y, size, col, align, weight, face) { c.font = (weight || 650) + " " + size + "px " + (face || SANS); c.textAlign = align || "left"; c.fillStyle = col; c.fillText(s, x, y); }
    };
  }
  function shadow(c, col, y, blur) { c.shadowColor = col; c.shadowOffsetX = 0; c.shadowOffsetY = y * c.sn; c.shadowBlur = blur * c.sn; }
  function flat(c) { c.shadowColor = "transparent"; }

  /* ---------------------------------------------------------------- pictures */
  var shelf = {};
  function pic(src) {
    if (shelf[src]) return shelf[src];
    var im = new Image(), e = shelf[src] = { im: im, ok: false, p: null }; im.decoding = "async";
    e.p = new Promise(function (done) { im.onload = function () { (im.decode ? im.decode().catch(function () {}) : Promise.resolve()).then(function () { e.ok = true; done(); }); }; im.onerror = function () { done(); }; });
    im.src = SN.resolve ? SN.resolve(src) : src; return e;
  }
  function load(id) { return Promise.all((PICS[id] || []).map(function (s) { return pic(s).p; })); }
  // A part of a picture, chosen by its centre (0 to 1) and zoom, filling a box.
  function put(c, e, x, y, w, h, cx, cy, zoom) {
    if (!e.ok || w <= 0) return; var iw = e.im.naturalWidth, ih = e.im.naturalHeight, s = Math.max(w / iw, h / ih) * zoom, sw = w / s, sh = h / s;
    c.drawImage(e.im, clamp(cx * iw - sw / 2, 0, iw - sw), clamp(cy * ih - sh / 2, 0, ih - sh), sw, sh, x, y, w, h);
  }

  var ART = {
    /* One title on a spring, smeared by a shutter that stays open for eight sub-frames, framed for three screens.
       The smear is the title's own recent path, so it is as long as the move was fast. Height picks the frame. */
    "motion-engine": function (c, k, s) {
      var m = s.m, h = s.h, i; k.fill("#ff4d1f");
      if (!m.p) { m.p = []; for (i = 0; i < 48; i++) m.p.push(0); m.x = 0; m.v = 0; m.c = 0; }
      if (s.dt) {
        // once every two seconds of a still hand the move plays again, otherwise the title chases the hand
        m.c += s.dt; if (Math.abs(s.vx) > .15) m.c = 0; if (m.c > 2.1) { m.c = 0; m.x = -820; m.v = 0; for (i = 0; i < 48; i++) m.p[i] = -820; }
        for (var q = 0, n0 = Math.max(1, Math.round(s.dt * 240)); q < n0; q++) { var g = (s.x - .5) * 420, d = s.dt / n0; m.v += ((g - m.x) * 190 - m.v * 17) * d; m.x += m.v * d; m.p.unshift(m.x); m.p.length = 48; }
      }
      c.save(); c.textAlign = "center"; c.font = "700 560px " + SANS; c.letterSpacing = "-36px";
      for (i = 0; i <= 8; i++) {
        var t = i / 8, rest = -Math.pow(1 - t, 1.55) * 470, live = m.p[Math.round((1 - t) * 47)];
        c.fillStyle = i === 8 ? "#140b08" : mix("#ff5a2c", "#8f1d02", Math.pow(t, 1.25)); c.fillText("60", lerp(590, 480, h) + lerp(rest, live, h), 556);
      }
      c.restore();
      var F = [[800, 450], [510, 510], [316, 562]], pick = clamp((s.y - .2) / .6, 0, 1) * 2, a = Math.min(1, Math.floor(pick)), u = smooth(0, 1, pick - a);
      if (h > .01) { // the format being looked at, as a window with the rest of the picture dimmed
        var fw = lerp(lerp(F[a][0], F[a + 1][0], u), W * 1.3, 1 - h), fh = lerp(lerp(F[a][1], F[a + 1][1], u), H * 1.3, 1 - h);
        c.fillStyle = "rgba(92,18,0," + (.62 * h).toFixed(3) + ")"; c.beginPath(); c.rect(-W, -H, W * 3, H * 3); c.rect(480 - fw / 2, 360 - fh / 2, fw, fh); c.fill("evenodd");
      }
      F.forEach(function (f, j) {
        var on = h * (1 - Math.min(1, Math.abs(pick - j))), w = f[0], hh = f[1], x = 480 - w / 2, y = 360 - hh / 2, o = 34, al = lerp(1, .3 + .7 * on, h);
        c.strokeStyle = "rgba(255,255,255," + .5 * al + ")"; c.lineWidth = 2; c.strokeRect(x, y, w, hh); c.strokeStyle = "rgba(255,255,255," + al + ")"; c.lineWidth = 7 + on * 3; c.beginPath();
        [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + hh, 1, -1], [x + w, y + hh, -1, -1]].forEach(function (p) { c.moveTo(p[0] + o * p[2], p[1]); c.lineTo(p[0], p[1]); c.lineTo(p[0], p[1] + o * p[3]); }); c.stroke();
      });
      if (h > .01) for (i = 0; i < 60; i++) { var now = Math.floor(s.t * 60) % 60; c.fillStyle = "rgba(255,255,255," + (h * (i <= now ? .95 : .28)).toFixed(3) + ")"; c.fillRect(150 + i * 11.1, i === now ? 594 : 602, 4, i === now ? 22 : 10); }
    },

    /* The sample line's tone contours on a five-level staff. The hand is the playhead; its height sets the long pause. */
    "voice-lab": function (c, k, s) {
      var h = s.h, words = SN.samples ? SN.samples.prosody.words : [], gaps = words.map(function (w) { return w.gap; }), big = gaps.indexOf(Math.max.apply(0, gaps)); k.fill("#cdbdff");
      gaps = gaps.map(function (v, i) { return i === big ? lerp(v, clamp((1 - s.y) * 620 - 40, 60, 560), h) : v; });
      var sum = words.reduce(function (n, w, i) { return n + w.d + gaps[i]; }, 0), px = 864 / (sum || 1), x = 48, head = s.x * W;
      function y(level) { return 592 - (level - 1) * 116; }
      for (var l = 1; l <= 5; l++) { c.strokeStyle = "rgba(48,20,110,.26)"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, y(l)); c.lineTo(W, y(l)); c.stroke(); }
      c.lineCap = "round"; c.lineJoin = "round";
      words.forEach(function (w, i) {
        var n = w.tone.length, d = w.d * px, sd = d / n, lw = w.s ? 46 : 28;
        w.tone.forEach(function (tn, j) {
          var x0 = x + sd * j + lw * .52, x1 = x + sd * (j + 1) - lw * .52, a = y(+tn[0]), b = y(+tn[tn.length - 1]), mid = (x0 + x1) / 2;
          if (x1 - x0 < 6) { x0 = mid - 3; x1 = mid + 3; }
          var near = Math.exp(-Math.pow((mid - head) / 92, 2)) * h, said = lerp(1, smooth(-30, 40, head - mid), h * .999);
          c.strokeStyle = mix("#a893e4", w.s ? "#ff2e63" : "#30146e", said); c.lineWidth = lw * (1 + near * .34); c.beginPath();
          // the contour a voice would draw, with the vibration of the syllable being said
          for (var q = 0; q <= 18; q++) { var u = q / 18, e = u * u * (3 - 2 * u), yy = lerp(a, b, e) + Math.sin(u * 15 - s.t * 24) * 20 * near * Math.sin(u * PI); if (q) c.lineTo(lerp(x0, x1, u), yy); else c.moveTo(x0, yy); }
          c.stroke();
        });
        x += d;
        if (gaps[i] && i < words.length - 1) {
          var g = gaps[i] * px;
          if (i === big) { k.box(x + 6, 0, Math.max(2, g - 12), H, 0, "#30146e"); if (g > 62) { c.save(); c.translate(x + g / 2, 360); c.rotate(-PI / 2); k.text(Math.round(gaps[i] / 10) * 10 + " ms", 0, 22, 64, "#fff", "center", 620); c.restore(); } }
          else k.box(x + g / 2 - 3, 80, 6, 560, 3, "rgba(48,20,110,.5)");
          x += g;
        }
      });
      c.lineCap = "butt";
      if (h > .01) { c.globalAlpha = h; k.box(head - 3, 0, 6, H, 0, "#ff2e63"); k.dot(head, 118, 15, "#ff2e63"); c.globalAlpha = 1; }
    },

    /* One gate per policy check, and a flight through all of them. One is shut. It opens when its check passes. */
    "resilient-ops": function (c, k, s) {
      k.fill("#0a0d11");
      var n = count("resilient-ops", 0, 34), h = s.h, m = s.m, vx = lerp(610, 150 + s.x * 660, h), vy = lerp(318, 190 + s.y * 340, h), i, z, q, stop = 7;
      if (m.d == null) m.d = 0;
      if (s.dt) { if (s.on) m.d += s.dt * (2.1 + Math.min(4, Math.abs(s.vx) * 2)); else m.d += (Math.round(m.d) - m.d) * Math.min(1, s.dt * 7); }
      var glow = c.createRadialGradient(vx, vy, 0, vx, vy, 420); glow.addColorStop(0, "rgba(212,255,58,.55)"); glow.addColorStop(.22, "rgba(120,170,40,.22)"); glow.addColorStop(1, "rgba(10,13,17,0)");
      c.fillStyle = glow; c.fillRect(-W, -H, W * 3, H * 3);
      function scale(v) { return 1.36 / (1 + v * .2); }
      for (i = n + 2; i >= -3; i--) {
        var id = Math.floor(m.d) + i; z = i - (m.d - Math.floor(m.d)); if (z < -3.6) continue; q = scale(z);
        // gates close to the eye stay around the middle of the picture, so the tunnel bends toward the hand
        var b = h * smooth(.25, 1.9, q), gx = lerp(vx, 430, b), gy = lerp(vy, 360, b), w = 880 * q, hh = 660 * q, near = clamp(1 - z / n, 0, 1);
        var live = ((id - stop) % n + n) % n === 0 ? 1 : 0, red = lerp(i === stop ? 1 : 0, live, smooth(0, .25, h)), open = live * h * smooth(5.2, 2.2, z), edge = q > 1.9 ? clamp((3.2 - q) / 1.3, 0, 1) : 1, fog = z > n - 3 ? clamp((n + 2 - z) / 5, 0, 1) : 1;
        c.globalAlpha = edge * fog; var green = mix("#2b3a1c", "#d4ff3a", Math.pow(near, 1.7));
        k.ring(gx - w * .56, gy - hh * .5, w, hh, 46 * q, red > .01 ? mix(red >= .5 ? "#ff4d3a" : "#6b7d2a", "#d4ff3a", red >= .5 ? open : 0) : green, Math.max(1.1, 11 * q) * (1 + open * .5));
        if (red > .5) { var drop = open * 260 * q; c.globalAlpha *= 1 - open; k.box(gx - w * .56, gy + hh * .5 - 128 * q + drop, w * .47, 128 * q, 0, "rgba(255,77,58,.18)"); k.box(gx - w * .56, gy + hh * .5 - 142 * q + drop, w * .47, 22 * q, 3, "#ff4d3a"); }
      }
      c.globalAlpha = 1;
      var beam = c.createLinearGradient(vx, vy, W, H); beam.addColorStop(0, "#fbffe6"); beam.addColorStop(1, "#d4ff3a");
      c.fillStyle = beam; c.beginPath(); c.moveTo(vx - 2, vy); c.lineTo(vx + 2, vy); c.lineTo(lerp(W - 10, 560, h), H + 60); c.lineTo(lerp(W - 130, 430, h), H + 60); c.closePath(); c.globalAlpha = lerp(1, .82, h); c.fill(); c.globalAlpha = 1;
      for (i = 0; i < 7 && h > .01; i++) { var p = ((s.t * .9 + i / 7) % 1), e = Math.pow(p, 2.4); k.dot(lerp(495, vx, 1 - e), lerp(vy, H + 40, e), 2 + e * 16, "rgba(251,255,230," + (h * .8 * (1 - p * .5)).toFixed(3) + ")"); }
      k.dot(vx, vy, 13 + h * (4 + Math.sin(s.t * 9) * 3), "#fbffe6");
    },

    /* Two halves that never touch: written lines on one side, one point per passage of fact on the other. The hand is
       a question. It goes to both indexes and comes back with its nearest lines and its nearest facts. */
    "dual-rag": function (c, k, s) {
      k.fill("#1d3cff");
      var n = count("dual-rag", 0, 531), h = s.h, m = s.m, R = 292, gap = 34 + h * 74, dy = 34 * (1 - h), i, r = noise(4021), qx = s.x * W, qy = s.y * H, lx = 480 - gap / 2, rx = 480 + gap / 2;
      if (!m.o) { m.o = new Float32Array(n * 4); m.a = 0; } if (s.dt) m.a += s.dt * .16 * h;
      var rows = []; for (i = 0; i < 17; i++) rows.push(Math.abs(360 + dy - R + 30 + i * 35 - qy)); var near = rows.map(function (v, j) { return [v, j]; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, 3).map(function (v) { return v[1]; });
      c.save(); c.beginPath(); c.arc(lx, 360 + dy, R, PI / 2, PI * 1.5); c.closePath(); c.clip(); c.fillStyle = "#ffbf9a"; c.fillRect(0, 0, W, H);
      for (i = 0; i < 17; i++) {
        var y = 360 + dy - R + 24 + i * 35, x = lx - R, end = lx - 24 - r() * 74, cut = i % 4 === 2, hit = near.indexOf(i) >= 0 ? h * (1 - near.indexOf(i) * .22) : 0;
        if (hit) { c.globalAlpha = hit; c.fillStyle = "#fff2e6"; c.fillRect(lx - R, y - 10, R, 31); c.globalAlpha = 1; }
        while (x < end) { var w = 26 + r() * 74; k.box(x, y, Math.min(w, end - x), 11, 5.5, cut ? "rgba(122,34,10,.38)" : mix("#7a220a", "#ff3b1f", hit)); x += w + 13; }
        if (cut) k.box(lx - R, y + 3.6, R - 30, 4, 2, "#ff3b1f");
      }
      c.restore();
      // A low-discrepancy fill of the half disc, so the count is exact and the spacing stays even. Each point is on a spring.
      var best = [], o = m.o, dt = Math.min(.03, s.dt || 0);
      for (i = 0; i < n; i++) {
        var q = Math.sqrt((i + .5) / n) * (R - 5), a = ((i * .6180339887 + m.a / PI) % 1) * PI - PI / 2, bx = rx + 5 + Math.cos(a) * q, by = 360 - dy + Math.sin(a) * q, j = i * 4;
        if (dt) { var ex = bx + o[j] - qx, ey = by + o[j + 1] - qy, d2 = ex * ex + ey * ey, f = h * 5200 * Math.exp(-d2 / 7000) / Math.sqrt(d2 + 90); o[j + 2] += (ex * f * .9 - o[j] * 120 - o[j + 2] * 13) * dt; o[j + 3] += (ey * f * .9 - o[j + 1] * 120 - o[j + 3] * 13) * dt; o[j] += o[j + 2] * dt; o[j + 1] += o[j + 3] * dt; }
        var px = Math.max(rx + 5, bx + o[j]), py = by + o[j + 1], dist = Math.hypot(px - qx, py - qy); if (h > .01) { if (best.length < 5 || dist < best[4][0]) { best.push([dist, px, py]); best.sort(function (u, v) { return u[0] - v[0]; }); best.length = Math.min(5, best.length); } }
        k.dot(px, py, 4.9, i % 9 === 4 ? "#bfe0ff" : "#fff");
      }
      if (h > .01) {
        c.globalAlpha = h; c.lineWidth = 2.5; best.forEach(function (b) { c.strokeStyle = "#d4ff3a"; c.beginPath(); c.moveTo(qx, qy); c.lineTo(b[1], b[2]); c.stroke(); k.dot(b[1], b[2], 10, "#d4ff3a"); });
        near.forEach(function (i) { var y = 360 + dy - R + 29.5 + i * 35, ex = lx - 6; c.strokeStyle = "#ffbf9a"; c.beginPath(); c.moveTo(qx, qy); c.lineTo(ex, y); c.stroke(); k.dot(ex, y, 6, "#ffbf9a"); });
        k.dot(qx, qy, 17, "#0b1a7a"); k.dot(qx, qy, 9, "#fff"); c.globalAlpha = 1;
      }
    },

    /* The pick from the sample data on a tray: steamed fish, greens, half rice. The tray tips with the hand.
       One notch per deploy, counted off. */
    "campus-meal": function (c, k, s) {
      k.fill("#ffcf33");
      var n = count("campus-meal", 0, 7), h = s.h, tx = (s.x - .5) * 2 * h, ty = (s.y - .5) * 2 * h, t = s.t, i, lag = s.m;
      if (lag.x == null) lag.x = lag.y = 0; if (s.dt) { lag.x += (tx - lag.x) * Math.min(1, s.dt * 4.5); lag.y += (ty - lag.y) * Math.min(1, s.dt * 4.5); }
      var sx = (tx - lag.x) * 46, sy = (ty - lag.y) * 40;
      c.translate(480 + tx * 20, 366 + ty * 14); c.transform(1 - Math.abs(tx) * .05, ty * tx * .05 - .0, -tx * .09, 1 - Math.abs(ty) * .05, 0, 0); c.rotate(-.1 + tx * .035);
      shadow(c, "rgba(116,74,0,.45)", 30 + ty * 12, 60); k.box(-404, -276, 808, 552, 62, "#f7f8f4"); flat(c);
      k.box(-374, -246, 474, 300, 40, "#dfe5df"); k.box(-374, 78, 474, 168, 40, "#dfe5df"); k.box(124, -246, 250, 492, 40, "#dfe5df");
      // fish, which still has a tail
      var wag = Math.sin(t * 7.5) * h * (.1 + Math.min(.22, Math.abs(s.vx) * .1));
      c.save(); c.translate(-140 + sx * .9, -96 + sy * .7); c.rotate(-.12 + wag * .28 + tx * .1); c.fillStyle = "rgba(90,70,40,.16)"; c.beginPath(); c.ellipse(-16 - tx * 8, 26 - ty * 6, 150, 64, 0, 0, PI * 2); c.fill();
      c.fillStyle = "#ff6b3d"; c.save(); c.translate(100, 0); c.rotate(wag * 2); c.beginPath(); c.moveTo(-10, -16); c.lineTo(92, -72); c.quadraticCurveTo(68, 2, 96, 76); c.lineTo(-10, 22); c.fill(); c.restore();
      c.beginPath(); c.moveTo(-190, 4); c.bezierCurveTo(-120, -112, 40, -108, 116, -12); c.lineTo(116, 18); c.bezierCurveTo(40, 108, -120, 112, -190, 4); c.fill();
      c.strokeStyle = "#fff"; c.lineWidth = 9; c.lineCap = "round"; for (i = 0; i < 4; i++) { c.beginPath(); c.arc(-86 + i * 46, 0, 42 + Math.sin(t * 7.5 - i) * 2 * h, -.75, .75); c.stroke(); }
      k.dot(-146, -14, 13, "#fff"); k.dot(-146 + tx * 4, -14 + ty * 4, 6, "#38140a"); c.restore();
      // half a portion of rice: it stays half whatever you do, it only slides round the bowl
      c.save(); c.translate(249 + sx * .5, sy * .4); c.beginPath(); c.arc(0, 0, 114, 0, PI * 2); c.fillStyle = "#23405c"; c.fill(); k.dot(0, 0, 97, "#132a40"); var turn = -.32 - (tx * .8 + lag.x * .5); c.beginPath(); c.arc(0, 0, 97, turn, PI + turn); c.closePath(); c.fillStyle = "#fff"; c.fill(); c.restore();
      for (i = 0; i < 3 && h > .01; i++) { var u = (t * .42 + i / 3) % 1; c.strokeStyle = "rgba(255,255,255," + (h * .85 * Math.sin(u * PI)).toFixed(3) + ")"; c.lineWidth = 9; c.beginPath(); for (var q = 0; q <= 12; q++) { var yy = -70 - u * 90 - q * 9, xx = 214 + i * 36 + Math.sin(q * .55 + t * 3 + i * 2) * 9 + tx * q; if (q) c.lineTo(xx, yy); else c.moveTo(xx, yy); } c.stroke(); }
      for (i = 0; i < 5; i++) {
        c.save(); c.translate(-306 + i * 84 + sx * (.6 + i * .1), 164 + (i % 2) * 8 + sy * .6); c.rotate(-.5 + i * .24 + h * (Math.sin(t * 2.6 + i * 1.3) * .07 + tx * .2));
        c.fillStyle = i % 2 ? "#23a35c" : "#12824a"; c.beginPath(); c.moveTo(0, 64); c.bezierCurveTo(-66, 26, -56, -62, 0, -76); c.bezierCurveTo(56, -62, 66, 26, 0, 64); c.fill();
        c.strokeStyle = "#d8f5d9"; c.lineWidth = 8; c.beginPath(); c.moveTo(0, 60); c.lineTo(0, -28); c.stroke(); c.restore();
      }
      var run = (t * 2.4) % (n + 3); for (i = 0; i < n; i++) { var lit = h * smooth(i, i + .35, run); k.box(140 + i * (218 / n), 222 - lit * 9, 218 / n - 9, 9 + lit * 18, 4.5, mix("#23405c", i === n - 1 ? "#ff6b3d" : "#12824a", lit)); }
      c.lineCap = "butt";
    },

    /* One street in three passes: graphite, pigment, oil. The hand carries the wet edge across it. */
    inkbloom: function (c, k, s) {
      var P = PICS.inkbloom.map(pic), h = s.h, x = s.x * W; k.fill("#d9d2c3");
      // where each later pass has got to, at rest a third each and live on either side of the hand
      var e1 = lerp(330, x + 74 + Math.sin(s.t * 1.7) * 10, h), e2 = lerp(634, x - 74 + Math.sin(s.t * 1.3 + 1) * 10, h); if (h < 1) { var t = e1; e1 = lerp(634, Math.max(e1, e2), h); e2 = lerp(330, Math.min(t, e2), h); }
      var z = 1.02 + h * .05, cx = .5 + (s.x - .5) * .04 * h, cy = .5 + (s.y - .5) * .06 * h, sk = 62;
      function band(a) { c.beginPath(); c.moveTo(-60, -10); c.lineTo(a + sk, -10); for (var i = 0; i <= 24; i++) { var v = i / 24; c.lineTo(a + sk - v * sk * 2 + Math.sin(v * 21 + s.t * 2.2) * 5 + Math.sin(v * 53 + a * .02) * 4, v * H); } c.lineTo(-60, H + 10); c.closePath(); }
      put0(c, P[0], s.box, cx, cy, z);
      c.save(); band(e1); c.clip(); put0(c, P[1], s.box, cx, cy, z); c.restore(); c.save(); band(e2); c.clip(); put0(c, P[2], s.box, cx, cy, z); c.restore();
      [e1, e2].forEach(function (a, i) { band(a); c.save(); c.strokeStyle = i ? "rgba(255,255,255,.9)" : "rgba(255,255,255,.7)"; c.lineWidth = i ? 5 : 3; c.stroke(); c.restore(); });
    },

    /* Four worlds standing like a folding screen. The leaf under the hand opens and the lens moves over it. */
    "ai-atelier": function (c, k, s) {
      var P = PICS["ai-atelier"].map(pic), h = s.h, n = 4, w = [], sum = 0, x = 0, i; k.fill("#14100c");
      for (i = 0; i < n; i++) { var d = (i + .5) / n - s.x; w[i] = 1 + h * 8.5 * Math.exp(-d * d / .0162); sum += w[i]; }
      for (i = 0; i < n; i++) {
        var ww = w[i] / sum * W, on = h * smooth(.2, .7, ww / W), local = clamp((s.x * W - x) / ww, 0, 1), z = lerp(1.06, 1.5 + Math.sin(s.t * .5) * .06, on);
        put(c, P[i], x, s.box[1], ww + 1, s.box[3], .5 + (local - .5) * .4 * on + Math.sin(s.t * .31 + i) * .02 * h + lerp(0, (s.x - .5) * .16, h) * (1 - on), .5 + (s.y - .5) * .34 * h, z);
        // folded paper catches light on one face of each crease
        var g = c.createLinearGradient(x, 0, x + ww, 0), f = 1 - on * .72; g.addColorStop(0, "rgba(6,4,3," + .62 * f + ")"); g.addColorStop(.32, "rgba(6,4,3,0)"); g.addColorStop(.9, "rgba(255,240,214," + .05 * f + ")"); g.addColorStop(1, "rgba(255,240,214," + .26 * f + ")"); c.fillStyle = g; c.fillRect(x, 0, ww + 1, H);
        if (i) { c.fillStyle = "rgba(5,4,3,.8)"; c.fillRect(x - 1.5, 0, 3, H); } x += ww;
      }
    },

    /* Three square studies in a row, and a macro camera that travels along them. */
    yifang: function (c, k, s) {
      var P = PICS.yifang.map(pic), h = s.h, z = lerp(1, 3.42, smooth(0, 1, h)), i, side = 296, step = 312, x = s.x, t = s.t; k.fill("#0d0e10");
      // rest a while on each square, cross between them quickly
      var q = clamp(x * 3 - .5, 0, 2), fl = Math.floor(q), at = fl + smooth(.3, .7, q - fl), cx = 480 + (at - 1) * step * h + (x - .5) * 12 * h, cy = 360 + (s.y - .5) * 96 * h;
      c.save(); c.translate(480, 360); c.scale(z, z); c.rotate(Math.sin(t * .4) * .006 * h); c.translate(-cx, -cy);
      for (i = 0; i < 3; i++) {
        var px = 480 + (i - 1) * step - side / 2, py = 360 - side / 2; put(c, P[i], px, py, side, side, .5 + (x - .5) * .5 * h, .5, 1.04 + .12 * h);
        var g = c.createLinearGradient(px + (x - .3) * side * h, py, px + side, py + side); g.addColorStop(0, "rgba(255,255,255,.16)"); g.addColorStop(.42, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(0,0,0,.34)"); c.fillStyle = g; c.fillRect(px, py, side, side);
      }
      c.restore();
    }
  };
  function put0(c, e, b, cx, cy, z) { put(c, e, b[0], b[1], b[2], b[3], cx, cy, z); }

  // The client platform has real screens to show. This is the picture for lists, where a screenshot would be unreadable.
  ART["voice-edu-platform"] = function (c, k, s) {
    k.fill("#0c6a4d"); var h = s.h, g = SN.samples && SN.samples.ledger.grades || ["S1", "S2", "S3", "S4", "S5", "S6"], slips = [["#cfe9da", g[1], 11], ["#e6f3ea", g[2], 29], ["#ffffff", g[4], 47], ["#ffd64a", null, 83]];
    c.translate(480, 360); c.rotate(-.13);
    slips.forEach(function (v, i) {
      var r = noise(v[2] * 991), x = -470 + i * (40 - h * 8), y = -350 + i * (172 + h * 12), w = 800, hh = 262; shadow(c, "rgba(2,34,23,.42)", 22, 46); k.box(x, y, w, hh, 26, v[0]); flat(c);
      for (var j = 0; j < 46; j++) { var env = Math.sin((j / 46) * PI) * .8 + .2, gap = Math.abs(j - (18 + i * 5)) < 2, a = gap ? 5 : 8 + env * (20 + r() * 74); k.box(x + 46 + j * 11.4, y + 82 - a / 2, 6.4, a, 3.2, i === 3 ? "#5c4300" : "#0c6a4d"); }
      var bx = x + w - 108, by = y + 84; if (v[1]) { k.dot(bx, by, 60, "#ff5a36"); c.save(); c.translate(bx, by); c.rotate(.13); k.text(v[1], 0, 21, 58, "#fff", "center", 680); c.restore(); } else { c.setLineDash([13, 11]); c.strokeStyle = "#5c4300"; c.lineWidth = 6; c.beginPath(); c.arc(bx, by, 57, 0, PI * 2); c.stroke(); c.setLineDash([]); }
    });
  };
  function plain(c, k, s) { k.fill("#e3e6ea"); for (var i = 0; i < 9; i++) k.ring(100 + i * 40, 90 + i * 30, 760 - i * 80, 540 - i * 60, 18, mix("#c3c9d1", "#1d3cff", i / 9), 5 + s.h * 2); }

  function draw(canvas, id, s, size) {
    var c = canvas.getContext("2d"); if (!c) return; var bw, bh;
    if (size) { bw = size[0]; bh = size[1]; } else {
      var dpr = clamp(window.devicePixelRatio || 1, 1, s && s.dt ? 2 : 3), w = canvas.clientWidth, h = canvas.clientHeight; bw = w ? Math.min(2400, Math.round(w * dpr)) : W; bh = w && h ? Math.round(bw * h / w) : Math.round(bw * H / W);
    }
    if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
    var k = Math.max(bw / W, bh / H); // cover the box, centred
    s = s || {}; var st = { h: s.h || 0, x: s.x == null ? .5 : s.x, y: s.y == null ? .5 : s.y, vx: s.vx || 0, t: s.t || 0, dt: s.dt || 0, on: !!s.on, m: s.m || {}, box: [(W - bw / k) / 2, (H - bh / k) / 2, bw / k, bh / k] };
    c.setTransform(k, 0, 0, k, (bw - W * k) / 2, (bh - H * k) / 2); c.globalAlpha = 1; c.sn = k; c.textBaseline = "alphabetic"; c.letterSpacing = "0px"; c.lineJoin = "round"; c.imageSmoothingQuality = "high";
    c.save(); (ART[id] || ART[OLD[id]] || plain)(c, kit(c), st); c.restore(); c.setTransform(1, 0, 0, 1, 0, 0);
  }
  SN.covers = { draw: draw, load: load, pics: PICS, has: function (id) { return !!ART[id] && id !== "voice-edu-platform"; } };
  window.renderCover = function (canvas, id, hover) { draw(canvas, id, { h: hover || 0 }); };
})();
