/* The gallery on the corridor walls. Between two portals the wall folds in from both sides, like the saw-tooth walls of
   a museum, so a picture faces whoever walks towards it. Each fold has a lit recess with a framed plate in it, a plaque
   underneath, a lamp on a track above, and its reflection in the floor. The project's own data runs along the skirting
   (MOTIF in field.js).

   Chalk hangs on the left, oil on the right. Both plates come from the engine that runs live in the atelier, baked by
   scripts/bake-gallery.mjs into media/gallery/. A project without plates gets a lit recess with only its number.

   Like take.js this is a guest in field.js: same context, same camera block, no frame of its own. A fold is one quad.
   The recess, the frame and their depth are worked out per pixel from the ray that looks into them, and every pixel is
   checked against the portal in front of it, so nothing hangs outside its bay. */
(function () {
  "use strict";
  // A fold, seen from its portal's front face: where it leaves the wall, how far it comes in and how deep it runs.
  var Z0 = 280, IN = 520, RUN = 1360, WALL = 2550, LEN = Math.sqrt(IN * IN + RUN * RUN), SIN = IN / LEN, COS = RUN / LEN, TOP = -1540, FLOOR = 1240;
  var ART = { w: 1120, h: 840, y: -70 }, LAMP = { y: -1420, n: 780 }, PLAQUE = { w: 470, h: 147, y: 432 };
  // The sheet of plaque lettering. 2048 pixels hold 24 plaques, which is enough for seven projects. Beyond that it doubles.
  var ATLAS = { w: 1024, h: ((window.SN || {}).projects || []).length > 7 ? 4096 : 2048, cw: 512, ch: 160 };
  function f(n) { var s = String(+n.toFixed(5)); return /[.e]/.test(s) ? s : s + "."; }
  // a point on a fold's face: side -1 or 1, u along it from the wall, y, and how far it stands off the surface
  function face(side, front, u, y, off) { off = off || 0; return [side * (WALL - SIN * u - COS * off), y, front + Z0 + COS * u - SIN * off]; }

  function shaders(HEAD, VERT) {
    var K = /* glsl */`
const float LEN = ${f(LEN)}, SN = ${f(SIN)}, CS = ${f(COS)}, Z0 = ${f(Z0)};
const vec2 ART = vec2(${f(ART.w / 2)}, ${f(ART.h / 2)}), MID = vec2(${f(LEN / 2)}, ${f(ART.y)});
const vec3 LAMP = vec3(${f(LEN / 2)}, ${f(LAMP.y)}, ${f(LAMP.n)});
// how much of this pixel looks through the portal at distance D. e: how far outside its opening the ray passes
float doorway(vec2 px, float D, out float e, out float w) {
  e = -1e4; w = 1.; if (D < 40.) return 1.;
  vec2 a = uCam.xy / uWorld, r = (px - uC) / (uF * uU) / uWorld, p = a + r * D, q = p + r * RD; w = D * uPx / (uF * uU); e = max(abs(p.x) - X, -p.y - Y);
  return clamp(.5 - e / w, 0., 1.) * clamp(.5 - max(abs(q.x) - X, -q.y - Y) / w, 0., 1.);
}
`;
    var V = VERT + K + /* glsl */`
layout(location=0) in vec2 position; layout(location=1) in vec4 aB; layout(location=2) in vec4 aG; layout(location=3) in vec4 aC;   // portal z, side, plaque, warmth; first plate, columns, rows, frame; crop
out vec2 vP; flat out vec3 vE; flat out vec4 vB, vG, vC;
void main() {
  float D = aB.x - uCam.z; if (D < ${f(-(Z0 + RUN) + 60)} || D > 9800.) { gl_Position = AWAY; return; }
  float u = position.x * LEN, y = mix(${f(TOP)}, ${f(FLOOR)}, position.y * .5 + .5); vec3 w = vec3(aB.y * (${f(WALL)} - SN * u), y, aB.x + Z0 + CS * u);
  vP = vec2(u, y); vB = vec4(D, aB.yzw); vG = aG; vC = aC;
  // the eye in the fold's own axes: along it, down, and out from its face. For the reflection the eye goes under the floor instead.
  vec3 c = vec3(uCam.xy / uWorld, uCam.z) - vec3(aB.y * ${f(WALL)}, 0., aB.x + Z0); if (uMirror > .5) c.y = 2. * Y - c.y;
  vE = vec3(-aB.y * SN * c.x + CS * c.z, c.y, -aB.y * CS * c.x - SN * c.z); w = flip(w); gl_Position = worldClip(w, w.z - uCam.z);
}`;
    var F = HEAD + K + /* glsl */`
uniform highp sampler2DArray uArt; uniform sampler2D uPlq; uniform vec3 uHang; uniform float uMirror;                            // plates ready, and the portal and side under the pointer
in vec2 vP; flat in vec3 vE; flat in vec4 vB, vG, vC; out vec4 o;
float in1(float v, float lo, float hi, float w) { return clamp((v - lo) / w + .5, 0., 1.) * clamp((hi - v) / w + .5, 0., 1.); }
float in2(vec2 p, vec2 h, vec2 w) { vec2 q = clamp((h - abs(p)) / w + .5, 0., 1.); return q.x * q.y; }
float box(vec2 p, vec2 h) { vec2 q = abs(p) - h; return length(max(q, 0.)) + min(max(q.x, q.y), 0.); }
// the lamp's pool: a cone aimed at the plate, so its edge on the wall is the scallop a real spot leaves
const vec3 AIM = normalize(LAMP - vec3(MID, 0.));
float pool(vec3 p) { vec3 l = LAMP - p; float d2 = dot(l, l); l *= inversesqrt(d2); return max(l.z, 0.) * smoothstep(.76, .95, dot(l, AIM)) * 4.94e6 / d2; }
const float DB = 105., DF = 52.; const vec2 N = ART + vec2(74.), B = ART + vec2(20.);
void main() {
  vec2 fw = max(fwidth(vP), vec2(.01)), dir = (vP - vE.xy) / max(vE.z, 1.), q = vP - MID, ha = q + dir * (DF + 9.), turn = vec2(vB.y > 0. ? -1. : 1., 1.);   // dir: how far the ray slides along the wall per unit of depth. turn: on the right wall the far end is the picture's left
  vec2 a = ha * turn / (2. * ART) + .5, ga = dFdx(a), gb = dFdy(a), pq = vP - vec2(MID.x - N.x + ${f(PLAQUE.w / 2)}, ${f(PLAQUE.y + PLAQUE.h / 2)}), pa = dFdx(pq), pb = dFdy(pq);
  vec2 px = vec2(gl_FragCoord.x * uPx, uRes.y - gl_FragCoord.y * uPx), side = clamp((sign(dir) * N - q) / (dir + sign(dir) * 1e-4), vec2(0.), vec2(420.)); float fs = max(max(fwidth(side.x), fwidth(side.y)), .05);
  float e, w, clip = doorway(px, vB.x, e, w); if (clip < .004) { o = vec4(0.); return; }
  float fg = fog(vB.x + Z0 + CS * vP.x), L = min(1.15, uGal + .35 * step(abs(vB.x + uCam.z - uHang.y), 1.) * step(.5, uHang.z * vB.y)); vec3 lamp = WARM * L, c;
  vec2 cell = vG.yz, n1 = ha / ART; bool grid = cell.x > 1.5; float on = 0.; vec3 art = vec3(0.);
  if (uHang.x > .002 && vG.x > -.5 && max(abs(n1.x), abs(n1.y)) < 1.02) {
    float soft = 1. + 2. * uMirror;
    if (grid) {                                                                                                                    // the atelier's bay: the whole collection at once
      vec2 k = a * cell, i = clamp(floor(k), vec2(0.), cell - 1.), v = (k - i - .5) * (1. + 22. * cell / ART) + .5; on = in2(v - .5, vec2(.5), fw / (2. * ART) * cell) * step(vG.x + 2. * (i.y * cell.x + i.x) + .5, float(textureSize(uArt, 0).z));
      float asp = (ART.x / cell.x) / (ART.y / cell.y) / (4. / 3.); art = textureGrad(uArt, vec3((v - .5) * (asp < 1. ? vec2(asp, 1.) : vec2(1., 1. / asp)) + .5, vG.x + 2. * (i.y * cell.x + i.x)), ga * cell * soft, gb * cell * soft).rgb;
    } else { on = in2(ha, ART, fw); art = textureGrad(uArt, vec3(vC.xy + a * vC.zw, vG.x), ga * vC.zw * soft, gb * vC.zw * soft).rgb; }
    art = mix(vec3(.02), (vG.w < .5 ? art * 1.16 + art * art * .30 : art) * mix(vec3(1.), WARM, .30) * (.055 + L * (1.02 - .14 * n1.x * n1.x - .20 * n1.y)), uHang.x); on *= 1. - .35 * uMirror;
  }
  if (uMirror > .5) {                                                                                                              // in the floor: the light on the wall and the picture, nothing finer
    float dw = (Y - uCam.y / uWorld.y) / max((px.y - uC.y) / (uF * uU) / uWorld.y, 1e-4), n2 = in2(q, N, fw * 3.);
    c = mix(vec3(.030, .036, .046) + mix(COOL, WARM, vB.w) * .16 / (1. + vP.x * vP.x * 9e-6) + vec3(.235, .226, .218) * lamp * pool(vec3(vP, 0.)) * (1. - .55 * n2), art, on);
    o = vec4(mix(haze((px - uC) / (uF * uU)), c, fg) * clip * fog(dw) * mix(.30, .72, smoothstep(1200., 8000., dw)) * (.55 + .45 * smoothstep(-900., 1240., vP.y)), 0.); return;
  }
  if (on > .999) c = art * (1. - .30 * smoothstep(-.96, -1., n1.y));
  else {
    // the recess: how deep the ray gets before it meets one of its own sides
    float open = in2(q, N, fw);
    if (open < .999) {                                                                                                             // plaster, washed warm from the track and cool from the doorway you came through
      float E = pool(vec3(vP, 0.)); c = vec3(.030, .036, .046) + mix(COOL, WARM, vB.w) * .20 / (1. + vP.x * vP.x * 9e-6) * (.6 + .5 * smoothstep(-900., 1200., vP.y)) + vec3(.235, .226, .218) * mix(lamp, vec3(L), .35) * E;
      if (vP.y > 380.) {
        c *= 1. - .45 * in1(vP.y, 612., 616., fw.y); float up = (1240. - vP.y) / 60.; c += mix(COOL, PALE, .3) * (.34 * in1(vP.y, 1212., 1219., fw.y) + .055 / (1. + up * up));   // a cool line of light along the skirting
        const vec2 ph = vec2(${f(PLAQUE.w / 2)}, ${f(PLAQUE.h / 2)}); float d = box(pq - vec2(5., 10.), ph);
        if (vB.z > -.5 && d < 20.) {
          c *= 1. - .5 * (1. - smoothstep(-10., 18., d)); const vec2 S = vec2(.5, ${f(ATLAS.ch / ATLAS.h)});
          vec3 tx = textureGrad(uPlq, (vec2(mod(vB.z, 2.), floor(vB.z * .5)) + clamp(pq * turn / ph * .5 + .5, .004, .996)) * S, pa / ph * .5 * S, pb / ph * .5 * S).rgb; c = mix(c, tx * (.07 + .93 * L * (E * .9 + .22)) * mix(vec3(1.), WARM, .35), in2(pq, ph, fw));
        }
      }
      c += PALE * .20 * in1(vP.x, LEN - 7., LEN + 9., fw.x);                                                                       // the free edge catches the next portal
    }
    if (open > .001) {
      float tm = min(side.x, side.y), deep = clamp((tm - DB) / fs + .5, 0., 1.), up = clamp((side.x - side.y) / fs + .5, 0., 1.); vec2 h = q + dir * min(DB, tm), hf = q + dir * DF; vec3 n;
      vec3 back = vec3(.040, .044, .050) + vec3(.205, .186, .162) * lamp * (.40 + 1.05 * exp(-(h.y + N.y) / 210.));
      n = mix(back * .70, dir.y < 0. ? vec3(1., .90, .74) * L * (.30 + .55 * min(tm, DB) / DB) + .03 : vec3(.17, .150, .125) * lamp + .02, up);
      n = mix(n, back * (1. - .62 * (1. - smoothstep(-40., 62., box(h - vec2(26., 44.), B)))), deep);                              // the frame's shadow falls on the back of the recess
      if (!grid) {                                                                                                                 // the frame's near side, then its face
        vec3 wood = vG.w < .5 ? vec3(.115, .118, .125) : vec3(.40, .295, .175); vec2 hb = q + dir * DB; float lit = .92 - .2 * n1.y, d = box(hf, B);
        n = mix(n, wood * (.25 + .9 * L * lit) * WARM * .8, clamp((-B.x - hf.x) / fw.x + .5, 0., 1.) * clamp((hb.x + B.x) / fw.x + .5, 0., 1.) * in1(mix(hf.y, hb.y, .5), -B.y, B.y, fw.y));
        n = mix(n, wood * (.22 + 1.05 * L * lit) + vec3(.5, .42, .30) * L * .5 / (1. + d * d * .06), in2(hf, B, fw));
      }
      n = mix(n, art, on); c = open < .999 ? mix(c, n, open) : n;
    }
  }
  c = mix(haze((px - uC) / (uF * uU)), c, fg);
  // the light the portal's frame throws back into its opening, and the haze that gathers in it
  float de = abs(e) / w * uPx, fd = vB.x < 40. ? 0. : fog(vB.x); if (de < 132. * uU * (1. + uRush)) c += mix(COOL, PALE, .35) * (.24 * exp(-de / (4. * uU)) + .085 * exp(-de / (40. * uU) / (1. + uRush))) * fd * fd; if (fd > 0.) c += COOL * .016 * (1. - fd * .6);
  o = vec4(c * clip, clip);
}`;
    // the lamp on its track, and the air its light passes through
    var LV = VERT + K + /* glsl */`
layout(location=0) in vec2 position; layout(location=1) in vec4 aB;
out vec2 vQ; flat out vec4 vM; flat out float vD, vL;
vec3 hang(vec3 p, float s, float z) { return vec3(s * (${f(WALL)} - SN * p.x - CS * p.z), p.y, z + Z0 + CS * p.x - SN * p.z); }
void main() {
  float D = aB.x - uCam.z; vec3 A = project(hang(LAMP, aB.y, aB.x)), B = project(hang(vec3(MID.x, MID.y, 0.), aB.y, aB.x)); if (A.z < 260. || B.z < 260. || D > 9800.) { gl_Position = AWAY; return; }
  vec2 d = B.xy - A.xy; float len = max(length(d), 1.), k = uF / A.z * uU; d /= len; vM = vec4(len, k, 520. * uF / B.z * uU, uPx / k); vD = D; vL = fog(A.z) * smoothstep(260., 900., A.z);
  vQ = vec2(mix(-60. * k, len, position.x), position.y * (vM.z + 40. * k)); gl_Position = toClip(A.xy + d * vQ.x + vec2(-d.y, d.x) * vQ.y);
}`;
    var LF = HEAD + K + /* glsl */`
in vec2 vQ; flat in vec4 vM; flat in float vD, vL; out vec4 o;
void main() {
  vec2 px = vec2(gl_FragCoord.x * uPx, uRes.y - gl_FragCoord.y * uPx); float e, pw, clip = doorway(px, vD, e, pw) * vL, t = max(vQ.x, 0.) / vM.x, r = mix(15. * vM.y, vM.z, t), x = abs(vQ.y) / r;
  vec3 c = WARM * uGal * step(0., vQ.x) * (1. - smoothstep(0., 1., x)) * (.075 * exp(-t * 2.6)) * (1. - smoothstep(.7, 1., t));
  vec2 p = vQ / vM.y; float w = vM.w, a = clamp((22. - abs(p.y)) / w + .5, 0., 1.) * clamp((p.x + 52.) / w + .5, 0., 1.) * clamp((26. - p.x) / w + .5, 0., 1.), lens = clamp((p.x - 17.) / w + .5, 0., 1.);
  vec3 body = mix(vec3(.050, .058, .070) + PALE * .10 * exp(-abs(abs(p.y) - 20.) / 4.), vec3(1., .90, .72) * (.12 + 1.1 * uGal), lens);
  c += WARM * uGal * .30 * exp(-length(p - vec2(26., 0.)) / 26.);
  o = vec4((mix(c, body, a)) * clip, a * clip);
}`;
    return { fold: [V, F], lamp: [LV, LF] };
  }

  function create(o) {
    var gl = o.gl, rows = [], plates = [], list = [], tex = null, plq = null, ready = 0, stock = 0, shown = 0, busy = false, hover = [0, 0], sheet = document.createElement("canvas"), PW = 800, PH = 600, FIRST = 8;
    /* bays: what hangs behind each portal. { front, no, warm, left, right }, and a side is { plate, grid, crop, frame, plaque } */
    function build(bays) {
      list = []; var data = [], i = 0;
      bays.forEach(function (b) { [["left", -1], ["right", 1]].forEach(function (s) { var h = b[s[0]]; if (!h) return; var g = h.grid || [1, 1], c = h.crop || [0, 0, 1, 1]; list.push({ front: b.front, side: s[1], plaque: h.plaque, go: h.go, all: h.all }); data.push([b.front, s[1], h.plaque ? i++ : -1, b.warm || 0, h.plate == null ? -1 : h.plate, g[0], g[1], h.frame || 0].concat(c)); }); });
      rows = data; frame(); o.fill("lamps", o.flat(data.map(function (r) { return r.slice(0, 4); })));
    }
    // A plate hangs once it is in stock. The bay that shows the whole collection waits for all of them.
    function frame() { o.fill("folds", o.flat(rows.map(function (r) { return (r[5] > 1 ? stock && stock === plates.length : r[4] < stock) ? r : r.slice(0, 4).concat(-1, r.slice(5)); }))); }
    // The plates arrive after the page is up: one is decoded off the main thread and uploaded at a time, while the
    // camera is still if it can be. The first rooms open as soon as theirs are in, the rest when the last one is.
    function hang(srcs) { plates = srcs; load(); }
    function levels() { return Math.floor(Math.log2(Math.max(PW, PH))) + 1; }
    function load() {
      if (busy || !plates.length || !o.geo() || !window.createImageBitmap) return; busy = true; ready = stock = 0; shown = 0;
      tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + o.units.uArt); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, levels(), gl.RGBA8, PW, PH, plates.length);
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR]].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D_ARRAY, k[0], k[1]); });
      if (o.aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, o.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      var mine = tex, i = 0, none = 0;
      function open() { gl.activeTexture(gl.TEXTURE0 + o.units.uArt); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); stock = i; frame(); if (none < i) { ready = 1; if (o.kick) o.kick(); } }
      function next() {
        if (mine !== tex) return; if (i >= plates.length) { open(); busy = false; return; } if (i === FIRST) open();
        fetch(plates[i]).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { return createImageBitmap(b, { resizeWidth: PW, resizeHeight: PH }); }).then(function (im) {
          var tries = 0; (function put() { if (mine !== tex) return; if (o.moving() && tries++ < 40) { setTimeout(put, 50); return; } gl.activeTexture(gl.TEXTURE0 + o.units.uArt); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, PW, PH, 1, gl.RGBA, gl.UNSIGNED_BYTE, im); im.close(); i++; setTimeout(next, 16); })();
        }).catch(function () { none++; blank(i); i++; next(); });
      }
      next();
    }
    // a plate that is missing leaves its recess lit and empty
    function blank(i) { rows.forEach(function (r) { if (r[4] === i && r[5] < 2) r[4] = -1; }); frame(); }

    function label(fonts) {
      var c, W = ATLAS.w, H = ATLAS.h, k = 0; sheet.width = W; sheet.height = H; c = sheet.getContext("2d"); c.fillStyle = "#efe9dd"; c.fillRect(0, 0, W, H); c.textBaseline = "alphabetic";
      list.forEach(function (x) {
        if (!x.plaque) return; var p = x.plaque, X = k % 2 * ATLAS.cw, Y = (k >> 1) * ATLAS.ch; k++; if (Y + ATLAS.ch > H) return;
        c.fillStyle = "#1b1712"; c.font = "700 84px " + fonts.sans; c.fillText(p.no, X + 24, Y + 108); var w = Math.max(118, c.measureText(p.no).width + 26);
        c.fillStyle = "rgba(27,23,18,.35)"; c.fillRect(X + 18 + w, Y + 30, 2, 100); c.fillStyle = "#1b1712"; c.font = "650 40px " + fonts.sans; c.fillText(p.name, X + 40 + w, Y + 74, ATLAS.cw - w - 60); c.fillStyle = "#5c5245"; c.font = "500 27px " + fonts.sans; c.fillText(p.note, X + 40 + w, Y + 116, ATLAS.cw - w - 60);
      });
      stick();
    }
    function stick() {
      if (!o.geo() || !sheet.width || sheet.width < ATLAS.w) return; if (!plq) plq = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + o.units.uPlq); gl.bindTexture(gl.TEXTURE_2D, plq); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet); gl.generateMipmap(gl.TEXTURE_2D);
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR]].forEach(function (t) { gl.texParameteri(gl.TEXTURE_2D, t[0], t[1]); }); if (o.aniso) gl.texParameterf(gl.TEXTURE_2D, o.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    }

    // the plates come up out of the dark once they are all there
    function update(dt) { if (shown === ready) return false; shown = Math.min(ready, shown + dt * 1.6); return shown !== ready; }
    function draw(mirror) { if (!list.length) return; var u = o.use("fold"); gl.uniform3f(u.uHang, shown, hover[0], hover[1]); o.stamp("folds", mirror); if (!mirror) o.stamp("lamps"); }

    /* which picture is under the pointer: the same ray the shader follows, against the recess and the portal before it */
    function hit(st, x, y) {
      var a = st.f * st.u, rx = (x - st.cx) / a, ry = (y - st.cy) / a, best = null, bd = 1e9, N = [ART.w / 2 + 40, ART.h / 2 + 40];
      list.forEach(function (w) {
        if (w.go == null) return; var D = w.front - st.z; if (D > 5600) return; if (D > 40 && (Math.abs(st.x + rx * D) > o.X || Math.abs(st.y + ry * D) > o.Y)) return;
        // side * (st.x + rx d) = WALL - SIN u, and d = D + Z0 + COS u
        var den = SIN + w.side * rx * COS, u = (WALL - w.side * (st.x + rx * (D + Z0))) / den, d = D + Z0 + COS * u, v = st.y + ry * d; if (d < 260 || d > bd || Math.abs(u - LEN / 2) > N[0] || Math.abs(v - ART.y) > N[1]) return; bd = d; best = w;
      });
      return best;
    }
    return {
      build: build, hang: hang, label: label, update: update, draw: draw, hit: hit,
      hover: function (w) { var a = w ? w.front : 0, b = w ? w.side : 0; if (hover[0] === a && hover[1] === b) return false; hover = [a, b]; return true; },
      lose: function () { tex = plq = null; busy = false; ready = stock = shown = 0; }, again: function () { stick(); load(); }, get ready() { return ready; }, get count() { return plates.length; }
    };
  }
  window.SNWalls = { shaders: shaders, create: create, face: face, fold: [SIN, COS, LEN, Z0], layers: { folds: ["fold", [4, 4, 4]], lamps: ["lamp", [4]] } };
})();
