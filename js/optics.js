/* The lens. One Blender Cycles plate and its depth map, re-photographed every frame:
     pass A  depth parallax + signed circle of confusion (thin lens, inverse-distance depth)
     pass B  golden-angle bokeh gather with cat's-eye squeeze towards the frame edge
     pass C  grade from pale mist to obsidian, scrims behind copy, focus peaking, grain
   plus a field of out-of-focus motes that share the DOM camera's z, so a dolly move reads as depth.
   app.js owns the state and calls draw(); nothing renders while the camera is at rest.
   Without WebGL (or from file://) the CSS plate behind this canvas stays in place. */
import * as THREE from "three";

const PLATE_ASPECT = 16 / 9;
const NEAR_M = 0.85, FAR_M = 12;            // nominal distances at the ends of the depth map
const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// Shared: map a screen point to the plate and slide it by depth (fixed-point solve, 6 taps).
const LENS = `
  uniform sampler2D uDepth;
  uniform vec2 uCenter; uniform vec2 uSpan; uniform vec2 uPan; uniform float uDolly; uniform float uFocus;
  float depthAt(vec2 p){ return texture2D(uDepth, clamp(p, 0.002, 0.998)).r; }
  vec2 locate(vec2 s){
    vec2 base = uCenter + (s - 0.5) * uSpan, p = base;
    for (int i = 0; i < 6; i++) {
      float k = depthAt(p) - uFocus;
      p = base - uPan * k - (base - uCenter) * uDolly * k;
    }
    return p;
  }`;

const PASS_A = `precision highp float; varying vec2 vUv; ${LENS}
  uniform sampler2D uPlate; uniform float uAperture;
  void main(){
    vec2 p = locate(vUv);
    vec3 c = texture2D(uPlate, clamp(p, 0.002, 0.998)).rgb;
    float coc = clamp((depthAt(p) - uFocus) * uAperture, -1.0, 1.0);
    gl_FragColor = vec4(c * c, coc);
  }`;

const PASS_B = `precision highp float; varying vec2 vUv;
  uniform sampler2D uSharp; uniform vec2 uTexel; uniform float uRadius; uniform int uTaps;
  void main(){
    vec4 c0 = texture2D(uSharp, vUv);
    float size0 = abs(c0.a) * uRadius;
    vec3 sum = c0.rgb; float tot = 1.0;
    vec2 q = vUv - 0.5; float edge = dot(q, q) * 0.8; vec2 dir = normalize(q + 1e-5);
    // Probe two rings for the widest circle that can reach this pixel, then spend every tap inside it.
    // A fixed radius would leave a handful of taps in a small circle, which reads as ghosted edges.
    float reach = size0;
    for (int i = 0; i < 12; i++) {
      float pr = (i < 6 ? 0.42 : 0.86) * uRadius, pa = float(i) * 1.0471976 + (i < 6 ? 0.0 : 0.5236);
      float k = texture2D(uSharp, vUv + vec2(cos(pa), sin(pa)) * pr * uTexel).a, sz = abs(k) * uRadius;
      if (k < c0.a) sz = min(sz, size0 * 2.0);
      if (sz > pr * 0.8) reach = max(reach, sz);
    }
    if (reach < 0.75) { gl_FragColor = c0; return; }
    float n = float(uTaps), turn = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    for (int i = 1; i < 72; i++) {
      if (i >= uTaps) break;
      float r = sqrt((float(i) - 0.5) / n) * reach, a = float(i) * 2.39996323 + turn;
      vec2 o = vec2(cos(a), sin(a)) * r;
      o -= dir * dot(o, dir) * edge;                       // cat's eye
      vec4 s = texture2D(uSharp, vUv + o * uTexel);
      float size = abs(s.a) * uRadius;
      if (s.a < c0.a) size = min(size, size0 * 2.0);       // background never bleeds over a sharp subject
      float m = smoothstep(r - 1.0, r + 1.0, size);
      float w = 1.0 + 5.0 * smoothstep(0.55, 1.0, max(s.r, max(s.g, s.b)));
      sum += mix(sum / tot, s.rgb, m) * w; tot += w;
    }
    gl_FragColor = vec4(sum / tot, c0.a);
  }`;

const PASS_C = `precision highp float; varying vec2 vUv; ${LENS}
  uniform sampler2D uSharp, uSoft; uniform vec2 uTexel;
  uniform float uTone, uVel, uPeak, uExpo, uFog, uFoot, uSeed; uniform vec4 uScrim;
  uniform vec3 uMist, uObs, uPeakCol;
  float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
  float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  void main(){
    vec2 q = vUv - 0.5; float r2 = dot(q, q);
    vec2 ca = q * r2 * (0.004 + 0.05 * uVel);              // lateral chromatic aberration, grows with speed
    vec3 c = vec3(texture2D(uSoft, vUv + ca).r, texture2D(uSoft, vUv).g, texture2D(uSoft, vUv - ca).b);
    // average out the per-pixel rotation of the bokeh taps, only where the picture is already soft
    float soft = smoothstep(0.12, 0.4, abs(texture2D(uSoft, vUv).a));
    if (soft > 0.0) {
      vec2 k = uTexel * 1.5; vec3 m = texture2D(uSoft, vUv + vec2(k.x, k.y * 0.5)).rgb + texture2D(uSoft, vUv + vec2(-k.x * 0.5, k.y)).rgb + texture2D(uSoft, vUv + vec2(-k.x, -k.y * 0.5)).rgb + texture2D(uSoft, vUv + vec2(k.x * 0.5, -k.y)).rgb;
      c = mix(c, m * 0.2 + c * 0.2, soft);
    }
    c = sqrt(max(c, 0.0));
    vec2 p = locate(vUv); float d = depthAt(p), far = 1.0 - smoothstep(0.04, 0.72, d);
    float l = luma(c);
    // high key: the far field dissolves into mist and only the near metal keeps its contrast
    vec3 hi = mix(vec3(l), c, 0.86) * 1.08;
    hi = mix(hi, uMist, 0.10 + uFog * far);
    hi = mix(hi, max(hi, uMist), 0.35 * far);
    // low key: contrast up, blacks cool, highlights kept
    vec3 lo = pow(c, vec3(1.32)) * uExpo;
    lo = mix(lo, uObs, uFog * 0.62 * far) + uObs * 0.55;
    vec3 ground = mix(uMist, uObs, uTone);
    vec3 col = mix(hi, lo, uTone);
    // leave the plate through a soft edge instead of a hard border
    vec2 e = smoothstep(vec2(-0.01), vec2(0.13), p) * smoothstep(vec2(-0.01), vec2(0.13), 1.0 - p);
    col = mix(ground, col, e.x * e.y);
    // scrims: flat ground behind copy (left, right, top, bottom)
    float s = 0.0;
    s = max(s, uScrim.x * (1.0 - smoothstep(0.34, 0.62, vUv.x)));
    s = max(s, uScrim.y * smoothstep(0.38, 0.66, vUv.x));
    s = max(s, uScrim.z * smoothstep(0.42, 0.70, vUv.y));
    s = max(s, uScrim.w * (1.0 - smoothstep(uFoot * 0.35 - 0.056, uFoot, vUv.y)));
    s = max(s, 0.62 * smoothstep(0.86, 1.0, vUv.y));                // the header always sits on something quiet
    col = mix(col, ground, s);
    // vignette tightens as the camera moves
    col = mix(col, ground, smoothstep(0.16, 0.62, r2 * (1.0 + 0.8 * uVel)) * (0.55 + 0.25 * uVel));
    // focus peaking: tint high-contrast edges that sit on the focal plane
    if (uPeak > 0.001) {
      vec2 t = uTexel * 1.25;
      float gx = luma(texture2D(uSharp, vUv + vec2(t.x, 0.0)).rgb) - luma(texture2D(uSharp, vUv - vec2(t.x, 0.0)).rgb);
      float gy = luma(texture2D(uSharp, vUv + vec2(0.0, t.y)).rgb) - luma(texture2D(uSharp, vUv - vec2(0.0, t.y)).rgb);
      float infocus = 1.0 - smoothstep(0.05, 0.20, abs(texture2D(uSharp, vUv).a));
      float k = smoothstep(0.045, 0.16, sqrt(gx * gx + gy * gy)) * infocus * (1.0 - s) * uPeak;
      col = mix(col, uPeakCol, clamp(k, 0.0, 1.0));
    }
    col += (hash(gl_FragCoord.xy + uSeed) - 0.5) * 0.022;
    gl_FragColor = vec4(col, 1.0);
  }`;

const MOTE_V = `precision highp float; attribute vec2 aRand;
  uniform vec2 uRes; uniform float uCam, uScale, uVel, uFoot; uniform vec4 uScrim; varying float vA; varying float vHue; varying float vRim;
  void main(){
    float d = position.z - uCam;                            // same units as the DOM camera
    float s = 900.0 / max(d, 1.0);
    vec2 px = position.xy * s * uScale;
    float coc = abs(1.0 - 900.0 / max(d, 60.0));            // sharp only at the focal distance
    float size = (3.0 + 46.0 * min(coc, 1.6)) * uScale * (1.0 + uVel);
    vA = smoothstep(120.0, 420.0, d) * (1.0 - smoothstep(2200.0, 4200.0, d)) / (1.0 + coc * 5.0);
    vHue = aRand.x; vRim = min(coc, 1.0);
    gl_Position = vec4(px / uRes * 2.0, 0.0, 1.0);
    vec2 v = px / uRes + 0.5; float s2 = max(uScrim.x * (1.0 - smoothstep(0.50, 0.74, v.x)), uScrim.y * smoothstep(0.26, 0.50, v.x));
    vA *= 1.0 - min(1.0, 1.06 * max(s2, max(uScrim.z * smoothstep(0.3, 0.6, v.y), 1.0 - smoothstep(uFoot * 0.6, uFoot + 0.06, v.y))));
    gl_PointSize = d < 60.0 ? 0.0 : size;
  }`;
const MOTE_F = `precision highp float; uniform float uTone; varying float vA; varying float vHue; varying float vRim;
  void main(){
    float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard;
    float disc = (1.0 - smoothstep(0.86, 1.0, r)) * (0.72 + 0.28 * vRim * smoothstep(0.55, 0.95, r));
    vec3 warm = mix(vec3(1.0, 0.965, 0.90), vec3(1.0, 0.78, 0.46), uTone), cool = mix(vec3(0.93, 0.955, 1.0), vec3(0.55, 0.68, 1.0), uTone);
    gl_FragColor = vec4(mix(warm, cool, step(0.62, vHue)), disc * vA * mix(0.95, 0.7, uTone));
  }`;

function rng(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const load = (url) => new Promise((ok, no) => new THREE.TextureLoader().load(url, ok, undefined, no));

export async function createOptics(canvas, opts) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;   // shaders write display values themselves
  renderer.autoClear = false;
  const [plate, depth] = await Promise.all([load(opts.plate), load(opts.depth)]);
  for (const t of [plate, depth]) { t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }

  // A CPU copy of the depth map lets a click ask "how far away is that?"
  const dc = document.createElement("canvas"), DW = dc.width = 200, DH = dc.height = 113;
  const dctx = dc.getContext("2d", { willReadFrequently: true });
  dctx.drawImage(depth.image, 0, 0, DW, DH);
  const dpx = dctx.getImageData(0, 0, DW, DH).data;

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.PlaneGeometry(2, 2);
  const lens = { uDepth: { value: depth }, uCenter: { value: new THREE.Vector2(.5, .5) }, uSpan: { value: new THREE.Vector2(1, 1) }, uPan: { value: new THREE.Vector2() }, uDolly: { value: 0 }, uFocus: { value: .85 } };
  const texel = { value: new THREE.Vector2() };
  const rt = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const rtA = rt(), rtB = rt();
  const mk = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const matA = mk(PASS_A, { ...lens, uPlate: { value: plate }, uAperture: { value: 1 } });
  const matB = mk(PASS_B, { uSharp: { value: rtA.texture }, uTexel: texel, uRadius: { value: 20 }, uTaps: { value: 56 } });
  const col = (hex) => { const c = new THREE.Color(); c.setStyle(hex, THREE.LinearSRGBColorSpace); return { value: new THREE.Vector3(c.r, c.g, c.b) }; };
  const matC = mk(PASS_C, { ...lens, uSharp: { value: rtA.texture }, uSoft: { value: rtB.texture }, uTexel: texel, uTone: { value: 0 }, uVel: { value: 0 }, uPeak: { value: 0 }, uExpo: { value: 1 }, uFog: { value: .6 }, uFoot: { value: .16 }, uSeed: { value: 0 }, uScrim: { value: new THREE.Vector4() }, uMist: col(opts.mist), uObs: col(opts.obsidian), uPeakCol: col(opts.peak) });
  const scenes = [matA, matB, matC].map((m) => { const s = new THREE.Scene(), q = new THREE.Mesh(quad, m); q.frustumCulled = false; s.add(q); return s; });

  // motes, spread along the whole track
  const COUNT = 34 * opts.rooms, r = rng(85), pos = new Float32Array(COUNT * 3), rnd = new Float32Array(COUNT * 2);
  for (let i = 0; i < COUNT; i++) {
    let x = (r() * 2 - 1) * 1900; const y = (r() * 2 - 1) * 1050;
    if (Math.abs(x) < 420) x += x < 0 ? -420 : 420;
    pos.set([x, y, r() * (opts.rooms * opts.spacing + 2600)], i * 3); rnd.set([r(), r()], i * 2);
  }
  const mg = new THREE.BufferGeometry();
  mg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); mg.setAttribute("aRand", new THREE.BufferAttribute(rnd, 2));
  const matM = new THREE.ShaderMaterial({ vertexShader: MOTE_V, fragmentShader: MOTE_F, transparent: true, depthTest: false, depthWrite: false, uniforms: { uRes: { value: new THREE.Vector2(1, 1) }, uCam: { value: 0 }, uScale: { value: 1 }, uVel: { value: 0 }, uTone: matC.uniforms.uTone, uScrim: matC.uniforms.uScrim, uFoot: matC.uniforms.uFoot } });
  const motes = new THREE.Points(mg, matM); motes.frustumCulled = false;
  const moteScene = new THREE.Scene(); moteScene.add(motes);

  let W = 1, H = 1, quality = 1, last = 0, slow = 0, n = 0, broken = false;
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); broken = true; opts.onLost && opts.onLost(); });
  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(quality < 1 ? 1 : dpr);
    renderer.setSize(W, H, false);
    const w = Math.round(Math.min(W * dpr, 1440) * quality), h = Math.round(w * H / W);
    rtA.setSize(w, h); rtB.setSize(w, h);
    texel.value.set(1 / w, 1 / h);
    matB.uniforms.uRadius.value = h * 0.036;
    matB.uniforms.uTaps.value = quality < .6 ? 24 : quality < 1 ? 36 : 56;
    matM.uniforms.uRes.value.set(W, H);
  }
  resize();
  window.addEventListener("resize", resize);

  // Screen anchor + plate anchor + zoom → which slice of the plate the sensor sees.
  function frameShot(s) {
    const z = s.zoom * (s.breath || 1), sx = (W / H) / PLATE_ASPECT / z, sy = 1 / z;
    lens.uSpan.value.set(sx, sy);
    lens.uCenter.value.set(s.px - (s.sx - .5) * sx, (1 - s.py) - (.5 - s.sy) * sy);
  }
  function draw(s) {
    if (broken) return;
    const now = performance.now(), dt = now - last; last = now;
    // step the resolution down if the GPU can't keep up while moving
    if (dt < 1000) { n++; if (dt > 30) slow++; if (n >= 24) { if (slow > 15 && quality > .5) { quality = quality > .9 ? .7 : .5; resize(); } n = slow = 0; } }
    frameShot(s);
    lens.uFocus.value = s.focus; lens.uPan.value.set(s.panX || 0, s.panY || 0); lens.uDolly.value = s.dolly || 0;
    matA.uniforms.uAperture.value = s.aperture;
    const u = matC.uniforms;
    u.uTone.value = s.tone; u.uVel.value = s.vel; u.uPeak.value = s.peak; u.uExpo.value = s.expo; u.uFog.value = s.fog; u.uFoot.value = s.foot;
    u.uScrim.value.fromArray(s.scrim); u.uSeed.value = s.still ? 1 : (now % 997);
    matM.uniforms.uCam.value = s.camZ; matM.uniforms.uScale.value = H / 900 * renderer.getPixelRatio(); matM.uniforms.uVel.value = s.vel;
    matM.uniforms.uRes.value.set(W * renderer.getPixelRatio(), H * renderer.getPixelRatio());
    renderer.setRenderTarget(rtA); renderer.render(scenes[0], camera);
    renderer.setRenderTarget(rtB); renderer.render(scenes[1], camera);
    renderer.setRenderTarget(null); renderer.render(scenes[2], camera);
    if (!s.noMotes) renderer.render(moteScene, camera);
  }
  function depthUnder(x, y) {            // screen px → plate depth 0..1
    const c = lens.uCenter.value, sp = lens.uSpan.value, u = c.x + (x / W - .5) * sp.x, v = 1 - (c.y + (.5 - y / H) * sp.y);
    if (u < 0 || u > 1 || v < 0 || v > 1) return null;
    return dpx[(Math.min(DH - 1, Math.floor(v * DH)) * DW + Math.min(DW - 1, Math.floor(u * DW))) * 4] / 255;
  }
  const info = () => ({ quality, width: rtA.width, height: rtA.height, programs: renderer.info.programs.length });
  return { draw, resize, depthUnder, info };
}
export const metres = (d) => 1 / ((1 - d) / FAR_M + d / NEAR_M);
