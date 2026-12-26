/* The loupe over the numbers: a glass disc on a critically damped spring that snaps when it gets close to something
   worth reading. It is built from stacked, counter-moved copies of the plate, so the only things that change while it
   moves are compositor transforms. */
(function () {
  "use strict";
  var SN = window.SN;
  function spring(o, w, dt) {                                // exact critically damped step, stable at any frame time
    ["x", "y"].forEach(function (k) { var v = "v" + k, d = o[k] - o["t" + k], e = Math.exp(-w * dt), q = (o[v] + w * d) * dt; o[k] = o["t" + k] + (d + q) * e; o[v] = (o[v] - w * q) * e; });
    return Math.abs(o.x - o.tx) + Math.abs(o.y - o.ty) > .15 || Math.abs(o.vx) + Math.abs(o.vy) > 4;
  }

  /* figs: the plate · html: the marked-up numbers · onFig(i) runs when another number comes under the glass */
  function plate(ctx, figs, html, onFig) {
    var el = document.createElement("div"); el.className = "lens"; el.setAttribute("aria-hidden", "true");
    // Outer discs show the same numbers at a smaller scale, so the picture compresses towards the rim. Two of them
    // carry the red and cyan fringes. The inner disc is the clean, magnified view.
    var discs = [["r", 1, .90], ["c", 1, .925], ["m", .95, 1.0], ["g", .885, 1.16]];
    el.innerHTML = discs.map(function (d) { return '<div class="lens__d lens__d--' + d[0] + '"><div class="lens__p">' + html + "</div></div>"; }).join("") + '<i class="lens__glass"></i>';
    figs.appendChild(el);
    var pages = Array.prototype.slice.call(el.querySelectorAll(".lens__p")), st = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0 }, R = 120, rects = [], fig = -1, raf = 0, last = 0, w = 11, over = false, drag = null, W = 1, H = 1, ready = false;
    function measure() {
      W = figs.offsetWidth; H = figs.offsetHeight; R = el.offsetWidth / 2 || 120; if (!W) return;
      var r = figs.getBoundingClientRect(), k = W / (r.width || 1);
      rects = Array.prototype.map.call(figs.querySelectorAll(":scope > .fig .fig__v"), function (v) { var b = v.getBoundingClientRect(); return { x: (b.left - r.left) * k, y: (b.top - r.top) * k, w: b.width * k, h: b.height * k }; });
      pages.forEach(function (p) { p.style.width = W + "px"; p.style.height = H + "px"; }); ready = rects.length > 0;
    }
    function centre(i) { var b = rects[i]; return [b.x + b.w / 2, b.y + b.h / 2]; }
    function near(x, y) { var best = -1, bd = 1e9; rects.forEach(function (b, i) { var dx = Math.max(b.x - x, 0, x - b.x - b.w), dy = Math.max(b.y - y, 0, y - b.y - b.h), d = Math.hypot(dx, dy) + Math.hypot(x - b.x - b.w / 2, y - b.y - b.h / 2) * .05; if (d < bd) { bd = d; best = i; } }); return [best, bd]; }
    function write() {
      el.style.transform = "translate3d(" + (st.x - R).toFixed(1) + "px," + (st.y - R).toFixed(1) + "px,0)";
      discs.forEach(function (d, i) { var s = d[2], r = R * d[1]; pages[i].style.transform = "translate3d(" + (r - st.x * s).toFixed(1) + "px," + (r - st.y * s).toFixed(1) + "px,0) scale(" + s + ")"; });
      var n = near(st.x, st.y), i = n[1] < R * .8 ? n[0] : fig; if (i !== fig && i >= 0) { fig = i; onFig(i); if (over || drag) ctx.sfx("detent", .7); }
    }
    function run() { if (!raf) { last = 0; raf = requestAnimationFrame(step); } }
    function step(now) { raf = 0; var dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; last = now; var more = ctx.REDUCED ? (st.x = st.tx, st.y = st.ty, false) : spring(st, w, dt); if (!more) { st.x = st.tx; st.y = st.ty; st.vx = st.vy = 0; } write(); if (more) raf = requestAnimationFrame(step); }
    function aim(x, y) {
      // the pull grows as the glass nears the middle of a number, so it clicks into place without grabbing the pointer
      var n = near(x, y), c = n[0] >= 0 ? centre(n[0]) : [x, y], d = Math.hypot(x - c[0], y - c[1]), k = Math.max(0, 1 - d / 130); k = k * k * (3 - 2 * k) * .82;
      st.tx = x + (c[0] - x) * k; st.ty = y + (c[1] - y) * k; w = 20; run();
    }
    function snap(i, now) { if (!ready) measure(); if (!rects[i]) return; var c = centre(i); st.tx = c[0]; st.ty = c[1]; w = 10; if (now) { st.x = c[0]; st.y = c[1]; st.vx = st.vy = 0; fig = i; write(); onFig(i); } else run(); }
    function local(e) { var r = figs.getBoundingClientRect(), k = W / (r.width || 1); return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; }
    figs.addEventListener("pointermove", function (e) { if (e.pointerType === "touch" || drag) return; if (!ready) measure(); over = true; var p = local(e); aim(p[0], p[1]); });
    figs.addEventListener("pointerleave", function (e) { if (e.pointerType === "touch" || drag) return; over = false; snap(near(st.x, st.y)[0]); });
    el.addEventListener("pointerdown", function (e) { if (e.pointerType !== "touch") return; e.preventDefault(); el.setPointerCapture(e.pointerId); var p = local(e); drag = { x: st.x - p[0], y: st.y - p[1] }; });
    el.addEventListener("pointermove", function (e) { if (!drag) return; var p = local(e); aim(Math.max(0, Math.min(W, p[0] + drag.x)), Math.max(0, Math.min(H, p[1] + drag.y))); });
    var end = function () { if (!drag) return; drag = null; snap(near(st.x, st.y)[0]); ctx.sfx("lock", .7); }; el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
    return { measure: function () { ready = false; measure(); if (ready) snap(fig < 0 ? 0 : fig, true); }, snap: snap, get fig() { return fig; }, hovering: function () { return over; } };
  }
  SN.loupe = { plate: plate };
})();
