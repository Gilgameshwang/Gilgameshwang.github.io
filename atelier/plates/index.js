/*
 * Plates: what a project looks like on the right-hand sheet. The shaders never know which kind they are painting.
 *
 *   stage: { image: 'media/shot.png' }                          any picture. depth: a matching depth map, optional
 *   stage: { video: 'media/clip.mp4', poster: 'media/clip.jpg' }  any clip, framed and played live
 *   stage: { plate: 'score' }                                   a drawing from this folder (default export: draw + state)
 *   stage: { plate: { nodes: [...], links: [...] } }            a diagram described in data, see diagram.js
 *   nothing at all                                              a specimen sheet set from the project's own title and facts
 *
 * Pigments may be left out: they are then picked from the picture. fit: 'cover' | 'contain', at: [x, y] crop centre.
 */
import { Kit, W, H, clamp } from './kit.js';

const PIG = ['sky', 'haze', 'light', 'shade', 'ground', 'groundShade', 'ribbon', 'ribbonShade', 'second', 'secondShade'];
const DEFAULT = { sky: '#4a7fb0', haze: '#f6dca8', light: '#f0b98a', shade: '#2f3f66', ground: '#e0b872', groundShade: '#2c4258', ribbon: '#de3a1a', ribbonShade: '#86152b', second: '#f0b030', secondShade: '#7c3a2c' };
const image = (src) => new Promise((ok) => { const i = new Image(); i.decoding = 'async'; i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = () => { console.warn('Plate image missing:', src); ok(null); }; i.src = src; });

/** A ten-tube palette from any picture: cluster 40 × 40 samples, then cast the clusters by lightness and chroma. */
export function palette(src) {
  const c = document.createElement('canvas'), n = 40; c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, n, n); const d = g.getImageData(0, 0, n, n).data, px = [], L = [];
  for (let i = 0; i < d.length; i += 4) { px.push([d[i], d[i + 1], d[i + 2]]); L.push((d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114) / 255); }
  let k = Array.from({ length: 8 }, (_, i) => px[Math.floor((i + .5) / 8 * px.length)].slice()); for (let it = 0; it < 7; it++) { const s = k.map(() => [0, 0, 0, 0]); px.forEach((p) => { let b = 0, bd = 1e9; k.forEach((q, i) => { const e = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (e < bd) { bd = e; b = i; } }); const t = s[b]; t[0] += p[0]; t[1] += p[1]; t[2] += p[2]; t[3]++; }); k = s.map((t, i) => (t[3] ? [t[0] / t[3], t[1] / t[3], t[2] / t[3]] : k[i])); }
  const lum = (p) => p[0] * .299 + p[1] * .587 + p[2] * .114, sat = (p) => Math.max(...p) - Math.min(...p), warm = (p) => p[0] - p[2], hex = (p, m = 1, a = 0) => '#' + p.map((v) => Math.round(clamp(v * m + a, 0, 255)).toString(16).padStart(2, '0')).join(''), by = (f) => k.slice().sort((a, b) => f(b) - f(a)), lt = by(lum), st = by(sat), wm = by((p) => warm(p) + sat(p) * .6), cl = by((p) => -warm(p) + sat(p) * .2);
  const sorted = L.sort((a, b) => a - b);
  return { levels: [sorted[Math.floor(L.length * .04)], Math.max(sorted[Math.floor(L.length * .94)], .35)], pigments: { sky: hex(cl[0], 1.1, 14), haze: hex(lt[0], 1.05, 12), light: hex(lt[2], 1.08, 8), shade: hex(lt[7], .9, 14), ground: hex(st[1], 1.1, 10), groundShade: hex(lt[6], .9, 10), ribbon: hex(wm[0], 1.12, 8), ribbonShade: hex(wm[0], .5), second: hex(st[0], 1.12, 8), secondShade: hex(st[0], .48) } };
}

/* ---- the three kinds of drawing that come from data alone */
const framed = (k, w0, h0) => { const s = Math.min(1080 / w0, 900 / h0), w = w0 * s, h = h0 * s; return [(W - w) / 2, (H - h) / 2 - 10, w, h]; };
const picture = (p) => ({
  levels: null, draw(k) {
    const i = p.image, c = p.cfg, d = p.depthMap; if (!i) return; const cover = c.fit === 'cover', at = c.at || [.5, .5]; let x, y, w, h;
    if (cover) { const [rx, ry, rw, rh] = p.sheet(), s = Math.max(rw / i.width, rh / i.height) * (c.zoom || 1); w = i.width * s; h = i.height * s; x = clamp(rx + rw * (c.pin ? c.pin[0] : .5) - w * at[0], rx + rw - w, rx); y = clamp(ry + rh * (c.pin ? c.pin[1] : .5) - h * at[1], ry + rh - h, ry); }
    else { [x, y, w, h] = framed(k, i.width, i.height); k.guide(x, y, x + w, y); k.guide(x, y + h, x + w, y + h); k.guide(x, y, x, y + h); k.guide(x + w, y, x + w, y + h); k.slab(x, y, w, h, 16, '#ffffff', { z: .6 }); }
    k.c.imageSmoothingQuality = 'high'; k.c.drawImage(i, x, y, w, h); if (d) { k.a.drawImage(d, x, y, w, h); } else k.a.fillStyle = 'rgb(128,0,0)'; if (d) { k.a.globalCompositeOperation = 'multiply'; k.a.fillStyle = 'rgb(255,0,0)'; k.a.fillRect(x, y, w, h); k.a.globalCompositeOperation = 'source-over'; } else k.a.clearRect(x, y, w, h);
    if (!cover) k.rect(x, y, w, h, { stroke: true, lw: 2.4 });
  }
});
const clip = (p) => { let box = [60, 190, 1080, 607.5]; return { draw(k) { const v = p.poster; box = framed(k, v ? v.width : 16, v ? v.height : 9); const [x, y, w, h] = box; k.guide(x, y, x + w, y); k.guide(x, y + h, x + w, y + h); k.guide(x, y, x, y + h); k.guide(x + w, y, x + w, y + h); k.slab(x - 12, y - 12, w + 24, h + 24, 18, '#e9e6de', { z: .55 }); if (v) k.c.drawImage(v, x, y, w, h); }, screens: () => [{ at: box, crop: [0, 0, 1, 1] }] }; };

export class Plate {
  constructor(project, cfg = {}, opts = {}) {
    this.project = project; this.cfg = cfg; this.canvas = document.createElement('canvas'); this.aux = document.createElement('canvas'); this.S = {}; this.goal = null; this.levels = cfg.levels || [0, 1]; this.snap = 0; this.broken = .38; this.depth = cfg.relief ?? 1; this.cover = cfg.cover ?? .34; this.k = 1; this.u = 1; this.ink = opts.ink || '#171b1e';
    this.ready = this.load().catch((e) => { console.error(e); this.art = this.art || { draw() {} }; this.pigments = this.pigments || { ...DEFAULT, ...cfg.pigments }; });
  }
  async load() {
    const c = this.cfg, kind = c.plate; let art;
    if (typeof kind === 'string') art = (await import(`./${kind}.js`)).default(this);
    else if (c.image) { [this.image, this.depthMap] = await Promise.all([image(c.image), c.depth ? image(c.depth) : null]); art = picture(this); if (this.image) { const a = palette(this.image); if (!c.levels) this.levels = a.levels; this.found = a.pigments; } this.snap = c.snap ?? .22; }
    else if (!kind && c.video) art = clip(this); else art = (await import('./diagram.js')).default(this, kind);
    if (c.poster) { this.poster = await image(c.poster); if (this.poster && !this.found && !c.pigments) this.found = palette(this.poster).pigments; }
    if (c.video && !kind) { const v = this.element = document.createElement('video'); Object.assign(v, { muted: true, loop: false, playsInline: true, preload: 'none', src: c.video }); }
    this.pigments = c.pigments = { ...DEFAULT, ...this.found, ...c.pigments }; this.art = art; if (art.load) await art.load(); this.S = { ...art.state, ...this.S }; if (this.goal) { Object.assign(this.S, this.goal.to); this.goal = null; }
    if (document.fonts) await Promise.race([Promise.all(['500 20px "JetBrains Mono"', '500 20px Fraunces', '500 20px "Instrument Sans"', '500 20px "Noto Serif SC Subset"'].map((f) => document.fonts.load(f, f.includes('SC') ? '代码' : 'Aa'))), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
  }

  /** rect: the part of the page that is baked. box: where the 1200 × 1100 board must fit. k: texels per CSS pixel. */
  layout(rect, box, k, small) {
    this.rect = rect; this.k = k; this.small = small; this.u = Math.min(box.w / W, box.h / H); this.ox = box.x + (box.w - W * this.u) / 2; this.oy = box.y + (box.h - H * this.u) * (small ? .5 : .46);
    const w = Math.round(rect.w * k), h = Math.round(rect.h * k), q = Math.min(1, 520 / rect.w) , set = (c, a, b) => { if (c.width !== a || c.height !== b) { c.width = a; c.height = b; } }; set(this.canvas, w, h); set(this.aux, Math.round(rect.w * q), Math.round(rect.h * q)); this.q = q; this.cache = {};
  }
  css(x, y) { return [this.ox + x * this.u, this.oy + y * this.u]; }
  sheet() { const { rect: r, u } = this; return [(r.x - this.ox) / u, (r.y - this.oy) / u, r.w / u, r.h / u]; } // the whole baked area, in board units
  focus() { const f = this.art && this.art.focus ? this.art.focus(this.S) : [W * .62, H * .42]; return this.css(...f); }
  uv(x, y) { const [cx, cy] = this.css(x, y), r = this.rect; return [(cx - r.x) / r.w, 1 - (cy - r.y) / r.h]; }

  /** Things that never change are drawn once and kept: k.still('base', (k) => …). */
  still(k, name, fn) {
    let e = this.cache[name]; if (!e) { const mk = (c) => { const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; return d; }, c = mk(this.canvas), a = mk(this.aux), q = this.kit(c.getContext('2d'), a.getContext('2d')); fn(q); e = this.cache[name] = [c, a]; }
    [[k.c, e[0]], [k.a, e[1]]].forEach(([g, i]) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(i, 0, 0); g.restore(); });
  }
  kit(c, a) { const r = this.rect; [[c, this.k], [a, this.q]].forEach(([g, s]) => g.setTransform(s * this.u, 0, 0, s * this.u, s * (this.ox - r.x), s * (this.oy - r.y))); return new Kit(c, a, { pig: this.pigments, ink: this.cfg.blueprint ? this.cfg.chalk || '#e6edf0' : this.ink, unit: this.u, small: this.small, dark: !!this.cfg.blueprint }); }
  draw() {
    const c = this.canvas.getContext('2d'), a = this.aux.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.canvas.width, this.canvas.height); a.setTransform(1, 0, 0, 1, 0, 0); a.clearRect(0, 0, this.aux.width, this.aux.height);
    if (!this.art.levels && this.art.flatDepth !== false && !this.cfg.image) { a.fillStyle = 'rgb(70,0,0)'; a.fillRect(0, 0, this.aux.width, this.aux.height); }
    const k = this.kit(c, a); k.still = (n, fn) => this.still(k, n, fn); this.art.draw(k, this.S);
  }

  /** Move toward a new state. Numbers and arrays of numbers glide, everything else switches at once. */
  to(patch, ms = 0) {
    if (!this.art) { this.goal = { to: { ...(this.goal && this.goal.to), ...patch } }; return; }
    const from = {}, S = this.S, num = (v) => typeof v === 'number' || (Array.isArray(v) && v.every((x) => typeof x === 'number')); let hard = 0;
    const keep = this.goal ? { ...this.goal.to } : {}; Object.entries(keep).forEach(([k, v]) => { if (!(k in patch)) patch = { ...patch, [k]: v }; });
    Object.entries(patch).forEach(([k, v]) => { const f = (this.art.fast || []).includes(k); if (!f) hard = 1; if (ms && num(v) && num(S[k]) && (!Array.isArray(v) || v.length === S[k].length)) from[k] = Array.isArray(S[k]) ? S[k].slice() : S[k]; else { S[k] = v; delete patch[k]; } });
    this.goal = ms && Object.keys(from).length ? { from, to: patch, t: 0, ms, hard: Object.keys(from).some((k) => !(this.art.fast || []).includes(k)) } : null; this.dirty = Math.max(this.dirty || 0, hard ? 2 : 1);
  }
  tick(dt) { // 0 nothing, 1 uniforms only, 2 redraw
    const d = this.dirty || 0, g = this.goal; this.dirty = 0; if (!g) return d; g.t = Math.min(1, g.t + dt * 1000 / g.ms); const e = 1 - Math.pow(1 - g.t, 3);
    Object.entries(g.from).forEach(([k, a]) => { const b = g.to[k]; this.S[k] = Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * e) : a + (b - a) * e; }); if (g.t >= 1) this.goal = null; return Math.max(d, g.hard ? 2 : 1);
  }
  heavy() { return this.dirty > 1 || !!(this.goal && this.goal.hard); }
  finish() { const d = this.dirty || this.goal; if (this.goal) Object.assign(this.S, this.goal.to); this.goal = null; this.dirty = 0; return !!d; }

  screens() { return this.art && this.art.screens ? this.art.screens(this.S).map(({ at: [x, y, w, h], crop }) => { const a = this.uv(x, y + h), b = this.uv(x + w, y); return { at: [a[0], a[1], b[0] - a[0], b[1] - a[1]], crop }; }) : []; }
  mark() { const m = this.art && this.art.mark && this.art.mark(this.S); if (!m) return null; const a = this.uv(m[0], m[2]), b = this.uv(m[0], m[1]); return [a[0], a[1], b[1], m[3] ?? 1]; }
  /** Named places a widget can send the brush to. */
  spot(name) { return Array.isArray(name) ? name : (this.art && this.art.spots && this.art.spots(this.S)[name]) || [W / 2, H / 2]; }
}
