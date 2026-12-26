/*
 * The stage: one WebGL2 canvas and a cache of baked scenes.
 *
 *   baked once per scene     HERO (in tiles) or BAKE  →  PAINT
 *   per frame, if dirty      INK  →  [ composer: sheet → bokeh, at rest only → varnish ]
 *
 * Every pass sits behind a dirty flag. A brush stroke costs TRAIL + SHEET + VARNISH. A scroll adds INK.
 * Nothing raymarches after the opening is baked, no program is compiled after boot, and when the brush,
 * the waves, the scene change and the scroll have all come to rest, the frame loop stops.
 *
 * It knows nothing about projects. main.js hands it states; a state either has a `plate` (see plates/index.js)
 * or it is the opening. `stage.stats` counts passes, which is how the tests check the gating.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { VERT, NOISE, HERO, BAKE, PAINT, TRAIL, INK, SHEET, VARNISH, COPY } from './shaders.js';

const V2 = (x = 0, y = 0) => new THREE.Vector2(x, y), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), V4 = (x = 0, y = 0, z = 0, w = 0) => new THREE.Vector4(x, y, z, w);

// The opening's view camera. Forward is kept level and framing is done with lens shift, so verticals stay vertical.
// at: where the target lands on screen (0..1, y up). focal: centre of the first painted patch. m: overrides for tall screens.
const HERO_VIEW = { ro: [-1.05, 1.74, 9.9], ta: [1.75, 1.74, -10], fov: 56, at: [.685, .335], dolly: [.35, .10, -2.4], sun: [-.56, .64, .40], focal: [.80, .56], cover: .37, far: 72, m: { fov: 72, at: [.36, .685], focal: [.60, .80] } };

const LEVELS = [ // sheet pixel ratio, megapixel ceiling, scale of the baked opening
  { pr: 2, mp: 5.2, hero: .95 }, { pr: 1.5, mp: 3.4, hero: .85 }, { pr: 1.25, mp: 2.3, hero: .75 }, { pr: 1, mp: 1.6, hero: .65 }, { pr: .85, mp: 1.1, hero: .55 }, { pr: .7, mp: .75, hero: .45 }
];
const PIG = ['sky', 'haze', 'light', 'shade', 'ground', 'groundShade', 'ribbon', 'ribbonShade', 'second', 'secondShade'];
const REST = .9; // seconds the paint keeps creeping after the brush lifts

// BokehPass renders a scene for depth. Ours already sits in the alpha of the sheet, so read it from there.
class SheetBokehPass extends BokehPass {
  constructor() {
    super(new THREE.Scene(), new THREE.PerspectiveCamera(), { focus: .3, aperture: 0, maxblur: .008 });
    const m = this.materialBokeh; m.defines.DEPTH_PACKING = 0; m.defines.PERSPECTIVE_CAMERA = 0; m.fragmentShader = m.fragmentShader.replace('texture2D( tDepth, screenPosition ).x', 'texture2D( tColor, screenPosition ).a');
    this.uniforms.nearClip.value = 0; this.uniforms.farClip.value = 1;
  }
  render(renderer, writeBuffer, readBuffer) {
    this.uniforms.tColor.value = readBuffer.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this._fsQuad.render(renderer);
  }
  setSize(w, h) { this.uniforms.aspect.value = w / h; }
}

const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const ease = (t) => 1 - Math.pow(1 - t, 2.4);
const frame = () => new Promise((ok) => { let done = false; const f = () => { if (!done) { done = true; ok(); } }; requestAnimationFrame(f); setTimeout(f, 90); });

export class Stage {
  constructor(canvas, opts = {}) {
    this.canvas = canvas; this.reduced = !!opts.reduced; this.onfps = opts.onfps || (() => {});
    const q = opts.quality; this.locked = q != null; this.level = this.locked ? Math.max(0, Math.min(LEVELS.length - 1, q)) : innerWidth * innerHeight < 7e5 ? 0 : 1;
    this.best = 0; this.clips = new Map(); this.scenes = new Map(); this.stats = { frames: 0, hero: 0, bake: 0, paint: 0, ink: 0, trail: 0, sheet: 0, video: 0, bokeh: 0, sleeps: 0, wakes: 0 };
    this.pointer = { x: .75, y: .5, px: .75, py: .5, vx: 0, vy: 0, t: -1e9 }; this.segs = []; this.brushes = []; this.bloom = 0; this.lens = 0;
    this.waves = [V4(), V4(), V4()]; this.mix = 1; this.mixT = 0; this.reveal = 0; this.progress = 0; this.prog = 0; this.ap = 0; this.scrollT = -1e9;
    this.clear = V4(); this.clearT = V4(); this.edge = [200, 60]; this.samples = []; this.on = false; this.awake = false; this.idle = 0; this.ink = true; this.comp = true;
  }

  /* ---------------------------------------------------------------- set-up */
  async init(first) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance' });
    r.autoClear = false; r.toneMapping = THREE.NoToneMapping; r.setClearColor(0, 0);
    this.half = { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter };
    const rt = (o) => new THREE.WebGLRenderTarget(8, 8, { ...this.half, ...o });
    this.inkRT = rt({ count: 2 }); this.prevRT = [rt(), rt()]; this.trailRT = [0, 1].map(() => new THREE.WebGLRenderTarget(384, 240, this.half));
    const mips = { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter };
    this.noiseRT = new THREE.WebGLRenderTarget(512, 512, { ...mips, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
    this.videoRT = new THREE.WebGLRenderTarget(1280, 720, mips);
    const none = this.none = new THREE.DataTexture(new Uint8Array(4), 1, 1); none.needsUpdate = true;

    const v = (value) => ({ value }), pal = () => v(Array.from({ length: 10 }, () => new THREE.Color()));
    const u = this.u = {
      tG0: v(none), tG1: v(none), tG2: v(none), tPaint: v(none), tPlate: v(none), tVideo: v(this.videoRT.texture), tNoise: v(this.noiseRT.texture), tInk: v(this.inkRT.textures[0]), tAux: v(this.inkRT.textures[1]), tTrail: v(this.trailRT[0].texture), tPrev: v(this.prevRT[0].texture),
      uRect: v(V4(0, 0, 1, 1)), uView: v(V2(1, 1)), uDpr: v(1), uRes: v(V2()), uGRes: v(V2()), uAspect: v(1), uFlat: v(0), uNight: v(0), uPal: pal(), uPaper: v(new THREE.Color()), uInkC: v(new THREE.Color()), uChalk: v(new THREE.Color(1, 1, 1)), uGround: v(new THREE.Color()), uLevels: v(V2(0, 1)),
      uRo: v(V3()), uMove: v(V3()), uCam: v(new THREE.Matrix3()), uFov: v(1), uShift: v(V2()), uFar: v(40), uVP: v(V2(-3, -3)), uPar: v(V2()), uDrift: v(V2()),
      uScr: v([V4(), V4(), V4(), V4()]), uCrop: v([V4(), V4(), V4(), V4()]), uScrN: v(0), uMark: v(V4()),
      uReveal: v(0), uSpacing: v(5.4), uClear: v(V4()), uFeather: v(200), uHead: v(60), uSeed: v(V2()), uFocal: v(V2(.7, .5)), uCover: v(.3), uWet: v(1), uWave: v(this.waves), uMix: v(1), uMixO: v(V3(.2, .5, 0))
    };
    this.bu = { tPlate: v(none), tAux: v(none), tNoise: u.tNoise, uTexel: v(V2()), uLevels: v(V2(0, 1)), uRect: v(V4()), uPal: pal(), uNight: v(0), uSnap: v(0) };
    this.pu = { tG1: v(none), tG2: v(none), tNoise: u.tNoise, uRes: v(V2()), uScale: v(1), uBroken: v(1), uPal: pal() };
    this.hu = { uRo: u.uRo, uCam: u.uCam, uFov: u.uFov, uAspect: u.uAspect, uFar: u.uFar, uShift: u.uShift, uView: u.uView, uRect: v(V4()), uSun: v(V3(0, 1, 0)), uPal: pal(), uZero: v(0) };
    this.tu = { tTrail: v(none), uSegs: v(Array.from({ length: 8 }, () => V4())), uSegK: v(Array.from({ length: 8 }, () => V2())), uSegN: v(0), uAspect: u.uAspect, uDecay: v(1), uBloomK: v(.15), uTrailPx: v(V2(1 / 384, 1 / 240)) };
    this.vu = { tDiffuse: v(none), uAspect: u.uAspect, uPointer: v(V4()), uRing: v(V4(0, 0, 9, 0)), uDisperse: v(0), uLens: v(0) };
    const raw = (fragmentShader, uniforms) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    this.quad = new FullScreenQuad();
    const M = this.M = { noise: raw(NOISE, {}), hero: raw(HERO, this.hu), bake: raw(BAKE, this.bu), paint: raw(PAINT, this.pu), trail: raw(TRAIL, this.tu), ink: raw(INK, u), sheet: raw(SHEET, u), varnish: raw(VARNISH, this.vu), copy: raw(COPY, { tDiffuse: v(none) }) };

    this.composer = new EffectComposer(r, rt());
    this.bokeh = new SheetBokehPass(); this.bokeh.enabled = false;
    [new ShaderPass(M.sheet), this.bokeh, new ShaderPass(M.varnish)].forEach((p) => this.composer.addPass(p));

    // Every program the page will ever use is compiled here, off the main thread where the driver allows it.
    const s = new THREE.Scene(), g = new THREE.PlaneGeometry(2, 2); [...Object.values(M), this.bokeh.materialBokeh].forEach((m) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; s.add(o); });
    r.setRenderTarget(this.prevRT[0]); const linked = r.compileAsync(s, new THREE.OrthographicCamera()); r.setRenderTarget(null); await linked; g.dispose();
    this.programs = r.info.programs.length;

    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.stop(); this.lost = true; document.documentElement.classList.add('no-gl'); });
    this.pass(M.noise, this.noiseRT);
    this.resize(); this.bokeh.uniforms.tColor.value = none; this.bokeh.render(r, this.prevRT[1], this.prevRT[0]); // touch the lens program once, so its pipeline exists before it is needed
    await this.ensure(first); this.apply(first); this.clear.copy(this.clearT);
    return this;
  }

  pass(mat, target) { this.quad.material = mat; this.renderer.setRenderTarget(target); this.quad.render(this.renderer); }
  pigments(list, P) { PIG.forEach((k, i) => list[i].set(P[k])); }

  /* ---------------------------------------------------------------- layout */
  resize() {
    const w = this.w = innerWidth, h = this.h = this.canvas.clientHeight || innerHeight, L = LEVELS[this.level], pr = this.pr = Math.min(devicePixelRatio || 1, L.pr, Math.sqrt(L.mp * 1e6 / (w * h))), r = this.renderer, u = this.u;
    r.setPixelRatio(pr); r.setSize(w, h, false); this.composer.setPixelRatio(pr); this.composer.setSize(w, h);
    const sw = Math.floor(w * pr), sh = Math.floor(h * pr); this.inkRT.setSize(sw, sh); this.prevRT.forEach((t) => t.setSize(sw, sh));
    u.uRes.value.set(sw, sh); u.uView.value.set(w, h); u.uDpr.value = pr; u.uAspect.value = w / h; this.tall = w / h < .82; this.ink = true;
  }

  /** Where the sheet must stay bare (CSS px, y down), so type never sits on a drawing. */
  setClear(x0, y0, x1, y1, feather, head) { this.clearT.set(x0, y0, x1, y1); this.edge = [feather, head]; if (!this.awake) this.clear.copy(this.clearT); this.ink = true; this.wake(); }

  /** Where project plates go: `rect` is baked, `box` is where the composition itself must fit (CSS px, y down). */
  setFrame(rect, box) { this.rect = rect; this.box = box; }

  /** After a resize (or, words only, a language change): rebuild what is on screen now, and the rest while nobody is looking. */
  async relayout(words) { this.scenes.forEach((e) => { if (e.plate || !words) e.stale = true; }); if (this.state) { await this.ensure(this.state); this.bind(this.scenes.get(this.state)); this.camera(0); this.ink = true; this.wake(); } this.warm(); }

  /* ---------------------------------------------------------------- scenes */
  scene(state) { let e = this.scenes.get(state); if (!e) this.scenes.set(state, e = { state, plate: state.plate || null, stale: true, ready: false }); return e; }

  async ensure(state) {
    const e = this.scene(state); if (e.ready && !e.stale) return e;
    if (e.job) return e.job;
    e.job = (async () => { try { if (e.plate) { await e.plate.ready; state.pigments = e.plate.pigments; this.build(e); } else await this.bakeHero(e); } finally { e.job = null; } return e; })();
    return e.job;
  }

  /** Bake everything else, one scene at a time, and never while the page is moving. */
  async warm(list) {
    if (list) this.queue = list; const run = this.warming = {}; const idle = () => new Promise((ok) => (window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 1500 }) : setTimeout(ok, 60)));
    const list0 = this.queue || [], at = Math.max(0, list0.indexOf(this.state)); // nearest sections first
    for (const s of list0.slice().sort((a, b) => Math.abs(list0.indexOf(a) - at) - Math.abs(list0.indexOf(b) - at))) { do { await idle(); if (this.warming !== run || this.lost) return; } while (this.moving() || this.mix < 1); if (s !== this.state) await this.ensure(s); }
    this.warmed = true;
  }

  target(e, key, w, h, opt) { let t = e[key]; if (!t) t = e[key] = new THREE.WebGLRenderTarget(w, h, { ...this.half, ...opt }); else if (t.width !== w || t.height !== h) t.setSize(w, h); return t; }

  build(e) { // canvas → texture → G-buffer → paint
    const p = e.plate, R = this.rect, k = Math.min(Math.max(this.pr, 1), 2, Math.sqrt(2.7e6 / (R.w * R.h)));
    const small = this.tall || this.w < 1000, B = this.box, in0 = e.state.blueprint && !small ? 34 : 0; // the emulsion has a ragged edge to stay clear of
    p.finish(); p.layout(R, { ...B, x: B.x + in0, w: B.w - in0 }, k, small); this.sketch(e);
    const size = p.canvas.width + 'x' + p.canvas.height; if (e.size !== size) { if (e.tex) { e.tex.dispose(); e.hint.dispose(); } e.size = size;
      const T = (c, m) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; t.generateMipmaps = m; t.minFilter = m ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = 1; return t; }; e.tex = T(p.canvas, true); e.hint = T(p.aux, false); }
    e.rect = { ...R }; this.bakePlate(e); e.stale = false; e.ready = true;
  }
  bakePlate(e) {
    const s = e.state, p = e.plate, R = e.rect, b = this.bu, gs = Math.min(.62 * p.k, .8), G = this.target(e, 'G', Math.round(R.w * gs), Math.round(R.h * gs), { count: 3, type: THREE.UnsignedByteType });
    e.tex.needsUpdate = true; e.hint.needsUpdate = true; b.tPlate.value = e.tex; b.tAux.value = e.hint; b.uTexel.value.set(1 / p.canvas.width, 1 / p.canvas.height); b.uLevels.value.set(...p.levels); b.uRect.value.set(R.x, R.y, R.w, R.h); this.pigments(b.uPal.value, s.pigments); b.uNight.value = s.blueprint ? 1 : 0; b.uSnap.value = p.snap;
    this.pass(this.M.bake, G); this.stats.bake++; this.oil(e, R, p.broken * (s.blueprint ? .3 : 1));
  }
  oil(e, R, broken = 1) {
    const ps = Math.min(e.plate ? .92 * Math.min(this.pr, 1.15) : .82, Math.sqrt(2.4e6 / (R.w * R.h))), pw = Math.round(R.w * ps), ph = Math.round(R.h * ps), T = this.target(e, 'P', pw, ph), q = this.pu;
    q.tG1.value = e.G.textures[1]; q.tG2.value = e.G.textures[2]; q.uRes.value.set(pw, ph); q.uScale.value = ps * (this.w < 700 ? .62 : e.plate ? .82 : 1.05); q.uBroken.value = broken; this.pigments(q.uPal.value, e.state.pigments);
    this.pass(this.M.paint, T); this.stats.paint++;
  }

  /** The only raymarch on the page. Tiled, so no single frame carries it, and swapped in when complete. */
  async bakeHero(e) {
    const run = e.run = {}, w = this.w, h = this.h, R = { x: -.05 * w, y: -.05 * h, w: 1.1 * w, h: 1.1 * h }, k = Math.min(LEVELS[this.level].hero * Math.min(Math.max(this.pr, 1), 1.2), Math.sqrt(2.6e6 / (R.w * R.h))), gw = Math.round(R.w * k), gh = Math.round(R.h * k);
    const H = this.hu; e.stale = false; this.cam(this.lensOf(e)); H.uRect.value.set(R.x, R.y, R.w, R.h); H.uSun.value.set(...HERO_VIEW.sun).normalize(); this.pigments(H.uPal.value, e.state.pigments); const G = new THREE.WebGLRenderTarget(gw, gh, { ...this.half, count: 3 }); G.scissorTest = true;
    const nx = gw > 900 ? 5 : 3, ny = 4; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = Math.floor(gw * i / nx), y = Math.floor(gh * j / ny); G.scissor.set(x, y, Math.ceil(gw * (i + 1) / nx) - x, Math.ceil(gh * (j + 1) / ny) - y);
      this.pass(this.M.hero, G); this.stats.hero++; await frame(); if (e.run !== run || this.lost) { G.dispose(); return e; }
    }
    G.scissorTest = false; if (e.G) e.G.dispose(); e.G = G; e.rect = R; this.oil(e, R); e.ready = true; return e;
  }

  lensOf(e) { // view camera for the opening; plates only need a dummy
    if (e.plate) return null; const v = HERO_VIEW, m = this.tall ? v.m : v, low = this.h < 500 && !this.tall, at = low ? [.56, .60] : m.at || v.at, F = V3(...v.ta).sub(V3(...v.ro)).normalize(), R = V3(0, 1, 0).cross(F).negate().normalize(), U = R.clone().cross(F), a = this.w / this.h, fov = Math.tan((m.fov || v.fov) * Math.PI / 360), sx = -(at[0] * 2 - 1) * a, sy = -(at[1] * 2 - 1);
    return { R, U, F, fov, sx, sy, a, vp: [(((-R.z / -F.z / fov - sx) / a) + 1) / 2, (-U.z / -F.z / fov - sy + 1) / 2], focal: low ? [.56, .74] : m.focal || v.focal };
  }
  cam(c) { if (!c) return; const u = this.u, { R, U, F } = c; u.uRo.value.set(...HERO_VIEW.ro); u.uCam.value.set(R.x, U.x, F.x, R.y, U.y, F.y, R.z, U.z, F.z); u.uFov.value = c.fov; u.uShift.value.set(c.sx, c.sy); u.uFar.value = HERO_VIEW.far; }

  bind(e) { // point the live passes at one baked scene
    const u = this.u, R = e.rect, p = e.plate; u.tG0.value = e.G.textures[0]; u.tG1.value = e.G.textures[1]; u.tG2.value = e.G.textures[2]; u.tPaint.value = e.P.texture; u.tPlate.value = p ? e.tex : this.none; u.uRect.value.set(R.x, R.y, R.w, R.h); u.uGRes.value.set(e.G.width, e.G.height); this.soft(e);
  }
  soft(e) { // values a plate can move without redrawing itself
    const u = this.u, p = e.plate, S = p ? p.screens() : [], m = p && p.mark(); u.uScrN.value = S.length; S.forEach((s, i) => { u.uScr.value[i].set(...s.at); u.uCrop.value[i].set(...s.crop); }); u.uMark.value.set(...(m || [0, 0, 0, 0]));
  }

  apply(s) {
    const e = this.scene(s), u = this.u, p = e.plate, o = s.optics || {}, was = this.state && this.state.plate; if (was && was.element) was.element.pause(); this.state = s; this.bind(e);
    this.pigments(u.uPal.value, s.pigments); u.uPaper.value.set(s.paper); u.uInkC.value.set(s.blueprint ? s.chalk || '#e6edf0' : s.ink); u.uGround.value.set(s.blueprint || '#000'); u.uNight.value = s.blueprint ? 1 : 0; u.uFlat.value = p ? 1 : 0; u.uWet.value = o.wet || 1;
    const id = this.queue ? this.queue.indexOf(s) + 1 : 0; u.uSeed.value.set((id * .317) % 1, (id * .719) % 1); u.uLevels.value.set(...(p ? p.levels : [0, 1])); u.uCover.value = p ? p.cover : HERO_VIEW.cover; if (!p) u.uVP.value.set(-3, -3);
    this.opt = { focus: o.focus ?? .3, aperture: o.aperture ?? 0, disperse: o.disperse ?? .5 }; this.ap = 0; this.bokeh.enabled = false;
    this.trailRT.forEach((t) => { this.renderer.setRenderTarget(t); this.renderer.clear(); }); this.segs.length = 0; this.brushes.length = 0; this.bloom = 0;
    if (p && (p.element || p.feed || p.poster)) this.useVideo(p); this.prog = this.progress; this.camera(0); this.ink = true;
  }

  /** Swap scenes behind a paint front that starts at origin (0..1, y up). */
  async setScene(s, origin = [.22, .5]) {
    this.want = s; if (s === this.state) return; const e = this.scene(s);
    if (!e.ready || e.stale) { await this.ensure(s); if (this.want !== s) return; } // the visitor scrolled on while this was baking
    if (this.reduced || !this.on) { this.apply(s); this.reveal = 1; this.mix = 1; this.wake(); return; }
    const [a, b] = this.prevRT; this.flush(); this.pass(this.M.sheet, b); this.prevRT = [b, a]; this.u.tPrev.value = b.texture;
    this.apply(s); this.mix = 1e-4; this.mixT = 0; this.u.uMixO.value.set(origin[0], origin[1], 0); this.reveal = Math.max(this.reveal, 1);
    this.waves.forEach((w) => w.set(0, 0, 0, 0)); this.waves[0].set(origin[0], origin[1], .01, 1.1); this.wake();
  }

  camera(dt) {
    const u = this.u, e = this.scenes.get(this.state); this.prog = dt ? damp(this.prog, this.progress, 11, dt) : this.progress; const k = this.reduced ? 0 : this.prog;
    if (e.plate) { const R = e.rect, d = e.plate.depth; u.uPar.value.set(k * 10 * d / R.w, k * 44 * d / R.h); u.uDrift.value.set(0, -k * 40 / R.h); const c = e.plate.focus(); u.uFocal.value.set(c[0] / this.w, 1 - c[1] / this.h); return; }
    const c = this.lensOf(e), d = HERO_VIEW.dolly; this.cam(c); u.uVP.value.set(...c.vp); u.uFocal.value.set(...c.focal); u.uMove.value.set(d[0] * k, d[1] * k, d[2] * k);
  }

  /* ---------------------------------------------------------------- live pictures */
  /** Show a <video> inside every plate that has screens. Frames are pulled only when a new one exists and the page is still. */
  video(el) {
    let c = this.clips.get(el); if (!c) {
      c = new THREE.VideoTexture(el); c.colorSpace = THREE.NoColorSpace; c.generateMipmaps = false; c.minFilter = THREE.LinearFilter; this.clips.set(el, c);
      const on = () => { if (this.vel === el) { this.vnew = true; if (this.hasScreens()) this.poke(); } if (el.requestVideoFrameCallback) el.requestVideoFrameCallback(on); }; if (el.requestVideoFrameCallback) el.requestVideoFrameCallback(on); else ['seeked', 'timeupdate', 'loadeddata'].forEach((n) => el.addEventListener(n, on));
    }
    if (this.state && this.state.plate) this.state.plate.feed = el; if (this.vel === el) return; this.vel = el; this.vt = c; this.vnew = el.readyState > 1; if (this.hasScreens()) this.poke();
  }
  hasScreens() { return this.u.uScrN.value > 0; }
  /** On entering a plate with screens: its clip if one is ready, else its poster. A clip no widget drives plays once by itself. */
  useVideo(p) {
    const el = p.element || p.feed; if (el) this.video(el);
    if (!el || el.readyState < 2) { if (p.poster) { const t = new THREE.Texture(p.poster); t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; this.M.copy.uniforms.tDiffuse.value = t; this.pass(this.M.copy, this.videoRT); t.dispose(); } else { this.renderer.setRenderTarget(this.videoRT); this.renderer.setClearColor(0xb9b6ad, 1); this.renderer.clear(); this.renderer.setClearColor(0, 0); } }
    if (p.element) this.roll(p.element);
  }
  roll(v) {
    if (!this.reduced) { if (v.ended) v.currentTime = 0; v.play().catch(() => {}); return; }
    if (v.readyState < 2) { v.addEventListener('loadeddata', () => { v.currentTime = v.duration * .25; }, { once: true }); v.preload = 'auto'; v.load(); }
  }
  pull() { if (!this.vt || this.vel.readyState < 2) return false; this.vnew = false; this.vt.needsUpdate = true; this.M.copy.uniforms.tDiffuse.value = this.vt; this.pass(this.M.copy, this.videoRT); this.stats.video++; return true; }

  /* ---------------------------------------------------------------- brush */
  move(x, y) { // from pointer events, in order; every event becomes part of the stroke
    const P = this.pointer, now = performance.now(), dx = (x - P.x) * this.w, dy = (y - P.y) * this.h, d = Math.hypot(dx, dy), lift = now - P.t > 220 && d > 90; P.t = now;
    if (!d) return; const cx = x * this.w, cy = (1 - y) * this.h, c = this.clearT, over = !(cx > c.x && cx < c.z && cy > c.y && cy < c.w);
    if (over && !lift) this.segs.push([P.x, P.y, x, y, 1, Math.min(.078, .040 + d / this.h * .55)]); else if (over) this.segs.push([x, y, x, y, .9, .04]);
    P.x = x; P.y = y; if (lift) { P.px = x; P.py = y; } this.wake();
  }
  /** A brush the page moves itself. pts: [[x, y], …] on screen, 0..1, y up. */
  stroke(pts, { ms = 620, r = .06, k = 1, delay = 0 } = {}) { if (pts.length === 1) pts = [pts[0], pts[0]]; const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot((pts[i][0] - pts[i - 1][0]) * this.w, (pts[i][1] - pts[i - 1][1]) * this.h) + 1e-3); this.brushes.push({ pts, len, ms, r, k, t: -delay, at: pts[0] }); this.wake(); }
  along(b, u) { const L = b.len, n = L.length - 1, d = u * L[n]; let i = 1; while (i < n && L[i] < d) i++; const f = (d - L[i - 1]) / (L[i] - L[i - 1]), p = b.pts[i - 1], q = b.pts[i]; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; }
  sweep(ms) { this.brushes = this.brushes.filter((b) => { b.t += ms; if (b.t < 0) return true; const u = Math.min(1, b.t / b.ms), e = u * u * (3 - 2 * u), n = Math.max(1, Math.min(4, Math.ceil(ms / 24))), u0 = b.u || 0; for (let i = 1; i <= n; i++) { const q = this.along(b, u0 + (e - u0) * i / n); this.segs.push([...b.at, ...q, b.k, b.r]); b.at = q; } b.u = e; return u < 1; }); }
  wave(x, y, k = 1) { if (this.reduced) return; const w = this.waves.reduce((a, b) => (a.w <= 0 ? a : b.w <= 0 ? b : a.z > b.z ? a : b)); w.set(x, y, .01, k); this.wake(); }
  /** Plate coordinates (1200 × 1100 design units) → screen (0..1, y up). */
  spot([x, y]) { const e = this.scenes.get(this.state), c = e && e.plate ? e.plate.css(x, y) : [this.w * .75, this.h * .5]; return [c[0] / this.w, 1 - c[1] / this.h]; }

  layTrail(dt, all) {
    const T = this.tu; do {
      const n = Math.min(8, this.segs.length); for (let i = 0; i < n; i++) { const s = this.segs[i]; T.uSegs.value[i].set(s[0], s[1], s[2], s[3]); T.uSegK.value[i].set(s[4], s[5]); } this.segs.splice(0, n); if (n) this.bloom = REST;
      T.uSegN.value = n; T.uDecay.value = n ? Math.exp(-dt * .10) : 1; T.uBloomK.value = all ? 1 : 1 - Math.exp(-dt * 9); const [a, b] = this.trailRT; T.tTrail.value = a.texture; this.pass(this.M.trail, b); this.trailRT = [b, a]; this.u.tTrail.value = b.texture; this.stats.trail++;
    } while (this.segs.length);
  }

  /* ---------------------------------------------------------------- the loop, and its absence */
  start() { if (this.on || this.lost) return; this.on = true; this.ink = true; if (this.reduced) this.reveal = 1; const p = this.state && this.state.plate; if (p && p.element && !p.element.ended) this.roll(p.element); this.wake(); }
  stop() { const p = this.state && this.state.plate; if (p && p.element) p.element.pause(); this.on = false; this.awake = false; cancelAnimationFrame(this.raf); this.raf = 0; }
  moving() { return performance.now() - this.scrollT < 140; }
  scroll(p) { if (p !== undefined) this.progress = p; this.scrollT = performance.now(); this.wake(); }

  wake() {
    if (!this.on || this.lost) return; this.idle = 0; if (this.reduced) { this.poke(); return; } if (this.awake) return;
    this.awake = true; this.stats.wakes++; this.last = 0; this.samples.length = 0; cancelAnimationFrame(this.raf); const loop = (t) => { if (!this.awake) return; this.raf = requestAnimationFrame(loop); this.tick(t); }; this.raf = requestAnimationFrame(loop);
  }
  /** Draw one frame without starting the loop. Video frames and reduced motion use this. */
  poke() { if (!this.on || this.awake || this.raf) return; this.raf = requestAnimationFrame((t) => { this.raf = 0; if (this.awake || !this.on) return; if (this.reduced) this.still(); else { this.last = 0; this.tick(t); } }); }
  sleep() { this.awake = false; cancelAnimationFrame(this.raf); this.raf = 0; this.stats.sleeps++; this.onfps(0); }

  still() {
    const e = this.scenes.get(this.state); if (this.lost || !e || !e.ready) return; this.reveal = 1; this.mix = 1; this.clear.copy(this.clearT);
    if (e.plate) { if (e.plate.finish()) this.redraw(e); this.soft(e); } this.sweep(1e6); if (this.segs.length) this.layTrail(.016, true); if (this.vnew && this.hasScreens()) this.pull(); this.camera(0); this.ap = this.opt.aperture; this.ink = true; this.render();
  }

  sketch(e) { const t = performance.now(); e.plate.draw(); e.cost = performance.now() - t; e.drawn = t; }
  redraw(e) { this.sketch(e); this.bakePlate(e); this.ink = true; }

  tick(now) {
    const raw = this.last ? now - this.last : 16.7, dt = Math.min(raw / 1000, .05), e = this.scenes.get(this.state), P = this.pointer, moving = this.moving(); if (this.last) this.govern(raw); this.last = now; this.stats.frames++; let busy = moving;

    // the opening draws itself once
    if (this.reveal < 1) { this.reveal = Math.min(1, this.reveal + dt / 1.5); this.ink = busy = true; if (this.reveal >= 1 && !this.opened) { this.opened = true; const f = this.u.uFocal.value; this.wave(f.x, f.y, 1); } }
    // scene change and waves only touch the sheet pass
    if (this.mix < 1) { this.mixT = Math.min(1, this.mixT + dt / 1.15); this.mix = this.mixT >= 1 ? 1 : Math.max(1e-4, ease(this.mixT)); this.comp = busy = true; }
    this.waves.forEach((w) => { if (w.w <= 0) return; w.z += dt * (1.05 - Math.min(.5, w.z * .2)); if (w.z > 2.1) w.w = Math.max(0, w.w - dt * 1.3); this.comp = busy = true; });
    // the plate, if a widget has asked it to change. A redraw waits for the page to stop moving
    if (e.plate && moving && e.plate.heavy()) busy = true;
    else if (e.plate) { const n = e.plate.tick(dt); if (n > 1) { if (e.plate.goal && now - e.drawn < Math.max(24, e.cost * 3)) e.plate.dirty = 2; else this.redraw(e); } if (n) { this.soft(e); if (this.hasScreens()) this.ink = true; this.comp = busy = true; } }
    // view
    if (Math.abs(this.prog - this.progress) > 4e-4) { this.camera(dt); this.ink = busy = true; } else if (this.prog !== this.progress) { this.camera(0); this.ink = true; }
    let cl = 0; ['x', 'y', 'z', 'w'].forEach((k) => { const d = this.clearT[k] - this.clear[k]; if (Math.abs(d) > .4) { this.clear[k] = damp(this.clear[k], this.clearT[k], 9, dt); cl = 1; } else if (d) { this.clear[k] = this.clearT[k]; this.ink = true; } }); if (cl) this.ink = busy = true;
    // a new video frame, unless the page is moving
    if (this.vnew && this.hasScreens() && !moving && this.mix >= 1 && this.pull()) this.ink = true;
    // brush
    if (this.brushes.length) { this.sweep(raw); busy = true; }
    if (this.segs.length || this.bloom > 0) { this.bloom -= dt; this.layTrail(dt); this.comp = busy = true; }
    P.vx = damp(P.vx, (P.x - P.px) / Math.max(dt, .008), 9, dt); P.vy = damp(P.vy, (P.y - P.py) / Math.max(dt, .008), 9, dt); P.px = P.x; P.py = P.y;
    const lens = damp(this.lens, Math.min(1, Math.hypot(P.vx, P.vy) * .9), 6, dt); if (lens > .004) { this.lens = lens; this.comp = busy = true; } else if (this.lens) { this.lens = P.vx = P.vy = 0; this.comp = true; }
    // the lens only opens once everything else is still
    const ap = moving || this.mix < 1 || this.reveal < 1 ? 0 : this.opt.aperture; if (ap === 0) { if (this.ap) { this.ap = 0; this.comp = true; } } else if (this.ap < ap * .985) { this.ap = damp(this.ap, ap, 5, dt); this.comp = busy = true; }

    this.render(); this.idle = busy ? 0 : this.idle + 1; if (this.awake) { if (this.idle > 2) this.sleep(); } else if (busy) this.wake();
  }

  flush() { const u = this.u; u.uReveal.value = this.reveal; u.uClear.value.copy(this.clear); u.uFeather.value = this.edge[0]; u.uHead.value = this.edge[1]; u.uMix.value = this.mix; if (this.ink) { this.pass(this.M.ink, this.inkRT); this.stats.ink++; this.ink = false; this.comp = true; } }
  render() {
    this.flush(); if (!this.comp) return; this.comp = false; const P = this.pointer, v = this.vu, c = (x) => Math.max(-1, Math.min(1, x * .5)), w = this.waves.find((x) => x.w > 0 && x.z < 2);
    this.bokeh.enabled = this.ap > .0012; if (this.bokeh.enabled) { this.bokeh.uniforms.focus.value = this.opt.focus; this.bokeh.uniforms.aperture.value = this.ap; this.stats.bokeh++; }
    if (w) v.uRing.value.set(w.x, w.y, w.z * 1.05, w.w * Math.max(0, 1 - w.z / 2)); else v.uRing.value.set(0, 0, 9, 0); v.uPointer.value.set(P.x, P.y, c(P.vx), c(P.vy)); v.uLens.value = this.lens; v.uDisperse.value = this.opt.disperse;
    this.composer.render(0); this.stats.sheet++;
  }

  // Hold 60 fps by trading resolution, one level at a time. Never climb back above a level that failed, and never while scrolling.
  govern(ms) {
    if (ms > 250) return; const s = this.samples; s.push(ms); if (s.length < 45) return; const v = s.slice().sort((a, b) => a - b), med = v[22], hi = v[38]; s.length = 0;
    this.fps = Math.round(1000 / med); this.onfps(this.fps); if (this.locked || this.reveal < 1 || !this.warmed) return;
    if ((med > 18.8 || hi > 28) && this.level < LEVELS.length - 1) { this.best = this.level + 1; this.level++; this.resize(); }
    else if (med < 17.2 && hi < 18.5 && this.level > this.best && !this.moving() && (this.calm = (this.calm || 0) + 1) > 3) { this.calm = 0; this.level--; this.resize(); }
  }
}
