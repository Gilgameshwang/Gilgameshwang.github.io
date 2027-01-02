/* Project covers, drawn in code so they stay sharp at any size and pixel density.
 *
 *   renderCover(canvas, id, hover)
 *     id      a project id from data/profile.js. An unknown id gets the plain default cover.
 *     hover   0 at rest, 1 fully hovered. Both ends are finished pictures; resume.js tweens between them.
 *
 * Each cover draws its project's own evidence. Counts come from the project's facts and the prosody cover
 * from the sample line, so a picture can't disagree with the page. No text is needed to read them.
 * Works with a real picture (`cover` in data/profile.js) don't need one: resume.js shows that instead.
 */
(function () {
  "use strict";
  var W = 960, H = 720, PI = Math.PI;
  var SANS = '"Instrument Sans", "Helvetica Neue", Arial, "Sun CJK", sans-serif';
  // Names used by the earlier homepage (portfolio.js).
  var OLD = { type: "motion-engine", phone: "voice-edu-platform", signal: "voice-lab", blocks: "resilient-ops", field: "dual-rag", meal: "campus-meal" };

  function count(id, i, fallback) {
    var p = window.SN && SN.project(id), f = p && p.facts && p.facts[i], n = f && parseInt(String(f.value).replace(/[^\d]*(\d+).*/, "$1"), 10);
    return n || fallback;
  }
  function mix(a, b, t) {
    function h(c) { return [1, 3, 5].map(function (i) { return parseInt(c.slice(i, i + 2), 16); }); }
    var x = h(a), y = h(b);
    return "rgb(" + x.map(function (v, i) { return Math.round(v + (y[i] - v) * t); }).join(",") + ")";
  }
  function noise(seed) { return function () { return (seed = seed * 48271 % 2147483647) / 2147483647; }; }

  function kit(c) {
    return {
      fill: function (col) { c.fillStyle = col; c.fillRect(-W, -H, W * 3, H * 3); },
      box: function (x, y, w, h, r, col) { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); },
      ring: function (x, y, w, h, r, col, lw) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.roundRect(x, y, w, h, r); c.stroke(); },
      dot: function (x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fill(); },
      text: function (s, x, y, size, col, align, weight) { c.font = (weight || 650) + " " + size + "px " + SANS; c.textAlign = align || "left"; c.fillStyle = col; c.fillText(s, x, y); }
    };
  }
  function shadow(c, col, y, blur) { c.shadowColor = col; c.shadowOffsetX = 0; c.shadowOffsetY = y * c.sn; c.shadowBlur = blur * c.sn; }
  function flat(c) { c.shadowColor = "transparent"; }

  var ART = {
    /* One title, its exposure smeared by the shutter, framed for three screens at once. */
    "motion-engine": function (c, k, h) {
      k.fill("#ff4d1f");
      c.save();
      c.textAlign = "center"; c.font = "700 560px " + SANS; c.letterSpacing = "-36px";
      // Eight sub-frames of one move, spaced the way a spring settles: wide at first, then closing up.
      var n = 8, reach = 470 + h * 130;
      for (var i = 0; i <= n; i++) {
        var t = i / n, e = Math.pow(1 - t, 1.55);
        c.fillStyle = i === n ? "#140b08" : mix("#ff5a2c", "#8f1d02", Math.pow(t, 1.25));
        c.fillText("60", 590 - e * reach, 556);
      }
      c.restore();
      var cx = 480, cy = 360, s = 1 + h * .035;
      [[800, 450], [450, 450], [253, 450]].forEach(function (f, i) {
        var g = i === 0 ? s : i === 1 ? 1 : 1 - h * .035, w = f[0] * g, hh = f[1] * g + (i === 2 ? 130 : i === 1 ? 60 : 0), x = cx - w / 2, y = cy - hh / 2, q = 34;
        c.strokeStyle = "rgba(255,255,255,.5)"; c.lineWidth = 2; c.strokeRect(x, y, w, hh);
        c.strokeStyle = "#fff"; c.lineWidth = 7; c.beginPath();
        [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + hh, 1, -1], [x + w, y + hh, -1, -1]].forEach(function (p) { c.moveTo(p[0] + q * p[2], p[1]); c.lineTo(p[0], p[1]); c.lineTo(p[0], p[1] + q * p[3]); });
        c.stroke();
      });
    },

    /* Takes stack up, and every slip keeps its own grade in sight. The newest one is still waiting. */
    "voice-edu-platform": function (c, k, h) {
      k.fill("#0c6a4d");
      var g = SN.samples && SN.samples.ledger.grades || ["S1", "S2", "S3", "S4", "S5", "S6"];
      var slips = [["#cfe9da", g[1], 11], ["#e6f3ea", g[2], 29], ["#ffffff", g[4], 47], ["#ffd64a", null, 83]];
      c.translate(480, 360); c.rotate(-.13);
      slips.forEach(function (s, i) {
        var r = noise(s[2] * 991), x = -470 + i * (40 - h * 8), y = -350 + i * (172 + h * 12), w = 800, hh = 262;
        shadow(c, "rgba(2,34,23,.42)", 22, 46); k.box(x, y, w, hh, 26, s[0]); flat(c);
        for (var j = 0; j < 46; j++) {
          var env = Math.sin((j / 46) * PI) * .8 + .2, gap = Math.abs(j - (18 + i * 5)) < 2, a = gap ? 5 : 8 + env * (20 + r() * 74);
          k.box(x + 46 + j * 11.4, y + 82 - a / 2, 6.4, a, 3.2, i === 3 ? "#5c4300" : "#0c6a4d");
        }
        var bx = x + w - 108, by = y + 84;
        if (s[1]) { k.dot(bx, by, 60, "#ff5a36"); c.save(); c.translate(bx, by); c.rotate(.13); k.text(s[1], 0, 21, 58, "#fff", "center", 680); c.restore(); }
        else { c.setLineDash([13, 11]); c.strokeStyle = "#5c4300"; c.lineWidth = 6; c.beginPath(); c.arc(bx, by, 57, h * .9, PI * 2 + h * .9); c.stroke(); c.setLineDash([]); }
      });
    },

    /* The sample line's tone contours on a five-level staff. The pause is the loudest thing on it. */
    "voice-lab": function (c, k, h) {
      k.fill("#cdbdff");
      var words = SN.samples ? SN.samples.prosody.words : [], gaps = words.map(function (w) { return w.gap; }), big = gaps.indexOf(Math.max.apply(0, gaps));
      gaps = gaps.map(function (v, i) { return i === big ? v + h * 150 : v; });
      var sum = words.reduce(function (n, w, i) { return n + w.d + gaps[i]; }, 0), px = 864 / (sum || 1), x = 48;
      function y(level) { return 592 - (level - 1) * 116; }
      for (var l = 1; l <= 5; l++) { c.strokeStyle = "rgba(48,20,110,.26)"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, y(l)); c.lineTo(W, y(l)); c.stroke(); }
      words.forEach(function (w, i) {
        var n = w.tone.length, d = w.d * px, sd = d / n, lw = w.s ? 46 : 28;
        w.tone.forEach(function (tn, j) {
          var x0 = x + sd * j + lw * .52, x1 = x + sd * (j + 1) - lw * .52, a = y(+tn[0]), b = y(+tn[tn.length - 1]), m = (x0 + x1) / 2;
          if (x1 - x0 < 6) { x0 = m - 3; x1 = m + 3; }
          c.strokeStyle = w.s ? "#ff2e63" : "#30146e"; c.lineWidth = lw; c.lineCap = "round";
          c.beginPath(); c.moveTo(x0, a); c.bezierCurveTo(m, a, m, b, x1, b); c.stroke();
        });
        x += d;
        if (gaps[i] && i < words.length - 1) {
          var g = gaps[i] * px;
          if (i === big) {
            k.box(x + 6, 0, g - 12, H, 0, "#30146e"); c.save(); c.translate(x + g / 2, 360); c.rotate(-PI / 2); k.text(Math.round(gaps[i] / 10) * 10 + " ms", 0, 22, 64, "#fff", "center", 620); c.restore();
          } else k.box(x + g / 2 - 3, 80, 6, 560, 3, "rgba(48,20,110,.5)");
          x += g;
        }
      });
      c.lineCap = "butt";
    },

    /* One gate per policy check. The beam has to pass all of them. */
    "resilient-ops": function (c, k, h) {
      k.fill("#0a0d11");
      var n = count("resilient-ops", 0, 34), vx = 610, vy = 318, i, z, s, stop = 7;
      var glow = c.createRadialGradient(vx, vy, 0, vx, vy, 420); glow.addColorStop(0, "rgba(212,255,58,.55)"); glow.addColorStop(.22, "rgba(120,170,40,.22)"); glow.addColorStop(1, "rgba(10,13,17,0)");
      c.fillStyle = glow; c.fillRect(0, 0, W, H);
      function scale(v) { return 1.36 / (1 + v * .2); }
      for (i = n - 1; i >= 0; i--) {
        z = i - h * .9; if (z < -3.5) continue; s = scale(z);
        var w = 880 * s, hh = 660 * s, near = Math.max(0, Math.min(1, 1 - z / n));
        k.ring(vx - w * .56, vy - hh * .5, w, hh, 46 * s, i === stop ? "#ff4d3a" : mix("#2b3a1c", "#d4ff3a", Math.pow(near, 1.7)), Math.max(1.1, 11 * s));
        if (i === stop) { k.box(vx - w * .56, vy + hh * .5 - 128 * s, w * .47, 128 * s, 0, "rgba(255,77,58,.18)"); k.box(vx - w * .56, vy + hh * .5 - 142 * s, w * .47, 22 * s, 3, "#ff4d3a"); }
      }
      var beam = c.createLinearGradient(vx, vy, W, H); beam.addColorStop(0, "#fbffe6"); beam.addColorStop(1, "#d4ff3a");
      c.fillStyle = beam; c.beginPath(); c.moveTo(vx - 2, vy); c.lineTo(vx + 2, vy); c.lineTo(W - 10, H + 60); c.lineTo(W - 130, H + 60); c.closePath(); c.fill();
      k.dot(vx, vy, 13 + h * 5, "#fbffe6");
    },

    /* Two halves that never touch: written lines on one side, one point per passage of fact on the other. */
    "dual-rag": function (c, k, h) {
      k.fill("#1d3cff");
      var n = count("dual-rag", 0, 531), R = 292, gap = 34 + h * 26, dy = 34 - h * 34, i, r = noise(4021);
      c.save(); c.beginPath(); c.arc(480 - gap / 2, 360 + dy, R, PI / 2, PI * 1.5); c.closePath(); c.clip();
      c.fillStyle = "#ffbf9a"; c.fillRect(0, 0, W, H);
      for (i = 0; i < 17; i++) {
        var y = 360 + dy - R + 24 + i * 35, x = 480 - gap / 2 - R, end = 480 - gap / 2 - 24 - r() * 74, cut = i % 4 === 2;
        while (x < end) { var w = 26 + r() * 74; k.box(x, y, Math.min(w, end - x), 11, 5.5, cut ? "rgba(122,34,10,.38)" : "#7a220a"); x += w + 13; }
        if (cut) k.box(480 - gap / 2 - R, y + 3.6, R - 30, 4, 2, "#ff3b1f");
      }
      c.restore();
      // A low-discrepancy fill of the half disc, so the count is exact and the spacing stays even.
      for (i = 0; i < n; i++) {
        var q = Math.sqrt((i + .5) / n) * (R - 5), a = ((i * .6180339887 + h * .06) % 1) * PI - PI / 2;
        k.dot(480 + gap / 2 + 5 + Math.cos(a) * q, 360 - dy + Math.sin(a) * q, 4.9, i % 9 === 4 ? "#bfe0ff" : "#fff");
      }
    },

    /* The pick from the sample data, on a tray: steamed fish, greens, half rice. One notch per deploy. */
    "campus-meal": function (c, k, h) {
      k.fill("#ffcf33");
      var n = count("campus-meal", 0, 7), i;
      c.translate(480, 366); c.rotate(-.1 + h * .05);
      shadow(c, "rgba(116,74,0,.45)", 30, 60); k.box(-404, -276, 808, 552, 62, "#f7f8f4"); flat(c);
      k.box(-374, -246, 474, 300, 40, "#dfe5df"); k.box(-374, 78, 474, 168, 40, "#dfe5df"); k.box(124, -246, 250, 492, 40, "#dfe5df");
      // fish
      c.save(); c.translate(-140, -96); c.rotate(-.12 - h * .1);
      c.fillStyle = "#ff6b3d"; c.beginPath(); c.moveTo(-190, 4); c.bezierCurveTo(-120, -112, 40, -108, 116, -12); c.lineTo(192, -72); c.quadraticCurveTo(168, 2, 196, 76); c.lineTo(116, 18); c.bezierCurveTo(40, 108, -120, 112, -190, 4); c.fill();
      c.strokeStyle = "#fff"; c.lineWidth = 9; c.lineCap = "round"; for (i = 0; i < 4; i++) { c.beginPath(); c.arc(-86 + i * 46, 0, 42, -.75, .75); c.stroke(); }
      k.dot(-146, -14, 13, "#fff"); k.dot(-146, -14, 6, "#38140a"); c.restore();
      // half a portion of rice
      c.save(); c.translate(249, 0); c.beginPath(); c.arc(0, 0, 114, 0, PI * 2); c.fillStyle = "#23405c"; c.fill(); k.dot(0, 0, 97, "#132a40");
      c.beginPath(); c.arc(0, 0, 97, -.32 - h * .3, PI - .32 - h * .3); c.closePath(); c.fillStyle = "#fff"; c.fill(); c.restore();
      // greens
      for (i = 0; i < 5; i++) {
        c.save(); c.translate(-306 + i * 84, 164 + (i % 2) * 8); c.rotate(-.5 + i * .24 + (i % 2 ? h : -h) * .12);
        c.fillStyle = i % 2 ? "#23a35c" : "#12824a"; c.beginPath(); c.moveTo(0, 64); c.bezierCurveTo(-66, 26, -56, -62, 0, -76); c.bezierCurveTo(56, -62, 66, 26, 0, 64); c.fill();
        c.strokeStyle = "#d8f5d9"; c.lineWidth = 8; c.beginPath(); c.moveTo(0, 60); c.lineTo(0, -28); c.stroke(); c.restore();
      }
      for (i = 0; i < n; i++) k.box(140 + i * (218 / n), 262 - 40, 218 / n - 9, 9, 4.5, "#23405c");
      c.lineCap = "butt";
    }
  };

  function plain(c, k, h) {
    k.fill("#e3e6ea");
    for (var i = 0; i < 9; i++) k.ring(480 - 380 + i * 40, 360 - 270 + i * 30, 760 - i * 80, 540 - i * 60, 18, mix("#c3c9d1", "#1d3cff", i / 9), 5 + h * 2);
  }

  window.renderCover = function (canvas, id, hover) {
    var c = canvas.getContext("2d"); if (!c) return;
    var dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1)), w = canvas.clientWidth, h = canvas.clientHeight;
    var bw = w ? Math.min(2400, Math.round(w * dpr)) : W, bh = w && h ? Math.round(bw * h / w) : Math.round(bw * H / W);
    if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
    var s = Math.max(bw / W, bh / H); // cover the box, centred
    c.setTransform(s, 0, 0, s, (bw - W * s) / 2, (bh - H * s) / 2);
    c.sn = s; c.textBaseline = "alphabetic"; c.letterSpacing = "0px"; c.lineJoin = "round";
    c.save(); (ART[id] || ART[OLD[id]] || plain)(c, kit(c), hover || 0); c.restore();
    c.setTransform(1, 0, 0, 1, 0, 0);
  };
})();
