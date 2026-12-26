/* The corridor behind the rooms, drawn in WebGL2 through Three.js (arsenal/vendor/three).
   app.js owns the camera and the frame loop. This module never schedules a frame of its own: it draws when
   asked and reports whether one of its own tweens still needs another frame, so a camera at rest costs nothing.

   Everything is projected with the same formula app.js uses for the DOM cards (scale = focal / distance), so
   the soft plates here sit exactly behind the real cards and hand over to them by opacity alone. Depth of field
   lives only in these shaders: each primitive is a signed-distance shape whose edge widens with its circle of
   confusion. Nothing in the page is ever blurred with a CSS filter. */
import * as THREE from "three";

const NEAR = 90;

const COMMON = /* glsl */`
precision highp float;
uniform vec2 uRes, uC, uWorld;
uniform float uU, uF, uF0, uFoc, uDark, uPx;
uniform vec3 uCam;
vec3 project(vec3 w) {
  float d = w.z - uCam.z;
  return vec3(uC + (w.xy * uWorld - uCam.xy) * (uF / max(d, 1.) * uU), d);
}
vec4 toClip(vec2 px) { return vec4(px / uRes * vec2(2., -2.) + vec2(-1., 1.), 0., 1.); }
float coc(float d) { return abs(d - uFoc) / max(d, 120.); }
float fog(float d) { return smoothstep(${NEAR}., 430., d) * exp(-pow(max(d - 700., 0.) / 5000., 1.45)); }
`;

/* The air in the corridor, worked out per pixel from the same projection as everything else. It is all soft light, so
   it is computed on a sheet a third of the size and laid under the drawing (HAZE). Only the lamp tubes themselves are
   sharp, and those are ten thin quads (LAMP). Each portal carries a lamp in its lintel. The light falls through the frame as a curtain with rays in it, pools on
   the floor, washes the walls and comes back as a reflection. The lamps fade slower than the drawing does, so the
   rooms ahead show as beacons before their frames can be read. There is no ray march: five portals, five terms. */
const AIR_V = COMMON + /* glsl */`
in vec2 position; out vec2 vPx;
void main() { vec2 n = vec2(position.x * 2. - 1., position.y); vPx = (n * vec2(.5, -.5) + .5) * uRes; gl_Position = vec4(n, 0., 1.); }`;
const AIR_F = COMMON + /* glsl */`
in vec2 vPx; out vec4 o; uniform float uNight, uLast, uStep;
void main() {
  vec2 v = (vPx - uC) / (uF * uU), B = vec2(2250., 1240.) * uWorld, sg = vec2(v.x < 0. ? -1. : 1., v.y < 0. ? -1. : 1.);
  vec2 dd = (sg * B - uCam.xy) / (sg * max(abs(v), 1e-4)); float dw = min(dd.x, dd.y); bool side = dd.x < dd.y, ground = !side && sg.y > 0.;
  vec3 hit = vec3(uCam.xy + v * dw, uCam.z + dw); float far = 1. - exp(-dw / 4200.);
  vec3 cool = mix(vec3(.42, .74, .92), vec3(.40, .62, .98), uNight), L = cool * far * far * .085; float lamp = 0.;
  float k0 = max(1., ceil((uCam.z + 100. - uF0 + 520.) / uStep));
  for (int i = 0; i < 5; i++) {
    float k = k0 + float(i); if (k > uLast + .5) break;
    float z = uF0 + k * uStep - 445., d = z - uCam.z, near = smoothstep(90., 1100., d), fade = near * exp(-d / 6500.);
    vec2 p = uCam.xy + v * d; float up = 1.;
    if (d > dw) { up = ground ? .30 * exp(-(p.y - B.y) / (B.y * 1.5)) : 0.; p.y = 2. * B.y - p.y; }       // past the floor: the reflection
    float h = clamp((p.y + B.y) / (2. * B.y), 0., 1.), x = abs(p.x) / B.x, a = p.x / (h + .22) / uWorld.x;
    float rays = .50 + .30 * sin(a * .0034 + k * 2.1) + .20 * sin(a * .0081 - k * 1.3), wide = mix(.62, 1.02, h);
    L += cool * up * fade * (1. - smoothstep(wide * .45, wide, x)) * exp(-h * 2.1) * rays * .30;
    float px = uF / max(d, 1.) * uU, q = length(vec2(max(abs(p.x) - 1350. * uWorld.x, 0.), abs(p.y + B.y - 26.)) * px);
    lamp += smoothstep(120., 700., d) * exp(-d / 11000.) * up * (exp(-q * .055) * .17 + exp(-q * .016) * .05);
    float g = (hit.z - z) / 560., w = exp(-dw / 6000.) * near;
    if (ground) L += cool * exp(-g * g) * (1. - smoothstep(.25, 1., abs(hit.x) / B.x)) * w * .20;
    else if (side) L += cool * exp(-g * g * 2.2) * exp(-(hit.y + B.y) / B.y * 1.1) * w * .16;
  }
    float close = 1. - far, dim = close * (side ? .42 : ground ? .30 : .46);                                  // walls near the camera fall into shade
  vec4 night = vec4(L + vec3(.80, .95, 1.) * lamp, dim);
  float s = (side ? .13 : ground ? .06 : .10) * (.35 + .65 * close); vec3 soft = vec3(.26, .42, .54);
  vec4 day = vec4(soft * s + L * .55 + vec3(1.) * lamp * .5, s);
  o = mix(day, night, uDark);
}`;
const HAZE_F = COMMON + /* glsl */`
in vec2 vPx; out vec4 o; uniform sampler2D uGlow;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() { vec4 c = texture(uGlow, clamp(vec2(vPx.x, uRes.y - vPx.y) / uRes, 0., 1.)); o = vec4(c.rgb + (hash(gl_FragCoord.xy) - .5) / 255., clamp(c.a, 0., 1.)); }`;
const LAMP_V = COMMON + /* glsl */`
in vec2 position; in vec2 aK; // how many portals ahead, 1 for its reflection in the floor
uniform float uLast, uStep; out vec2 vE; flat out vec3 vL;
void main() {
  float k = max(1., ceil((uCam.z + 100. - uF0 + 520.) / uStep)) + aK.x, d = uF0 + k * uStep - 445. - uCam.z, B = 1240. * uWorld.y, y = aK.y > .5 ? 3. * B - 26. : 26. - B, s = uF / max(d, 1.) * uU;
  float glow = smoothstep(120., 700., d) * exp(-d / 11000.) * (aK.y > .5 ? .08 : 1.); vL = vec3(1350. * uWorld.x * s, 90. * uWorld.x * s, glow);
  vE = vec2((position.x * 2. - 1.) * (vL.x + 7.), position.y * 7.); gl_Position = k > uLast + .5 || glow < .004 ? vec4(2., 2., 0., 1.) : toClip(uC + (vec2(0., y) - uCam.xy) * s + vE);
}`;
const LAMP_F = COMMON + /* glsl */`
in vec2 vE; flat in vec3 vL; out vec4 o;
void main() {
  vec2 e = vec2(max(abs(vE.x) - vL.x, 0.), vE.y); float q = dot(e, e), lamp = vL.z * exp(-q / 5.) * .85, mark = vL.z * exp(-max(length(vec2(max(abs(vE.x) - vL.y, 0.), vE.y)) - 1.4, 0.) * .9);
  o = mix(vec4(vec3(lamp * .5) + vec3(0., .42, .35) * mark * .5, min(mark, 1.) * .5), vec4(vec3(.80, .95, 1.) * lamp * (1. - .7 * clamp(mark, 0., 1.)) + vec3(.831, 1., .227) * mark * .9, 0.), uDark);
}`;

const LINE_V = COMMON + /* glsl */`
in vec2 position; in vec3 aA, aB; in vec4 aS; // width px, alpha, accent, space (0 world, 1 screen, 2 world to screen)
out float vX, vHalf, vSoft, vA, vK;
void main() {
  vec3 A = aA, B = aB; float n = uCam.z + ${NEAR + 5}.;
  vec3 a, b;
  if (aS.w > .5 && aS.w < 1.5) { a = vec3(A.xy, uFoc); b = vec3(B.xy, uFoc); }
  else if (aS.w > 1.5) {
    if (A.z < n) { gl_Position = vec4(2., 2., 2., 1.); return; }
    a = project(A); b = vec3(B.xy, uFoc);
  } else {
    if (A.z < n && B.z < n) { gl_Position = vec4(2., 2., 2., 1.); return; }
    if (A.z < n) A = mix(A, B, (n - A.z) / (B.z - A.z)); else if (B.z < n) B = mix(B, A, (n - B.z) / (A.z - B.z));
    a = project(A); b = project(B);
  }
  vec2 dir = b.xy - a.xy; float len = max(length(dir), .001); dir /= len;
  float d = mix(a.z, b.z, position.x), c = aS.w > .5 ? 0. : min(coc(d) * 1.5, 7.);
  vHalf = max(aS.x * .5, .5 * uPx); vSoft = max(c, .5 * uPx);
  float ext = vHalf + vSoft + uPx;
  vec2 p = mix(a.xy, b.xy, position.x) + dir * (position.x * 2. - 1.) * vHalf + vec2(-dir.y, dir.x) * position.y * ext;
  vX = position.y * ext; vK = aS.z;
  vA = aS.y * (aS.w > .5 ? 1. : fog(d)) * (vHalf / (vHalf + vSoft * .6)) * 1.35;
  gl_Position = toClip(p);
}`;
const LINE_F = /* glsl */`
precision highp float;
uniform float uDark; in float vX, vHalf, vSoft, vA, vK; out vec4 o;
void main() {
  float a = vA * (1. - smoothstep(vHalf - vSoft, vHalf + vSoft, abs(vX)));
  vec3 ink = mix(vec3(.05, .11, .16), vec3(.74, .88, .95), uDark), acc = mix(vec3(0., .42, .36), vec3(.831, 1., .227), uDark);
  o = vec4(mix(ink, acc, vK) * a, a);
}`;

const DUST_V = COMMON + /* glsl */`
in vec2 position; in vec3 aP; in vec2 aR; uniform float uStreak;
out vec2 vP; out float vR, vL, vA, vS;
void main() {
  vec3 a = project(aP); float d = a.z;
  if (d < ${NEAR}.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  vec3 b = project(aP + vec3(0., 0., max(uStreak, ${NEAR}. - d + 1.)));
  vec2 dir = b.xy - a.xy; float len = length(dir); dir = len > .01 ? dir / len : vec2(1., 0.); len = min(len, 420.);
  float base = max(aR.x * uF / d * uU, .55 * uPx), c = min(coc(d) * 7. * aR.x, 30.);
  vR = base + c; vS = max(uPx, c * .16); vL = len;
  float ext = vR + uPx * 1.5;
  vP = vec2(position.x * (len + 2. * ext) - ext, position.y * ext);
  vA = fog(d) * aR.y * clamp(base * base * 3.2 / (vR * vR), .05, 1.) * (vR * 2.6 / (vR * 2.6 + len));
  gl_Position = toClip(a.xy + dir * vP.x + vec2(-dir.y, dir.x) * vP.y);
}`;
const DUST_F = /* glsl */`
precision highp float;
uniform float uDark; in vec2 vP; in float vR, vL, vA, vS; out vec4 o;
void main() {
  float q = length(vec2(vP.x - clamp(vP.x, 0., vL), vP.y));
  float a = 1. - smoothstep(vR - vS, vR + vS, q);
  // out-of-focus grains carry a brighter rim, the way a real aperture draws them
  a *= mix(1., mix(.62, 1.3, smoothstep(.55, .96, q / vR)), smoothstep(2.5, 7., vR));
  a *= vA * mix(.62, .85, uDark);
  vec3 c = mix(vec3(.05, .11, .16), vec3(.78, .92, 1.), uDark);
  o = vec4(c * a, a * mix(1., .55, uDark));
}`;

const PLATE_V = COMMON + /* glsl */`
in vec2 position; in vec3 aP; in vec4 aS; // width, height, kind (0 paper card, 1 ink card, 2 haze, 3 vellum), rest distance
out vec2 vP, vH; out float vB, vA, vK;
void main() {
  vec3 c = project(aP); float d = c.z;
  if (d < 200.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float s = uF / d * uU; vH = aS.xy * .5 * s; if (aS.z > 1.5) vH *= uWorld;
  vB = clamp(coc(d) * (aS.z > 1.5 ? 46. : 20.) , uPx, 60.);
  vec2 q = position * vec2(2., 1.) - vec2(1., 0.);
  vP = q * (vH + vB + 1.); vK = aS.z;
  float rem = d - aS.w;
  vA = aS.z < 1.5 ? fog(d) * smoothstep(260., 1150., rem) * .62 : aS.z < 2.5 ? smoothstep(420., 1500., d) * exp(-d / 5200.) * .34 : fog(d) * smoothstep(420., 1100., d) * .5;
  gl_Position = toClip(c.xy + vP);
}`;
const PLATE_F = /* glsl */`
precision highp float;
uniform float uDark; in vec2 vP, vH; in float vB, vA, vK; out vec4 o;
void main() {
  vec2 q = abs(vP) - vH; float sd = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
  float a = vA * (1. - smoothstep(-vB, vB, sd));
  vec3 c;
  if (vK < .5) c = mix(vec3(.975, .988, .995), vec3(.50, .60, .66), uDark);
  else if (vK < 1.5) c = mix(vec3(.10, .15, .19), vec3(.12, .20, .26), uDark);
  else if (vK < 2.5) { c = mix(vec3(.93, .96, .975), vec3(.035, .085, .125), uDark); a *= .55 + .45 * smoothstep(-1., 1., vP.y / vH.y); }
  else { c = mix(vec3(1.), vec3(.20, .36, .46), uDark); a *= .30 + .34 * smoothstep(1., -1., vP.y / vH.y); }
  o = vec4(c * a, a);
}`;

// A clearing erases the drawing behind text, so whatever rests in front of the corridor reads on plain background.
const CLEAR_V = COMMON + /* glsl */`
in vec2 position; in vec3 aP; in vec4 aS; // width, height, kind (0 hangs in the room, 1 fixed on screen), rest distance
out vec2 vP, vH; out float vB, vA;
void main() {
  vec2 c = aP.xy; vH = aS.xy * .5; vA = .72; vB = 44.;
  if (aS.z < .5) {
    vec3 w = project(aP); float d = w.z; if (d < 200.) { gl_Position = vec4(2., 2., 2., 1.); return; }
    c = w.xy; vH *= uF / d * uU; vB = 42. * uU; vA = 1. - smoothstep(80., 760., abs(d - aS.w));
  }
  vP = (position * vec2(2., 1.) - vec2(1., 0.)) * (vH + vB); gl_Position = toClip(c + vP);
}`;
const CLEAR_F = /* glsl */`
precision highp float; in vec2 vP, vH; in float vB, vA; out vec4 o;
void main() { vec2 q = abs(vP) - vH; float sd = length(max(q, 0.)) + min(max(q.x, q.y), 0.); o = vec4(0., 0., 0., vA * .9 * (1. - smoothstep(-vB * .4, vB, sd))); }`;

const LABEL_V = COMMON + /* glsl */`
in vec2 position; in vec3 aP, aX, aY; in vec4 aT; in vec3 aS; // alpha, accent, floor
out vec2 vT; out float vA, vK;
void main() {
  vec2 q = vec2(position.x, position.y * .5 + .5);
  vec3 w = aP + aX * q.x + aY * q.y; float d = w.z - uCam.z;
  vec2 px = uC + (w.xy * uWorld - uCam.xy) * (uF / max(d, 1.) * uU);
  vec2 n = (w.xy * uWorld - uCam.xy) * uF * uU;            // px * d, so the divide stays perspective-correct
  vec2 ndc = ((uC * d + n) / uRes) * vec2(2., -2.) + vec2(-d, d);
  gl_Position = vec4(ndc, d - ${2 * NEAR}., d);
  vT = mix(aT.xy, aT.zw, q); vK = aS.y;
  vA = aS.x * mix(fog(d), smoothstep(300., 900., d) * exp(-pow(max(d - 900., 0.) / 3400., 1.5)), aS.z);
}`;
const LABEL_F = /* glsl */`
precision highp float;
uniform sampler2D uMap; uniform float uDark; in vec2 vT; in float vA, vK; out vec4 o;
void main() {
  float a = texture(uMap, vT).a * vA;
  vec3 ink = mix(vec3(.05, .11, .16), vec3(.86, .95, .99), uDark), acc = mix(vec3(0., .42, .335), vec3(.831, 1., .227), uDark);
  o = vec4(mix(ink, acc, vK) * a, a);
}`;

const RAG_V = COMMON + /* glsl */`
in vec2 position; in vec3 aS, aM; in vec2 aK; in float aH; uniform float uMix, uHit;
out vec2 vP; out float vR, vB, vA, vH; flat out float vK;
void main() {
  float t = clamp(uMix * 1.6 - aK.y * .6, 0., 1.); t = t * t * (3. - 2. * t);
  vec3 w = mix(aS, aM, t); w.y -= sin(t * 3.1416) * 90. * (aK.y - .5);
  vec3 c = project(w); float d = c.z;
  if (d < ${NEAR}.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  vH = aH * uHit; vK = aK.x;
  float r = max(3.1 * uF / d * uU, uPx * .8) * (1. + vH * .9); vB = max(uPx * .7, coc(d) * 1.6);
  float ext = r + vB + (vH > .01 ? 15. : 2.);
  vR = r; vP = (position * vec2(2., 1.) - vec2(1., 0.)) * ext;
  vA = smoothstep(${NEAR}., 520., d) * (1. - smoothstep(2300., 4600., d)) * mix(.62 + .3 * aK.y, 1., vH);
  gl_Position = toClip(c.xy + vP);
}`;
const RAG_F = /* glsl */`
precision highp float;
uniform float uDark, uMix; in vec2 vP; in float vR, vB, vA, vH; flat in float vK; out vec4 o;
void main() {
  float l = length(vP), sq = max(abs(vP.x), abs(vP.y));
  float shape = vK < .5 ? l : sq;                       // facts are dots, style drafts are squares
  float a = 1. - smoothstep(vR - vB, vR + vB, shape);
  a = max(a, vH * .95 * (1. - smoothstep(.7, 1.6, abs(l - vR - 7.))));
  vec3 fact = mix(vec3(0., .467, .373), vec3(.42, .86, .66), uDark), hot = mix(vec3(0., .4, .32), vec3(.831, 1., .227), uDark);
  vec3 sty = mix(vec3(.72, .415, 0.), vec3(1., .70, .28), uDark);
  vec3 c = vK < .5 ? mix(fact, hot, vH) : sty;
  a *= vA;
  o = vec4(c * a, a);
}`;

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function gauss(r) { return Math.sqrt(-2 * Math.log(1 - r() * .9999)) * Math.cos(6.28318 * r()); }

function create(canvas, cfg) {
  const { F, S, roomZ, points } = cfg;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0, 0); renderer.info.autoReset = true;
  const gl = renderer.getContext(), scene = new THREE.Scene(), eye = new THREE.Camera();
  const U = {
    uRes: { value: new THREE.Vector2(1, 1) }, uC: { value: new THREE.Vector2() }, uWorld: { value: new THREE.Vector2(1, 1) },
    uU: { value: 1 }, uF: { value: F }, uF0: { value: F }, uStep: { value: S }, uLast: { value: 1 }, uNight: { value: 0 }, uFoc: { value: F }, uDark: { value: 0 }, uPx: { value: 1 }, uCam: { value: new THREE.Vector3() },
    uStreak: { value: 0 }, uMix: { value: 0 }, uHit: { value: 0 }, uMap: { value: null }, uGlow: { value: null }
  };
  const quad = new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]);
  function material(v, f) {
    return new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: v, fragmentShader: f, uniforms: U, transparent: true, depthTest: false, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide });
  }
  function layer(order, v, f, attrs) {
    const g = new THREE.InstancedBufferGeometry(), m = new THREE.Mesh(g, material(v, f));
    g.setAttribute("position", new THREE.BufferAttribute(quad, 2)); g.setIndex([0, 1, 2, 2, 1, 3]); g.boundingSphere = new THREE.Sphere();
    m.frustumCulled = false; m.renderOrder = order; scene.add(m);
    m.fill = (rows) => {                                 // rows: array of flat number arrays, one per instance
      let o = 0; const n = rows.length;
      for (const [name, size] of attrs) {
        const a = new Float32Array(Math.max(1, n) * size);
        for (let i = 0; i < n; i++) for (let k = 0; k < size; k++) a[i * size + k] = rows[i][o + k];
        const old = g.getAttribute(name);
        if (old && old.array.length >= a.length) { old.array.set(a); old.needsUpdate = true; }
        else { if (old) g.dispose(); g.setAttribute(name, new THREE.InstancedBufferAttribute(a, size)); }
        o += size;
      }
      g.instanceCount = n; m.visible = n > 0;
    };
    return m;
  }
  const haze = layer(-1, AIR_V, HAZE_F, []); haze.geometry.instanceCount = 1;
  const lamps = layer(-.5, LAMP_V, LAMP_F, [["aK", 2]]); lamps.fill([0, 1, 2, 3, 4].flatMap((k) => [[k, 0], [k, 1]]));
  const sky = new THREE.Scene(), air = layer(0, AIR_V, AIR_F, []); air.geometry.instanceCount = 1; air.material.blending = THREE.NoBlending; sky.add(air);
  const half = renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float");
  const glow = new THREE.WebGLRenderTarget(4, 4, { type: half ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: false, stencilBuffer: false, generateMipmaps: false }); U.uGlow.value = glow.texture;
  function render() { renderer.setRenderTarget(glow); renderer.render(sky, eye); renderer.setRenderTarget(null); renderer.render(scene, eye); }
  const LINE_A = [["aA", 3], ["aB", 3], ["aS", 4]];
  const plates = layer(0, PLATE_V, PLATE_F, [["aP", 3], ["aS", 4]]);
  const lines = layer(1, LINE_V, LINE_F, LINE_A);
  const labels = layer(2, LABEL_V, LABEL_F, [["aP", 3], ["aX", 3], ["aY", 3], ["aT", 4], ["aS", 3]]);
  const edges = layer(3, LINE_V, LINE_F, LINE_A);        // constellation threads
  const rag = layer(4, RAG_V, RAG_F, [["aS", 3], ["aM", 3], ["aK", 2], ["aH", 1]]);
  const dust = layer(5, DUST_V, DUST_F, [["aP", 3], ["aR", 2]]);
  const clearing = layer(6, CLEAR_V, CLEAR_F, [["aP", 3], ["aS", 4]]);
  clearing.material.blendSrc = THREE.ZeroFactor; clearing.fill([]);
  const live = layer(7, LINE_V, LINE_F, LINE_A);         // reticle ticks and hit links, rewritten when they show

  /* ---------------------------------------------------------------- architecture */
  const X = 2250, T = -1240, B = 1240;
  function rect(out, x0, y0, x1, y1, z, s) { out.push([x0, y0, z, x1, y0, z, ...s], [x1, y0, z, x1, y1, z, ...s], [x1, y1, z, x0, y1, z, ...s], [x0, y1, z, x0, y0, z, ...s]); }
  // What stands along the corridor on the way to each room: it says what the room is about before you arrive.
  const MOTIF = {
    frames(out, z) { for (let i = 0; i < 7; i++) for (const x of [-X, X]) { const a = z - 2200 + i * 250, s = [1.2, .5, 0, 0]; out.push([x, -260, a, x, 260, a, ...s], [x, -260, a + 190, x, 260, a + 190, ...s], [x, -260, a, x, -260, a + 190, ...s], [x, 260, a, x, 260, a + 190, ...s]); for (let k = 0; k < 4; k++) for (const y of [-330, 330]) out.push([x, y, a + k * 62, x, y, a + k * 62 + 26, 2.2, .45, 1, 0]); } },
    sheets(out, z) { for (const x of [-X, X]) { for (let i = 0; i < 9; i++) out.push([x, -560 + i * 140, z - 2250, x, -560 + i * 140, z - 620, 1, i ? .3 : .6, i ? 0 : 1, 0]); for (const k of [0, .22, .62, 1]) out.push([x, -560, z - 2250 + 1630 * k, x, 560, z - 2250 + 1630 * k, 1, .34, 0, 0]); } },
    wave(out, z, w) { const n = 72; for (let i = 0; i < n; i++) { const h = 22 + (w[(i * 2) % w.length] || 0) * 7, a = z - 2300 + i * 23; for (const x of [-X, X]) out.push([x, -h, a, x, h, a, 1.8, .55, i % 9 === 0 ? 1 : 0, 0]); } },
    posts(out, z) { for (let i = 0; i < 17; i++) for (const x of [-X, X]) out.push([x, T, z - 2320 + i * 100, x, B, z - 2320 + i * 100, 1.6, .42, i % 8 === 0 ? 1 : 0, 0]); },
    steps(out, z) { for (const x of [-X, X]) for (let i = 0; i < 7; i++) { const a = z - 2300 + i * 230, y = B - 150 * i; out.push([x, y, a, x, y - 150, a, 1.8, .6, 0, 0], [x, y - 150, a, x, y - 150, a + 230, 1.8, .6, i === 6 ? 1 : 0, 0]); } },
    ticks(out, z) { for (let i = 0; i < 48; i++) for (const x of [-X, X]) { const a = z - 2300 + i * 36, h = i % 8 === 0 ? 250 : i % 4 === 0 ? 150 : 80; out.push([x, B, a, x, B - h, a, 1.2, .5, i % 8 === 0 ? 1 : 0, 0], [x, T, a, x, T + h, a, 1.2, .35, 0, 0]); } },
    none() {}
  };
  let ROOMS = [];
  function build(rooms) {
    ROOMS = rooms; U.uLast.value = rooms.length - 1;
    const out = [], end = roomZ(rooms.length - 1) + 5200;
    // floor and ceiling rails, cut into short runs so fog is right along their whole length
    for (let z = -800; z < end; z += 400) {
      const major = Math.round(z / 400) % 2 === 0;
      for (const x of [-X, -1125, 0, 1125, X]) out.push([x, B, z, x, B, z + 400, 1, Math.abs(x) === X ? .3 : .17, 0, 0]);
      for (const x of [-X, X]) out.push([x, T, z, x, T, z + 400, 1, .2, 0, 0]);
      out.push([-X, B, z, X, B, z, 1, major ? .26 : .13, 0, 0]);
      if (major) out.push([-X, T, z, X, T, z, 1, .1, 0, 0], [-X, T, z, -X, B, z, 1, .1, 0, 0], [X, T, z, X, B, z, 1, .1, 0, 0]);
    }
    rooms.forEach((r, k) => {
      if (k) {
        // each portal is a frame with real thickness, corner stops and centre marks
        const z = roomZ(k) - 520, s = [1.6, .62, 0, 0], t = [1, .32, 0, 0], i = 70;
        rect(out, -X, T, X, B, z, s); rect(out, -X + i, T + i, X - i, B - i, z + 150, t);
        for (const sx of [-1, 1]) for (const y of [T, B]) out.push([sx * X, y, z, sx * (X - i), y + (y < 0 ? i : -i), z + 150, ...t]);
        for (const sx of [-1, 1]) for (const y of [T, B]) { const q = y < 0 ? 1 : -1; out.push([sx * X, y, z - 2, sx * (X - 260), y, z - 2, 3.4, .95, 1, 0], [sx * X, y, z - 2, sx * X, y + 260 * q, z - 2, 3.4, .95, 1, 0]); }
        for (const [x, y, dx, dy] of [[0, T, 0, 60], [0, B, 0, -60], [-X, 0, 60, 0], [X, 0, -60, 0]]) out.push([x, y, z, x + dx, y + dy, z, 1.6, .7, 0, 0]);
      }
      (MOTIF[r.motif] || MOTIF.frames)(out, roomZ(k), cfg.waveform || [0]);
    });
    lines.fill(out);

    const r = rng(42), grains = [];
    for (let i = 0; i < 560; i++) {
      let x = (r() * 2 - 1) * 2700; const y = (r() * 2 - 1) * 1500, z = r() * (end - 1200);
      if (Math.abs(x) < 860 && Math.abs(y) < 560) x += x < 0 ? -860 : 860;   // keep the reading axis clean
      grains.push([x, y, z, .9 + r() * r() * 3.4, .5 + r() * .5]);
    }
    dust.fill(grains);
    setPlates([]); drawLabels();
  }
  let cards = [];
  function setPlates(list) {
    if (list) cards = list;
    const out = [];
    for (let k = ROOMS.length - 1; k >= 0; k--) {
      const z = roomZ(k);
      if (k) out.push([0, 0, z - 500, 2 * X, B - T, 2, 0], [-1700, -180, z - 1650, 560, 1500, 3, 0], [1760, 60, z - 1250, 480, 1300, 3, 0]);
      cards.forEach((c) => { if (c.room === k) out.push([c.x, c.y, c.z, c.w, c.h, c.ink ? 1 : 0, c.rest]); });
    }
    plates.fill(out);
  }

  function setClearings(list) { clearing.fill(list.map((c) => [c.x, c.y, c.z || 0, c.w, c.h, c.fixed ? 1 : 0, c.rest || 0])); }

  /* ---------------------------------------------------------------- labels */
  const sheet = document.createElement("canvas"); sheet.width = 2048; sheet.height = 2048;
  const map = new THREE.CanvasTexture(sheet); map.colorSpace = THREE.NoColorSpace; map.flipY = false; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter;
  map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); U.uMap.value = map;
  let fonts = { sans: "sans-serif", mono: "monospace" };
  function drawLabels(f) {
    if (f) fonts = f;
    const c = sheet.getContext("2d"), out = [], W = 2048, rowH = 128, numH = 256, base = 1024;
    c.clearRect(0, 0, W, W); c.fillStyle = "#fff"; c.textBaseline = "middle";
    ROOMS.forEach((r, k) => {
      if (k > 15) return;
      const no = (k < 10 ? "0" : "") + k, lx = (k % 2) * 1024, ly = (k >> 1) * rowH, nx = (k % 4) * 512, ny = base + (k >> 2) * numH;
      c.font = "600 62px " + fonts.mono; c.fillText(no, lx + 8, ly + 66); const w0 = c.measureText(no).width;
      c.font = "600 62px " + fonts.sans; c.fillText(r.label, lx + 8 + w0 + 34, ly + 66, 1024 - w0 - 60);
      c.font = "700 300px " + fonts.sans; c.fillText(no, nx + 40, ny + 140, 440);
      if (!k) return;
      const z = roomZ(k) - 520;
      out.push([-X, T - 176, z, 1280, 0, 0, 0, 160, 0, lx / W, ly / W, (lx + 1024) / W, (ly + rowH) / W, 1, 0, 0]);
      // the room number again, painted on the floor just inside the portal
      out.push([-560, B, z + 90, 1120, 0, 0, 0, 0, -900, nx / W, ny / W, (nx + 512) / W, (ny + numH) / W, .17, 0, 1]);
    });
    labels.fill(out); map.needsUpdate = true;
  }

  /* ---------------------------------------------------------------- 531 passages */
  const R = { pts: [], z: 0, on: false, hits: [], mix: 0, mixTo: 0, hit: 0, hitTo: 0 };
  function constellation(room, facts, drafts) {
    const r = rng(531), z = roomZ(room), pts = [], th = [];
    const hubs = Array.from({ length: 13 }, (_, i) => { const a = i / 13 * 6.283 + r() * .4, q = .55 + r() * .5; return [560 + Math.cos(a) * 1180 * q, Math.sin(a) * 700 * q, z + 260 + r() * 900]; });
    const draft = [[-700, -640], [-420, 690]];
    for (let i = 0; i < facts + drafts; i++) {
      const fact = i < facts, h = fact ? hubs[Math.floor(r() * hubs.length)] : [...draft[i % 2], z + 420], sp = fact ? 190 + r() * 150 : 150;
      const s = [h[0] + gauss(r) * sp * 1.25, h[1] + gauss(r) * sp * .8, h[2] + gauss(r) * sp * .9];
      const m = fact ? s : [hubs[i % 13][0] + gauss(r) * 220, hubs[i % 13][1] + gauss(r) * 150, hubs[i % 13][2] + gauss(r) * 160];
      pts.push({ s, m, k: fact ? 0 : 1, q: r() });
    }
    for (let i = 0; i < facts; i++) {                     // thread each passage to its nearest neighbour
      let best = -1, bd = 1e12;
      for (let j = 0; j < facts; j++) { if (j === i) continue; const a = pts[i].s, b = pts[j].s, d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; if (d < bd && (j > i || d > 900)) { bd = d; best = j; } }
      if (best >= 0) th.push([...pts[i].s, ...pts[best].s, 1, .26, .55, 0]);
    }
    edges.fill(th); R.pts = pts; R.z = z; fillRag();
  }
  function fillRag() { rag.fill(R.pts.map((p, i) => [...p.s, ...p.m, p.k, p.q, R.hits.some((h) => h.i === i) ? 1 : 0])); }
  // Pick points that rest in open space, so a hit can be seen beside the bench instead of behind it.
  function findPoint(kind, seed, inside) {
    const ok = []; R.pts.forEach((p, i) => { if (p.k !== kind) return; const q = kind ? p.m : p.s, s = F / (q[2] - R.z + F); if (inside(q[0] * s, q[1] * s)) ok.push(i); });
    return ok.length ? ok[(seed * 7) % ok.length] : -1;
  }
  function setHits(list) { R.hits = list; fillRag(); R.hit = 0; R.hitTo = list.length ? 1 : 0; }

  /* ---------------------------------------------------------------- drawing */
  let scale = 1, slow = 0, w = 1, h = 1;
  function resize(W, H) {
    w = W; h = H;
    const dpr = Math.min(2, window.devicePixelRatio || 1), cap = Math.sqrt(5.2e6 / Math.max(1, W * H * dpr * dpr));
    const q = dpr * Math.min(1, cap) * scale;
    renderer.setDrawingBufferSize(W, H, q); U.uPx.value = 1 / q; const part = W < 900 ? 2 : 3; glow.setSize(Math.ceil(W / part), Math.ceil(H / part));
  }
  // If a GPU can't hold the frame while the camera moves, trade canvas resolution. The cards are never touched.
  function pace(ms) {
    if (ms > 100) return;
    slow = Math.max(0, slow + (ms > 22 ? 1 : -.34));
    if (slow > 16 && scale > .5) { scale = scale > .8 ? .75 : .5; slow = 0; resize(w, h); }
  }
  function draw(st, dt) {
    U.uRes.value.set(w, h); U.uC.value.set(st.cx, st.cy); U.uWorld.value.set(st.wx, st.wy); U.uU.value = st.u; U.uF.value = st.f; U.uDark.value = st.dark; U.uNight.value = st.night || 0;
    U.uCam.value.set(st.x, st.y, st.z); U.uStreak.value = st.streak;
    const near = Math.abs(st.z - (R.z - F)) < S * 1.5; rag.visible = edges.visible = near && R.pts.length > 0;
    labels.visible = !st.narrow && labels.geometry.instanceCount > 0;
    let busy = false; const k = 1 - Math.exp(-dt * 5);
    for (const [a, b] of [["mix", "mixTo"], ["hit", "hitTo"]]) { if (Math.abs(R[a] - R[b]) > .004) { R[a] += (R[b] - R[a]) * k; busy = true; } else R[a] = R[b]; }
    U.uMix.value = R.mix; U.uHit.value = R.hit;
    const out = [];
    if (near && R.hit > .01 && st.lock > .4) {
      const a = R.hit * (st.lock - .4) / .6;
      R.hits.forEach((q) => { const p = R.pts[q.i]; if (!p) return; const c = p.k ? p.s.map((v, i) => v + (p.m[i] - v) * R.mix) : p.s; out.push([...c, q.x, q.y, 0, 1.2, .8 * a, 1, 2]); out.push([q.x - 3, q.y, 0, q.x + 3, q.y, 0, 6, a, 1, 1]); });
    }
    if (st.ret > .01) reticle(out, st);
    if (out.length || live.visible) live.fill(out);
    render();
    return busy;
  }
  // Rangefinder ticks: they part while the camera is off the focal plane and close as it locks on.
  function reticle(out, st) {
    const a = st.ret, g = st.split * 46 * st.u, bw = 598 * st.u, bh = 392 * st.u, l = 22 * st.u, x = st.cx, y = st.cy;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) { const px = x + sx * (bw + g), py = y + sy * (bh + g); out.push([px, py, 0, px - sx * l, py, 0, 1.5, a * .8, 1, 1], [px, py, 0, px, py - sy * l, 0, 1.5, a * .8, 1, 1]); }
      for (let i = 0; i < 9; i++) { const py = y + (i - 4) * 16 * st.u; out.push([x + sx * (bw + 10), py, 0, x + sx * (bw + 10 - (i === 4 ? 16 : i % 2 ? 5 : 9)), py, 0, 1, a * .55, 0, 1]); }
      const m = y + st.split * 68 * st.u * sx; out.push([x + sx * (bw - 8), m, 0, x + sx * (bw - 34), m, 0, 2, a, 1, 1]);
    }
  }
  let lost = false;
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; });
  canvas.addEventListener("webglcontextrestored", () => { lost = false; map.needsUpdate = true; if (cfg.kick) cfg.kick(); });
  // Links every program without holding up the page, then draws each layer once into one pixel. Some drivers only
  // finish a program on its first draw, and that must not happen while someone is scrolling.
  async function compile() {
    const all = scene.children, was = all.map((m) => m.visible), show = () => { all.forEach((m) => { m.visible = true; if (!m.geometry.getAttribute("aP") && !m.geometry.getAttribute("aA") && !m.geometry.getAttribute("aS") && !m.geometry.getAttribute("aK") && m !== haze) m.visible = false; }); };
    show(); await Promise.all([renderer.compileAsync(sky, eye), renderer.compileAsync(scene, eye)]); show(); renderer.setScissorTest(true); renderer.setScissor(0, 0, 1, 1); render(); renderer.setScissorTest(false); renderer.clear(); all.forEach((m, i) => { m.visible = was[i]; });
  }
  return {
    gl, build, resize, pace, setPlates, setClearings, drawLabels, constellation, findPoint, setHits, compile,
    setMix(v) { R.mixTo = v; }, draw(st, dt) { return lost ? false : draw(st, dt); }, clear() { renderer.clear(); },
    get scale() { return scale; }, get info() { return renderer.info.render; }
  };
}

window.SNField = {
  create(canvas, cfg) {
    const probe = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: false });
    if (!probe) return null;
    const ext = probe.getExtension("WEBGL_lose_context"); if (ext) ext.loseContext();
    return create(canvas, cfg);
  }
};
window.dispatchEvent(new Event("snfield"));
