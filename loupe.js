/* The two loupes. Both are the same instrument: a glass disc on a critically damped spring that snaps when it gets
   close to something worth reading.
     SN.loupe.reel   a WebGL2 lens over the live reel: 1:1 video pixels, a refracting rim, split colour at the edge
     SN.loupe.plate  the lens over the numbers, built from stacked, counter-moved copies of the plate, so the only
                     things that change while it moves are compositor transforms */
(function () {
  "use strict";
  var SN = window.SN;
  function spring(o, w, dt) {                                // exact critically damped step, stable at any frame time
    ["x", "y"].forEach(function (k) { var v = "v" + k, d = o[k] - o["t" + k], e = Math.exp(-w * dt), q = (o[v] + w * d) * dt; o[k] = o["t" + k] + (d + q) * e; o[v] = (o[v] - w * q) * e; });
    return Math.abs(o.x - o.tx) + Math.abs(o.y - o.ty) > .15 || Math.abs(o.vx) + Math.abs(o.vy) > 4;
  }

  var VS = "#version 300 es\nin vec2 p;out vec2 q;void main(){q=p;gl_Position=vec4(p,0.,1.);}";
  var FS = "#version 300 es\nprecision highp float;in vec2 q;out vec4 o;uniform sampler2D t;uniform vec2 c,s;uniform float z,px;" +
    "vec3 at(vec2 u){vec2 e=smoothstep(vec2(-.002),vec2(.002),u)*smoothstep(vec2(-.002),vec2(.002),1.-u);return mix(vec3(.043,.086,.118),texture(t,clamp(u,0.,1.)).rgb,e.x*e.y);}" +
    "void main(){float r=length(q);if(r>1.){o=vec4(0.);return;}vec2 n=r>0.?q/r:vec2(0.);" +
    // glass profile: flat in the middle, then the rim bends the picture back in on itself
    "float g=smoothstep(.70,.93,r),b=1./z,m=mix(b,b*.3+.62*(1.-(r-.70)/.23*.5),g*g);float ca=(.004+.05*g*g);" +
    "vec2 u=vec2(q.x,-q.y)*s;vec3 k=vec3(at(c+u*m*(1.+ca)).r,at(c+u*m).g,at(c+u*m*(1.-ca)).b);" +
    "k*=1.-.34*smoothstep(.60,.93,r);" +
    "float key=pow(max(0.,dot(n,normalize(vec2(-.62,.78)))),5.),fill=pow(max(0.,dot(n,normalize(vec2(.66,-.75)))),9.);" +
    "float band=smoothstep(.80,.88,r)*(1.-smoothstep(.895,.925,r));k+=band*(key*.62+fill*.30)*vec3(.95,1.,.97);" +
    "k+=vec3(.02,.032,.040)*smoothstep(.2,.9,q.y);" +
    // barrel: dark metal, engraved ticks, one lime index
    "float a=atan(q.x,q.y)/6.2831853+.5,mt=smoothstep(.925-px,.925+px,r);float tick=step(abs(fract(a*48.)-.5),.09)*step(.955,r)*step(r,.985);" +
    "float idx=step(abs(a-.5),.007)*step(.935,r);vec3 metal=mix(vec3(.075,.085,.088),vec3(.30,.33,.33),pow(.5+.5*dot(n,vec2(-.5,.86)),3.));metal+=tick*.42;metal=mix(metal,vec3(.831,1.,.227),idx);" +
    "k=mix(k,metal,mt);k=mix(k,vec3(.831,1.,.227),(smoothstep(.918-px,.918,r)-smoothstep(.927,.927+px,r))*.9);" +
    "float A=1.-smoothstep(1.-2.*px,1.,r);o=vec4(k*A,A);}";

  function lens(canvas) {
    var gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false }); if (!gl) return null;
    function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }
    var P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P);
    // The driver may still be compiling. Ask for the result later, so the page never waits for it.
    var par = gl.getExtension("KHR_parallel_shader_compile"), u = {}, ok = false;
    var ready = new Promise(function (done) { (function wait() { if (par && !gl.isContextLost() && !gl.getProgramParameter(P, par.COMPLETION_STATUS_KHR)) { setTimeout(wait, 8); return; } ok = !!gl.getProgramParameter(P, gl.LINK_STATUS); if (ok) setup(); done(ok); })(); });
    function setup() { gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var a = gl.getAttribLocation(P, "p"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k[0], k[1]); });
    ["c", "s", "z", "px"].forEach(function (n) { u[n] = gl.getUniformLocation(P, n); }); }
    return {
      ready: ready, get ok() { return ok; }, load: function (src) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); },
      draw: function (cx, cy, sx, sy, z) { gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(u.c, cx, cy); gl.uniform2f(u.s, sx, sy); gl.uniform1f(u.z, z); gl.uniform1f(u.px, 2 / canvas.width); gl.drawArrays(gl.TRIANGLES, 0, 3); },
      free: function () { var e = gl.getExtension("WEBGL_lose_context"); if (e) e.loseContext(); }
    };
  }

  // At rest the glass sits on the frame counter burnt into every frame of the reel.
  var REST = [.071, .953];
  /* host: the positioned video box · card: the loupe's parent, so the disc can hang over the edge of the picture */
  // may(): whether the lens has the GPU to itself right now. While the corridor moves, it keeps its last picture.
  function reel(ctx, card, host, video, poster, may) {
    var cv = document.createElement("canvas"); cv.className = "loupe"; cv.setAttribute("aria-hidden", "true"); card.appendChild(cv);
    var G = null; try { G = lens(cv); } catch (e) { G = null; }
    if (!G) { cv.remove(); return { layout: function () {}, free: function () {}, ready: null }; }
    may = may || function () { return true; }; var dock0 = REST.slice(), queued = null;
    var st = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0 }, D = 160, box = { x: 0, y: 0, w: 1, h: 1 }, raf = 0, last = 0, held = false, ready = false, alive = true, shown = false, w = 9, mix = 0;
    function up(src) { if (!G.ok || !may()) { queued = src; return; } queued = null; try { G.load(src); ready = true; if (!shown) { shown = true; cv.classList.add("is-on"); } } catch (e) { alive = false; cv.remove(); } }
    function draw() {
      if (queued) up(queued); if (!alive || !ready || !G.ok || !may()) return; ctx.mark("loupe"); cv.style.transform = "translate3d(" + (st.x - D / 2).toFixed(1) + "px," + (st.y - D / 2).toFixed(1) + "px,0)";
      // held: one video pixel per screen pixel. Docked: the frame counter (7.4% of the width) fills half the glass.
      var z = mix * Math.max(1.9, (video.videoWidth || 1920) / box.w / Math.min(1.5, window.devicePixelRatio || 1)) + (1 - mix) * D * .5 / (box.w * .074);
      // Docked, the lens looks at the frame counter even where the glass itself has to sit a little higher.
      var k = 1 - mix, cx = (st.x - box.x) / box.w + k * (REST[0] - dock0[0]), cy = (st.y - box.y) / box.h + k * (REST[1] - dock0[1]);
      G.draw(cx, cy, D / 2 / box.w, D / 2 / box.h, z);
    }
    function run() { if (!raf && alive) { last = 0; raf = requestAnimationFrame(step); } }
    function step(now) { raf = 0; var dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; last = now; var more = ctx.REDUCED ? (st.x = st.tx, st.y = st.ty, false) : spring(st, w, dt), to = held ? 1 : 0; if (!more) { st.x = st.tx; st.y = st.ty; st.vx = st.vy = 0; }
      mix += (to - mix) * (ctx.REDUCED ? 1 : 1 - Math.exp(-dt * 10)); if (Math.abs(to - mix) < .004) mix = to; else more = true; draw(); if (more) raf = requestAnimationFrame(step); }
    function dock() { held = false; w = 9; st.tx = box.x + box.w * dock0[0]; st.ty = box.y + box.h * dock0[1]; cv.classList.remove("is-held"); run(); }
    function local(e) { var r = card.getBoundingClientRect(), k = card.offsetWidth / (r.width || 1); return [(e.clientX - r.left) * k - card.clientLeft, (e.clientY - r.top) * k - card.clientTop]; }
    function move(e) { var p = local(e); held = true; w = 24; st.tx = p[0]; st.ty = p[1]; cv.classList.add("is-held"); run(); }
    host.addEventListener("pointermove", function (e) { if (e.pointerType !== "touch") move(e); });
    host.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") dock(); });
    // Touch: pick the glass itself up. The rest of the picture still taps to play and lets the page scroll.
    cv.addEventListener("pointerdown", function (e) { e.preventDefault(); e.stopPropagation(); cv.setPointerCapture(e.pointerId); held = true; ctx.sfx("detent"); });
    cv.addEventListener("pointermove", function (e) { if (held) { move(e); var p = [st.tx, st.ty]; st.tx = Math.max(box.x, Math.min(box.x + box.w, p[0])); st.ty = Math.max(box.y, Math.min(box.y + box.h, p[1] - (e.pointerType === "touch" ? D * .3 : 0))); } });
    cv.addEventListener("pointerup", function () { if (held) { ctx.sfx("lock", .7); dock(); } }); cv.addEventListener("pointercancel", dock);
    if (video.requestVideoFrameCallback) { var f = function () { if (!alive) return; if (ctx.quiet && ctx.quiet()) { video.requestVideoFrameCallback(f); return; } up(video); if (!raf) draw(); video.requestVideoFrameCallback(f); }; video.requestVideoFrameCallback(f); }
    else video.addEventListener("timeupdate", function () { up(video); draw(); });
    video.addEventListener("seeked", function () { if (alive && video.readyState >= 2) { up(video); draw(); } });
    if (poster) { var im = new Image(); im.onload = function () { if (!ready) { up(im); draw(); } }; im.src = poster; }
    G.ready.then(function (ok) { if (!ok) { alive = false; cv.remove(); } else draw(); });
    return {
      ready: G.ready, layout: function () {
        if (!host.offsetWidth) return; D = cv.offsetWidth || 160; var d = Math.min(2, window.devicePixelRatio || 1), n = Math.round(D * d); if (cv.width !== n) cv.width = cv.height = n;
        box = { x: host.offsetLeft, y: host.offsetTop, w: host.offsetWidth || 1, h: host.offsetHeight || 1 };
        // A narrow card has no free corner beside its controls, so the glass rests wholly inside the picture there.
        var inset = D / 2 + 8, narrow = box.w < 520; dock0 = narrow ? [inset / box.w, 1 - inset / box.h] : REST.slice(); if (!held) { dock(); st.x = st.tx; st.y = st.ty; } draw();
      },
      free: function () { alive = false; cancelAnimationFrame(raf); G.free(); cv.remove(); }
    };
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
  SN.loupe = { reel: reel, plate: plate };
})();
