/* The entry visual: the reel, opened up. Four glass plates share one optical axis.
     code       what the current sequence is made of, drawn once per chapter and swapped as the reel reaches it
     structure  the live frame reduced to its edges, computed from the video in the shader
     picture    the live frame itself
     sound      the film strip, its 152 loudness windows and the playhead
   At rest they lie flat in front of the folded screen's cover and register with each other: structure and picture share
   one frame, split by a cut that follows the pointer. On arrival they hang apart along the axis and slide into register
   while the screen unfolds. When another leaf opens they part again. They live in the corridor's own coordinates and are drawn in its screen pass (see field.js), so there
   is no second context and nothing runs while the camera is elsewhere.

   The page still owns the layout. app.js measures the plates' places in the DOM and hands them over, so the controls
   on top line up, and the same markup is what the column views show without WebGL. */
(function () {
  "use strict";
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); }, mix = function (a, b, t) { return a + (b - a) * t; };
  var ease = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  function shaders(HEAD, VERT) {
    var V = VERT + /* glsl */`
uniform vec3 uO, uX, uY; uniform vec2 uSize; uniform float uPad;
layout(location=0) in vec2 position; out vec2 vU; out float vD;
void main() { vec2 q = vec2(position.x, position.y * .5 + .5), pad = uPad / uSize; q = q * (1. + 2. * pad) - pad; vec3 w = uO + uX * q.x + uY * q.y; vD = w.z - uCam.z; gl_Position = worldClip(w, vD); vU = q; }`;
    var F = HEAD + /* glsl */`
uniform int uKind; uniform vec2 uSize; uniform float uPad, uAlpha, uCut, uPlay, uOpen, uRow, uLive; uniform vec4 uMarks; uniform vec3 uFit;
uniform sampler2D uVid, uCode, uScene, uMural, uWave;
in vec2 vU; in float vD; out vec4 o;
float bar(float v, float c, float w, float fw) { return max(0., min(v + fw * .5, c + w) - max(v - fw * .5, c - w)) / fw; }
vec3 behind(vec2 bend) { vec2 u = (gl_FragCoord.xy + bend) / vec2(uRes / uPx); return texture(uScene, clamp(u, 0., 1.) * uFit.xy).rgb; }
float luma(vec2 u) { return dot(texture(uVid, u).rgb, vec3(.30, .59, .11)); }
vec3 picture(vec2 u, vec2 f, float split) {
  vec2 a = f * vec2(.25, .12), b = f * vec2(-.12, .25), s = vec2(split, 0.);
  vec3 c = (texture(uVid, u + a) + texture(uVid, u - a) + texture(uVid, u + b) + texture(uVid, u - b)).rgb * .25;
  if (split > .0002) { c.r = texture(uVid, u + s).r; c.b = texture(uVid, u - s).b; } return c;
}
void main() {
  vec2 g = (abs(vU - .5) - .5) * uSize, fw = max(fwidth(vU), vec2(1e-6)), px = fw * uSize; float ap = max(px.x, px.y), sd = max(g.x, g.y);
  float cov = clamp(.5 - g.x / px.x, 0., 1.) * clamp(.5 - g.y / px.y, 0., 1.), A = uAlpha * smoothstep(120., 420., vD);
  vec2 u = clamp(vU, 0., 1.); float rim = exp(sd / (1.1 * ap)), up = 1. - u.y;
  float cut = uCut - (u.y - .5) * .07 * (1. - uOpen), k = u.x - cut;
  if (uKind == 0) {                                                                          // picture
    float edge = clamp(k / fw.x + .5, 0., 1.);
    vec3 c = picture(u, fw, .0055 * exp(-max(k, 0.) / .010) * step(.001, uCut)); c *= .93; c += rim * .10 * PALE;
    float a = cov * edge * A; o = vec4(c * a, a);
  } else if (uKind == 1) {                                                                   // structure
    float keep = clamp(-k / fw.x + .5, 0., 1.); vec2 s = max(fw * .85, vec2(1. / 1920., 1. / 1080.));
    float a = luma(u + s * vec2(-1., -1.)), b = luma(u + s * vec2(0., -1.)), c = luma(u + s * vec2(1., -1.)), d = luma(u + s * vec2(-1., 0.)), e = luma(u + s * vec2(1., 0.)), f = luma(u + s * vec2(-1., 1.)), h = luma(u + s * vec2(0., 1.)), i = luma(u + s * vec2(1., 1.));
    vec2 gr = vec2(c + 2. * e + i - a - 2. * d - f, f + 2. * h + i - a - 2. * b - c); float m = smoothstep(.10, .85, length(gr));
    vec3 col = mix(vec3(.030, .046, .068), behind(vec2(0.)) * .9, .22) + COOL * .030 * luma(u);
    // the frame's own guides: thirds, centre and the title-safe box
    vec2 q = u * uSize; float dash = step(.5, fract((q.x + q.y) / 9.)), gd = (bar(u.x, 1. / 3., .3 / uSize.x, fw.x) + bar(u.x, 2. / 3., .3 / uSize.x, fw.x) + bar(u.y, 1. / 3., .3 / uSize.y, fw.y) + bar(u.y, 2. / 3., .3 / uSize.y, fw.y)) * dash;
    vec2 sf = abs(u - .5) - vec2(.45, .42); float sb = bar(max(sf.x * uSize.x, sf.y * uSize.y), 0., .4, ap); col += COOL * (gd * .26 + sb * .22);
    col += mix(COOL, PALE, .6) * m * 1.05; col += rim * .5 * COOL;
    float cl = exp(-abs(k) * uSize.x / (1.0 * max(1., ap))) * (1. - uOpen); col += LIME * cl * .9 + LIME * .10 * exp(-abs(k) * uSize.x / 9.) * (1. - uOpen);
    float al = cov * keep * A * mix(.97, .86, uOpen); o = vec4(col * al, al);
  } else if (uKind == 2) {                                                                   // code
    float bev = smoothstep(-9., 0., sd); vec2 n = vec2(sign(u.x - .5) * step(g.y, g.x), -sign(u.y - .5) * step(g.x, g.y));
    vec4 t = texture(uCode, vec2(u.x, (u.y + uLive) * .25));
    vec3 col = mix(vec3(.036, .052, .074) * (1. + .5 * up), behind(-n * bev * 26. / uPx) * 1.6, .10 + .55 * bev);
    float row = clamp(.5 - (abs(u.y - uRow) - .5 * 17. / uSize.y) / fw.y, 0., 1.); col += LIME * row * (.075 + .8 * bar(u.x, .004, 1.1 / uSize.x, fw.x));
    col = mix(col, t.rgb, t.a); col += rim * mix(COOL, PALE, .5) * (.34 + .40 * up);
    float al = cov * A * .965; o = vec4(col * al, al);
  } else if (uKind == 3) {                                                                   // film strip and sound
    float on = step(u.x, uPlay); vec3 col = mix(vec3(.034, .050, .072), behind(vec2(0.)), .16); float y = u.y * uSize.y, H = uSize.y, fs = 20.;
    vec3 film = textureLod(uMural, vec2(u.x, .5 + clamp(y / fs, .02, .98) * .5), max(0., log2(fw.x * 1080.))).rgb; float fm = clamp((fs - y) / px.y + .5, 0., 1.); col = mix(col, film * mix(.40, .92, on), fm);
    float i = floor(u.x * uMarks.w), v = texelFetch(uWave, ivec2(int(clamp(i, 0., uMarks.w - 1.)), 0), 0).r, hh = 1. + v * (H - fs - 14.) * .5, cy = fs + (H - fs) * .5;
    float b = clamp((hh - abs(y - cy)) / px.y + .5, 0., 1.) * bar(fract(u.x * uMarks.w), .5, .28, fw.x * uMarks.w); col = mix(col, mix(vec3(.34, .43, .53), LIME * .96, on), b);
    for (int m = 0; m < 3; m++) col += PALE * .30 * bar(u.x, uMarks[m], .45 / uSize.x, fw.x);
    float ph = abs(u.x - uPlay) * uSize.x; col = mix(col, vec3(1.), clamp((1. - ph) / px.x + .5, 0., 1.)); col += LIME * .22 * exp(-ph / 5.); col += rim * COOL * .30;
    float al = cov * A * .96; o = vec4(col * al, al);
  } else if (uKind == 4) {                                                                   // the polished edge of a plate
    float al = cov * A * uOpen; vec3 col = mix(COOL, PALE, .5) * (.22 + .78 * pow(1. - u.x, 3.)) * (.55 + .45 * up); o = vec4(col * al, al * .85);
  } else if (uKind == 5) {                                                                   // the frames still to come, receding behind the picture
    float t = fract(uPlay + u.x * .55); vec3 col = textureLod(uMural, vec2(t, .5 + clamp(u.y, .004, .996) * .5), max(0., log2(fw.x * .55 * 1080.))).rgb;
    float al = cov * A * uOpen * (1. - smoothstep(.35, 1., u.x)); o = vec4(col * .62 * al, al * .9);
  } else {                                                                                   // soft shadow
    float s = max(length(max(g, 0.)) + min(sd, 0.), -uPad); float al = A * .62 * (1. - smoothstep(-uPad * .4, uPad, s)); o = vec4(vec3(.008, .012, .02) * al, al);
  }
}`;
    return { plate: [V, F] };
  }

  /* ------------------------------------------------------------------ the code plate's text, one panel per chapter
     Numbers come from the reel's own data. The component lines are the ones the reel itself shows on screen. */
  function listing(R) {
    var c = R.chapters.map(function (x) { return x.f; });
    var head = [["<", "Composition", " id=", '"MotionReel"'], ["  fps=", "{" + R.fps + "}", " width=", "{" + R.width + "}", " height=", "{" + R.height + "}"], ["  durationInFrames=", "{" + R.frames + "}", " />"], []];
    var open = function (i) { return ["<", "Sequence", " from=", "{" + c[i] + "}", ">"]; }, close = ["</", "Sequence", ">"];
    return [
      { name: "Lockup.tsx", at: 4, rows: head.concat([open(0), ["  <", "Lockup"], ["    width=", "{119}"], ["    weight=", "{900}"], ["    stop=", '"square"', " />"], close]) },
      { name: "showcase-reel, zsh", at: 5, rows: head.concat([open(1), ["  $ ", "npx remotion render MotionReel"], ["  ✓ ", "Bundled", "  src/index.ts"], ["  ✓ ", "Composition", "  " + R.width + "×" + R.height], ["  ✓ ", "Rendered", "  " + R.frames + "/" + R.frames], close]) },
      { name: "LaunchFrame.tsx", at: 4, rows: head.concat([open(2), ["  <", "LaunchFrame"], ["    theme=", '"signal"', " radius=", "{64}"], ["    surface=", '"#2E3BFF"', " ink=", '"#F5F7FF"'], ["    headline=", '"Same code. New brand."', " />"], close]) },
      { name: "MotionReel.tsx", at: 4, rows: head.concat([open(3), ["  Programmatic launch video"], ["  60fps · code-driven"], close]) }
    ];
  }
  function tokens(row) {
    return row.map(function (s) { var t = s.trim(); return [s, /^["]/.test(t) ? "s" : /^\{/.test(t) ? "n" : /^[A-Z]\w+$/.test(t) ? "c" : /^(npx|\$|✓)/.test(t) ? (t === "$" || t === "✓" ? "s" : "c") : "p"]; });
  }

  // The same listing as markup, for the column views and for anyone without WebGL.
  function html(R, i) { return listing(R)[i].rows.map(function (r) { return tokens(r).map(function (t) { return '<span class="' + t[1] + '">' + t[0].replace(/</g, "&lt;") + "</span>"; }).join(""); }).join("\n"); }

  function create(o) {
    var gl = o.gl, F = o.F, R = o.reel; if (!R) return null;
    var S = { open: 1, vo: 0, cut: .40, hover: 0, px: 0, py: 0, alive: false, want: null, u: 0, play: 0, chap: 0, seen: false }, P = null, dims = null, sheet = document.createElement("canvas"), code = listing(R), q = 1, dirty = true, hasPic = false, wave = null, STILL = o.reduced;
    if (STILL) S.open = 0;
    function chapter(f) { var c = 0; R.chapters.forEach(function (x, i) { if (x.f <= f) c = i; }); return c; }

    function paint() {
      if (!P || !o.geo()) return; dirty = false; var W = Math.round(P.code.w * q), H = Math.round(P.code.h * q), c; if (!W || !H) return; sheet.width = W; sheet.height = H * 4; c = sheet.getContext("2d"); c.clearRect(0, 0, W, H * 4); c.scale(q, q);
      var u = P.cu || P.u, lh = 17 * u, x = 15 * u, INK = { p: "#8fa1b3", c: "#eaf2fa", s: "#a9d4ff", n: "#d4ff3a" }; c.textBaseline = "alphabetic";
      code.forEach(function (d, i) {
        var y = i * P.code.h + 21 * u; c.font = "500 " + 11 * u + "px 'IBM Plex Mono', monospace"; c.fillStyle = "#8fa1b3"; c.fillText(d.name, x, y);
        c.fillStyle = "rgba(168,212,255,.20)"; c.fillRect(0, i * P.code.h + 31 * u, P.code.w, 1 / q); y = i * P.code.h + 49 * u; c.font = "400 " + 11.5 * u + "px 'IBM Plex Mono', monospace";
        d.rows.forEach(function (r, n) { var at = x; tokens(r).forEach(function (t) { c.fillStyle = INK[t[1]]; c.fillText(t[0], at, y + n * lh); at += c.measureText(t[0]).width; }); });
      });
      o.texture("uCode", sheet);
      if (!wave) { wave = true; var v = o.waveform || [0], row = document.createElement("canvas"); row.width = v.length; row.height = 1; var k = row.getContext("2d"), im = k.createImageData(v.length, 1); v.forEach(function (a, i) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = a * 2.55; im.data[i * 4 + 3] = 255; }); k.putImageData(im, 0, 0); o.texture("uWave", row); }
    }
    // P.u scales the plates, P.cu the lettering on the code plate. rects: centre and size of each plate at rest, in page pixels from the corridor's axis
    function place(r) { P = r; dirty = true; }

    /* a plate's pose: centre, turn, tilt and size, between lying in the page and hanging on the axis */
    function pose(rest, st, open, lead, e, turn, tilt) {
      var k = ease(e), z0 = F + (rest.z || 0), s = z0 / F / st.u, keep = 1 - (rest.p || 0) * (1 - k), lock = st.lock, ox = st.ox || 0, oy = st.oy || 0;     // ox, oy: where the hall's camera stands. The rest is the sway of the hand
      var c = [mix(rest.x * s + ox + (st.x - ox) * lock * keep, open[0] + ox, k), mix(rest.y * s + oy + (st.y - oy) * lock * keep, open[1] + oy, k), mix(z0, open[2], k)], W = mix(rest.w * s, open[3], k), H = mix(rest.h * s, open[4], k), a = turn, b = tilt;
      var ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), X = [ca * W, 0, -sa * W], Y = [sa * sb * H, cb * H, ca * sb * H];
      return { o: [c[0] - X[0] / 2 - Y[0] / 2, c[1] - X[1] / 2 - Y[1] / 2, c[2] - X[2] / 2 - Y[2] / 2], x: X, y: Y, n: [sa * cb, -sb, ca * cb], w: W, h: H, z: c[2] };
    }
    function plate(u, p, kind, alpha, pad, extra) {
      gl.uniform1i(u.uKind, kind); gl.uniform3fv(u.uO, p.o); gl.uniform3fv(u.uX, p.x); gl.uniform3fv(u.uY, p.y); gl.uniform2f(u.uSize, p.w, p.h); gl.uniform1f(u.uPad, pad); gl.uniform1f(u.uAlpha, alpha);
      if (extra) Object.keys(extra).forEach(function (k) { gl.uniform1f(u[k], extra[k]); }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return 1;
    }
    function side(p, t, right) { var o0 = p.o, n = p.n, a = right ? p.x : [0, 0, 0]; return { o: [o0[0] + a[0], o0[1] + a[1], o0[2] + a[2]], x: [n[0] * t, n[1] * t, n[2] * t], y: p.y, w: t, h: p.h }; }

    function update(st, dt) {
      S.alive = !st.narrow && !!P && (st.reel || 0) > .02; if (!S.alive || !hasPic) { S.vo = 0; return false; }
      // apart while their leaf is folded, together once it is open
      var away = 1 - clamp(st.reel, 0, 1), to = STILL ? 0 : ease(away) * .55, w = away > .01 && S.met ? 9 : 3.4, d = S.open - to, e = Math.exp(-w * dt), v = (S.vo + w * d) * dt, busy = false;
      S.open = to + (d + v) * e; S.vo = (S.vo - w * v) * e; if (Math.abs(S.open - to) < 8e-4 && Math.abs(S.vo) < .01) { S.open = to; S.vo = 0; if (!to) S.met = true; } else busy = true;
      var k = 1 - Math.exp(-dt * 11), cut = S.want == null ? .40 : S.want, h = S.want == null || STILL ? 0 : 1;
      [["cut", cut, 5e-4], ["hover", h, 2e-3], ["px", h ? S.tx : 0, 2e-3], ["py", h ? S.ty : 0, 2e-3]].forEach(function (x) { var g = x[1] - S[x[0]]; if (Math.abs(g) < x[2]) S[x[0]] = x[1]; else { S[x[0]] += g * k; busy = true; } });
      return busy;
    }
    function draw(st) {
      if (!S.alive || !P) return 0; if (dirty) paint(); if (!hasPic) return 0;
      var u = o.use("plate"), n = 0, E = S.open, h = S.hover, at = function (lag) { return clamp(E * 1.28 - lag * .28, 0, 1); }, T = .60, L = .16, ctr = [330, -20, F + 330], ax = [Math.sin(T), 0, Math.cos(T)];
      function hang(d, dy, w, hh) { return [ctr[0] + ax[0] * d, ctr[1] + dy, ctr[2] + ax[2] * d, w, hh]; }
      var lean = S.px * .16 * h, nod = -S.py * .10 * h, lift = h * 26, turn = function (e, k) { return T * ease(e) + lean * k; }, tl = function (e, k) { return L * ease(e) * .4 + nod * k; };
      var eP = at(1), eS = at(.45), eC = at(0), eW = at(.7), v = P.pic, c = P.code, s = P.wave;
      var pic = pose({ x: v.x, y: v.y, w: v.w, h: v.h, z: lift * .6, p: .06 }, st, hang(330, -40, 640, 360), 0, eP, turn(eP, 1), tl(eP, 1));
      var str = pose({ x: v.x, y: v.y, w: v.w, h: v.h, z: lift * -.2, p: .10 }, st, hang(20, -84, 640, 360), 0, eS, turn(eS, 1), tl(eS, 1));
      var cod = pose({ x: c.x, y: c.y, w: c.w, h: c.h, z: -34 - lift, p: .22 }, st, hang(-300, 44, 540, 540 * c.h / c.w), 0, eC, turn(eC, 1.2), tl(eC, 1.2));
      var wav = pose({ x: s.x, y: s.y, w: s.w, h: s.h, z: 0, p: 0 }, st, hang(20, 292, 720, 190), 0, eW, turn(eW, 0), 1.22 * ease(eW));
      gl.bindVertexArray(o.geo().full); var G = o.geo(), oe = ease(E), fade = ease((st.reel - .3) / .62); if (fade <= 0) return 0;
      gl.uniform3f(u.uFit, 1, 1, 0); gl.uniform1f(u.uPlay, S.play); gl.uniform1f(u.uLive, S.chap); gl.uniform1f(u.uOpen, oe); gl.uniform1f(u.uRow, (45.5 + 17 * code[S.chap].at) / (c.h / (P.cu || P.u)));
      gl.uniform4f(u.uMarks, R.chapters[1].f / R.frames, R.chapters[2].f / R.frames, R.chapters[3].f / R.frames, (o.waveform || [0]).length); if (G.s && G.s < 1) gl.uniform3f(u.uFit, G.s, G.s, 0);
      if (oe > .02) { var film = side(pic, 900, true); film.w = 900; if (pic.o[0] + pic.x[0] > 0) n += plate(u, film, 5, fade, 0); }
      n += plate(u, pic, 6, fade * .9, 54); n += plate(u, pic, 0, fade, 2, { uCut: S.cut * (1 - ease(eP)), uOpen: oe }); if (oe > .02) n += plate(u, side(pic, 9, true), 4, fade, 0);
      if (oe > .02) n += plate(u, str, 6, fade * .5 * oe, 40); n += plate(u, str, 1, fade, 2, { uCut: mix(S.cut, 1.08, ease(eS)), uOpen: oe }); if (oe > .02) n += plate(u, side(str, 9, true), 4, fade, 0);
      n += plate(u, wav, 6, fade * .7, 30); n += plate(u, wav, 3, fade, 2);
      n += plate(u, cod, 6, fade, 46); n += plate(u, cod, 2, fade, 2); if (oe > .02) n += plate(u, side(cod, 9, true), 4, fade, 0);
      return n;
    }

    function image(src) { if (!o.geo() || !o.geo().T) return; gl.activeTexture(gl.TEXTURE3); try { o.texture("uVid", src); hasPic = true; } catch (e) { /* a frame that is not ready yet */ } }
    var poster = null;
    return {
      update: update, draw: draw, place: place, resize: function (n) { q = n; dirty = true; }, warm: function () { var a = S.alive, b = P, c = hasPic; if (!P) return; S.alive = hasPic = true; draw({ x: 0, y: 0, z: 0, u: 1, lock: 1, reel: 1 }); S.alive = a; P = b; hasPic = c; dirty = true; },
      lose: function () { dirty = true; },
      poster: function (im) { poster = im; if (!S.seen) image(im); if (o.kick) o.kick(); },
      frame: function (v, f) { S.seen = true; S.play = clamp(f / R.frames, 0, 1); S.chap = chapter(f); image(v); if (S.alive) o.tick(); },
      seek: function (f) { S.play = clamp(f / R.frames, 0, 1); S.chap = chapter(f); if (o.kick) o.kick(); },
      again: function () { if (poster && !hasPic) image(poster); dirty = true; },
      // u, v: pointer inside the frame, 0 to 1, or null when it leaves
      point: function (u, v) { S.want = u == null ? null : clamp(u, 0, 1); if (u != null) { S.tx = u * 2 - 1; S.ty = v * 2 - 1; } if (o.kick) o.kick(); },
      get open() { return S.open; }, get ready() { return hasPic; }
    };
  }
  window.SNTake = { shaders: shaders, create: create, html: html, title: function (R, i) { return listing(R)[i].name; } };
})();
