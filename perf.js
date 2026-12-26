/* Loaded only with ?perf in the address. Shows what the page costs on this machine: the pacing of every display
   frame, real GPU time per draw where the browser offers EXT_disjoint_timer_query_webgl2, which WebGL context is
   working, and whether anything was compiled after the first paint. scripts/perf.mjs takes the formal measurement. */
(function () {
  "use strict";
  var SN = window.SN, box = document.createElement("pre"), gpu = [], cpu = [], gaps = [], wait = [], last = 0, late = 0, worst = 0;
  box.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:400;margin:0;padding:10px 12px;border-radius:4px;background:#070e13;color:#d4ff3a;font:12px/1.5 'IBM Plex Mono',monospace;pointer-events:none";
  document.body.appendChild(box);
  function q(a, k) { if (!a.length) return "–"; var s = a.slice().sort(function (x, y) { return x - y; }); return s[Math.min(s.length - 1, Math.floor(s.length * k))].toFixed(2); }
  function keep(a, v) { a.push(v); if (a.length > 240) a.shift(); }
  // A link after the first paint would be a shader compiled while the visitor scrolls. There should be none.
  if (window.WebGL2RenderingContext) { var P = WebGL2RenderingContext.prototype, link = P.linkProgram; P.linkProgram = function () { if (SN.gpu.compiledAt) late++; return link.apply(this, arguments); }; }
  // Every display frame counts here, also those in which nothing is drawn.
  (function beat(now) { if (last && now - last < 1000) { keep(gaps, now - last); if (SN.gpu.compiledAt && now > SN.gpu.compiledAt + 1000) worst = Math.max(worst, now - last); } last = now; requestAnimationFrame(beat); })(0);
  document.addEventListener("visibilitychange", function () { last = 0; });
  var F = null, gl = null, ext = null;
  function hook() {
    F = SN.stage && SN.stage.field; if (!F) { setTimeout(hook, 300); return; }
    gl = F.gl; ext = gl.getExtension("EXT_disjoint_timer_query_webgl2"); var draw = F.draw;
    F.draw = function (st, dt) {
      var now = performance.now(), query = null; if (ext && wait.length < 4) { query = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, query); }
      var busy = draw.call(F, st, dt); if (query) { gl.endQuery(ext.TIME_ELAPSED_EXT); wait.push(query); }
      keep(cpu, performance.now() - now);
      while (wait.length && gl.getQueryParameter(wait[0], gl.QUERY_RESULT_AVAILABLE)) { var done = wait.shift(); if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) keep(gpu, gl.getQueryParameter(done, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(done); }
      return busy;
    };
  }
  hook();
  var seen = { corridor: 0, window: 0, loupe: 0 };
  setInterval(function () {
    var G = SN.gpu, E = SN.shaderWindow && SN.shaderWindow.engine, n = {}, who = []; ["corridor", "window", "loupe"].forEach(function (k) { n[k] = (G[k] - seen[k]) * 2; seen[k] = G[k]; if (n[k]) who.push(k + " " + n[k] + "/s"); });
    var none = "timer not offered by this browser";
    box.textContent = "drawing   " + (who.join(", ") || "nothing, at rest") + "\ndisplay   p50 " + q(gaps, .5) + "  p95 " + q(gaps, .95) + "  worst " + worst.toFixed(1) + " ms" +
      "\ncorridor  " + (gl ? "GPU " + (ext ? "p50 " + q(gpu, .5) + "  p95 " + q(gpu, .95) + " ms" : none) + "\n          script p50 " + q(cpu, .5) + "  p95 " + q(cpu, .95) + " ms, " + gl.drawingBufferWidth + " × " + gl.drawingBufferHeight : "no WebGL 2") +
      "\nwindow    " + (E ? "GPU " + (E.timer ? "p50 " + q(E.gpu, .5) + "  p95 " + q(E.gpu, .95) + " ms" : none) + "\n          sheet " + E.level + ", " + (E.set ? E.set.w + " × " + E.set.h : "not baked") + ", " + E.stats.bakes + " baked" : "off") +
      "\nshared    " + G.overlaps + " frames with two contexts, " + late + " programs linked late\nready     " + (G.compiledAt ? G.compiledAt + " ms, all programs linked" : "compiling");
  }, 500);
})();
