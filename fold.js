/* The folded screen in the entry hall. Thirteen works and the reel stand side by side on one sheet, folded like an
   accordion book, so the whole body of work is in the first look. A folded work is a lit sliver of its own painting.
   The one that is pointed at opens flat, and its paint runs off to show the film underneath.

   A guest in field.js like take.js and walls.js: same context, same camera block, no frame of its own. hall.js decides
   where every leaf is and hands that over as st.hall. One program draws all of it, two triangles to a half leaf:
     0 leaf    the painting with its relief in the raking light, the film, and the lacquered edge
     1 mirror  the same leaf again in the polished floor
     2 pool    the light the open leaf throws on the floor
   The valleys are pushed away from the eye along the line of sight, so at rest a fold keeps its place on the page to the
   pixel, and as soon as the camera moves it is a real screen with real depth. */
(function () {
  "use strict";
  var ZF = 2200;                                        // how far from the resting camera the ridges stand
  function shaders(HEAD, VERT) {
    var V = VERT + /* glsl */`
uniform vec3 uEye; uniform vec4 uBox, uCut; uniform int uPart; uniform sampler2D uCurF, uCur; uniform float uLive;   // box: left and right ridge in page px, depth of the valley, height. cut: crop, its centre, px per unit at the ridges, page px of a hair
layout(location=0) in vec2 position; out vec2 vU, vQ, vP; flat out float vSide; flat out vec3 vGlow;
const float ZF = ${ZF}.;
vec4 clipE(vec3 w) { float d = w.z - uEye.z; vec2 n = (w.xy - uEye.xy) * uF * uU; return vec4(((uC * d + n) / uRes) * vec2(2., -2.) + vec2(-d, d), d - 180., d); }
void main() {
  float side = float(gl_InstanceID), c = position.x, d = position.y * .5 + .5; vSide = side;
  // the light that comes off the open leaf: its film, averaged over a handful of points
  vec3 g = vec3(0.); for (int i = 0; i < 6; i++) g += textureLod(uCurF, vec2(.14 + .145 * float(i), i % 2 == 0 ? .34 : .66), 0.).rgb; vGlow = mix(textureLod(uCur, vec2(.5), 7.).rgb, g / 6., uLive);
  if (uPart == 2) { vU = vec2(c * 2. - 1., d); vQ = vec2(0.); vec3 w = vec3(mix(uBox.x, uBox.y, .5) / uCut.z + vU.x * uBox.z, Y, ZF + 30. - d * uBox.w); gl_Position = clipE(w); vP = w.xz; return; }
  float a = (side + c) * .5, back = side < .5 ? c : 1. - c, dep = uBox.z * back, k = (ZF + dep) / ZF, hair = uCut.w * k / uCut.z;
  float pad = hair * 1.5, y = -uBox.w - pad + d * (uBox.w + 2. * pad);
  // every quad reaches a hair under the next one, so no light leaks through a seam
  float x = mix(uBox.x, uBox.y, a) + (c > .5 && side > .5 ? uCut.w : 0.);
  vec3 w = vec3(x / uCut.z * k, Y + (uPart == 1 ? -y : y), ZF + dep);
  vQ = vec2(back, 1. + y / uBox.w); vU = vec2(uCut.y + (a - .5) * uCut.x, vQ.y); gl_Position = clipE(w); vP = (uC + (w.xy - uEye.xy) * uF * uU / (w.z - uEye.z));
}`;
    var F = HEAD + /* glsl */`
uniform int uPart; uniform sampler2D uLeaf, uFilm, uGrain; uniform vec4 uState, uSpan; uniform vec2 uAt, uLit; uniform float uWet, uGone, uFold, uEven, uDim, uLift;   // state: open, pointed at, height in px, width in px. span: open leaf from and to in page px, falloff, strength
in vec2 vU, vQ, vP; flat in float vSide; flat in vec3 vGlow; out vec4 o;
float lum(vec2 u) { return dot(texture(uLeaf, u).rgb, vec3(.30, .59, .11)); }
float streak(vec2 u) { return texture(uGrain, vec2(u.x * .9 + u.y * .35, u.y * 5.)).r; }
float flood(vec2 u, vec2 at, float t) { return t * 1.95 - length((u - at) * vec2(1., .62)) * .98 - streak(u) * .46 - texture(uGrain, u * 1.6 + .3).r * .26; }   // above zero once the front has passed
void main() {
  if (uPart == 2) { float r = length(vec2(vU.x, vU.y * 1.1)), a = exp(-r * r * 4.6) * (1. - smoothstep(.7, 1., r)) * uDim; o = vec4(vGlow / (1. + .9 * dot(vGlow, vec3(.30, .59, .11))) * a * .60, 0.); return; }
  float open = uState.x, shut = 1. - open, v = vQ.y; vec2 u = clamp(vU, 0., 1.), h = vec2(uState.w, uState.z);
  float fy = max(fwidth(vQ.y), 1e-6), aa = clamp(v / fy + .5, 0., 1.) * clamp((1. - v) / fy + .5, 0., 1.);
  vec3 col;
  if (uPart == 1) col = texture(uLeaf, u, 2.2).rgb; else col = texture(uLeaf, u).rgb;
  col *= mix(uLift, 1., open);                                                             // a night scene gets more light while only a sliver of it shows
  // the relief of the paint, lit by a raking lamp above and by the hand that holds the light
  float spec = 0.;
  if (uPart == 0 && uWet < .999) {
    float soft = 1. + shut * 1.6; vec2 e = vec2(1.5 / 1280., 1.5 / 720.) * soft; float gx = lum(u + vec2(e.x, 0.)) - lum(u - vec2(e.x, 0.)), gy = lum(u + vec2(0., e.y)) - lum(u - vec2(0., e.y));
    vec2 to = (uLit - vP) / (420. * uU); float near = exp(-dot(to, to) * .9); float deep = 5. / soft; vec3 n = normalize(vec3(-gx * deep, -gy * deep, 1.)), l = normalize(vec3(to, .62)), t = normalize(vec3(.12, -.86, .55));
    col *= .80 + .34 * clamp(dot(n, t) * 1.7, 0., 1.6) + .36 * near * max(dot(n, l), 0.); spec = pow(max(dot(n, normalize(l + vec3(0., 0., 1.))), 0.), 34.) * near * mix(.26, .12, shut);
  }
  // the lamps hang over the top edge, and the paper turns away from them as it folds
  float lamp = .50 + .78 * exp(-v * v * 2.1), left = 1. - vSide, face = mix(1.18, .58, left), valley = smoothstep(.35, 1., vQ.x), ridge = smoothstep(.10, 0., vQ.x);
  col *= mix(1., lamp, .35 + .65 * shut) * mix(1., face * (1. - .40 * valley), shut * uFold);
  col *= mix(1., .86 + .14 * uState.y, shut * uEven); col += spec * vec3(1., .96, .88) * mix(1., face, shut);
  col *= 1. - .52 * shut * left * smoothstep(.34, .62, v) * uFold;                          // a quiet ground for the name on the spine
  if (uWet > .001) {
    float t = flood(u, uAt, uWet), m = smoothstep(0., .014, t), rim = smoothstep(.07, .0, t) * m * step(uWet, .999); vec3 film = uPart == 1 ? (texture(uFilm, u + vec2(.006, .030)) + texture(uFilm, u - vec2(.022, .008)) + texture(uFilm, u + vec2(.024, .010)) + texture(uFilm, u - vec2(.008, .034)) + texture(uFilm, u + vec2(.012, -.016)) + texture(uFilm, u - vec2(.012, -.014))).rgb / 6. : texture(uFilm, u).rgb;
    col *= 1. - .5 * smoothstep(-.03, 0., t) * (1. - m); col = mix(col, film * mix(1., face, shut * uFold) + rim * (.10 + .30 * film), m);
  }
  // what the open leaf throws on its neighbours: only the faces turned towards it
  float from = vP.x < uSpan.x ? uSpan.x - vP.x : vP.x > uSpan.y ? vP.x - uSpan.y : 0., turned = vP.x < uSpan.x ? left : vSide; col += (col * .9 + .10) * vGlow * turned * shut * uSpan.w * exp(-from / uSpan.z) * 1.5;
  col += ridge * shut * uFold * (vSide > .5 ? .20 : .08) * (1. - .5 * v) * vec3(.9, .96, 1.);
  float bar = min(v, 1. - v) * h.y, rail = 1. - smoothstep(4.2 * uU, 4.2 * uU + uPx, bar);                                                                   // lacquered rails, top and bottom
  float sides = min(vSide < .5 ? vQ.x : 9., vSide > .5 ? vQ.x : 9.) * h.x * .5; rail = max(rail * (1. - uGone), open * (1. - uGone) * (1. - smoothstep(1.4, 1.4 + uPx, sides)) * .8);
  vec3 wood = vec3(.040, .054, .072) * mix(1., face, shut) + PALE * .34 * smoothstep(1.6, .0, abs(bar - .8)) * step(v, .5) * mix(1., face, shut); col = mix(col, wood, rail);
  float a = aa;
  if (uPart == 1) { float y = (1. - v) * h.y; a *= .50 * exp(-y / (44. * uU)) * smoothstep(0., 5., y) * uDim; col *= .92 / (1. + 1.1 * dot(col, vec3(.30, .59, .11))); }
  if (uGone > .0005) a *= 1. - smoothstep(0., .10, flood(vec2(u.x, 1. - u.y), vec2(.5, .46), uGone * 1.06));
  o = vec4(col * a, a);
}`;
    return { leaf: [V, F] };
  }

  // four octaves of value noise that tile, in one 256² picture
  function grain() {
    var n = 256, out = new Uint8Array(n * n * 4), f = new Float32Array(n * n), seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    [[8, .5], [16, .27], [32, .15], [64, .08]].forEach(function (o) { var c = o[0], g = []; for (var i = 0; i < c * c; i++) g.push(rnd()); for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { var u = x / n * c, v = y / n * c, i0 = Math.floor(u), j0 = Math.floor(v), a = u - i0, b = v - j0; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); var i1 = (i0 + 1) % c, j1 = (j0 + 1) % c; f[y * n + x] += o[1] * ((g[j0 * c + i0] * (1 - a) + g[j0 * c + i1] * a) * (1 - b) + (g[j1 * c + i0] * (1 - a) + g[j1 * c + i1] * a) * b); } });
    for (var k = 0; k < n * n; k++) { var q = Math.max(0, Math.min(1, (f[k] - .5) * 1.9 + .5)) * 255; out[k * 4] = out[k * 4 + 1] = out[k * 4 + 2] = q; out[k * 4 + 3] = 255; } return out;
  }

  function create(o) {
    var gl = o.gl, U = o.units, tex = [], queue = [], noise = null, blank = null, film = null, size = [0, 0], filmOf = -1, aniso = null, stats = { pictures: 0, films: 0 };
    function unit(name, t) { gl.activeTexture(gl.TEXTURE0 + U[name]); gl.bindTexture(gl.TEXTURE_2D, t); }
    function params(rep, mips) { var w = rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); }
    function fresh(name, w, h, px, rep, mips) { var t = gl.createTexture(); unit(name, t); gl.texStorage2D(gl.TEXTURE_2D, mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, gl.RGBA8, w, h); if (px) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); params(rep, mips); return t; }
    function ready() {
      if (noise) return; aniso = gl.getExtension("EXT_texture_filter_anisotropic"); noise = fresh("uGrain", 256, 256, grain(), true, true); gl.generateMipmap(gl.TEXTURE_2D); blank = fresh("uLeaf", 1, 1, new Uint8Array([24, 32, 42, 255]), false, false); film = null;
    }
    // A picture that has been decoded off the main thread. One goes to the GPU per frame, so a slow network never shows as a stutter.
    function picture(i, bitmap) { queue.push([i, bitmap]); if (o.kick) o.kick(); }
    function upload() {
      var q = queue.shift(); if (!q) return false; ready(); var b = q[1]; if (tex[q[0]]) gl.deleteTexture(tex[q[0]]); tex[q[0]] = fresh("uLeaf", b.width, b.height, null, false, true);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); stats.pictures++; return true;
    }
    // A new frame of the film on leaf i, from a video or a canvas
    function frame(i, src) {
      if (!o.geo()) return; ready(); var w = src.videoWidth || src.width, h = src.videoHeight || src.height; if (!w || !h) return; if (!film || size[0] !== w || size[1] !== h) { if (film) gl.deleteTexture(film); film = gl.createTexture(); unit("uFilm", film); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); params(false, false); size = [w, h]; } else unit("uFilm", film);
      try { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); filmOf = i; stats.films++; } catch (e) { /* a frame that is not ready yet */ }
    }
    function draw(st) {
      var H = st.hall, n = 0; if (!H || !o.geo()) return 0; ready(); var u = o.use("leaf"), all = H.leaves, cur = all[H.cur] || all[0], vid = o.geo().T.uVid;
      // the reel has a texture of its own, the other films share one
      function reel(i) { return i === 0 ? vid : filmOf === i ? film : null; } function wet(i) { return reel(i) ? all[i].wet : 0; }
      gl.bindVertexArray(o.geo().full); unit("uGrain", noise); unit("uCur", tex[H.cur] || blank); unit("uCurF", reel(H.cur) || blank); unit("uFilm", blank);
      gl.uniform3f(u.uEye, H.eye[0], H.eye[1], H.eye[2]); gl.uniform2f(u.uLit, H.lit[0], H.lit[1]); gl.uniform1f(u.uGone, H.gone); gl.uniform1f(u.uEven, H.even); gl.uniform1f(u.uDim, H.dim);
      gl.uniform4f(u.uSpan, H.cx + cur.a, H.cx + cur.b, 210 * st.u, H.glow); gl.uniform1f(u.uLive, wet(H.cur)); gl.uniform1f(u.uFold, 1);
      var hair = 1 / o.q();
      function leaf(part, l, i) {
        var c = l.crop, m = Math.max(c / 2, Math.min(1 - c / 2, l.focus)), w = wet(i); if (w) unit("uFilm", reel(i));
        gl.uniform1i(u.uPart, part); gl.uniform1f(u.uWet, w); gl.uniform1f(u.uLift, l.lift || 1); gl.uniform2f(u.uAt, l.at[0], l.at[1]); gl.uniform4f(u.uBox, l.a, l.b, l.dep, H.high); gl.uniform4f(u.uCut, c, m, H.s0, hair); gl.uniform4f(u.uState, l.flat, l.hot, H.high * H.s0, l.b - l.a); unit("uLeaf", tex[i] || blank); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 2); n++;
      }
      if (H.only) { leaf(0, cur, H.cur); return n; }
      gl.uniform1i(u.uPart, 2); gl.uniform4f(u.uBox, cur.a, cur.b, 1900, 1750); gl.uniform4f(u.uCut, 1, .5, H.s0, hair); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1); n++;
      all.forEach(function (l, i) { if (l.b - l.a > .5) leaf(1, l, i); }); all.forEach(function (l, i) { if (l.b - l.a > .5) leaf(0, l, i); }); return n;
    }
    return {
      picture: picture, frame: frame, draw: draw, upload: upload, has: function (i) { return !!tex[i]; }, get film() { return filmOf; }, get pending() { return queue.length; }, stats: stats,
      // one hidden draw with every part in it, so the driver has nothing left to build later
      warm: function (st) { var l = { a: -60, b: 0, dep: 300, crop: .2, focus: .5, flat: .4, hot: 0, wet: .5, at: [.5, .5] }; draw(Object.assign({}, st, { hall: { eye: [0, 0, 0], leaves: [l, l], cur: 0, lit: [0, 0], gone: 0, even: 1, dim: 1, glow: 1, cx: 100, s0: .36, high: 1000, only: false } })); },
      lose: function () { tex = []; noise = blank = film = null; size = [0, 0]; filmOf = -1; }
    };
  }
  window.SNFold = { ZF: ZF, shaders: shaders, create: create };
})();
