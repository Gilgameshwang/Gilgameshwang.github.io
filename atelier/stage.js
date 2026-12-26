/*
 * The stage: one WebGL2 canvas, one EffectComposer chain, seven raymarched monuments and one relit photograph.
 *
 *   world → paint → [ composer: sheet → bokeh → bloom → varnish → output ]
 *
 * It knows nothing about projects. main.js hands it a state (monument name, pigments, optics) and the
 * widgets push live numbers into `stage.live`. Resolution adapts to whatever the visitor's GPU can hold.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { VERT, NOISE, PAINT, TRAIL, SHEET, VARNISH, worldShader } from './shaders.js';

const V2 = (x = 0, y = 0) => new THREE.Vector2(x, y), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), V4 = (x = 0, y = 0, z = 0, w = 0) => new THREE.Vector4(x, y, z, w);

// Camera and light for each monument. Forward is kept level and framing is done with lens shift,
// the way an architectural view camera does it, so verticals stay vertical.
// at: where the camera target lands on screen (0..1, y up). focal: centre of the first painted patch. seed: its torn edge. m: overrides for tall screens.
const VIEWS = {
  plaza:     { ro: [-1.7, 1.75, 10.4], ta: [1.35, 1.75, -10], fov: 50, at: [.655, .30], dolly: [.5, .1, -2.2], sun: [-.62, .50, .42], course: .52, focal: [.80, .52], cover: .40, far: 70,
               m: { fov: 60, at: [.40, .60], focal: [.72, .80] } },
  portals:   { seed: [.31, .12], exp: 1.1, ro: [-2.1, 1.9, 10.6], ta: [.25, 1.9, -1], fov: 41, at: [.755, .38], dolly: [1.1, .15, -.8], sun: [-.40, .27, .80], course: .62, focal: [.78, .60], cover: .50, far: 40,
               m: { fov: 47, at: [.5, .69], focal: [.5, .80] } },
  loop:      { seed: [.55, .43], ro: [-1.9, 5.6, 15.4], ta: [.1, 5.6, 0], fov: 36, at: [.735, .86], dolly: [1.4, .3, -1.2], sun: [-.52, .60, .60], course: .46, focal: [.80, .44], cover: .42, far: 40,
               m: { fov: 44, at: [.5, .95], focal: [.62, .77] } },
  columns:   { seed: [.17, .71], ro: [-3.2, 1.75, 9.2], ta: [.1, 1.75, 0], fov: 37, at: [.735, .40], dolly: [1.6, .1, -.6], sun: [-.60, .50, .62], course: .56, focal: [.64, .60], cover: .40, far: 40,
               m: { fov: 47, at: [.5, .70], focal: [.35, .80] } },
  gate:      { seed: [0, 0], exp: .5, ro: [-1.7, 2.3, 10.6], ta: [0, 2.3, 0], fov: 38, at: [.735, .47], dolly: [1.2, .1, -1.2], sun: [-.55, .62, .56], course: .64, focal: [.735, .50], cover: .42, far: 40,
               m: { fov: 48, at: [.5, .73], focal: [.5, .76] } },
  library:   { seed: [.78, .36], ro: [-.25, 1.95, 6.6], ta: [0, 1.95, -4], fov: 48, at: [.735, .40], dolly: [.35, .1, -2.0], sun: [-.42, .55, .72], course: .5, focal: [.735, .46], cover: .42, far: 40,
               m: { fov: 56, at: [.5, .70], focal: [.5, .77] } },
  tempietto: { seed: [.42, .83], ro: [-3.1, 3.2, 13.2], ta: [0, 3.2, 0], fov: 37, at: [.735, .48], dolly: [1.8, .3, -1.6], sun: [-.62, .56, .55], course: .5, focal: [.74, .56], cover: .42, far: 40,
               m: { fov: 45, at: [.5, .73], focal: [.52, .82] } },
  plate:     { seed: [.63, .05], ro: [0, 0, 0], ta: [0, 0, -1], fov: 45, flat: 1, zoom: 1.0, at: [.735, .50], dolly: [6, 1.5, 0], sun: [-.5, .6, .6], course: 1, focal: [.74, .50], cover: .66, far: 20,
               m: { zoom: 1.35, at: [.86, .73], focal: [.5, .78] } }
};

const LEVELS = [ // sheet pixel ratio, world scale, run the world every n frames
  { pr: 2.0, w: .8, n: 1 }, { pr: 1.5, w: .7, n: 1 }, { pr: 1.25, w: .6, n: 1 }, { pr: 1, w: .6, n: 2 }, { pr: 1, w: .46, n: 2 }, { pr: .8, w: .36, n: 3 }
];

// BokehPass renders a scene for depth. Our depth already sits in the G-buffer, so feed it that instead.
class SheetBokehPass extends BokehPass {
  constructor(depth) {
    super(new THREE.Scene(), new THREE.PerspectiveCamera(), { focus: .3, aperture: 0, maxblur: .008 });
    this.materialBokeh.defines.DEPTH_PACKING = 0; this.materialBokeh.defines.PERSPECTIVE_CAMERA = 0;
    this.uniforms.nearClip.value = 0; this.uniforms.farClip.value = 1; this.uniforms.tDepth.value = depth;
  }
  render(renderer, writeBuffer, readBuffer) {
    this.uniforms.tColor.value = readBuffer.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this._fsQuad.render(renderer);
  }
  setSize(w, h) { this.uniforms.aspect.value = w / h; }
}

const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const ease = (t) => 1 - Math.pow(1 - t, 2.4);
const srgb = (hex) => new THREE.Color(hex); // hex → linear working space

export class Stage {
  constructor(canvas, opts = {}) {
    this.canvas = canvas; this.reduced = !!opts.reduced; this.onfps = opts.onfps || (() => {});
    const q = opts.quality; this.locked = q != null; this.level = q != null ? q : (matchMedia('(pointer: coarse)').matches ? 3 : 2);
    this.best = 0; this.live = { A: [1, 1, 1, 0], B: [0, 0, 0, 0], snap: false }; this.a = [1, 1, 1, 0]; this.b = [0, 0, 0, 0];
    this.pointer = { x: .75, y: .5, px: .75, py: .5, vx: 0, vy: 0, on: 0, sx: 0, sy: 0 };
    this.waves = [V4(), V4(), V4()]; this.mix = 1; this.reveal = 0; this.progress = 0; this.prog = 0; this.time = 0; this.frame = 0; this.running = false; this.dirty = true;
    this.clear = V4(0, 0, 0, 0); this.clearT = V4(0, 0, 0, 0); this.samples = []; this.ready = {}; this.disperse = 0;
  }

  async init(first) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance' });
    r.autoClear = false; r.toneMapping = THREE.NoToneMapping; r.debug.checkShaderErrors = true;
    const half = { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter };
    this.gbuf = new THREE.WebGLRenderTarget(8, 8, { ...half, count: 3 });
    this.paintRT = new THREE.WebGLRenderTarget(8, 8, half);
    this.trailRT = [0, 1].map(() => new THREE.WebGLRenderTarget(256, 160, half));
    this.prevRT = [0, 1].map(() => new THREE.WebGLRenderTarget(8, 8, { ...half }));
    this.noiseRT = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });

    const load = (src) => new Promise((ok) => new THREE.TextureLoader().load(src, (t) => { t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; ok(t); }, undefined, () => ok(null)));
    const blank = new THREE.DataTexture(new Uint8Array([210, 214, 212, 255]), 1, 1); blank.needsUpdate = true;
    const u = this.u = {
      uRo: { value: V3() }, uCam: { value: new THREE.Matrix3() }, uFov: { value: 1 }, uAspect: { value: 1 }, uShift: { value: V2() }, uTime: { value: 0 }, uSun: { value: V3(0, 1, 0) }, uFar: { value: 40 }, uExp: { value: 1 },
      uPal: { value: Array.from({ length: 10 }, () => new THREE.Color()) }, uA: { value: V4() }, uB: { value: V4() }, uCols: { value: Array.from({ length: 12 }, () => V4()) },
      uVideo: { value: blank }, uPlate: { value: blank }, uPlateZ: { value: blank },
      tG0: { value: this.gbuf.textures[0] }, tG1: { value: this.gbuf.textures[1] }, tG2: { value: this.gbuf.textures[2] }, tPaint: { value: this.paintRT.texture }, tTrail: { value: this.trailRT[0].texture }, tNoise: { value: this.noiseRT.texture }, tPrev: { value: this.prevRT[0].texture },
      uGRes: { value: V2() }, uDpr: { value: 1 }, uBoil: { value: 0 }, uFlat: { value: 0 }, uPaper: { value: new THREE.Color() }, uInkC: { value: new THREE.Color() }, uChalk: { value: new THREE.Color(1, 1, 1) }, uNight: { value: 0 }, uReveal: { value: 0 }, uCover: { value: .3 }, uCourse: { value: .5 }, uSpacing: { value: 5.4 }, uWet: { value: 1 },
      uClear: { value: V4() }, uFeather: { value: 200 }, uHead: { value: 60 }, uFocal: { value: V2(.7, .5) }, uVP: { value: V2(.5, .5) }, uSeed: { value: V2() }, uWave: { value: this.waves }, uMix: { value: 1 }, uMixO: { value: V3(.2, .5, 0) },
      uSeg: { value: V4() }, uInk: { value: 0 }, uDecay: { value: .985 }, uRad: { value: .07 }
    };
    this.uPR = { value: V2() }; this.uSR = { value: V2() }; this.uPS = { value: 1 };
    const raw = (frag, extra) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: frag, uniforms: { ...u, ...extra }, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    this.raw = raw; this.quad = new FullScreenQuad(); this.worlds = {};
    this.paintM = raw(PAINT, { uRes: this.uPR, uScale: this.uPS }); this.trailM = raw(TRAIL); this.sheetM = raw(SHEET, { uRes: this.uSR });

    this.composer = new EffectComposer(r, new THREE.WebGLRenderTarget(8, 8, half));
    this.sheetPass = new ShaderPass(this.sheetM); this.sheetPass.uniforms = this.sheetM.uniforms;
    this.bokeh = new SheetBokehPass(this.gbuf.textures[2]);
    this.bloom = new UnrealBloomPass(V2(256, 256), .16, .55, 1.02);
    this.varnish = new ShaderPass(VARNISH); this.vu = this.varnish.uniforms;
    [this.sheetPass, this.bokeh, this.bloom, this.varnish, new OutputPass()].forEach((p) => this.composer.addPass(p));

    this.draw(raw(NOISE), this.noiseRT);
    this.resize();
    this.state = first; this.apply(first, true);
    this.images = Promise.all([load('arsenal/plates/cycles-85mm-color.jpg'), load('arsenal/plates/cycles-85mm-depth.jpg'), load('media/motion-reel-poster.jpg')]).then(([c, z, p]) => { if (c) u.uPlate.value = c; if (z) u.uPlateZ.value = z; if (p && u.uVideo.value === blank) u.uVideo.value = p; this.dirty = true; if (!this.running) this.still(); });
    await this.compile(first.scene);
    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.stop(); this.lost = true; document.documentElement.classList.add('no-gl'); });
    return this;
  }

  draw(mat, target) { this.quad.material = mat; this.renderer.setRenderTarget(target); this.quad.render(this.renderer); }

  // Compile a monument without blocking the main thread where the driver supports it.
  compile(name) {
    if (this.ready[name]) return this.ready[name];
    const m = this.worlds[name] = this.raw(worldShader(name)), s = new THREE.Scene(); const g = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); g.frustumCulled = false; s.add(g);
    return this.ready[name] = this.renderer.compileAsync(s, new THREE.OrthographicCamera(), s).then(() => { m.ok = true; g.geometry.dispose(); }, () => { m.ok = true; });
  }
  async warm(names) { for (const n of names) { await this.compile(n); await new Promise((r) => setTimeout(r, 60)); } }

  resize() {
    const w = this.w = innerWidth, h = this.h = innerHeight, L = LEVELS[this.level], pr = this.pr = Math.min(devicePixelRatio || 1, L.pr) * (L.pr < 1 ? 1 : 1), r = this.renderer;
    r.setPixelRatio(pr); r.setSize(w, h, false); this.composer.setPixelRatio(pr); this.composer.setSize(w, h);
    const sw = Math.round(w * pr), sh = Math.round(h * pr), ws = L.w * (w < 700 ? 1.35 : 1), gw = Math.round(w * ws), gh = Math.round(h * ws), ps = Math.min(pr, 1.25) * (this.level > 3 ? .7 : .85), pw = Math.round(w * ps), ph = Math.round(h * ps);
    this.gbuf.setSize(gw, gh); this.paintRT.setSize(pw, ph); this.prevRT.forEach((t) => t.setSize(sw, sh));
    this.u.uGRes.value.set(gw, gh); this.uPR.value.set(pw, ph); this.uPS.value = ps * (w < 700 ? .72 : 1); this.uSR.value.set(sw, sh);
    this.u.uDpr.value = pr; this.u.uAspect.value = this.vu.uAspect.value = w / h; this.tall = w / h < .82; this.dirty = true; this.camera(0);
  }

  // Where the sheet must stay bare (CSS px, y down) so type never sits on a drawing.
  setClear(x0, y0, x1, y1, feather, head) { this.clearT.set(x0, y0, x1, y1); this.u.uFeather.value = feather; this.u.uHead.value = head; if (this.clear.z === 0 && this.clear.w === 0 || this.reduced) this.clear.copy(this.clearT); this.kick(); }

  apply(s, force) {
    const v = this.view = { ...VIEWS[s.scene] || VIEWS.plaza }, u = this.u; this.state = s;
    const P = s.pigments; ['sky', 'haze', 'light', 'shade', 'ground', 'groundShade', 'ribbon', 'ribbonShade', 'second', 'secondShade'].forEach((k, i) => u.uPal.value[i].copy(srgb(P[k])));
    u.uPaper.value.copy(srgb(s.paper)); u.uInkC.value.copy(srgb(s.ink)); u.uNight.value = s.night ? 1 : 0; u.uFlat.value = v.flat ? 1 : 0; u.uSeed.value.set(...(v.seed || [0, 0])); u.uCourse.value = v.course; u.uFar.value = v.far; u.uExp.value = v.exp || 1; u.uSun.value.set(...v.sun).normalize(); u.uWet.value = (s.optics && s.optics.wet) || 1;
    const o = s.optics || {}; this.opt = { focus: o.focus ?? .3, aperture: o.aperture ?? 0, bloom: o.bloom ?? .14, disperse: o.disperse ?? .5 };
    if (s.live) { this.live.A = s.live.A ? s.live.A.slice() : [0, 0, 0, 0]; this.live.B = s.live.B ? s.live.B.slice() : [0, 0, 0, 0]; this.a = this.live.A.slice(); this.b = this.live.B.slice(); }
    this.prog = this.progress; this.dirty = true; this.camera(0);
  }

  // Swap monuments behind a paint front that starts at origin (0..1, y up).
  async setScene(s, origin = [.22, .5]) {
    this.want = s; if (s === this.state && this.want === this.state) return;
    await this.compile(s.scene); if (this.want !== s) return;          // the visitor scrolled on while this compiled
    if (this.reduced || !this.running) { this.apply(s); this.reveal = 1; this.mix = 1; this.still(); return; }
    const [a, b] = this.prevRT; this.draw(this.sheetM, b); this.prevRT = [b, a]; this.u.tPrev.value = b.texture;
    this.apply(s); this.mix = 0; this.u.uMixO.value.set(origin[0], origin[1], 0); this.reveal = Math.max(this.reveal, 1);
    this.waves.forEach((w) => w.set(0, 0, 0, 0)); this.waves[0].set(origin[0], origin[1], .01, 1.15); this.rack = 1;
  }
  wave(x, y, k = 1) { if (this.reduced) return; const w = this.waves.reduce((a, b) => (a.w <= 0 ? a : b.w <= 0 ? b : a.z > b.z ? a : b)); w.set(x, y, .01, k); }

  camera(dt) {
    const v = this.view, u = this.u; if (!v) return; const m = this.tall && v.m ? v.m : v, P = this.pointer;
    this.prog = dt ? damp(this.prog, this.progress, 4.2, dt) : this.progress; P.sx = damp(P.sx, (P.x - .5) * P.on, 2.6, dt || 0); P.sy = damp(P.sy, (P.y - .5) * P.on, 2.6, dt || 0);
    const k = this.reduced ? 0 : this.prog, d = v.dolly, low = this.h < 500 && !this.tall, at = low ? [.56, Math.min(.92, v.at[1] + .24)] : m.at || v.at, f = low ? [.56, .74] : m.focal || v.focal; u.uFocal.value.set(...f); u.uCover.value = m.cover || v.cover;
    const ro = V3(v.ro[0] + d[0] * k + P.sx * .55, v.ro[1] + d[1] * k + P.sy * .28, v.ro[2] + d[2] * k), ta = V3(...v.ta); ta.y += d[1] * k + P.sy * .28;
    const F = ta.sub(ro).normalize(), R = V3(0, 1, 0).cross(F).negate().normalize(), U = R.clone().cross(F);
    u.uRo.value.copy(v.flat ? V3(d[0] * k + P.sx * 9, P.sy * 6, 0) : ro); u.uCam.value.set(R.x, U.x, F.x, R.y, U.y, F.y, R.z, U.z, F.z);
    const asp = u.uAspect.value; u.uFov.value = v.flat ? (m.zoom || v.zoom) : Math.tan((m.fov || v.fov) * Math.PI / 360);
    u.uShift.value.set(-(at[0] * 2 - 1) * asp, -(at[1] * 2 - 1));
    if (v.flat) u.uVP.value.set(-3, -3); else { const c = [-R.z, -U.z, -F.z], px = c[0] / c[2] / u.uFov.value, py = c[1] / c[2] / u.uFov.value; u.uVP.value.set((((px - u.uShift.value.x) / asp) + 1) / 2, ((py - u.uShift.value.y) + 1) / 2); }
  }

  move(x, y) { const P = this.pointer; P.x = x; P.y = y; P.on = 1; }
  set(A, B) { if (A) A.forEach((v, i) => { if (v != null) this.live.A[i] = v; }); if (B) B.forEach((v, i) => { if (v != null) this.live.B[i] = v; }); this.kick(); }
  snap(A, B) { this.set(A, B); if (A) A.forEach((v, i) => { if (v != null) this.a[i] = v; }); if (B) B.forEach((v, i) => { if (v != null) this.b[i] = v; }); }
  columns(list) { list.forEach((c, i) => this.u.uCols.value[i] && this.u.uCols.value[i].set(...c)); this.kick(); }
  video(el) { if (this.vt) return; const t = this.vt = new THREE.VideoTexture(el); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; this.u.uVideo.value = t; }
  kick() { this.dirty = true; if (this.reduced && this.renderer && this.state) { cancelAnimationFrame(this.kf); this.kf = requestAnimationFrame(() => this.still()); } }

  start() { if (this.running || this.lost) return; if (this.reduced) { this.reveal = 1; this.still(); return; } this.running = true; this.last = performance.now(); this.samples.length = 0; const loop = (t) => { if (!this.running) return; this.raf = requestAnimationFrame(loop); this.tick(t); }; this.raf = requestAnimationFrame(loop); }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }
  still() { if (this.lost || !this.worlds[this.state.scene] || !this.worlds[this.state.scene].ok) return; this.reveal = Math.max(this.reveal, 1); this.mix = 1; this.a = this.live.A.slice(); this.b = this.live.B.slice(); this.clear.copy(this.clearT); this.camera(0); this.passes(true, 0); }

  tick(now) {
    const raw = now - this.last; this.last = now; const dt = Math.min(raw / 1000, .05); this.govern(raw); this.time += dt; this.frame++;
    const L = LEVELS[this.level], P = this.pointer;
    this.reveal = Math.min(1, this.reveal + dt / 1.7); if (this.reveal >= 1 && !this.opened) { this.opened = true; const f = this.u.uFocal.value; this.wave(f.x, f.y, 1); }
    if (this.mix < 1) { this.mixT = this.mix === 0 ? 0 : this.mixT; this.mixT = Math.min(1, (this.mixT || 0) + dt / 1.25); this.mix = Math.max(1e-4, ease(this.mixT)); if (this.mixT >= 1) { this.mix = 1; this.mixT = 0; } }
    this.waves.forEach((w) => { if (w.w > 0) { w.z += dt * (.95 - Math.min(.55, w.z * .22)); if (w.z > 2.9) w.w = Math.max(0, w.w - dt * .8); } });
    for (let i = 0; i < 4; i++) { this.a[i] = damp(this.a[i], this.live.A[i], 7, dt); this.b[i] = damp(this.b[i], this.live.B[i], 7, dt); }
    ['x', 'y', 'z', 'w'].forEach((k) => { this.clear[k] = damp(this.clear[k], this.clearT[k], 6, dt); });
    const step = this.frame % L.n === 0; if (step) this.camera(dt * L.n);
    P.vx = damp(P.vx, (P.x - P.px) / Math.max(dt, .008), 9, dt); P.vy = damp(P.vy, (P.y - P.py) / Math.max(dt, .008), 9, dt);
    this.passes(step, dt); P.px = P.x; P.py = P.y;
  }

  passes(world, dt) {
    const u = this.u, r = this.renderer, P = this.pointer, m = this.worlds[this.state.scene];
    u.uReveal.value = this.reveal; u.uMix.value = this.mix; u.uClear.value.copy(this.clear);
    if (world && m && m.ok) { u.uTime.value = this.time; u.uA.value.set(...this.a); u.uB.value.set(...this.b); this.draw(m, this.gbuf); this.draw(this.paintM, this.paintRT); }
    u.uBoil.value = this.reduced ? 0 : Math.floor(this.time * 5);
    const speed = Math.hypot(P.x - P.px, P.y - P.py); u.uSeg.value.set(P.px, P.py, P.x, P.y); u.uInk.value = P.on && dt ? Math.min(1, speed * 46) : 0; u.uDecay.value = Math.exp(-dt * .42);
    const [a, b] = this.trailRT; u.tTrail.value = a.texture; this.draw(this.trailM, b); this.trailRT = [b, a]; u.tTrail.value = b.texture;
    const o = this.opt; this.rack = damp(this.rack || 0, 0, 1.9, dt); const ap = o.aperture + this.rack * .05;
    this.bokeh.enabled = ap > .0015; this.bokeh.uniforms.focus.value = o.focus * (1 - .55 * this.rack); this.bokeh.uniforms.aperture.value = ap; this.bloom.strength = o.bloom;
    const w = this.waves.find((x) => x.w > 0 && x.z < 2.2); this.vu.uRing.value = w ? [w.x, w.y, w.z * 1.05, w.w * Math.max(0, 1 - w.z / 2)] : [0, 0, 9, 0];
    const sp = Math.min(1, Math.hypot(P.vx, P.vy) * .9); this.lens = damp(this.lens || 0, sp, 5, dt); this.vu.uPointer.value = [P.x, P.y, Math.max(-1, Math.min(1, P.vx * .5)), Math.max(-1, Math.min(1, P.vy * .5))]; this.vu.uLens.value = this.lens; this.vu.uDisperse.value = o.disperse + this.rack * 1.5;
    this.composer.render(dt);
  }

  // Hold 60 fps by trading resolution, one level at a time. Never oscillate back above a level that failed.
  govern(ms) {
    if (ms > 250) return; const s = this.samples; s.push(ms); if (s.length < 50) return; const v = s.slice().sort((a, b) => a - b), med = v[25], hi = v[42]; s.length = 0;
    this.fps = Math.round(1000 / med); this.onfps(this.fps);
    if (this.locked || this.mix < 1) return;
    if ((med > 18.6 || hi > 27) && this.level < LEVELS.length - 1) { this.best = this.level + 1; this.level++; this.resize(); }
    else if (med < 17.2 && hi < 18.5 && this.level > this.best && (this.calm = (this.calm || 0) + 1) > 3) { this.calm = 0; this.level--; this.resize(); }
  }
}
