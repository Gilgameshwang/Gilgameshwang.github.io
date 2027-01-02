/* The folded sheet: every work on one long strip of paper, folded like an accordion book so all of it fits in one look.
   A folded work is a graphite drawing. The one you point at opens flat and takes paint. Nothing else on the page has
   colour, so there is never a question of where to look.

     var sheet = SN.fold.create(canvas, { items, reduced, onSettle, onMove })
     sheet.boot()            compiles both programs and draws with each once. Resolves false without WebGL2
     sheet.size(w, opt)      lays the strip out for a width in CSS pixels. Returns { w, h, flat, tall }
     sheet.open(i, at)       opens a work. `at` is where the paint starts, 0..1 in the picture
     sheet.rect(i)           where a work will be once everything has come to rest: { x, y, w, h }
     sheet.stats             frames drawn and pictures on the GPU, for scripts/perf-scroll.mjs

   One WebGL2 context, two small programs, thirteen draws of two triangles pairs. The loop runs only while something
   moves and then stops itself. Films never go through WebGL: once the sheet is still, app.js lays a real video over
   the open picture and the browser composites it. */
(function () {
  "use strict";
  var SN = window.SN, clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var CAM = 2300, DEPTH = .40, SHADOW = 34, OMEGA = 10.5;          // camera distance, how deep a fold goes, css px under the sheet, spring
  var VERT = "#version 300 es\n" + [
    "precision highp float;",
    "uniform vec4 uBox;      // along: start, size. across: start, size. CSS px",
    "uniform vec4 uFold;     // depth of the valley, camera distance, crop along the fold, where that crop is centred",
    "uniform vec3 uView;     // canvas size in CSS px, 1 when the folds are stacked",
    "uniform float uFloor;   // 0 the sheet, otherwise length of its shadow",
    "out vec2 vUv, vQ; out float vSide;",
    "void main(){",
    "  float c=float(gl_VertexID&1), d=float((gl_VertexID>>1)&1), side=float(gl_InstanceID);",
    "  float a=(side+c)*.5, back=side<.5?c:1.-c, k=uFold.y/(uFold.y+uFold.x*back);      // ridge at both ends, valley in the middle",
    "  float along=uBox.x+uBox.y*a, across=uBox.z+uBox.w*(.5+(mix(d,1.,step(.001,uFloor))-.5)*k)+uFloor*d;",
    "  float w=max(uFold.z,.02), m=clamp(uFold.w,w*.5,1.-w*.5); vec2 q=vec2(m+(a-.5)*w,d);",
    "  vec2 p=uView.z>.5?vec2(across,along):vec2(along,across); vUv=uView.z>.5?q.yx:q; vQ=vec2(back,d); vSide=side;",
    "  gl_Position=vec4((p/uView.xy*2.-1.)*vec2(1.,-1.)/k,0.,1./k);                      // perspective-correct along each leaf",
    "}"].join("\n");
  var LEAF = "#version 300 es\n" + [
    "precision highp float; in vec2 vUv, vQ; in float vSide; out vec4 o;",
    "uniform sampler2D tLine,tOil,tNoise; uniform vec4 uState; uniform vec2 uAt; uniform vec3 uPaper,uInk,uChalk; uniform float uBite,uClear;",
    "void main(){",
    "  float open=uState.x, paint=uState.y, drawn=uState.z, press=uState.w, f=1.-open;",
    "  float streak=texture(tNoise,vec2(vUv.x*.9+vUv.y*.35,vUv.y*5.)).r, blob=texture(tNoise,vUv*1.6+.3).r, tooth=texture(tNoise,vUv*vec2(9.,5.)).r;",
    "  float g=texture(tLine,vUv).r, come=smoothstep(0.,.25,drawn*1.3-streak*.55-blob*.45);",
    "  come*=mix(1.,smoothstep(.08,.62,vUv.x),uClear*f); g=mix(.5,g,press*come); vec3 paper=uPaper*(.97+.06*tooth), col=g<.5?mix(uInk,paper,g*2.):mix(paper,uChalk,g*2.-1.);",
    "  if(paint>.001){                                                                     // oil runs out from where the sheet was touched",
    "    float t=paint*1.78-length((vUv-uAt)*vec2(1.,.62))*.95-streak*.46-blob*.26, m=smoothstep(0.,.014,t), rim=smoothstep(.06,.0,t)*m;",
    "    col*=1.-.45*smoothstep(-.03,0.,t)*(1.-m); vec3 oil=texture(tOil,vUv).rgb; col=mix(col,oil*(1.+.30*rim)+.05*rim,m);",
    "  }",
    "  float lit=vSide<.5?.66:1.05, valley=smoothstep(.45,1.,vQ.x), ridge=smoothstep(.09,0.,vQ.x);",
    "  col*=mix(1.,lit*(1.-.34*valley),f*uBite); col+=ridge*f*.10*(vSide<.5?.5:1.);",
    "  col*=1.-.05*open*smoothstep(.985,1.,vQ.x)*(1.-paint);",
    "  o=vec4(col,1.);",
    "}"].join("\n");
  var FLOOR = "#version 300 es\n" + [
    "precision highp float; in vec2 vUv, vQ; in float vSide; out vec4 o; uniform vec4 uState; uniform vec3 uInk;",
    "void main(){ float t=1.-vQ.y, a=t*t*.30; o=vec4(uInk*a,a); }"].join("\n");

  function create(canvas, cfg) {
    var N = cfg.items.length, gl = null, prog = {}, blank = null, noise = null, soft = false, alive = false, raf = 0, last = 0, awake = false, V = { w: 0, h: 0, pr: 1, tall: false, flat: 0, size: 0, gap: 0 };
    var cur = -1, queue = [], settled = false, holding = false;
    var S = cfg.items.map(function () { return { w: 0, v: 0, to: 0, p: 0, d: 0, g: 0, gv: 0, gt: 0, line: null, oil: null, at: [.5, .5], busy: {}, dry: false }; });
    var stats = { frames: 0, draws: 0, pictures: 0, programs: 0 };

    /* ------------------------------------------------------------ GL */
    function shader(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    function boot() {
      try { gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true, depth: false, stencil: false, powerPreference: "high-performance" }); } catch (e) { gl = null; }
      if (!gl) return Promise.resolve(false);
      var who = ""; try { var x = gl.getExtension("WEBGL_debug_renderer_info"); who = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch (e) { /* unknown is fine */ }
      soft = /swiftshader|llvmpipe|software|basic render/i.test(who); stats.renderer = who;
      var par = gl.getExtension("KHR_parallel_shader_compile"), vs = shader(gl.VERTEX_SHADER, VERT), jobs = [["leaf", LEAF], ["floor", FLOOR]].map(function (j) { var p = gl.createProgram(), fs = shader(gl.FRAGMENT_SHADER, j[1]); gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p); return { n: j[0], p: p, fs: fs }; });
      return new Promise(function (ok) {
        (function wait() { if (par && !jobs.every(function (j) { return gl.getProgramParameter(j.p, par.COMPLETION_STATUS_KHR); })) { setTimeout(wait, 8); return; } ok(); })();
      }).then(function () {
        for (var i = 0; i < jobs.length; i++) {
          var j = jobs[i]; if (!gl.getProgramParameter(j.p, gl.LINK_STATUS)) { if (window.console) console.info("Folded sheet off: " + (gl.getShaderInfoLog(j.fs) || gl.getProgramInfoLog(j.p))); return false; }
          var u = {}, n = gl.getProgramParameter(j.p, gl.ACTIVE_UNIFORMS); for (var k = 0; k < n; k++) { var a = gl.getActiveUniform(j.p, k); u[a.name] = gl.getUniformLocation(j.p, a.name); } prog[j.n] = { p: j.p, u: u }; stats.programs++;
        }
        gl.bindVertexArray(gl.createVertexArray()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        blank = texture(1, 1, new Uint8Array([128, 128, 128, 255])); noise = texture(256, 256, grain());
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); alive = true;
        canvas.width = canvas.height = 4; V.w = V.h = 4; V.size = 2; V.flat = 2; S.forEach(function (s) { s.w = .3; }); draw(); gl.flush();      // some drivers only finish a program when it first draws
        return true;
      });
    }
    function texture(w, h, src) {
      var t = gl.createTexture(), img = !(src instanceof Uint8Array), rep = w > 1 && !img ? gl.REPEAT : gl.CLAMP_TO_EDGE, aniso = gl.getExtension("EXT_texture_filter_anisotropic");
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, w > 1 ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, gl.RGBA8, w, h);
      if (img) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, src);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, rep); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, rep); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, w > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      if (w > 1) gl.generateMipmap(gl.TEXTURE_2D); if (aniso && img) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, soft ? 3 : 8); return t;
    }
    // four octaves of value noise that tile, in one 256² picture
    function grain() {
      var n = 256, out = new Uint8Array(n * n * 4), f = new Float32Array(n * n), seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
      [[8, .5], [16, .27], [32, .15], [64, .08]].forEach(function (o) { var c = o[0], g = []; for (var i = 0; i < c * c; i++) g.push(rnd()); for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { var u = x / n * c, v = y / n * c, i0 = Math.floor(u), j0 = Math.floor(v), a = u - i0, b = v - j0; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); var i1 = (i0 + 1) % c, j1 = (j0 + 1) % c; f[y * n + x] += o[1] * ((g[j0 * c + i0] * (1 - a) + g[j0 * c + i1] * a) * (1 - b) + (g[j1 * c + i0] * (1 - a) + g[j1 * c + i1] * a) * b); } });
      for (var k = 0; k < n * n; k++) { var q = clamp((f[k] - .5) * 1.9 + .5, 0, 1) * 255; out[k * 4] = out[k * 4 + 1] = out[k * 4 + 2] = q; out[k * 4 + 3] = 255; } return out;
    }
    // Pictures are decoded off the main thread. At most one goes to the GPU in a frame, so a slow network never shows as a stutter.
    function picture(i, kind) {
      var s = S[i]; if (!alive || s[kind]) return Promise.resolve(); if (s.busy[kind]) return s.busy[kind];
      return s.busy[kind] = fetch(SN.resolve(cfg.items[i][kind])).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { return createImageBitmap(b, { premultiplyAlpha: "none", colorSpaceConversion: "none" }); }).then(function (m) {
        return new Promise(function (ok) { queue.push({ s: s, kind: kind, m: m, ok: ok, first: i === cur }); queue.sort(function (a, b) { return b.first - a.first; }); wake(); });
      }).catch(function () { s.busy[kind] = null; if (kind === "oil") { s.dry = true; wake(); } });
    }
    function take() {
      var q = queue.shift(); if (!q) return false; q.s[q.kind] = texture(q.m.width, q.m.height, q.m); if (q.m.close) q.m.close(); stats.pictures++; q.ok(); return true;
    }

    /* ------------------------------------------------------------ layout. Two axes: along the strip, and across it */
    function size(w, opt) {
      var tall = !!opt.tall, h; V.tall = tall; V.row = opt.row; V.gap = tall ? opt.gap || 0 : 0;
      if (tall) { V.flat = Math.round(w * 9 / 16); V.across = w; V.along = V.flat + V.gap + opt.row * (N - 1); h = V.along; }
      else { V.across = Math.round(Math.min(opt.high, w * opt.share * 9 / 16)); V.flat = Math.round(V.across * 16 / 9); V.along = w; h = V.across + SHADOW; }
      var pr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt((soft ? 1.1e6 : 3.2e6) / (w * h))); V.w = w; V.h = h; V.pr = pr;
      if (alive) { canvas.width = Math.round(w * pr); canvas.height = Math.round(h * pr); } canvas.style.height = h + "px";
      aim(); S.forEach(function (s) { s.w = s.to; s.v = 0; s.g = s.gt; s.gv = 0; }); if (alive) { if (awake) return V; draw(); } return V;
    }
    // Widths when everything is at rest. The open work lies flat, its neighbours stand a little wider, the rest share what is left.
    function aim() {
      var left = V.along - (cur < 0 ? 0 : V.flat + V.gap), sum = 0, k = cfg.items.map(function (it, i) { if (i === cur) return 0; var v = V.tall ? 1 : it.weight * (cur < 0 ? 1 : 1 + .30 * Math.exp(-Math.abs(i - cur) * .9)); sum += v; return v; });
      S.forEach(function (s, i) { s.to = i === cur ? V.flat : left * k[i] / sum; s.gt = i === cur ? V.gap : 0; }); canvasRest();
    }
    function canvasRest() { var x = 0; S.forEach(function (s) { s.x = x; x += s.to + s.gt; }); }
    function rect(i) { var s = S[i]; return V.tall ? { x: 0, y: s.x, w: V.across, h: s.to } : { x: s.x, y: 0, w: s.to, h: V.across }; }

    /* ------------------------------------------------------------ motion */
    function open(i, at, now) {
      if (i === cur) return; cur = i; settled = false; if (i >= 0) { S[i].at = at || [.5, .45]; picture(i, "oil"); } aim();
      if (cfg.reduced || now || !alive) { S.forEach(function (s, k) { s.w = s.to; s.g = s.gt; s.v = s.gv = 0; s.p = k === cur && s.oil ? 1 : 0; }); }
      if (alive) wake(); else rest();
    }
    function wake() { if (awake || !alive || holding || document.hidden) return; awake = true; last = 0; raf = requestAnimationFrame(tick); if (cfg.onMove) cfg.onMove(); }
    function halt() { if (!awake) return; awake = false; cancelAnimationFrame(raf); }
    function spring(s, k, v, to, dt) { var x = s[k] - to, e = Math.exp(-OMEGA * dt), c = s[v] + OMEGA * x; s[k] = to + (x + c * dt) * e; s[v] = (s[v] - c * OMEGA * dt) * e; if (Math.abs(s[k] - to) < .05 && Math.abs(s[v]) < 2) { s[k] = to; s[v] = 0; return false; } return true; }
    function toward(s, k, to, step) { if (s[k] === to) return false; s[k] = s[k] < to ? Math.min(to, s[k] + step) : Math.max(to, s[k] - step); return true; }
    function tick(now) {
      if (!awake) return; var dt = last ? clamp((now - last) / 1000, .001, .05) : 1 / 60, more = take(); last = now;
      S.forEach(function (s, i) {
        var a = spring(s, "w", "v", s.to, dt), b = V.gap ? spring(s, "g", "gv", s.gt, dt) : false, on = i === cur && s.oil && (s.w > V.flat * .4);
        var c = toward(s, "p", on ? 1 : i === cur ? s.p : 0, cfg.reduced ? 1 : dt / (i === cur ? .95 : .30)), d = s.line ? toward(s, "d", 1, cfg.reduced ? 1 : dt / .7) : false;
        if (a || b || c || d) more = true;
      });
      draw(); if (more) raf = requestAnimationFrame(tick); else { halt(); rest(); }
    }
    function rest() { if (settled || cur < 0 || (alive && !S[cur].oil && !S[cur].dry)) return; settled = true; if (cfg.onSettle) cfg.onSettle(cur); }
    function draw() {
      if (!alive) return; var x = 0, L = prog.leaf, F = prog.floor, pos = S.map(function (s) { var a = x; x += s.w + s.g; return a; }), leaf = V.flat / 2; stats.frames++;
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      function box(u, s, i) {
        var o = clamp(s.w / Math.max(1, V.flat), 0, 1), dep = Math.sqrt(Math.max(0, leaf * leaf - s.w * s.w / 4)) * DEPTH * (V.tall ? .5 : 1), it = cfg.items[i];
        gl.uniform4f(u.uBox, pos[i], s.w, 0, V.across); gl.uniform4f(u.uFold, dep, V.tall ? 900 : CAM, V.tall ? .22 + .78 * o * o : .15 + .85 * Math.pow(o, .75), it.focus == null ? .5 : it.focus); gl.uniform3f(u.uView, V.w, V.h, V.tall ? 1 : 0); return o;
      }
      if (!V.tall) { gl.useProgram(F.p); gl.uniform3fv(F.u.uInk, cfg.ink); gl.uniform1f(F.u.uFloor, SHADOW); S.forEach(function (s, i) { box(F.u, s, i); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 2); stats.draws++; }); }
      gl.useProgram(L.p); gl.uniform1i(L.u.tLine, 0); gl.uniform1i(L.u.tOil, 1); gl.uniform1i(L.u.tNoise, 2); gl.uniform1f(L.u.uFloor, 0); gl.uniform1f(L.u.uBite, V.tall ? .62 : 1); gl.uniform1f(L.u.uClear, V.tall ? 1 : 0);   // stacked folds keep their left end clear for a name
      gl.uniform3fv(L.u.uPaper, cfg.paper); gl.uniform3fv(L.u.uInk, cfg.ink); gl.uniform3fv(L.u.uChalk, cfg.chalk); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, noise);
      S.forEach(function (s, i) {
        var o = box(L.u, s, i); gl.uniform4f(L.u.uState, o * o * (3 - 2 * o), s.p, s.d, V.tall ? .55 + .45 * o : 1); gl.uniform2f(L.u.uAt, s.at[0], s.at[1]);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.line || blank); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, s.oil || blank); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 2); stats.draws++;
      });
    }
    canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); halt(); alive = false; queue = []; S.forEach(function (s) { s.line = s.oil = null; s.busy = {}; s.p = 0; }); if (cfg.onLost) cfg.onLost(); });

    return {
      boot: boot, size: size, open: open, rect: rect, draw: draw, picture: picture, stats: stats, wake: wake,
      hold: function (on) { holding = on; settled = false; if (on) halt(); else if (alive) wake(); else rest(); },           // the page that is on screen is not this one
      get moving() { return awake; }, get cur() { return cur; }, get alive() { return alive; }, get view() { return V; }, get settled() { return settled; }
    };
  }
  SN.fold = { create: create };
})();
