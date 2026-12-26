/*
 * The frontispiece: one WebGL2 canvas, one raymarched square, no library.
 *
 *   bake    world → paint → layers → depth     once per sheet size, in bands so nothing stalls
 *   frame   trail → composite                  only while the brush, a wave or the opening is moving
 *
 * When nothing moves the loop stops itself (`awake` is false) and the last picture stays on screen.
 * main.js calls stop() when #top leaves the viewport and start() when it comes back. The baked layers
 * stay in memory, so coming back costs one frame.
 */
import { VERT, NOISE, WORLD, PAINT, LAYERS, DEPTH, TRAIL, COMPOSITE } from './shaders.js';

// Forward is kept level and framing is done with lens shift, the way an architectural view camera
// does it, so verticals stay vertical. at: where the target lands on the sheet (0..1, y up).
const VIEW = { ro: [-1.7, 1.75, 10.4], ta: [1.35, 1.75, -10], fov: 50, at: [.655, .30], sun: [-.62, .50, .42], course: .52, focal: [.84, .50], cover: .33, bloom: .10, far: 70, moment: 1.2 };
const TALL = { fov: 60, at: [.40, .60], focal: [.80, .74], cover: .27, bloom: .05 }, LOW = { at: [.56, .54], focal: [.56, .74] };
// The opening gesture: one stroke along the arcade, then the brush is the visitor's. x, y in 0..1, y up.
const GESTURE = [[.60, .76], [.67, .84], [.75, .76], [.82, .60], [.90, .47], [.99, .40]], GESTURE_TALL = [[.22, .90], [.45, .91], [.66, .80], [.99, .70]];

const MARGIN = 24; // css px of drawing beyond every edge, so leaning the layers never runs out of picture
const LEVELS = [ // sheet pixel ratio, sheet pixel budget, raymarch pixel budget
  { pr: 2, px: 5.2e6, w: 1.6e6 }, { pr: 1.5, px: 3.4e6, w: 1.0e6 }, { pr: 1.25, px: 2.2e6, w: .7e6 }, { pr: 1, px: 1.5e6, w: .45e6 }, { pr: .8, px: .9e6, w: .25e6 }
];
const KEYS = ['sky', 'haze', 'light', 'shade', 'ground', 'groundShade', 'ribbon', 'ribbonShade', 'second', 'secondShade'];

const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const linear = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const spline = (P, t) => { const n = P.length - 1, i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i, g = (k) => P[clamp(k, 0, n)], [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; return [0, 1].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3)); };
const frame = () => new Promise((ok) => requestAnimationFrame(ok));

export class Stage {
  constructor(canvas, look, opts = {}) {
    this.canvas = canvas; this.look = look; this.reduced = !!opts.reduced; this.locked = opts.quality != null;
    this.level = this.locked ? clamp(opts.quality, 0, LEVELS.length - 1) : matchMedia('(pointer: coarse)').matches ? 1 : 0;
    this.P = { x: .75, y: .5, px: .75, py: .5, vx: 0, vy: 0, on: false, ink: 0 }; this.lean = [0, 0]; this.leanT = [0, 0]; this.sink = 0;
    this.waves = [0, 1, 2].map(() => ({ x: 0, y: 0, z: 0, w: 0, reach: .4 })); this.clear = [-900, -900, 0, 9999]; this.feather = 200; this.head = 60;
    this.t = 0; this.wet = 0; this.running = false; this.awake = false; this.baked = false; this.gaps = [];
    this.stats = { programs: 0, world: 0, paint: 0, layers: 0, frames: 0 };
  }

  async init() {
    const gl = this.gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no WebGL 2');
    let who = String(gl.getParameter(gl.RENDERER)); if (/^WebKit/.test(who)) { const x = gl.getExtension('WEBGL_debug_renderer_info'); if (x) who = String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)); }
    if (!this.locked && /swiftshader|llvmpipe|software|basic render/i.test(who)) this.level = LEVELS.length - 1; // no GPU at all: smallest sheet from the start
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no float targets');
    if (!this.bound) { this.bound = true;
      this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.sleep(); this.lost = true; this.baked = false; document.documentElement.classList.add('no-gl'); });
      this.canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.set = null; this.init().then(() => { document.documentElement.classList.remove('no-gl'); if (this.running) this.wake(); }, () => {}); }); }
    gl.bindVertexArray(gl.createVertexArray());
    await this.compile({ noise: NOISE, world: WORLD, paint: PAINT, layers: LAYERS, depth: DEPTH, trail: TRAIL, composite: COMPOSITE });
    this.noise = this.target(512, 512, [gl.RGBA8], { repeat: true, mip: true }); this.pass('noise', this.noise, {}); gl.bindTexture(gl.TEXTURE_2D, this.noise.tex[0]); gl.generateMipmap(gl.TEXTURE_2D);
    this.trail = [0, 1].map(() => this.target(320, 200, [gl.RGBA16F])); this.trail.forEach((t) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); });
    const L = this.look, pal = KEYS.map((k) => linear(L.pigments[k])); this.color = { uPal: pal.flat(), uPaper: linear(L.paper), uInkC: linear(L.ink), uChalk: [1, 1, 1], uRidge: pal[6] };
    await this.bake(); return this;
  }

  /* ---------------------------------------------------------------- GL plumbing */
  // Seven small programs, linked together. With KHR_parallel_shader_compile the driver does it on its own threads.
  async compile(list) {
    const gl = this.gl, par = gl.getExtension('KHR_parallel_shader_compile'), sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, vs = sh(gl.VERTEX_SHADER, VERT);
    const jobs = Object.entries(list).map(([name, src]) => { const p = gl.createProgram(), fs = sh(gl.FRAGMENT_SHADER, src); gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p); return { name, p, fs }; });
    if (par) while (!jobs.every((j) => gl.getProgramParameter(j.p, par.COMPLETION_STATUS_KHR))) await new Promise((r) => setTimeout(r, 12));
    this.prog = {}; for (const { name, p, fs } of jobs) {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${name}: ${gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(p)}`);
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), key = a.name.replace('[0]', ''); u[key] = { at: gl.getUniformLocation(p, a.name), type: a.type }; } this.prog[name] = { p, u }; this.stats.programs++;
      if (!par) await new Promise((r) => setTimeout(r));
    }
  }
  target(w, h, formats, { repeat, mip } = {}) {
    const gl = this.gl, fb = gl.createFramebuffer(), tex = formats.map((f) => { const t = gl.createTexture(), wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, f, w, h); [[gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); return t; });
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); tex.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers(tex.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return { fb, tex, w, h };
  }
  free(t) { if (t) { t.tex.forEach((x) => this.gl.deleteTexture(x)); this.gl.deleteFramebuffer(t.fb); } }
  pass(name, to, values, strip) {
    const gl = this.gl, { p, u } = this.prog[name], w = to ? to.w : this.canvas.width, h = to ? to.h : this.canvas.height; let unit = 0; gl.useProgram(p);
    for (const k in u) { const v = values[k]; if (v == null) continue; const { at, type } = u[k];
      if (type === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(at, unit++); }
      else if (type === gl.FLOAT) gl.uniform1f(at, v); else if (type === gl.FLOAT_VEC2) gl.uniform2fv(at, v); else if (type === gl.FLOAT_VEC3) gl.uniform3fv(at, v); else if (type === gl.FLOAT_VEC4) gl.uniform4fv(at, v); else if (type === gl.FLOAT_MAT3) gl.uniformMatrix3fv(at, false, v); else gl.uniform1i(at, v); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fb : null); gl.viewport(0, 0, w, h);
    if (strip) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, strip[0], w, strip[1]); } gl.drawArrays(gl.TRIANGLES, 0, 3); if (strip) gl.disable(gl.SCISSOR_TEST);
  }

  // A heavy pass goes out in bands, and each band has to finish before the next is sent. A fast GPU takes the sheet in
  // a few frames. A slow one gets thinner bands, so the page never waits behind a queue of drawing.
  async bands(name, to, values, live) {
    const gl = this.gl; let y = 0, rows = Math.ceil(to.h / 10);
    while (y < to.h) {
      const n = Math.min(rows, to.h - y); this.pass(name, to, values, [y, n]); const done = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
      let waits = 0; do { await frame(); waits++; if (!live()) return false; } while (done && gl.getSyncParameter(done, gl.SYNC_STATUS) !== gl.SIGNALED && waits < 900);
      gl.deleteSync(done); y += n; rows = waits < 2 ? rows * 2 : waits < 4 ? rows : Math.max(8, Math.round(rows * 3 / waits));
    }
    return true;
  }

  /* ---------------------------------------------------------------- bake */
  // Where the sheet must stay bare (CSS px, y down) so type never sits on a drawing.
  setClear(x0, y0, x1, y1, feather, head) { this.clear = [x0, y0, x1, y1]; this.feather = feather; this.head = head; }

  async bake() {
    if (this.lost || !this.prog) return; const job = this.job = {}, gl = this.gl, box = this.canvas.parentElement, w = Math.max(320, box.clientWidth), h = Math.max(320, box.clientHeight), L = LEVELS[this.level], area = w * h;
    const pr = Math.min(devicePixelRatio || 1, L.pr, Math.sqrt(L.px / area)), W = Math.round(w * pr), H = Math.round(h * pr), m = Math.round(MARGIN * pr), lw = W + 2 * m, lh = H + 2 * m, ws = Math.min(pr, Math.sqrt(L.w / area), 1.5), gw = Math.round(lw / pr * ws), gh = Math.round(lh / pr * ws);
    const tall = w / h < .82, V = { ...VIEW, ...(tall ? TALL : h < 500 ? LOW : null) }, asp = w / h, F = unit(V.ta.map((v, i) => v - V.ro[i])), R = unit(cross(F, [0, 1, 0])), U = cross(R, F), fov = Math.tan(V.fov * Math.PI / 360), shift = [-(V.at[0] * 2 - 1) * asp, -(V.at[1] * 2 - 1)];
    const c = [-R[2], -U[2], -F[2]], vp = [((c[0] / c[2] / fov - shift[0]) / asp + 1) / 2, (c[1] / c[2] / fov - shift[1] + 1) / 2];
    const next = { w: W, h: H, pr, tall, asp, ext: [lw / W, lh / H, m / W, m / H] }, G = this.target(gw, gh, [gl.RGBA16F, gl.RGBA16F, gl.RGBA16F]), O = this.target(lw, lh, [gl.RGBA16F, gl.RGBA16F]); next.layers = this.target(lw, lh, [gl.RGBA8, gl.RGBA8, gl.RGBA8, gl.RGBA8]); next.depth = this.target(96, 64, [gl.RGBA16F]);
    const u = { ...this.color, uExt: next.ext, uRo: V.ro, uSun: unit(V.sun), uCam: [...R, ...U, ...F], uFov: fov, uAspect: asp, uTime: V.moment, uFar: V.far, uShift: shift, uZero: 0, uCourse: V.course, uFocal: V.focal, uCover: V.cover, uVP: vp, tNoise: this.noise.tex[0], tG0: G.tex[0], tG1: G.tex[1], tG2: G.tex[2], tPaint: O.tex[0], tDab: O.tex[1], uPR: [lw, lh], uScale: pr * (w < 700 ? .72 : 1), uRes: [W, H], uGRes: [gw, gh], uDpr: pr, uSpacing: 5.4, uClear: this.clear, uFeather: this.feather, uHead: this.head };
    const live = () => !this.lost && this.job === job;
    for (const [name, to] of [['world', G], ['paint', O], ['layers', next.layers], ['depth', next.depth]]) { if (!await this.bands(name, to, u, live)) { [G, O, next.layers, next.depth].forEach((t) => this.lost || this.free(t)); return; } if (name in this.stats) this.stats[name]++; }
    this.free(G); this.free(O); if (this.set) { this.free(this.set.layers); this.free(this.set.depth); }
    this.set = next; this.canvas.width = W; this.canvas.height = H; this.baked = true; if (this.reduced) { this.t = 99; } this.compose(0); if (this.running) this.wake();
  }
  // A phone's address bar changes the window but not the sheet: only a real change of size is worth a new bake.
  resize() { const b = this.canvas.parentElement; if (!this.set || this.lost) return; if (Math.abs(b.clientWidth * this.set.pr - this.set.w) > 2 || Math.abs(b.clientHeight * this.set.pr - this.set.h) > 2) this.bake(); }

  /* ---------------------------------------------------------------- input */
  move(x, y) { const P = this.P; if (!P.on) { P.px = x; P.py = y; } P.x = x; P.y = y; P.on = true; this.leanT = [(x - .5) * -.020, (y - .5) * -.014]; this.wake(); }
  splash(x, y, reach = .36, w = 1.1) { if (this.reduced || !this.baked) return; const v = this.waves.reduce((a, b) => (a.w <= 0 ? a : b.w <= 0 ? b : a.z > b.z ? a : b)); Object.assign(v, { x, y, z: .01, w, reach }); this.wake(); }
  recede(k) { this.sink = k * .016; this.wake(); }

  /* ---------------------------------------------------------------- loop */
  start() { if (this.running) return; this.running = true; this.wake(); }
  stop() { this.running = false; this.sleep(); }
  sleep() { this.awake = false; cancelAnimationFrame(this.raf); }
  wake() { if (this.reduced || this.awake || !this.running || !this.baked || this.lost) return; this.awake = true; this.last = performance.now(); this.gaps.length = 0; const loop = (now) => { if (!this.awake) return; this.raf = requestAnimationFrame(loop); this.tick(now); }; this.raf = requestAnimationFrame(loop); }

  tick(now) {
    const gap = now - this.last, dt = clamp(gap / 1000, 0, .05), P = this.P; this.last = now; this.t += dt; if (this.t > 5) this.govern(gap);
    // The opening: pencil, ribbon, one stroke, one bloom. A hand on the pointer takes over at once.
    let seg = [P.px, P.py, P.x, P.y]; const G = this.set.tall ? GESTURE_TALL : GESTURE, g0 = 1.15, g1 = 2.35, own = P.on && Math.hypot(P.x - P.px, P.y - P.py) > 1e-4;
    if (this.t > g0 && this.t - dt < g1 && !own) { const a = spline(G, clamp((this.t - dt - g0) / (g1 - g0), 0, 1)), b = spline(G, clamp((this.t - g0) / (g1 - g0), 0, 1)); seg = [...a, ...b]; P.vx = (b[0] - a[0]) / Math.max(dt, .004); P.vy = (b[1] - a[1]) / Math.max(dt, .004); P.ink = .74 + .24 * Math.sin(this.t * 7.5); }
    else { P.vx = damp(P.vx, (P.x - P.px) / Math.max(dt, .004), 14, dt); P.vy = damp(P.vy, (P.y - P.py) / Math.max(dt, .004), 14, dt); P.ink = P.on ? Math.min(1, Math.hypot((P.x - P.px) * this.set.asp, P.y - P.py) * 60) : 0; }
    if (!this.opened && this.t > 2.2) { this.opened = true; const { focal: f, bloom } = this.set.tall ? TALL : VIEW; this.splash(f[0], f[1], bloom, .8); }
    this.waves.forEach((w) => { if (w.w > 0) { w.z += dt * (.95 - Math.min(.55, w.z * .7)); if (w.z > w.reach + .12) w.w = Math.max(0, w.w - dt * 4); } });
    this.lean = this.lean.map((v, i) => damp(v, this.leanT[i], 5, dt)); this.wet = P.ink > .02 || this.waves.some((w) => w.w > 0) ? 1 : this.wet * Math.exp(-dt * 2.6);
    this.compose(dt, seg); P.px = P.x; P.py = P.y;
    const still = this.t > 3.4 && this.wet < .012 && P.ink < .02 && Math.hypot(P.vx, P.vy) < .004 && this.lean.every((v, i) => Math.abs(v - this.leanT[i]) < 2e-5); if (still) this.sleep();
  }

  compose(dt, seg) {
    const S = this.set, P = this.P, t = this.t, [a, b] = this.trail, tau = Math.PI * 2; if (!S) return;
    if (dt) { this.pass('trail', b, { tTrail: a.tex[0], uSeg: seg, uInk: P.ink, uVel: [clamp(P.vx * .8, -1, 1), clamp(P.vy * .8, -1, 1)], uKeep: Math.exp(-dt * .028), uDry: Math.exp(-dt * 2.6), uRad: (S.tall ? .046 : .056) * (1 + Math.min(.5, Math.hypot(P.vx, P.vy) * .16)), uAspect: S.asp, uWave: this.waves.flatMap((w) => [w.x, w.y, w.z, w.w]), uReach: this.waves.map((w) => w.reach) }); this.trail = [b, a]; }
    const L = S.layers.tex, w = this.waves.find((x) => x.w > 0), key = unit([-.55 + this.lean[0] * -34, .62 + this.lean[1] * -26, .62]), v = Math.min(1, Math.hypot(P.vx, P.vy) * .8);
    this.pass('composite', null, { ...this.color, tInk: L[0], tTone: L[1], tOil: L[2], tRel: L[3], tTrail: this.trail[0].tex[0], tDepth: S.depth.tex[0], tNoise: this.noise.tex[0], uExt: S.ext, uRes: [S.w, S.h], uDpr: S.pr, uAspect: S.asp, uReveal: smooth(0, 1.9, t), uGrow: smooth(.55, 2.5, t), uLean: [this.lean[0], this.lean[1] - this.sink], uKey: key, uRing: w ? [w.x, w.y, w.z, Math.min(1, w.w) * smooth(w.reach + .1, w.reach * .5, w.z)] : [0, 0, 9, 0], uLens: [P.x, P.y, clamp(P.vx * .5, -1, 1) * v, clamp(P.vy * .5, -1, 1) * v] });
    this.stats.frames++;
  }

  // If the display can't keep up, drop to a smaller sheet, once per level, and never climb back.
  govern(ms) { if (this.locked || ms > 250) return; const g = this.gaps; g.push(ms); if (g.length < 60) return; const med = g.slice().sort((a, b) => a - b)[30]; g.length = 0; if (med > 21 && this.level < LEVELS.length - 1) { this.level++; this.bake(); } }
}
