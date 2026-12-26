/* Loaded only with ?perf in the address. Shows what the corridor costs on this machine: how evenly frames arrive while
   the camera moves, real GPU time where the browser offers EXT_disjoint_timer_query_webgl2, and the scene resolution
   in use. scripts/perf-scroll.mjs measures the same thing with scripted input. */
(function () {
  "use strict";
  var KEEP = 1200, box = document.createElement("pre"), gpu = [], cpu = [], gaps = [], last = 0, wait = [], draws = 0, moved = 0;
  box.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:400;margin:0;padding:10px 12px;border-radius:4px;background:#0a0f15;box-shadow:0 0 0 1px rgba(176,208,236,.24);color:#d4ff3a;font:12px/1.5 'IBM Plex Mono',monospace;pointer-events:none";
  document.body.appendChild(box);
  function keep(a, v, n) { a.push(v); if (a.length > n) a.shift(); }
  function sorted(a) { return a.slice().sort(function (x, y) { return x - y; }); }
  function at(s, k) { return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * k))].toFixed(1) : "–"; }
  function start() {
    var F = window.SN.stage && window.SN.stage.field; if (!F) { box.textContent = "waiting for WebGL2"; setTimeout(start, 300); return; }
    var gl = F.gl, ext = gl.getExtension("EXT_disjoint_timer_query_webgl2"), draw = F.draw, info = gl.getExtension("WEBGL_debug_renderer_info");
    var name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).replace(/^ANGLE \((.*)\)$/, "$1").slice(0, 58);
    F.draw = function (st, dt) {
      // Only gaps between frames of one movement count. The pause between two movements is the loop being asleep.
      var now = performance.now(), query = null; if (last && st.moving && !st.narrow) keep(gaps, now - last, KEEP); last = st.moving ? now : 0; draws++; if (st.moving) moved++;
      if (ext && wait.length < 4) { query = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, query); }
      var busy = draw.call(F, st, dt); if (query) { gl.endQuery(ext.TIME_ELAPSED_EXT); wait.push(query); }
      keep(cpu, performance.now() - now, 240);
      while (wait.length && gl.getQueryParameter(wait[0], gl.QUERY_RESULT_AVAILABLE)) { var done = wait.shift(); if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) keep(gpu, gl.getQueryParameter(done, gl.QUERY_RESULT) / 1e6, 240); gl.deleteQuery(done); }
      return busy;
    };
    var seen = 0, went = 0, ticks = F.info.ticks;
    setInterval(function () {
      var fps = (draws - seen) * 2, mv = moved - went, tk = (F.info.ticks - ticks) * 2, g = sorted(gaps), sum = gaps.reduce(function (a, b) { return a + b; }, 0); seen = draws; went = moved; ticks = F.info.ticks;
      box.textContent = name +
        "\n" + (fps ? (mv ? "moving, " : "at rest, redrawing: ") + fps + " frames/s" : tk ? "at rest, reel playing: " + tk + " screen passes/s" : "at rest, nothing drawn") +
        "\navgFps  " + (sum ? (1000 * gaps.length / sum).toFixed(1) : "–") + "   over the last " + gaps.length + " moving frames" +
        "\nframe   p50 " + at(g, .5) + "  p90 " + at(g, .9) + "  p95 " + at(g, .95) + "  p99 " + at(g, .99) + "  max " + at(g, 1) + " ms" +
        "\nGPU     " + (ext ? "p50 " + at(sorted(gpu), .5) + "  p95 " + at(sorted(gpu), .95) + " ms" : "timer not offered by this browser") +
        "\nscript  p50 " + at(sorted(cpu), .5) + "  p95 " + at(sorted(cpu), .95) + " ms" +
        "\ncanvas  " + gl.drawingBufferWidth + " × " + gl.drawingBufferHeight + ", scene at " + Math.round(F.scale * 100) + "%, " + F.info.calls + " draw calls, " + F.info.programs + " programs";
    }, 500);
  }
  start();
})();
