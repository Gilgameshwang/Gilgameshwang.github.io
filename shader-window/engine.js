/* The atelier's engine: one WebGL2 canvas, no library.

     bake    world → paint → layers → near      once per drawing and size, in bands so nothing stalls
     frame   trail → composite                  only while the brush, a wave or the opening is moving

   When nothing moves the loop stops itself and the last picture stays on screen, with its baked layers in memory.
   The corridor always goes first: `cfg.busy()` is true while it is drawing, and then this engine draws nothing, so
   only one WebGL context works in any frame. `cfg.mark()` records every frame for the ?perf readout to check. */
import { VERT, NOISE, WORLD, PAINT, LAYERS, NEAR, TRAIL, COMPOSITE, MAX_PARTS } from "./glsl.js?v=20261227v42";
import { PALETTE, PIGMENTS, buildScene, pick, spanFor, depthRange } from "./scene.js?v=20261227v42";

const MARGIN = 20; // css px of drawing beyond every edge, so leaning the layers never runs out of picture
const LEVELS = [ // sheet pixel ratio, sheet pixel budget, ray traced pixel budget
  { pr: 2, px: 2.6e6, w: 2.6e6 }, { pr: 1.5, px: 1.7e6, w: 1.7e6 }, { pr: 1, px: 1.0e6, w: 1.0e6 }, { pr: .8, px: .5e6, w: .4e6 }
];
const LOOK = { ground: "#2c2723", deep: "#14110f", chalk: "#f0e6d6", mark: "#ffb45e" }, KEEP = (px) => (px > 1.1e6 ? 3 : 6); // baked drawings held at once: all six on a sheet of normal size, about 9 MB each
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const linear = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const spline = (P, t) => { const n = P.length - 1, i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i, g = (k) => P[clamp(k, 0, n)], [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; return [0, 1].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3)); };
const frame = () => new Promise((ok) => requestAnimationFrame(ok));
const G0 = 1.15, G1 = 3.0; // when the guided stroke starts and ends, in seconds after the drawing appears

export class Engine {
  constructor(cfg) {
    this.cfg = cfg; this.canvas = cfg.canvas; this.reduced = !!cfg.reduced; this.locked = cfg.quality != null; this.level = this.locked ? clamp(cfg.quality, 0, LEVELS.length - 1) : matchMedia("(pointer: coarse)").matches ? 1 : 0;
    this.P = { x: .5, y: .5, px: .5, py: .5, vx: 0, vy: 0, on: false, ink: 0, show: 0 }; this.lean = [0, 0]; this.leanT = [0, 0]; this.waves = [0, 1, 2].map(() => ({ x: 0, y: 0, z: 0, w: 0, reach: .4 }));
    this.chan = { line: 1, depth: 0, paint: 1 }; this.on = [1, 0, 1]; this.t = 0; this.wet = 0; this.running = false; this.awake = false; this.sheets = new Map(); this.gaps = []; this.pace = []; this.gpu = []; this.waits = [];
    this.stats = { programs: 0, bakes: 0, frames: 0, yields: 0 };
  }

  /* Compiles and links every program, then resolves. Called at boot, before anything has been painted. */
  async init() {
    const gl = this.gl = this.canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" }); if (!gl) throw new Error("no WebGL 2");
    let who = String(gl.getParameter(gl.RENDERER)); if (/^WebKit/.test(who)) { const x = gl.getExtension("WEBGL_debug_renderer_info"); if (x) who = String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)); } this.renderer = who;
    this.soft = /swiftshader|llvmpipe|software|basic render/i.test(who); if (!this.locked && this.soft) this.level = LEVELS.length - 1; // no GPU at all: smallest sheet from the start
    if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) throw new Error("no float targets"); this.timer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
    if (!this.bound) { this.bound = true;
      this.canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.sleep(); this.lost = true; this.sheets.clear(); this.set = null; this.waits = []; this.cfg.onLost(true); });
      this.canvas.addEventListener("webglcontextrestored", () => { this.lost = false; this.init().then(() => { this.cfg.onLost(false); if (this.want) this.load(...this.want); }, () => {}); }); }
    gl.bindVertexArray(gl.createVertexArray()); this.ubo = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo); gl.bufferData(gl.UNIFORM_BUFFER, MAX_PARTS * 64, gl.DYNAMIC_DRAW);
    await this.compile({ noise: NOISE, world: WORLD, paint: PAINT, layers: LAYERS, near: NEAR, trail: TRAIL, composite: COMPOSITE });
    this.noise = this.target(512, 512, [gl.RGBA8], { repeat: true, mip: true }); this.pass("noise", this.noise, {}); gl.bindTexture(gl.TEXTURE_2D, this.noise.tex[0]); gl.generateMipmap(gl.TEXTURE_2D);
    this.trail = [0, 1].map(() => this.target(320, 180, [gl.RGBA16F])); this.wipe(); this.color = { uPal: PALETTE, uGround: linear(LOOK.ground), uDeep: linear(LOOK.deep), uChalk: linear(LOOK.chalk), uMark: linear(LOOK.mark), uRidge: linear(PIGMENTS.vermilion[0]) };
    this.warm(); return this;
  }
  // Some drivers finish a program only when it first draws into a given kind of target. Do that now, on a few pixels.
  warm() {
    const gl = this.gl, G = this.target(4, 4, [gl.RGBA16F, gl.RGBA16F, gl.RGBA16F]), O = this.target(4, 4, [gl.RGBA16F, gl.RGBA16F]), L = this.target(4, 4, [gl.RGBA8, gl.RGBA8, gl.RGBA8, gl.RGBA8]), N = this.target(4, 4, [gl.RGBA16F]), n = this.noise.tex[0], id = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    const u = { ...this.color, uExt: [1, 1, 0, 0], uTa: [0, 0, 0], uCam: id, uSpan: 1, uDist: 1, uPersp: 0, uAspect: 1, uN: 0, uZero: 0, uSun: [0, 1, 0], uRes: [4, 4], uGRes: [4, 4], uPR: [4, 4], uScale: 1, uDepth: [0, 1], uFocal: [0, 0], uDpr: 1, uSpacing: 5, tShape: n, tAtlas: n, tNoise: n, tG0: G.tex[0], tG1: G.tex[1], tG2: G.tex[2], tPaint: O.tex[0], tDab: O.tex[1] };
    this.pass("world", G, u); this.pass("paint", O, u); this.pass("layers", L, u); this.pass("near", N, u); this.canvas.width = this.canvas.height = 4;
    this.pass("composite", null, { ...u, tInk: L.tex[0], tTone: L.tex[1], tOil: L.tex[2], tRel: L.tex[3], tTrail: this.trail[0].tex[0], tNear: N.tex[0], uKey: [0, 0, 1], uOn: [1, 1, 1], uLean: [0, 0], uReveal: 1, uRing: [0, 0, 9, 0], uLens: [0, 0, 0, 0], uPtr: [0, 0, 0, 0] }); [G, O, L, N].forEach((t) => this.free(t)); gl.flush();
  }

  /* ---------------------------------------------------------------- GL plumbing */
  // Seven small programs, linked together. With KHR_parallel_shader_compile the driver does it on its own threads.
  async compile(list) {
    const gl = this.gl, par = gl.getExtension("KHR_parallel_shader_compile"), sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, vs = sh(gl.VERTEX_SHADER, VERT);
    const jobs = Object.entries(list).map(([name, src]) => { const p = gl.createProgram(), fs = sh(gl.FRAGMENT_SHADER, src); gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p); return { name, p, fs }; });
    if (par) while (!jobs.every((j) => gl.getProgramParameter(j.p, par.COMPLETION_STATUS_KHR))) await new Promise((r) => setTimeout(r, 8));
    this.prog = {}; for (const { name, p, fs } of jobs) {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${name}: ${gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(p)}`);
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), at = gl.getUniformLocation(p, a.name); if (at) u[a.name.replace("[0]", "")] = { at, type: a.type }; }
      const b = gl.getUniformBlockIndex(p, "Parts"); if (b !== gl.INVALID_INDEX) gl.uniformBlockBinding(p, b, 0); this.prog[name] = { p, u }; this.stats.programs++; if (!par) await new Promise((r) => setTimeout(r));
    }
  }
  target(w, h, formats, { repeat, mip } = {}) {
    const gl = this.gl, fb = gl.createFramebuffer(), tex = formats.map((f) => { const t = gl.createTexture(), wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, f, w, h); [[gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); return t; });
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); tex.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers(tex.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return { fb, tex, w, h };
  }
  upload(src, w, h) { // a canvas, or bytes for a one-channel field
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); if (w) { gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, w, h); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RED, gl.UNSIGNED_BYTE, src); } else { gl.texStorage2D(gl.TEXTURE_2D, 5, gl.RGBA8, src.width, src.height); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); }
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, w ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); return t;
  }
  free(t) { if (t) { t.tex.forEach((x) => this.gl.deleteTexture(x)); this.gl.deleteFramebuffer(t.fb); } }
  wipe() { const gl = this.gl; this.trail.forEach((t) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }); }
  pass(name, to, values, strip) {
    const gl = this.gl, { p, u } = this.prog[name], w = to ? to.w : this.canvas.width, h = to ? to.h : this.canvas.height; let slot = 0; gl.useProgram(p); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.ubo);
    for (const k in u) { const v = values[k]; if (v == null) continue; const { at, type } = u[k];
      if (type === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(at, slot++); }
      else if (type === gl.FLOAT) gl.uniform1f(at, v); else if (type === gl.FLOAT_VEC2) gl.uniform2fv(at, v); else if (type === gl.FLOAT_VEC3) gl.uniform3fv(at, v); else if (type === gl.FLOAT_VEC4) gl.uniform4fv(at, v); else if (type === gl.FLOAT_MAT3) gl.uniformMatrix3fv(at, false, v); else gl.uniform1i(at, v); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fb : null); gl.viewport(0, 0, w, h);
    if (strip) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, strip[0], w, strip[1]); } gl.drawArrays(gl.TRIANGLES, 0, 3); if (strip) gl.disable(gl.SCISSOR_TEST);
  }

  // A heavy pass goes out in bands, and each band has to finish before the next is sent. A fast GPU takes the sheet in
  // a few frames. A slow one gets thinner bands. While the corridor is moving nothing is sent at all, and once the room
  // is left the bake waits where it is, without a timer.
  async bands(name, to, values, live) {
    const gl = this.gl; let y = 0, rows = Math.ceil(to.h / 8);
    while (y < to.h) {
      do { if (!this.running) await new Promise((r) => { this.go = r; }); await frame(); if (!live()) return false; } while (!this.running || this.cfg.busy() || document.hidden); this.cfg.mark();
      gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo); const n = Math.min(rows, to.h - y); this.pass(name, to, values, [y, n]); const done = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
      let waits = 0; do { if (this.running) await frame(); else await new Promise((r) => setTimeout(r, 30)); waits++; if (!live()) return false; } while (done && gl.getSyncParameter(done, gl.SYNC_STATUS) !== gl.SIGNALED && waits < 900);
      gl.deleteSync(done); y += n; rows = waits < 2 ? rows * 2 : waits < 4 ? rows : Math.max(8, Math.round(rows * 3 / waits));
    }
    return true;
  }

  /* ---------------------------------------------------------------- drawings */
  // key names a drawing. A drawing that was shown recently comes back without a bake.
  async load(key, spec, env, quiet) {
    this.want = [key, spec, env, true]; if (this.lost || !this.prog) return false; const job = this.job = {}, live = () => !this.lost && this.job === job, box = this.canvas.parentElement; if (!box || !box.clientWidth) return false;
    const w = box.clientWidth, h = box.clientHeight, L = LEVELS[this.level], pr = Math.min(devicePixelRatio || 1, L.pr, Math.sqrt(L.px / (w * h))), id = key + "@" + Math.round(w * pr) + "x" + Math.round(h * pr); if (this.set && this.set.id === id && this.set.id === this.shown) return true;
    let set = this.sheets.get(id); this.baking = false; if (this.go) { this.go(); this.go = null; }     // a drawing that was asked for earlier gives way here
    if (!set) { this.baking = true; this.cfg.onState("bake"); const scene = await buildScene(spec, env); if (!live()) return false; set = await this.bake(scene, id, w, h, pr, L, live); if (this.job === job) this.baking = false; if (!set || this.job !== job) return false; }
    this.sheets.delete(id); this.sheets.set(id, set); for (const [k, s] of this.sheets) { if (this.sheets.size <= KEEP(set.w * set.h)) break; this.free(s.layers); this.free(s.near); this.sheets.delete(k); }
    const same = quiet && this.set && this.set.key === key; set.key = key; this.set = set; this.shown = id; this.canvas.width = set.w; this.canvas.height = set.h; this.canvas.classList.add("is-drawn"); if (!same) { this.wipe(); this.t = this.reduced ? 99 : 0; this.own = false; this.wet = 0; this.waves.forEach((v) => { v.w = 0; }); this.gone = null; }
    if (this.reduced) this.still(); else { this.compose(0); if (this.running) this.wake(); } this.cfg.onState("ready"); return true;
  }
  async bake(scene, id, w, h, pr, L, live) {
    const gl = this.gl, W = Math.round(w * pr), H = Math.round(h * pr), m = Math.round(MARGIN * pr), lw = W + 2 * m, lh = H + 2 * m, asp = w / h, ws = clamp(Math.sqrt(L.w / (lw * lh)), .5, 1.5), gw = Math.round(lw * ws), gh = Math.round(lh * ws), C = scene.cam, span = spanFor(C, asp), range = depthRange(C, asp);
    const next = { id, scene, w: W, h: H, pr, asp, cssW: w, cssH: h, ext: [lw / W, lh / H, m / W, m / H] }, G = this.target(gw, gh, [gl.RGBA16F, gl.RGBA16F, gl.RGBA16F]), O = this.target(lw, lh, [gl.RGBA16F, gl.RGBA16F]); next.layers = this.target(lw, lh, [gl.RGBA8, gl.RGBA8, gl.RGBA8, gl.RGBA8]); next.near = this.target(96, 54, [gl.RGBA16F]);
    const atlas = this.upload(scene.atlas), field = this.upload(scene.field, scene.fw, scene.fh); gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, scene.data);
    const u = { ...this.color, uPal: scene.pal, uExt: next.ext, uTa: C.ta, uCam: [...C.R, ...C.U, ...C.F], uSpan: span, uDist: C.dist, uPersp: C.persp, uAspect: asp, uN: scene.count, uZero: 0, uSun: unit(C.sun || [-.62, .78, .34]), uFocal: scene.focal, uDepth: range, tShape: field, tAtlas: atlas, tNoise: this.noise.tex[0], tG0: G.tex[0], tG1: G.tex[1], tG2: G.tex[2], tPaint: O.tex[0], tDab: O.tex[1], uPR: [lw, lh], uScale: pr * clamp(w / 1000, .55, 1.05), uRes: [W, H], uGRes: [gw, gh], uDpr: pr, uSpacing: 5.4 };
    let ok = true; for (const [name, to] of [["world", G], ["paint", O], ["layers", next.layers], ["near", next.near]]) { ok = await this.bands(name, to, u, live); if (!ok) break; }
    if (!this.lost) { this.free(G); this.free(O); gl.deleteTexture(atlas); gl.deleteTexture(field); if (!ok) { this.free(next.layers); this.free(next.near); } } if (!ok) return null; next.key = id; this.sheets.set(id, next); this.stats.bakes++; return next;
  }
  // Only a real change of size is worth a new bake.
  resize() { const b = this.canvas.parentElement; if (!this.set || this.lost || !this.want || !b || !b.clientWidth) return; if (this.set.key !== this.want[0]) { this.load(...this.want); return; } if (Math.abs(b.clientWidth - this.set.cssW) > 2 || Math.abs(b.clientHeight - this.set.cssH) > 2) { this.want[3] = true; this.load(...this.want); } }

  /* ---------------------------------------------------------------- input */
  move(x, y, ink = true) { const P = this.P; if (!P.on) { P.px = x; P.py = y; } P.x = x; P.y = y; P.on = true; P.paint = ink; this.own = true; this.leanT = [(x - .5) * -.022, (y - .5) * -.016]; this.wake(); }
  leave() { this.P.on = false; this.leanT = [0, 0]; this.wake(); }
  splash(x, y, reach = .36, w = 1.1) { if (this.reduced || !this.set) return; this.own = true; const v = this.waves.reduce((a, b) => (a.w <= 0 ? a : b.w <= 0 ? b : a.z > b.z ? a : b)); Object.assign(v, { x, y, z: .01, w, reach }); this.wake(); }
  clear() { if (!this.set) return; this.own = true; this.waves.forEach((v) => { v.w = 0; }); if (this.reduced) { this.wipe(); this.compose(0); return; } this.gone = .001; this.wake(); }
  channel(name, on) { this.chan[name] = on ? 1 : 0; if (this.reduced) { this.on = [this.chan.line, this.chan.depth, this.chan.paint]; if (this.set) this.compose(0); } else this.wake(); }
  under(x, y) { return this.set ? pick(this.set.scene, x, y, this.set.asp) : null; }

  /* ---------------------------------------------------------------- loop */
  start() { this.running = true; if (this.go) { this.go(); this.go = null; } if (this.set && !this.reduced) this.wake(); }
  stop() { this.running = false; this.sleep(); }
  sleep() { if (this.awake) { this.awake = false; cancelAnimationFrame(this.raf); this.pace.length = 0; this.cfg.onState("rest"); } }
  wake() { if (this.reduced || this.awake || !this.running || !this.set || this.lost) return; this.awake = true; this.last = 0; this.gaps.length = 0; this.cfg.onState("draw"); const loop = (now) => { if (!this.awake) return; this.raf = requestAnimationFrame(loop); this.tick(now); }; this.raf = requestAnimationFrame(loop); }

  tick(now) {
    if (this.cfg.busy() || this.baking) { this.stats.yields++; this.last = 0; return; }        // the corridor has this frame
    const gap = this.last ? now - this.last : 16.7, dt = clamp(gap / 1000, .001, .05), P = this.P; this.last = now; this.t += dt; if (gap < 250) { this.pace.push(gap); if (this.pace.length > 90) this.pace.shift(); if (this.t > 5) this.govern(gap); }
    // The opening: chalk, then one guided stroke, then the brush is the visitor's. A hand on the pointer takes over at once.
    let seg = [P.px, P.py, P.x, P.y]; const G = this.set.scene.gesture;
    if (!this.own && this.t > G0 && this.t - dt < G1) { const ez = (v) => { v = clamp((v - G0) / (G1 - G0), 0, 1); return v * v * (3 - 2 * v) * .35 + v * .65; }, a = spline(G, ez(this.t - dt)), b = spline(G, ez(this.t)); seg = [...a, ...b]; P.vx = (b[0] - a[0]) / Math.max(dt, .004); P.vy = (b[1] - a[1]) / Math.max(dt, .004); P.ink = .80 + .20 * Math.sin(this.t * 7.5); this.guide = b; }
    else { this.guide = null; P.vx = damp(P.vx, (P.x - P.px) / Math.max(dt, .004), 14, dt); P.vy = damp(P.vy, (P.y - P.py) / Math.max(dt, .004), 14, dt); P.ink = P.on && P.paint !== false ? Math.min(1, Math.hypot((P.x - P.px) * this.set.asp, P.y - P.py) * 60) : 0; }
    this.waves.forEach((w) => { if (w.w > 0) { w.z += dt * (w.reach > 1 ? 2.4 : .95 - Math.min(.55, w.z * .7)); if (w.z > w.reach + .12) w.w = Math.max(0, w.w - dt * 4); } });
    if (this.gone) { this.gone += dt; if (this.gone > .7) { this.gone = null; this.wipe(); } }
    const to = [this.chan.line, this.chan.depth, this.chan.paint]; this.on = this.on.map((v, i) => Math.abs(v - to[i]) < .004 ? to[i] : damp(v, to[i], 9, dt)); P.show = damp(P.show, P.on ? 1 : 0, 12, dt); if (P.show < .01 && !P.on) P.show = 0;
    this.lean = this.lean.map((v, i) => damp(v, this.leanT[i], 5, dt)); this.wet = P.ink > .02 || this.waves.some((w) => w.w > 0) ? 1 : this.wet * Math.exp(-dt * 2.6);
    this.compose(dt, seg); P.px = P.x; P.py = P.y;
    const still = this.t > G1 + .1 && !this.gone && this.wet < .012 && P.ink < .02 && Math.hypot(P.vx, P.vy) < .004 && (P.show === 0 || P.show > .99) && this.on.every((v, i) => v === to[i]) && this.lean.every((v, i) => Math.abs(v - this.leanT[i]) < 2e-5); if (still) this.sleep();
  }
  get rad() { const S = this.set; return .092 * clamp(1.1 - (S.cssW - 320) / 6000, .9, 1.1) * (S.asp < 1.2 ? .8 : 1); }
  brush(dt, seg, ink, vel, keep) { const S = this.set, [a, b] = this.trail, P = this.P; this.pass("trail", b, { tTrail: a.tex[0], uSeg: seg, uInk: ink, uVel: vel, uKeep: keep, uDry: Math.exp(-dt * 2.6), uRad: this.rad * (1 + Math.min(.4, Math.hypot(P.vx, P.vy) * .12)), uAspect: S.asp, uWave: this.waves.flatMap((w) => [w.x, w.y, w.z, w.w]), uReach: this.waves.map((w) => w.reach) }); this.trail = [b, a]; }
  compose(dt, seg) {
    const S = this.set, P = this.P, gl = this.gl; if (!S || this.lost) return; this.cfg.mark(); let q = null; if (dt && this.timer && this.waits.length < 3) { q = gl.createQuery(); gl.beginQuery(this.timer.TIME_ELAPSED_EXT, q); }
    if (dt) this.brush(dt, seg, P.ink, [clamp(P.vx * .8, -1, 1), clamp(P.vy * .8, -1, 1)], this.gone ? Math.exp(-dt * 7) : Math.exp(-dt * .012));
    const L = S.layers.tex, w = this.waves.find((x) => x.w > 0), key = unit([-.55 + this.lean[0] * -34, .62 + this.lean[1] * -26, .62]), v = Math.min(1, Math.hypot(P.vx, P.vy) * .8), at = this.guide || [P.x, P.y];
    this.pass("composite", null, { ...this.color, tInk: L[0], tTone: L[1], tOil: L[2], tRel: L[3], tTrail: this.trail[0].tex[0], tNear: S.near.tex[0], tNoise: this.noise.tex[0], uExt: S.ext, uRes: [S.w, S.h], uDpr: S.pr, uAspect: S.asp, uReveal: smooth(0, 1.8, this.t), uLean: this.lean, uKey: key, uOn: this.on, uRing: w ? [w.x, w.y, w.z, Math.min(1, w.w) * smooth(w.reach + .1, w.reach * .5, w.z)] : [0, 0, 9, 0], uLens: [at[0], at[1], clamp(P.vx * .5, -1, 1) * v, clamp(P.vy * .5, -1, 1) * v], uPtr: [at[0], at[1], this.guide ? .7 : P.show, this.rad * S.cssH * .55] });
    this.stats.frames++;
    if (q) { gl.endQuery(this.timer.TIME_ELAPSED_EXT); this.waits.push(q); } while (this.waits.length && gl.getQueryParameter(this.waits[0], gl.QUERY_RESULT_AVAILABLE)) { const d = this.waits.shift(); if (!gl.getParameter(this.timer.GPU_DISJOINT_EXT)) { this.gpu.push(gl.getQueryParameter(d, gl.QUERY_RESULT) / 1e6); if (this.gpu.length > 90) this.gpu.shift(); } gl.deleteQuery(d); }
  }
  // Reduced motion, or a poster: the finished picture in one go. A few broad passes and no loop.
  still() {
    const rows = this.set.asp < 1.2 ? 15 : 12, wave = (x, k) => .022 * Math.sin(x * 7 + k * 1.9) + .012 * Math.sin(x * 17 + k * 4.1); this.t = 99; this.wipe();
    for (let k = 0; k < rows; k++) { const y = .05 + .90 * k / (rows - 1), a = .015 + .03 * Math.abs(Math.sin(k * 2.3)), b = .985 - .04 * Math.abs(Math.sin(k * 1.7 + 1)), at = (i) => { const x = a + (b - a) * i / 30; return [x, y + wave(x, k)]; };
      for (let i = 0; i < 30; i++) this.brush(.001, [...at(i), ...at(i + 1)], .86 + .14 * Math.sin(i * .6 + k), [0, 0], 1); }
    this.on = [this.chan.line, this.chan.depth, this.chan.paint]; this.compose(0);
  }
  median(list) { return list.length ? list.slice().sort((a, b) => a - b)[list.length >> 1] : 0; }
  readout() { return { gap: this.median(this.pace), gpu: this.gpu.length ? this.median(this.gpu) : null, w: this.set ? this.set.w : 0, h: this.set ? this.set.h : 0 }; }

  // If the display can't keep up, drop to a smaller sheet, once per level, and never climb back.
  govern(ms) { if (this.locked) return; const g = this.gaps; g.push(ms); if (g.length < 60) return; const med = this.median(g); g.length = 0; if (med > 21 && this.level < LEVELS.length - 1) { this.level++; this.want[3] = true; this.shown = null; this.load(...this.want); } }
}

window.SNShaderWindow = { create: (cfg) => new Engine(cfg) };
window.dispatchEvent(new Event("snshader"));
