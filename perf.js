/* Loaded only with ?perf in the address. Shows what the corridor costs on this machine: frame pacing while the
   camera moves, and real GPU time per draw where the browser offers EXT_disjoint_timer_query_webgl2. */
(function () {
  "use strict";
  var box = document.createElement("pre"), gpu = [], cpu = [], gaps = [], last = 0, wait = [], draws = 0;
  box.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:400;margin:0;padding:10px 12px;border-radius:4px;background:#111315;color:#d4ff3a;font:12px/1.5 'IBM Plex Mono',monospace;pointer-events:none";
  document.body.appendChild(box);
  function q(a, k) { if (!a.length) return "–"; var s = a.slice().sort(function (x, y) { return x - y; }); return s[Math.min(s.length - 1, Math.floor(s.length * k))].toFixed(2); }
  function keep(a, v) { a.push(v); if (a.length > 240) a.shift(); }
  function start() {
    var F = window.SN.stage && window.SN.stage.field; if (!F) { box.textContent = "waiting for WebGL2"; setTimeout(start, 300); return; }
    var gl = F.gl, ext = gl.getExtension("EXT_disjoint_timer_query_webgl2"), draw = F.draw;
    F.draw = function (st, dt) {
      var now = performance.now(), query = null; if (last && now - last < 200) keep(gaps, now - last); last = now; draws++;
      if (ext && wait.length < 4) { query = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, query); }
      var busy = draw.call(F, st, dt); if (query) { gl.endQuery(ext.TIME_ELAPSED_EXT); wait.push(query); }
      keep(cpu, performance.now() - now);
      while (wait.length && gl.getQueryParameter(wait[0], gl.QUERY_RESULT_AVAILABLE)) { var done = wait.shift(); if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) keep(gpu, gl.getQueryParameter(done, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(done); }
      return busy;
    };
    var seen = 0;
    setInterval(function () {
      var fps = (draws - seen) * 2; seen = draws;
      box.textContent = (fps ? "drawing " + fps + " /s" : "at rest, 0 draws") + "\nframe   p50 " + q(gaps, .5) + "  p95 " + q(gaps, .95) + " ms\nGPU     " + (ext ? "p50 " + q(gpu, .5) + "  p95 " + q(gpu, .95) + " ms" : "timer not offered by this browser") + "\nscript  p50 " + q(cpu, .5) + "  p95 " + q(cpu, .95) + " ms\ncanvas  " + gl.drawingBufferWidth + " × " + gl.drawingBufferHeight + ", " + F.info.calls + " draw calls";
    }, 500);
  }
  start();
})();
