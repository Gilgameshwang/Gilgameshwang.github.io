/* The corridor behind the rooms, in plain WebGL2. One context, no library.
   app.js owns the camera and the frame loop. This file never schedules a frame of its own: it draws when asked and
   reports whether one of its own tweens still needs another frame, so a camera at rest costs nothing.

   Guests draw in this context too: walls.js, take.js and fold.js bring their own shaders and are called from here.

   Two passes
     scene   the building (one full-screen shader that intersects each pixel with the corridor, its portals and their
             reflection in the floor), the pictures on its walls (walls.js), then the data that hangs in it: lines, panels,
             points, soft cards. Drawn into a
             texture at a scale that follows the GPU while the camera moves, and always at full size at rest.
     screen  that texture through the lens (colour splits at the edge on a fast dolly, dither against banding), then
             the folded screen of the entry hall (fold.js) and the reel's plates in front of it (take.js).
             While a film plays and the camera rests, only this pass repeats.

   Everything is projected with the formula app.js uses for the DOM cards (scale = focal / distance), so WebGL and
   page agree to the pixel. Edges are antialiased in the shaders. Every program is compiled, linked and drawn once
   before the canvas is shown. */
(function () {
  "use strict";
  // Portal opening (half width, half height), frame width, frame depth, and the near plane.
  var X = 2250, Y = 1240, WR = 300, RD = 240, NEAR = 90;
  function fog(d) { var x = Math.max(d - 900, 0) / 6900; return Math.exp(-x * (.62 + .38 * x)); }               // the same curve as fog() in HEAD
  function f(n) { var s = String(n); return /[.e]/.test(s) ? s : s + "."; }

  var HEAD = "#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n" + /* glsl */`
layout(std140) uniform Cam { vec4 cA, cB, cD, cE, cG; };
#define uRes cA.xy
#define uC cA.zw
#define uWorld cB.xy
#define uU cB.z
#define uF cB.w
#define uCam cD.xyz
#define uPx cD.w
#define uFoc cE.x
#define uStreak cE.y
#define uRush cE.z
#define uDeep cE.w
#define uMix cG.x
#define uHit cG.y
#define uWarm cG.z
#define uGal cG.w
const float X = ${f(X)}, Y = ${f(Y)}, WR = ${f(WR)}, RD = ${f(RD)};
const vec3 COOL = vec3(.50, .76, 1.), PALE = vec3(.84, .92, 1.), LIME = vec3(.831, 1., .227), WARM = vec3(1., .79, .54);
float fog(float d) { float x = max(d - 900., 0.) / 6900.; return exp(-x * (.62 + .38 * x)); }
// the light at the far end, which everything fades into: cool, paler in a paper room, amber (uWarm past 1) at the atelier
vec3 haze(vec2 q) { q *= vec2(1.5, 2.1); return mix(vec3(.018, .027, .041), mix(mix(vec3(.110, .190, .290), vec3(.165, .195, .225), min(uWarm, 1.)), vec3(.270, .205, .135), max(uWarm - 1., 0.)), exp(-dot(q, q))) * (1. - .30 * uDeep); }
`;
  var VERT = HEAD + /* glsl */`
uniform float uMirror;
vec3 flip(vec3 w) { if (uMirror > .5) w.y = 2. * Y - w.y; return w; }
vec3 project(vec3 w) { float d = w.z - uCam.z; return vec3(uC + (w.xy * uWorld - uCam.xy) * (uF / max(d, 1.) * uU), d); }
vec4 toClip(vec2 px) { return vec4(px / uRes * vec2(2., -2.) + vec2(-1., 1.), 0., 1.); }
// The divide is left to the GPU, so a quad that recedes keeps correct perspective across its face.
vec4 worldClip(vec3 w, float d) { vec2 n = (w.xy * uWorld - uCam.xy) * uF * uU; return vec4(((uC * d + n) / uRes) * vec2(2., -2.) + vec2(-d, d), d - ${f(2 * NEAR)}, d); }
float coc(float d) { return abs(d - uFoc) / max(d, 120.); }
const vec4 AWAY = vec4(2., 2., 2., 1.);
`;
  var FULL_V = HEAD + /* glsl */`
layout(location=0) in vec2 position; out vec2 vS;
void main() { vec2 p = vec2(position.x * 4. - 1., position.y * 2. + 1.); vS = vec2(p.x * .5 + .5, .5 - p.y * .5) * uRes; gl_Position = vec4(p, 0., 1.); }`;

  /* ------------------------------------------------------------------ the building */
  var BUILD_F = HEAD + /* glsl */`
uniform vec4 uGrid;   // z of the first portal, spacing, index of the last portal, z of the middle of the atelier
uniform vec4 uP[6];   // the portals ahead, nearest first: distance, size of a pixel there, fog, 0 past the last one or 1 plus its warmth
uniform vec4 uFold;   // the picture walls of walls.js: sine, cosine and length of a fold, and where it starts. Length 0 without them
in vec2 vS; out vec4 o;
// exact box filters: a line and a pulse train, averaged over the pixel's footprint
float bar(float v, float c, float w, float fw) { return max(0., min(v + fw * .5, c + w) - max(v - fw * .5, c - w)) / fw; }
float pulse(float v, float per, float duty, float fw) {
  float a = (v - fw * .5) / per, b = (v + fw * .5) / per;
  return (floor(b) * duty + min(fract(b), duty) - floor(a) * duty - min(fract(a), duty)) / max(b - a, 1e-6);
}
// light that leaks out of a portal on to the walls behind it, and a little on to the ones in front
float spill(float z) {
  float s = (z - uGrid.x) / uGrid.y, k = floor(s), b = (s - k) * uGrid.y, on = step(0., k) * step(k, uGrid.z), nx = step(-1., k) * step(k + 1., uGrid.z);
  return on * exp(-max(b - RD * .4, 0.) / 460.) + nx * .42 * exp(-(uGrid.y - b) / 300.);
}
// the atelier's own light: the corridor warms up as you come to it, and cools again behind it
float ember(float z) { float x = (z - uGrid.w) / 2100.; return uGrid.w > 0. ? exp(-x * x) : 0.; }
vec3 wall(float z, float y, float fz, float fy, float blur) {
  float L = spill(z);
  vec3 c = vec3(.030, .043, .062) * (1.1 - .35 * y / Y) + mix(COOL, WARM, ember(z)) * .150 * L;
  if (blur < .5) { c *= 1. - .6 * pulse(z + 6., 325., .024, fz); c += COOL * .022 * pulse(z - 3., 325., .008, fz); c *= 1. - .5 * bar(y, 760., 5., fy); }   // panel joints, left out of the reflection
  c += mix(COOL, PALE, .4) * (.30 + .7 * L) * (bar(y, -Y + 20., 7., fy) * .9 + .10 * exp(-abs(y + Y - 20.) / 46.));
  return c;
}
// A picture wall is about to be drawn over this pixel, all of it, so there is no building to work out here.
// D: distance to the portal in front of that wall
bool covered(vec2 a, vec2 r, float D) {
  float z = uCam.z + D; if (z < uGrid.x - 1. || z > uGrid.x + uGrid.y * uGrid.z + 1.) return false;
  float s = sign(r.x), u = (X + WR - s * (a.x + r.x * (D + uFold.w))) / (uFold.x + s * r.x * uFold.y), d = D + uFold.w + uFold.y * u, m = 3. * d * uPx / (uF * uU), y = a.y + r.y * d;
  if (d < 200. || u < m * 3. || u > uFold.z - m * 3. || y > Y - m || y < -Y - WR + m) return false; if (D < 40.) return true;
  vec2 p = a + r * D, b = p + r * RD; return max(max(abs(p.x), abs(b.x)) - X, max(-p.y, -b.y) - Y) < -m;
}
void main() {
  vec2 q = (vS - uC) / (uF * uU), a = uCam.xy / uWorld, r = q / uWorld; r += step(abs(r), vec2(1e-5)) * 1e-5;
  if (uFold.z > 0. && (covered(a, r, uP[0].x) || covered(a, r, uP[0].x - uGrid.y))) { o = vec4(0., 0., 0., 1.); return; }
  float XW = X + WR, YT = -Y - WR, k1 = uPx / (uF * uU);
  float dx = ((r.x > 0. ? XW : -XW) - a.x) / r.x, dy = ((r.y > 0. ? Y : YT) - a.y) / r.y, dw = min(dx, dy);
  bool side = dx < dy, flo = !side && r.y > 0.;
  vec3 bg = haze(q);

  vec3 col = vec3(0.), ref = vec3(0.); float T = 1., R = 1., out_ = max(abs(r.x), abs(r.y)) * RD, reach = 132. * uU * (1. + uRush);
  for (int i = 0; i < 6; i++) {
    vec4 P = uP[i]; if (P.w < .5) break; float d = P.x, fg = P.z; bool m = d > dw; if (m && !flo) break;
    vec2 p = a + r * d; if (m) { p.y = 2. * Y - p.y; if (abs(p.x) > XW || p.y < YT) break; }
    float w = P.y * (m ? 1.6 + (d - dw) * .0016 : 1.), e = max(abs(p.x) - X, -p.y - Y), de = abs(e) / P.y * uPx, cov = 0., cov2 = 0.; vec3 body = vec3(0.);
    // Most pixels look straight through a portal. Its frame, and the light around the frame, are only worked out near it.
    bool near = e + out_ > -w; if (near || de < reach) {
      bool post = abs(p.x) - X > -p.y - Y; float end = post ? min(Y - p.y, p.y + Y) : X - abs(p.x); vec3 sc = mix(mix(mix(COOL, PALE, .35), WARM, P.w - 1.), LIME, 1. - smoothstep(170., 170. + w, end));
      if (near) {
        vec2 p2 = a + r * (d + RD); if (m) p2.y = 2. * Y - p2.y; float e2 = max(abs(p2.x) - X, -p2.y - Y), t = post ? p.y : p.x, eo = clamp(e, 0., WR);
        cov = clamp(e / w + .5, 0., 1.); cov2 = clamp(e2 / w + .5, 0., 1.) * (1. - cov);
        vec3 face = vec3(.036, .049, .068) * (1.25 - .75 * eo / WR) + sc * .46 * exp(-eo / 11.) + COOL * .080 * exp(-eo / 95.);
        face += PALE * (.16 * bar(eo, 104., 1.8, w) + .30 * pulse(t + 2., 50., .06, w) * bar(eo, 26., 9., w) + .46 * pulse(t + 2.5, 250., .016, w) * bar(eo, 36., 19., w));
        face *= 1. - .55 * smoothstep(WR - 26., WR, eo);
        float in2 = clamp(-e / max(e2 - e, 1e-4), 0., 1.);
        vec3 rev = vec3(.022, .032, .046) + sc * (.95 * exp(-in2 * 17.) + .15 * exp(-in2 * 3.)) + PALE * .10 * exp(-(1. - in2) * 26.);
        body = mix(bg, face, fg) * cov + mix(bg, rev, fg) * cov2;
      }
      body += sc * (.24 * exp(-de / (4. * uU)) + .085 * exp(-de / (40. * uU) / (1. + uRush))) * (e < 0. ? 1. : .45) * fg * fg * (1. - cov2);
    }
    body += COOL * .016 * step(e, 0.) * (1. - fg * .6);                                                       // haze gathers in every doorway, so depth reads as light
    if (m) { ref += R * body; R *= 1. - cov - cov2; } else { col += T * body; T *= 1. - cov - cov2; }
    if (T < .01) break;
  }
  if (T > .01) {
    float z = uCam.z + dw, fg = fog(dw); vec2 p = a + r * dw; vec3 s = bg;
    if (fg < .01) {}                                                                                           // lost in the haze
    else if (side) s = wall(z, p.y, dw * uPx / max(abs(vS.x - uC.x), 1.), dw * k1 / uWorld.y, 0.);
    else if (flo) {
      float fz = dw * uPx / max(abs(vS.y - uC.y), 1.), fx = dw * k1 / uWorld.x, L = spill(z), run = fz + abs(uStreak) * .55, ax = abs(p.x);
      s = vec3(.017, .025, .037) + mix(COOL, WARM, ember(z)) * .060 * L;
      float sg = (z - uGrid.x) / uGrid.y, bz = fract(sg) * uGrid.y - 760., bx = ax - 1880.; s += WARM * .085 * uGal * step(0., sg) * step(sg, uGrid.z + 1.) * exp(-bx * bx / 1.5e5 - bz * bz / 2.6e5);   // the lamps' light on the floor under each picture
      s *= (1. - .55 * pulse(z, 650., .010, fz)) * (1. - .45 * bar(ax, 1690., 5., fx));
      // three measured rails: a tick every 100, a long one every 500. At speed the ticks draw out into light.
      float guide = min(ax, abs(ax - 1125.));
      float tick = pulse(z + 3., 100., .07, run) * bar(guide, 0., 26., fx) + pulse(z + 5., 500., .022, run) * bar(guide, 0., 74., fx) * 1.5;
      s += mix(PALE, LIME, clamp(uRush * 1.3, 0., 1.) * step(ax, 560.)) * (tick * (.42 + 1.5 * uRush) + bar(guide, 0., 1.8, fx) * (.20 + .4 * uRush));
      float zx = uCam.z + dx, yx = 2. * Y - (a.y + r.y * dx);
      if (yx > YT) ref += R * mix(bg, wall(zx, yx, dx * uPx / max(abs(vS.x - uC.x), 1.) * 2., dx * k1 / uWorld.y * 2.5, 1.6), fog(dx)); else ref += R * bg;
      s += ref * mix(.34, .80, smoothstep(1200., 8000., dw));
    } else {
      float fz = dw * uPx / max(abs(vS.y - uC.y), 1.), L = spill(z);
      s = vec3(.019, .027, .040) + mix(COOL, WARM, ember(z)) * .085 * L; s *= 1. - .5 * pulse(z, 325., .03, fz);
    }
    col += T * mix(bg, s, fg);
  }
  o = vec4(col, 1.);
}`;

  /* ------------------------------------------------------------------ lines */
  var LINE_V = VERT + /* glsl */`
layout(location=0) in vec2 position; layout(location=1) in vec3 aA; layout(location=2) in vec3 aB; layout(location=3) in vec4 aS; // width px, alpha, accent, space (0 world, 1 screen, 2 world to screen)
out float vX, vHalf, vSoft, vA, vK;
void main() {
  vec3 A = flip(aA), B = flip(aB), a, b; float n = uCam.z + ${f(NEAR + 5)};
  if (aS.w > .5 && aS.w < 1.5) { a = vec3(aA.xy, uFoc); b = vec3(aB.xy, uFoc); }
  else if (aS.w > 1.5) { if (A.z < n) { gl_Position = AWAY; return; } a = project(A); b = vec3(aB.xy, uFoc); }
  else {
    if (A.z < n && B.z < n) { gl_Position = AWAY; return; }
    if (A.z < n) A = mix(A, B, (n - A.z) / (B.z - A.z)); else if (B.z < n) B = mix(B, A, (n - B.z) / (A.z - B.z));
    a = project(A); b = project(B);
  }
  vec2 dir = b.xy - a.xy; float len = max(length(dir), .001); dir /= len;
  float d = mix(a.z, b.z, position.x), c = aS.w > .5 ? 0. : min(coc(d) * 1.3, 6.) * (1. + uMirror);
  // a width below zero is in world units, so bars and beams grow as they come closer
  vHalf = max((aS.x < 0. ? -aS.x * uF / max(d, 1.) * uU : aS.x) * .5, .5 * uPx); vSoft = max(c, .5 * uPx);
  float ext = vHalf + vSoft + uPx;
  vec2 p = mix(a.xy, b.xy, position.x) + dir * (position.x * 2. - 1.) * (aS.x < 0. ? uPx : vHalf) + vec2(-dir.y, dir.x) * position.y * ext;
  vX = position.y * ext; vK = aS.z;
  vA = aS.y * (aS.w > .5 ? 1. : fog(d) * smoothstep(${f(NEAR)}, 420., d)) * (vHalf / (vHalf + vSoft * .6)) * mix(1.35, .40, uMirror);
  gl_Position = toClip(p);
}`;
  var LINE_F = HEAD + /* glsl */`
in float vX, vHalf, vSoft, vA, vK; out vec4 o;
void main() { float a = min(vA * (1. - smoothstep(vHalf - vSoft, vHalf + vSoft, abs(vX))), 1.); o = vec4(mix(mix(COOL, PALE, .55), LIME, vK) * a, a * .6); }`;

  /* ------------------------------------------------------------------ dust: out-of-focus grains with a brighter rim */
  var DUST_V = VERT + /* glsl */`
layout(location=0) in vec2 position; layout(location=1) in vec3 aP; layout(location=2) in vec2 aR;
out vec2 vP; out float vR, vL, vA, vS;
void main() {
  vec3 a = project(aP); float d = a.z; if (d < ${f(NEAR)}) { gl_Position = AWAY; return; }
  vec3 b = project(aP + vec3(0., 0., max(uStreak, ${f(NEAR)} - d + 1.)));
  vec2 dir = b.xy - a.xy; float len = length(dir); dir = len > .01 ? dir / len : vec2(1., 0.); len = min(len, 420.);
  float base = max(aR.x * uF / d * uU, .55 * uPx), c = min(coc(d) * 6. * aR.x, 22.);
  vR = base + c; vS = max(uPx, c * .16); vL = len; float ext = vR + uPx * 1.5;
  vP = vec2(position.x * (len + 2. * ext) - ext, position.y * ext);
  vA = fog(d) * smoothstep(${f(NEAR)}, 500., d) * aR.y * clamp(base * base * 3.4 / (vR * vR), .04, 1.) * (vR * 2.6 / (vR * 2.6 + len));
  gl_Position = toClip(a.xy + dir * vP.x + vec2(-dir.y, dir.x) * vP.y);
}`;
  var DUST_F = HEAD + /* glsl */`
in vec2 vP; in float vR, vL, vA, vS; out vec4 o;
void main() {
  float q = length(vec2(vP.x - clamp(vP.x, 0., vL), vP.y)), a = 1. - smoothstep(vR - vS, vR + vS, q);
  a *= mix(1., mix(.5, 1.4, smoothstep(.55, .96, q / vR)), smoothstep(2.5, 7., vR)) * vA * .8;
  o = vec4(mix(COOL, PALE, .5) * a, a * .25);
}`;

  /* ------------------------------------------------------------------ soft cards: rooms ahead, still out of focus */
  var CARD_V = VERT + /* glsl */`
layout(location=0) in vec2 position; layout(location=1) in vec3 aP; layout(location=2) in vec4 aS; // width, height, tone, rest distance
out vec2 vP, vH; out float vB, vA, vK;
void main() {
  vec3 c = project(aP); float d = c.z; if (d < 200.) { gl_Position = AWAY; return; }
  vH = aS.xy * .5 * (uF / d * uU); vB = clamp(coc(d) * 9., uPx, 26.); vK = aS.z;
  vP = (position * vec2(2., 1.) - vec2(1., 0.)) * (vH + vB + 1.);
  vA = fog(d) * smoothstep(260., 1150., d - aS.w) * .80; gl_Position = toClip(c.xy + vP);
}`;
  var CARD_F = HEAD + /* glsl */`
in vec2 vP, vH; in float vB, vA, vK; out vec4 o;
void main() {
  vec2 q = abs(vP) - vH; float sd = length(max(q, 0.)) + min(max(q.x, q.y), 0.), a = vA * (1. - smoothstep(-vB, vB, sd));
  float up = .5 - .5 * vP.y / vH.y;
  vec3 c = mix(vec3(.105, .138, .178), vec3(.062, .086, .116), vK) * (.75 + .5 * up) + mix(COOL, PALE, .4) * .34 * exp(-abs(sd + vB * .6) / (vB * .5 + 1.)) * (.35 + .65 * up);
  o = vec4(c * a, a);
}`;

  /* ------------------------------------------------------------------ a clearing darkens the drawing behind text */
  var CLEAR_V = VERT + /* glsl */`
layout(location=0) in vec2 position; layout(location=1) in vec3 aP; layout(location=2) in vec4 aS; // width, height, kind (0 hangs in the room, 1 fixed on screen), rest distance (or, on screen, strength)
out vec2 vP, vH; out float vB, vA;
void main() {
  vec2 c = aP.xy; vH = aS.xy * .5; vA = aS.w * (1. - .85 * aP.z * smoothstep(.34, .8, uGal)); vB = 44.;                     // the one behind the room list clears away with it, so it never dims a lit picture
  if (aS.z < .5) { vec3 w = project(aP); float d = w.z; if (d < 200.) { gl_Position = AWAY; return; } c = w.xy; vH *= uF / d * uU; vB = 64. * uU; vA = .86 * (1. - smoothstep(60., 620., abs(d - aS.w))); }
  vP = (position * vec2(2., 1.) - vec2(1., 0.)) * (vH + vB); gl_Position = toClip(c + vP);
}`;
  var CLEAR_F = HEAD + /* glsl */`
in vec2 vP, vH; in float vB, vA; out vec4 o;
void main() { vec2 q = abs(vP) - vH; float sd = length(max(q, 0.)) + min(max(q.x, q.y), 0.), a = vA * (1. - smoothstep(-vB * .5, vB, sd)); o = vec4(vec3(.022, .032, .047) * a, a); }`;

  /* ------------------------------------------------------------------ flat things with true perspective */
  var PANEL_V = VERT + /* glsl */`
layout(location=0) in vec2 position; layout(location=1) in vec3 aP; layout(location=2) in vec3 aX; layout(location=3) in vec3 aY; layout(location=4) in vec4 aT; layout(location=5) in vec4 aS; // kind, alpha, accent, phase (or, for lettering, where the camera rests when it should be gone)
out vec2 vT, vQ; out float vA; flat out vec4 vS;
void main() {
  vec2 q = vec2(position.x, position.y * .5 + .5); vec3 w = flip(aP + aX * q.x + aY * q.y); float d = w.z - uCam.z;
  gl_Position = worldClip(w, d); vT = mix(aT.xy, aT.zw, q); vQ = q; vS = aS;
  vA = aS.y * (aS.x > .5 && aS.x < 1.5 ? smoothstep(300., 900., d) * exp(-pow(max(d - 900., 0.) / 3800., 1.4)) : fog(d) * smoothstep(${f(NEAR)}, 460., d)) * mix(1., .20, uMirror);
  if (aS.x > 3.5 || (aS.x < .5 && aS.w <= 1.)) vA *= smoothstep(.06, .30, uGal);                          // the names over the portals belong to the walk, not to the hall
  if (aS.x < .5 && aS.w > 1.) vA *= smoothstep(60., 800., abs(uCam.z - aS.w));                               // wall lettering makes room for the page while the camera is parked in front of it
}`;
  var PANEL_F = HEAD + /* glsl */`
uniform sampler2D uMap; in vec2 vT, vQ; in float vA; flat in vec4 vS; out vec4 o;
void main() {
  vec3 ink = mix(PALE, LIME, vS.z);
  if (vS.x < 1.5) { float a = texture(uMap, vT).a * vA; o = vec4(ink * a, a * .85); return; }               // 0 lettering, 1 on the floor
  vec2 fw = fwidth(vQ), g = min(vQ, 1. - vQ), e = clamp(g / max(fw, 1e-5) + .02, 0., 1.); float in_ = e.x * e.y, a;
  if (vS.x > 3.5) { a = vA * in_ * (1. - smoothstep(.8, 1., vQ.x)); o = vec4(vec3(.030, .041, .057) * a, a); return; }                // 4 a blank on the frame, behind a name
  if (vS.x < 2.5) { a = vA * in_; vec2 c = (vQ - .5) * 2.; o = vec4(ink * a * (1. - .45 * dot(c, c)), a * .8); return; }          // 2 a lamp
  float rim = exp(-min(g.x / max(fw.x, .004), g.y / max(fw.y, .004)) * .55);                                // 3 a lit slab
  a = vA * in_; o = vec4((mix(vec3(.05, .07, .096), COOL * .34, vQ.y * vS.w) + ink * .8 * rim) * a, a * .92);
}`;

  /* ------------------------------------------------------------------ 531 passages, and the drafts kept apart from them */
  var POINT_V = VERT + /* glsl */`
layout(location=0) in vec2 position; layout(location=1) in vec3 aS; layout(location=2) in vec3 aM; layout(location=3) in vec3 aK; // kind, phase, hit
out vec2 vP; out float vR, vB, vA, vH; flat out float vK;
void main() {
  float t = clamp(uMix * 1.6 - aK.y * .6, 0., 1.); t = t * t * (3. - 2. * t);
  vec3 w = mix(aS, aM, t); w.y -= sin(t * 3.1416) * 90. * (aK.y - .5);
  vec3 c = project(w); float d = c.z; if (d < ${f(NEAR)}) { gl_Position = AWAY; return; }
  vH = aK.z * uHit; vK = aK.x;
  float r = max(3.4 * uF / d * uU, uPx * .75) * (1. + vH * .9); vB = max(uPx * .7, coc(d) * 1.4);
  float ext = r * 3.4 + vB + (vH > .01 ? 15. : 2.); vR = r; vP = (position * vec2(2., 1.) - vec2(1., 0.)) * ext;
  vA = smoothstep(${f(NEAR)}, 520., d) * (.25 + .75 * exp(-max(d - 1800., 0.) / 4200.)) * mix(.55 + .45 * aK.y, 1., vH); gl_Position = toClip(c.xy + vP);
}`;
  var POINT_F = HEAD + /* glsl */`
in vec2 vP; in float vR, vB, vA, vH; flat in float vK; out vec4 o;
void main() {
  float l = length(vP), shape = vK < .5 ? l : max(abs(vP.x), abs(vP.y)), a = 1. - smoothstep(vR - vB, vR + vB, shape);
  a = max(a, .20 * exp(-l / (vR * 1.15)) * (1. - smoothstep(vR * 2.6, vR * 3.4, l)));                       // facts are dots, drafts are squares
  a = max(a, vH * .95 * (1. - smoothstep(.7, 1.6, abs(l - vR - 7.)))) * vA;
  o = vec4((vK < .5 ? mix(mix(COOL, PALE, .4), LIME, vH) : vec3(1., .66, .30)) * a, a * .5);
}`;

  /* ------------------------------------------------------------------ the lens: scene texture to screen */
  var LENS_F = HEAD + /* glsl */`
uniform sampler2D uScene; uniform vec3 uFit; in vec2 vS; out vec4 o; // used part of the texture, colour split
vec3 at(vec2 u) { return texture(uScene, clamp(u, vec2(0.), vec2(1.)) * uFit.xy).rgb; }
void main() {
  vec2 u = vec2(vS.x / uRes.x, 1. - vS.y / uRes.y), c = u - .5; vec3 k = at(u); float r2 = dot(c, c);
  if (uFit.z > .0004) { vec2 s = c * r2 * uFit.z; k.r = at(u + s).r; k.b = at(u - s).b; }
  k *= 1. - .46 * smoothstep(.18, .62, r2);
  k += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 200.;          // breaks up banding in the darks
  o = vec4(k, 1.);
}`;

  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function gauss(r) { return Math.sqrt(-2 * Math.log(1 - r() * .9999)) * Math.cos(6.28318 * r()); }

  function create(canvas, cfg) {
    var F = cfg.F, S = cfg.S, roomZ = cfg.roomZ;
    var gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" }); if (!gl) return null;
    var lost = false, ready = false, G = null, calls = 0, ticks = 0, para = gl.getExtension("KHR_parallel_shader_compile"), aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    var w = 1, h = 1, q = 1, scale = 1, slow = 0, last = null, PORTAL = roomZ(1) - 520;
    // Everything the GPU holds can be rebuilt from here if the browser takes the context away.
    var DATA = {}, IMG = {}, WALLS = window.SNWalls, onFace = WALLS ? WALLS.face : function (side, front, u, y, off) { return [side * (X + WR - (off || 0)), y, front + 280 + u]; };

    /* ---------------------------------------------------------------- programs */
    var SRC = { build: [FULL_V, BUILD_F], line: [LINE_V, LINE_F], dust: [DUST_V, DUST_F], card: [CARD_V, CARD_F], clear: [CLEAR_V, CLEAR_F], panel: [PANEL_V, PANEL_F], point: [POINT_V, POINT_F], lens: [FULL_V, LENS_F] };
    if (window.SNTake) { var t = window.SNTake.shaders(HEAD, VERT); Object.keys(t).forEach(function (k) { SRC[k] = t[k]; }); }
    if (WALLS) { var wt = WALLS.shaders(HEAD, VERT); Object.keys(wt).forEach(function (k) { SRC[k] = wt[k]; }); }
    if (window.SNFold) { var ft = window.SNFold.shaders(HEAD, VERT); Object.keys(ft).forEach(function (k) { SRC[k] = ft[k]; }); }
    var UNITS = { uMural: 0, uMap: 1, uScene: 2, uVid: 3, uCode: 4, uWave: 5, uArt: 6, uPlq: 7, uLeaf: 8, uFilm: 9, uCur: 10, uGrain: 11, uCurF: 12 };
    function start() {
      G = { P: {}, L: {}, T: {}, cam: new Float32Array(20) };
      function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
      Object.keys(SRC).forEach(function (k) { var p = gl.createProgram(); p.v = sh(gl.VERTEX_SHADER, SRC[k][0]); p.f = sh(gl.FRAGMENT_SHADER, SRC[k][1]); gl.attachShader(p, p.v); gl.attachShader(p, p.f); gl.linkProgram(p); G.P[k] = { p: p, u: {} }; });
      G.quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, G.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), gl.STATIC_DRAW);
      G.ubo = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, G.ubo); gl.bufferData(gl.UNIFORM_BUFFER, 80, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, G.ubo);
      G.full = gl.createVertexArray(); gl.bindVertexArray(G.full); gl.bindBuffer(gl.ARRAY_BUFFER, G.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      Object.keys(LAYERS).forEach(function (k) { G.L[k] = layer(LAYERS[k][0], LAYERS[k][1], k); if (DATA[k]) fill(k, DATA[k]); });
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
      Object.keys(IMG).forEach(function (k) { texture(k, IMG[k]); });
    }
    // Linking runs on the driver's own threads where it can. Asking for the result early would block the page.
    function linked() { if (gl.isContextLost()) return false; return !para || Object.keys(G.P).every(function (k) { return gl.getProgramParameter(G.P[k].p, para.COMPLETION_STATUS_KHR); }); }
    function finish() {
      Object.keys(G.P).forEach(function (k) {
        var o = G.P[k], p = o.p; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("shader " + k + ": " + (gl.getShaderInfoLog(p.v) || "") + (gl.getShaderInfoLog(p.f) || "") + (gl.getProgramInfoLog(p) || ""));
        gl.useProgram(p); var b = gl.getUniformBlockIndex(p, "Cam"); if (b !== gl.INVALID_INDEX) gl.uniformBlockBinding(p, b, 0);
        for (var i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { var a = gl.getActiveUniform(p, i), l = gl.getUniformLocation(p, a.name); if (!l) continue; o.u[a.name] = l; if (a.name in UNITS) gl.uniform1i(l, UNITS[a.name]); }
        gl.deleteShader(p.v); gl.deleteShader(p.f);
      });
    }
    // One hidden frame with every layer in it, so nothing is built by the driver while the visitor scrolls.
    function warm() {
      var st = last || { x: 0, y: 0, z: 0, f: F, u: 1, cx: w / 2, cy: h / 2, wx: 1, wy: 1, deep: 0, warm: 0, gal: 1, rush: 0, streak: 0, lock: 1, ret: 1, split: 0 }, l = Object.keys(G.L).filter(function (k) { return !G.L[k].n; });
      l.forEach(function (k) { fill(k, new Float32Array(G.L[k].size), true); }); ready = true;
      target(); draw(Object.assign({}, st, { ret: 1 }), .016); if (fold) fold.warm(st); if (take) take.warm(); l.forEach(function (k) { G.L[k].n = 0; }); gl.finish();
    }

    /* ---------------------------------------------------------------- instanced layers */
    var LAYERS = { lines: ["line", [3, 3, 4]], edges: ["line", [3, 3, 4]], live: ["line", [3, 3, 4]], dust: ["dust", [3, 2]], cards: ["card", [3, 4]], clear: ["clear", [3, 4]], panels: ["panel", [3, 3, 3, 4, 4]], points: ["point", [3, 3, 3]] };
    if (WALLS) Object.keys(WALLS.layers).forEach(function (k) { LAYERS[k] = WALLS.layers[k]; });
    function layer(prog, sizes, name) {
      var o = { prog: prog, size: sizes.reduce(function (a, b) { return a + b; }, 0), n: 0, cap: 0, vao: gl.createVertexArray(), buf: gl.createBuffer(), name: name }, off = 0;
      gl.bindVertexArray(o.vao); gl.bindBuffer(gl.ARRAY_BUFFER, G.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, o.buf);
      sizes.forEach(function (s, i) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, s, gl.FLOAT, false, o.size * 4, off * 4); gl.vertexAttribDivisor(i + 1, 1); off += s; });
      gl.bindVertexArray(null); return o;
    }
    function fill(name, data, temp) {
      if (!temp) DATA[name] = data; if (!G) return; var o = G.L[name]; o.n = data.length / o.size; gl.bindBuffer(gl.ARRAY_BUFFER, o.buf);
      if (data.length > o.cap) { o.cap = data.length; gl.bufferData(gl.ARRAY_BUFFER, data, name === "live" ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); } else if (data.length) gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
    }
    function flat(rows) { var n = rows.length ? rows[0].length : 0, a = new Float32Array(rows.length * n); for (var i = 0; i < rows.length; i++) a.set(rows[i], i * n); return a; }
    function use(k) { var p = G.P[k]; if (G.now !== p) { G.now = p; gl.useProgram(p.p); } return p.u; }
    function stamp(name, mirror) { var o = G.L[name]; if (!o.n) return; var u = use(o.prog); if (u.uMirror) gl.uniform1f(u.uMirror, mirror ? 1 : 0); gl.bindVertexArray(o.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, o.n); calls++; }

    /* ---------------------------------------------------------------- textures and the scene target */
    function texture(name, src, mips) {
      if (src) IMG[name] = src; if (!G) return; var t = G.T[name] || (G.T[name] = gl.createTexture()); gl.activeTexture(gl.TEXTURE0 + UNITS[name]); gl.bindTexture(gl.TEXTURE_2D, t);
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k[0], k[1]); });
      if (!IMG[name]) return; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, IMG[name]);
      if (name === "uVid") return; gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    }
    function target() {
      if (!G) return; var W = Math.max(1, Math.round(w * q)), H = Math.max(1, Math.round(h * q)); if (canvas.width !== W) canvas.width = W; if (canvas.height !== H) canvas.height = H;
      if (G.tw === W && G.th === H) return; G.tw = W; G.th = H; if (!G.fbo) { G.fbo = gl.createFramebuffer(); G.T.uScene = gl.createTexture(); }
      gl.activeTexture(gl.TEXTURE0 + UNITS.uScene); gl.bindTexture(gl.TEXTURE_2D, G.T.uScene); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k[0], k[1]); });
      gl.bindFramebuffer(gl.FRAMEBUFFER, G.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, G.T.uScene, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    /* ---------------------------------------------------------------- what stands in each room
       A portal carries its room's own data on its frame, and the skirting under the pictures carries the rest, so the
       figures can be counted. z is the portal's front face, out takes lines and pan takes panels. */
    function ring(n, put) { var side = 2 * Y - 60, top = 2 * X, all = side * 2 + top; for (var i = 0; i < n; i++) { var s = (i + .5) / n * all; if (s < side) put(-1, 0, Y - 30 - s, i); else if (s < side + top) put(0, -1, s - side - X, i); else put(1, 0, s - side - top - Y + 30, i); } }
    // the skirting: U0 to U1 along a fold, between the plaque and the floor
    var U0 = 270, U1 = 1400;
    function rule(o, x, z, u, y, u2, y2, s) { o.lines.push(onFace(x, z, u, y, 12).concat(onFace(x, z, u2, y2, 12), s)); }
    // a flat thing on a fold, set so that it reads from left to right on either wall
    function sign(o, x, z, u, y, w, h, uv, s) { var a = onFace(x, z, x < 0 ? u : u + w, y, 14), b = onFace(x, z, x < 0 ? u + w : u, y, 14); o.panels.push(a.concat([b[0] - a[0], 0, b[2] - a[2], 0, h, 0], uv, s)); }
    function both(f) { f(-1); f(1); }
    var MOTIF = {
      // the reel's frame marks, one per ten frames, round the door and again under the pictures with a long one per second
      film: function (o, z) {
        ring(108, function (sx, sy, t, i) { var on = i === 0 || i === 36 || i === 72 || i === 100, a = 132, b = on ? 236 : 176; o.lines.push(sx ? [sx * (X + a), t, z - 3, sx * (X + b), t, z - 3, -7, on ? 1 : .5, on ? 1 : 0, 0] : [t, -Y - a, z - 3, t, -Y - b, z - 3, -7, on ? 1 : .5, on ? 1 : 0, 0]); });
        both(function (x) { for (var i = 0; i <= 108; i++) { var u = U0 + (U1 - U0) * i / 108, cut = i === 0 || i === 36 || i === 72 || i === 100, l = cut ? 230 : i % 6 ? 60 : 130; rule(o, x, z, u, 760, u, 760 + l, [-4.5, cut ? .95 : i % 6 ? .38 : .62, cut ? 1 : 0, 0]); } rule(o, x, z, U0, 752, U1, 752, [-4, .4, 0, 0]); });
      },
      // one lamp per test
      tests: function (o, z, r) {
        ring(r.count || 164, function (sx, sy, t) { var c = 19, e = 178; o.panels.push(sx ? [sx * (X + e) - c, t - c, z - 4, 2 * c, 0, 0, 0, 2 * c, 0, 0, 0, 1, 1, 2, .95, 1, 0] : [t - c, -Y - e - c, z - 4, 2 * c, 0, 0, 0, 2 * c, 0, 0, 0, 1, 1, 2, .95, 1, 0]); });
        // nine takes a side, each with its own pause left open
        both(function (x) { for (var i = 0; i < 9; i++) { var y = 690 + i * 54, g = 480 + (i * 7 + (x > 0 ? 4 : 0)) % 9 * 62, p = 46 + (i * 5 + (x > 0 ? 3 : 0)) % 7 * 20; rule(o, x, z, U0, y, g, y, [-9, .5, 0, 0]); rule(o, x, z, g + p, y, U1, y, [-9, .5, 0, 0]); rule(o, x, z, g + p, y - 15, g + p, y + 15, [-7, 1, 1, 0]); } });
      },
      // the reel's sound, 152 windows of it, standing on the frame and under the pictures
      wave: function (o, z) {
        var v = cfg.waveform || [], n = v.length; if (!n) return;
        ring(n, function (sx, sy, t, i) { var a = 118, b = a + 8 + v[i] * 1.6, k = v[i] > 80 ? 1 : 0; o.lines.push(sx ? [sx * (X + a), t, z - 3, sx * (X + b), t, z - 3, -22, .85, k, 0] : [t, -Y - a, z - 3, t, -Y - b, z - 3, -22, .85, k, 0]); });
        both(function (x) { for (var i = 0; i < n; i++) { var y = 6 + v[i] * 2.2, u = U0 + (U1 - U0) * (i + .5) / n; rule(o, x, z, u, 912 - y, u, 912 + y, [-4.6, .34 + v[i] * .005, v[i] > 80 ? 1 : 0, 0]); } });
      },
      // one gate per check: a lintel overhead for each, and its verdict on the skirting
      checks: function (o, z, r) {
        var n = r.count || 34, v = cfg.verdicts || []; for (var i = 0; i < n; i++) {
          var a = z + RD + 60 + i * 1980 / n, e = 60, hold = v[i] === "hold", k = i === n - 1 ? 1 : 0, s = [-9, k ? 1 : v[i] === "deny" ? .62 : hold ? .42 : .28, k, 0], u = U0 + (U1 - U0) * (i + .5) / n, l = v[i] === "deny" ? 330 : hold ? 200 : 110;
          o.lines.push([-1330, -Y - e, a, -1330, -Y - e - 150, a].concat(s), [-1330, -Y - e, a, 1330, -Y - e, a].concat(s), [1330, -Y - e, a, 1330, -Y - e - 150, a].concat(s)); both(function (x) { rule(o, x, z, u, 1130, u, 1130 - l, [-12, k ? 1 : v[i] === "deny" ? .85 : hold ? .6 : .42, k, 0]); });
        }
        ring(n, function (sx, sy, t) { var a = 150, l = 60; o.lines.push(sx ? [sx * (X + a), t - l, z - 3, sx * (X + a), t + l, z - 3, -16, .9, 0, 0] : [t - l, -Y - a, z - 3, t + l, -Y - a, z - 3, -16, .9, 0, 0]); });
      },
      points: function () {},
      // one step per deploy
      steps: function (o, z, r) {
        var n = r.count || 7, w = (U1 - U0) / n; both(function (x) { for (var i = 0; i < n; i++) { var h = 62 * (i + 1), k = i === n - 1 ? 1 : 0; sign(o, x, z, U0 + i * w, 1180 - h, w - 12, h, [0, 0, 1, 1], [3, .95, k, 1]); } });
      },
      // the collection: a long tick on the frame for each picture, and the light of the room behind it does the rest
      studio: function (o, z, r) { var n = r.count || 6; ring(n * 10, function (sx, sy, t, i) { var on = i % 10 === 5, l = on ? 110 : 34; o.lines.push(sx ? [sx * (X + 118), t, z - 3, sx * (X + 118 + l), t, z - 3, on ? -22 : -6, on ? 1 : .6, 0, 0] : [t, -Y - 118, z - 3, t, -Y - 118 - l, z - 3, on ? -22 : -6, on ? 1 : .6, 0, 0]); }); },
      // the figures themselves, under the pictures you pass on the way in
      figures: function (o, z) {
        ring(90, function (sx, sy, t, i) { var l = i % 9 === 4 ? 96 : i % 3 ? 26 : 50, k = i % 9 === 4 ? 1 : 0; o.lines.push(sx ? [sx * (X + 118), t, z - 3, sx * (X + 118 + l), t, z - 3, -6, .8, k, 0] : [t, -Y - 118, z - 3, t, -Y - 118 - l, z - 3, -6, .8, k, 0]); });
        (cfg.figures || []).slice(0, 8).forEach(function (s, i) { var x = i % 2 ? 1 : -1, n = i >> 1, u = (i % 4) / 4, v = .75 + (i >> 2) / 16; sign(o, x, z, U0 + (n & 1) * 580, 640 + (n >> 1) * 270, 560, 280, [u, v, u + .25, v + .0625], [0, .8, i % 3 ? 0 : 1, z + 520 - F - S]); });
      },
      // one source, three formats
      formats: function (o, z) { both(function (x) { [[560, 315], [320, 320], [180, 320]].reduce(function (u, b, i) { sign(o, x, z, u, 1150 - b[1], b[0], b[1], [0, 0, 1, 1], [3, .95, i ? 0 : 1, 1]); return u + b[0] + 36; }, U0); }); },
      // one lamp per stop on the tour, and the route that joins them
      stations: function (o, z, r) {
        var n = r.count || 52, c = 13; ring(n, function (sx, sy, t) { var e = 178, d = 17; o.panels.push(sx ? [sx * (X + e) - d, t - d, z - 4, 2 * d, 0, 0, 0, 2 * d, 0, 0, 0, 1, 1, 2, .95, 1, 0] : [t - d, -Y - e - d, z - 4, 2 * d, 0, 0, 0, 2 * d, 0, 0, 0, 1, 1, 2, .95, 1, 0]); });
        both(function (x) { var g = rng(x < 0 ? 52 : 53), q = 900, a = null; for (var i = 0; i < n; i++) { var u = U0 + (U1 - U0) * (i + .5) / n; q = Math.max(700, Math.min(1120, q + (g() - .5) * 190)); if (a) rule(o, x, z, a[0], a[1], u, q, [-5, .6, 0, 0]); sign(o, x, z, u - c, q - c, 2 * c, 2 * c, [0, 0, 1, 1], [2, .95, 1, 0]); a = [u, q]; } });
      },
      // the ground itself: the laser heights along the satellite's track, from south to north
      strata: function (o, z, r) {
        var h = r.profile || [], n = h.length; if (!n) return; var lo = Math.min.apply(0, h), k = 330 / (Math.max.apply(0, h) - lo || 1);
        ring(r.count || 84, function (sx, sy, t, i) { var l = 26 + 90 * (.5 + .5 * Math.sin(i * .37)) * (.5 + .5 * Math.sin(i * .11 + 2)); o.lines.push(sx ? [sx * (X + 118), t, z - 3, sx * (X + 118 + l), t, z - 3, -8, .75, 0, 0] : [t, -Y - 118, z - 3, t, -Y - 118 - l, z - 3, -8, .75, 0, 0]); });
        both(function (x) { var a = null; for (var i = 0; i < n; i++) { var u = U0 + (U1 - U0) * i / (n - 1), y = 1130 - (h[i] - lo) * k; rule(o, x, z, u, 1170, u, y + 16, [-4, .36, 0, 0]); if (a) rule(o, x, z, a[0], a[1], u, y, [-8, 1, 1, 0]); a = [u, y]; } });
      },
      // evening windows, half of them on either wall
      windows: function (o, z, r) {
        var n = r.count || 401, half = n >> 1, cols = 25, w = (U1 - U0) / cols; MOTIF.frames(o, z);
        both(function (x) { var m = x < 0 ? half : n - half, g = rng(x < 0 ? 401 : 402); for (var i = 0; i < m; i++) sign(o, x, z, U0 + (i % cols) * w + 7, 690 + Math.floor(i / cols) * 54, w - 16, 34, [0, 0, 1, 1], [2, .35 + .6 * g(), g() < .3 ? 1 : 0, 0]); });
      },
      // a row of cross-stitch round the door, and running stitch under the pictures
      stitch: function (o, z) {
        ring(72, function (sx, sy, t, i) { var a = 128, b = 172, l = 22, k = i % 9 === 4 ? 1 : 0; [-l, l].forEach(function (d) { o.lines.push(sx ? [sx * (X + a), t - d, z - 3, sx * (X + b), t + d, z - 3, -6, .85, k, 0] : [t - d, -Y - a, z - 3, t + d, -Y - b, z - 3, -6, .85, k, 0]); }); });
        both(function (x) { for (var j = 0; j < 7; j++) for (var i = 0; i < 30; i++) { var w = (U1 - U0) / 30, u = U0 + (i + (j % 2) * .5) * w, y = 720 + j * 62; if (u + w * .7 < U1) rule(o, x, z, u, y + 12, u + w * .66, y - 12, [-7, .46 + .08 * ((i + j) % 4), (i * 3 + j * 5) % 17 === 0 ? 1 : 0, 0]); } });
      },
      // the hairs of a flat brush, loaded unevenly
      bristle: function (o, z) {
        var g = rng(20); ring(150, function (sx, sy, t, i) { var l = 26 + 84 * g() * (.35 + .65 * Math.abs(Math.sin(i * .21))); o.lines.push(sx ? [sx * (X + 118), t, z - 3, sx * (X + 118 + l), t, z - 3, -9, .8, i % 31 === 15 ? 1 : 0, 0] : [t, -Y - 118, z - 3, t, -Y - 118 - l, z - 3, -9, .8, i % 31 === 15 ? 1 : 0, 0]); });
        both(function (x) { for (var i = 0; i < 120; i++) { var u = U0 + (U1 - U0) * (i + .5) / 120, a = 710 + 60 * g(), l = 150 + 260 * g() * (.4 + .6 * Math.abs(Math.sin(i * .09))); rule(o, x, z, u, a, u + 26 * (g() - .5), a + l, [-5.5, .3 + .5 * g(), i % 40 === 20 ? 1 : 0, 0]); } });
      },
      // one square per world
      squares: function (o, z, r) { var n = r.count || 3; MOTIF.studio(o, z, r); both(function (x) { var w = Math.min(330, (U1 - U0 - (n - 1) * 30) / n); for (var i = 0; i < n; i++) sign(o, x, z, U0 + i * (w + 30), 1170 - w, w, w, [0, 0, 1, 1], [3, .95, i ? 0 : 1, 1]); }); },
      frames: function (o, z) { ring(60, function (sx, sy, t, i) { var l = i % 5 ? 30 : 70; o.lines.push(sx ? [sx * (X + 130), t, z - 3, sx * (X + 130 + l), t, z - 3, -6, .7, 0, 0] : [t, -Y - 130, z - 3, t, -Y - 130 - l, z - 3, -6, .7, 0, 0]); }); },
      none: function () {}
    };
    var ROOMS = [], fixedPanels = [], filmAt = -1, studio = 0, cards = [];
    function build(rooms) {
      ROOMS = rooms; var o = { lines: [], panels: [] }; filmAt = -1; studio = 0;
      rooms.forEach(function (r, k) { if (!k) return; var z = roomZ(k) - 520; if (r.motif === "film") filmAt = z; if (r.motif === "studio") studio = z + S * .75; (MOTIF[r.motif] || MOTIF.frames)(o, z, r); if (r.hang) both(function (x) { o.lines.push([x * 1545, -Y - 205, z + RD + 30, x * 1545, -Y - 205, z + S - 60, -10, .30, 0, 0]); }); });
      if (wall) wall.build(rooms.map(function (r, k) { var h = r.hang || {}; return { front: roomZ(k) - 520, warm: r.warm, left: k ? h.left : null, right: k ? h.right : null }; }));
      fixedPanels = o.panels; fill("lines", flat(o.lines));
      var r = rng(42), grains = [], end = roomZ(rooms.length - 1) + 1500;
      for (var i = 0; i < 300; i++) { var x = (r() * 2 - 1) * 2200, y = (r() * 2 - 1) * 1150, z = r() * end; if (Math.abs(x) < 860 && Math.abs(y) < 560) x += x < 0 ? -860 : 860; grains.push([x, y, z, .8 + r() * r() * 3, .45 + r() * .55]); }
      fill("dust", flat(grains)); setCards([]);
    }
    function setCards(list) {
      cards = list; fill("cards", flat(cards.slice().sort(function (a, b) { return b.z - a.z; }).map(function (c) { return [c.x, c.y, c.z, c.w, c.h, c.ink ? 1 : 0, c.rest]; })));
    }
    var clr = new Float32Array(0);
    function setClearings(list) { var n = list.length * 7; if (clr.length !== n) clr = new Float32Array(n); list.forEach(function (c, i) { clr.set([c.x, c.y, c.fixed ? c.soft || 0 : c.z || 0, c.w, c.h, c.fixed ? 1 : 0, c.fixed ? c.a || .92 : c.rest], i * 7); }); fill("clear", clr); }

    /* ---------------------------------------------------------------- lettering: portal names, floor numbers, wall figures */
    // Names for 24 rooms in two columns, then floor numbers in four, then the figures.
    var sheet = document.createElement("canvas"); sheet.width = 2048; sheet.height = 4096;
    function drawLabels(fonts) {
      var c = sheet.getContext("2d"), W = 2048, H = 4096, out = []; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.textBaseline = "middle"; c.textAlign = "left";
      ROOMS.forEach(function (r, k) {
        if (k > 23) return; var no = (k < 10 ? "0" : "") + k, lx = (k % 2) * 1024, ly = (k >> 1) * 128, nx = (k % 4) * 512, ny = 1536 + (k >> 2) * 256;
        c.font = "600 64px " + fonts.mono; c.fillText(no, lx + 8, ly + 66); var w0 = c.measureText(no).width; c.font = "600 64px " + fonts.sans; c.fillText(r.label, lx + 8 + w0 + 30, ly + 66, 1024 - w0 - 60); var w1 = Math.min(1024, 8 + w0 + 30 + c.measureText(r.label).width) * 1200 / 1024;
        c.font = "700 300px " + fonts.sans; c.fillText(no, nx + 40, ny + 140, 440); if (!k) return; var z = roomZ(k) - 520;
        // the name hangs over the side the room before it leaves open, so no bench covers it
        out.push([ROOMS[k - 1].flip ? X - 66 - w1 : -X + 6, -Y - 178, z - 6, 1200, 0, 0, 0, 150, 0, lx / W, ly / H, (lx + 1024) / W, (ly + 128) / H, 0, 1, 0, 0]);
        out.push([-560, Y - 1, z + 300, 1120, 0, 0, 0, 0, -900, nx / W, ny / H, (nx + 512) / W, (ny + 256) / H, 1, .16, 0, 0]);
      });
      (cfg.figures || []).slice(0, 8).forEach(function (s, i) { c.font = "650 210px " + fonts.sans; c.fillText(s, (i % 4) * 512 + 14, 3072 + (i >> 2) * 256 + 136, 484); });
      // names and lamps share the lintel, so a name gets a dark plate of its own
      var plates = out.filter(function (p) { return p[13] === 0; }).map(function (p, i) { return [p[0] - 60, p[1] - 6, p[2] + 1, Math.min(1180, 260 + ROOMS[i + 1].label.length * (/[\u4e00-\u9fff]/.test(ROOMS[i + 1].label) ? 96 : 52)), 0, 0, 0, 158, 0, 0, 0, 1, 1, 4, 1, 0, 0]; });
      fill("panels", flat(fixedPanels.concat(plates, out))); texture("uMap", sheet); if (wall) wall.label(fonts);
    }

    /* ---------------------------------------------------------------- the constellation */
    var R = { pts: [], z: 0, hits: [], mix: 0, mixTo: 0, hit: 0, hitTo: 0 };
    function constellation(room, facts, drafts) {
      var r = rng(531), z = roomZ(room), pts = [], th = [], i, j, hubs = [];
      for (i = 0; i < 13; i++) { var a = i / 13 * 6.283 + r() * .4, d = .55 + r() * .5; hubs.push([560 + Math.cos(a) * 1180 * d, Math.sin(a) * 700 * d, z + 260 + r() * 900]); }
      var draft = [[-700, -640], [-420, 690]];
      for (i = 0; i < facts + drafts; i++) {
        var fact = i < facts, c = fact ? hubs[Math.floor(r() * hubs.length)] : draft[i % 2].concat(z + 420), sp = fact ? 190 + r() * 150 : 150;
        var s = [c[0] + gauss(r) * sp * 1.25, c[1] + gauss(r) * sp * .8, c[2] + gauss(r) * sp * .9], b = hubs[i % 13], m = fact ? s : [b[0] + gauss(r) * 220, b[1] + gauss(r) * 150, b[2] + gauss(r) * 160];
        pts.push({ s: s, m: m, k: fact ? 0 : 1, q: r() });
      }
      for (i = 0; i < facts; i++) {                           // thread each passage to its nearest neighbour
        var best = -1, bd = 1e12; for (j = 0; j < facts; j++) { if (j === i) continue; var A = pts[i].s, B = pts[j].s, e = (A[0] - B[0]) * (A[0] - B[0]) + (A[1] - B[1]) * (A[1] - B[1]) + (A[2] - B[2]) * (A[2] - B[2]); if (e < bd && (j > i || e > 900)) { bd = e; best = j; } }
        if (best >= 0) th.push(pts[i].s.concat(pts[best].s, [1, .34, 0, 0]));
      }
      fill("edges", flat(th)); R.pts = pts; R.z = z; fillPoints();
    }
    function fillPoints() { fill("points", flat(R.pts.map(function (p, i) { return p.s.concat(p.m, [p.k, p.q, R.hits.some(function (x) { return x.i === i; }) ? 1 : 0]); }))); }
    // Pick points that rest in open space, so a hit can be seen beside the bench instead of behind it.
    function findPoint(kind, seed, inside) {
      var ok = []; R.pts.forEach(function (p, i) { if (p.k !== kind) return; var c = kind ? p.m : p.s, s = F / (c[2] - R.z + F); if (inside(c[0] * s, c[1] * s)) ok.push(i); });
      return ok.length ? ok[(seed * 7) % ok.length] : -1;
    }
    function setHits(list) { if (!list.length && !R.hits.length) return; R.hits = list; fillPoints(); R.hit = 0; R.hitTo = list.length ? 1 : 0; }

    /* ---------------------------------------------------------------- lines that are rewritten while they show */
    var LIVE = new Float32Array(10 * 220), ln = 0;
    function put(ax, ay, az, bx, by, bz, wd, a, k, s) { var i = ln * 10; if (i + 10 > LIVE.length) return; LIVE[i] = ax; LIVE[i + 1] = ay; LIVE[i + 2] = az; LIVE[i + 3] = bx; LIVE[i + 4] = by; LIVE[i + 5] = bz; LIVE[i + 6] = wd; LIVE[i + 7] = a; LIVE[i + 8] = k; LIVE[i + 9] = s; ln++; }
    // Rangefinder ticks: they part while the camera is off the focal plane and close as it locks on.
    function reticle(st) {
      var a = st.ret, u = st.u, g = st.split * 46 * u, bw = 598 * u, bh = 392 * u, l = 22 * u, x = st.cx, y = st.cy;
      for (var sx = -1; sx < 2; sx += 2) {
        for (var sy = -1; sy < 2; sy += 2) { var px = x + sx * (bw + g), py = y + sy * (bh + g); put(px, py, 0, px - sx * l, py, 0, 1.5, a * .8, 1, 1); put(px, py, 0, px, py - sy * l, 0, 1.5, a * .8, 1, 1); }
        for (var i = 0; i < 9; i++) { var qy = y + (i - 4) * 16 * u; put(x + sx * (bw + 10), qy, 0, x + sx * (bw + 10 - (i === 4 ? 16 : i % 2 ? 5 : 9)), qy, 0, 1, a * .55, 0, 1); }
        var m = y + st.split * 68 * u * sx; put(x + sx * (bw - 8), m, 0, x + sx * (bw - 34), m, 0, 2, a, 1, 1);
      }
    }
    // Frame times of this visit, measured while the camera moves, standing along the floor of the motion engine's room.
    // The line they reach for is 16.7 ms.
    var TELE = new Float32Array(64), th = 0;
    function telemetry(st) {
      if (filmAt < 0 || st.narrow || st.z > filmAt + 1900 || st.z < filmAt - 9800) return; var z0 = filmAt + 330, x = 1690, i, ms;
      for (i = 0; i < 64; i++) { ms = TELE[(th + i) % 64]; if (!ms) continue; for (var s = -1; s < 2; s += 2) put(s * x, Y, z0 + i * 31, s * x, Y - Math.min(ms, 50) * 14, z0 + i * 31, -13, .75, ms > 20 ? 0 : 1, 0); }
      for (i = -1; i < 2; i += 2) put(i * x, Y - 16.7 * 14, z0, i * x, Y - 16.7 * 14, z0 + 1984, 1.2, .5, 0, 0);
    }

    /* ---------------------------------------------------------------- drawing */
    function resize(W, H) { w = W; h = H; var dpr = Math.min(2, window.devicePixelRatio || 1); q = dpr * Math.min(1, Math.sqrt(4.2e6 / Math.max(1, W * H * dpr * dpr))); target(); if (take) take.resize(q); }
    // If a GPU can't hold the frame while the camera moves, trade scene resolution. Nothing is reallocated, the cards
    // and the entry plates are never touched, and the scene is back at full size as soon as the camera rests.
    function pace(ms) {
      TELE[th] = ms; th = (th + 1) % 64; if (ms > 120) return; slow = Math.max(-240, slow + (ms > 21 ? 1 : -.25));
      if (slow > 7 && scale > .5) { scale = Math.max(.5, scale - .125); slow = 0; } else if (slow <= -240 && scale < 1) { scale = Math.min(1, scale + .125); slow = 0; }
    }
    function camera(st, px) {
      var c = G.cam; c[0] = w; c[1] = h; c[2] = st.cx; c[3] = st.cy; c[4] = st.wx; c[5] = st.wy; c[6] = st.u; c[7] = st.f; c[8] = st.x; c[9] = st.y; c[10] = st.z; c[11] = px; c[12] = F; c[13] = st.streak; c[14] = st.rush; c[15] = st.deep; c[16] = R.mix; c[17] = R.hit; c[18] = st.warm; c[19] = st.gal || 0;
      gl.bindBuffer(gl.UNIFORM_BUFFER, G.ubo); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, c);
    }
    var AHEAD = new Float32Array(24);
    function portals(st) {
      var k0 = Math.max(0, Math.ceil((st.z + 40 - PORTAL) / S)), px = G.cam[11];
      for (var i = 0; i < 6; i++) { var d = PORTAL + (k0 + i) * S - st.z, fg = Math.max(0, fog(d) - .1) / .9;                                     // reaches zero, so the last portal fades in instead of appearing
        AHEAD[i * 4] = d; AHEAD[i * 4 + 1] = d * px / (st.f * st.u * st.wx); AHEAD[i * 4 + 2] = fg; AHEAD[i * 4 + 3] = k0 + i <= ROOMS.length - 2 && fg > 0 ? 1 + (ROOMS[k0 + i + 1].warm || 0) : 0; }
    }
    var OVER = function () { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); };
    function scene(st, k) {
      var u; camera(st, 1 / (q * k)); gl.bindFramebuffer(gl.FRAMEBUFFER, G.fbo); gl.viewport(0, 0, Math.round(G.tw * k), Math.round(G.th * k)); gl.disable(gl.BLEND);
      u = use("build"); portals(st); gl.uniform4f(u.uGrid, PORTAL, S, ROOMS.length - 2, studio); gl.uniform4fv(u["uP[0]"], AHEAD); if (wall && !st.narrow) gl.uniform4f(u.uFold, WALLS.fold[0], WALLS.fold[1], WALLS.fold[2], WALLS.fold[3]); else gl.uniform4f(u.uFold, 0, 0, 0, 0); gl.bindVertexArray(G.full); gl.drawArrays(gl.TRIANGLES, 0, 3); calls++; OVER();
      if (!st.narrow) { if (wall) wall.draw(true); stamp("lines", true); stamp("panels", true); if (wall) wall.draw(false); }
      stamp("cards"); stamp("lines"); if (!st.narrow) stamp("panels"); stamp("edges"); stamp("points"); stamp("dust"); stamp("clear"); stamp("live");
    }
    function screen(st, k) {
      if (k !== 1 || !st) camera(st, 1 / q); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, G.tw, G.th); gl.disable(gl.BLEND);
      var u = use("lens"), W = Math.round(G.tw * k) / G.tw, H = Math.round(G.th * k) / G.th; gl.uniform3f(u.uFit, W, H, .014 * st.rush); gl.bindVertexArray(G.full); gl.drawArrays(gl.TRIANGLES, 0, 3); calls++; OVER();
      if (fold) calls += fold.draw(st); if (take) calls += take.draw(st, w, h);
    }
    function draw(st, dt) {
      if (!ready) { last = st; return false; }
      // at speed the scene softens anyway, so it is drawn at three quarters size and sharpens as the camera slows
      var busy = false, k = 1 - Math.exp(-dt * 5), s = st.moving ? Math.max(.5, Math.round(scale * (1 - .28 * st.rush) * 32) / 32) : 1; calls = 0; last = st; G.now = null;
      [["mix", "mixTo"], ["hit", "hitTo"]].forEach(function (e) { if (Math.abs(R[e[0]] - R[e[1]]) > .004) { R[e[0]] += (R[e[1]] - R[e[0]]) * k; busy = true; } else R[e[0]] = R[e[1]]; });
      if (take && take.update(st, dt)) busy = true; if (wall && wall.update(dt)) busy = true; if (fold && fold.pending) { fold.upload(); busy = true; }
      ln = 0; telemetry(st);
      if (R.hit > .01 && st.lock > .4 && Math.abs(st.z - (R.z - F)) < S) R.hits.forEach(function (x) {
        var p = R.pts[x.i], a = R.hit * (st.lock - .4) / .6; if (!p) return; var c = p.k ? p.s.map(function (v, i) { return v + (p.m[i] - v) * R.mix; }) : p.s;
        put(c[0], c[1], c[2], x.x, x.y, 0, 1.2, .8 * a, 1, 2); put(x.x - 3, x.y, 0, x.x + 3, x.y, 0, 6, a, 1, 1);
      });
      if (st.ret > .01) reticle(st);
      var L = G.L.live; if (L.cap < LIVE.length) { gl.bindBuffer(gl.ARRAY_BUFFER, L.buf); gl.bufferData(gl.ARRAY_BUFFER, LIVE, gl.DYNAMIC_DRAW); L.cap = LIVE.length; } else if (ln) { gl.bindBuffer(gl.ARRAY_BUFFER, L.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, LIVE, 0, ln * 10); } L.n = ln;
      scene(st, s); screen(st, s); G.s = s; return busy;
    }
    // A new video frame while the camera rests: the corridor is still in its texture, so only the screen pass runs.
    function tick() { if (!ready || !last || last.narrow) return; G.now = null; calls = 0; ticks++; if (cfg.mark) cfg.mark(); screen(last, G.s || 1); }

    /* ---------------------------------------------------------------- boot, loss and recovery */
    function boot() { start(); (function wait() { if (lost) return; if (!linked()) { setTimeout(wait, 12); return; } try { finish(); warm(); } catch (e) { ready = false; if (window.console) console.error(e.message); if (cfg.fail) cfg.fail(); return; } if (wall) wall.again(); if (cfg.ready) cfg.ready(); if (cfg.kick) cfg.kick(); })(); }
    canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); lost = true; ready = false; });
    canvas.addEventListener("webglcontextrestored", function () { lost = false; G = null; aniso = gl.getExtension("EXT_texture_filter_anisotropic"); if (take) take.lose(); if (wall) wall.lose(); if (fold) fold.lose(); boot(); });
    var api = {
      gl: gl, build: build, resize: resize, pace: pace, setPlates: setCards, setClearings: setClearings, drawLabels: drawLabels, constellation: constellation, findPoint: findPoint, setHits: setHits, tick: tick,
      start: boot, image: function (name, src) { try { texture(name, src); } catch (e) { delete IMG[name]; } /* file:// images are off limits */ }, setMix: function (v) { R.mixTo = v; }, draw: function (st, dt) { return lost ? false : draw(st, dt); }, get ready() { return ready; }, get scale() { return G && G.s || 1; }, get info() { return { calls: calls, ticks: ticks, programs: Object.keys(SRC).length }; }
    };
    var take = window.SNTake ? window.SNTake.create({ gl: gl, F: F, use: use, texture: texture, geo: function () { return G; }, X: X, Y: Y, kick: cfg.kick, tick: tick, reel: cfg.reel, waveform: cfg.waveform, reduced: cfg.reduced }) : null; api.take = take;
    var wall = WALLS ? WALLS.create({ gl: gl, X: X, Y: Y, use: use, stamp: stamp, fill: fill, flat: flat, units: UNITS, aniso: aniso, kick: cfg.kick, moving: function () { return !!(last && last.moving); }, geo: function () { return ready || G ? G : null; } }) : null; api.wall = wall;
    var fold = window.SNFold ? window.SNFold.create({ gl: gl, use: use, units: UNITS, kick: cfg.kick, q: function () { return q; }, geo: function () { return G; } }) : null; api.fold = fold;
    return api;
  }
  window.SNField = { create: create };
})();
