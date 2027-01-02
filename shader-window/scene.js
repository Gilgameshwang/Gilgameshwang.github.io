/* Drawings for the shader window, built from project data. Nothing here touches WebGL.

   buildScene(spec, env) returns a list of parts for the ray tracer, an atlas with their lettering and pictures, a
   distance field for extruded type, and the camera. A spec comes from `window` on a project in data/profile.js:

     { kind: "assembly" }                        every project as one module on a shared board (the entry room)
     { kind: "video", poster, frames }           the poster as a stack of film frames
     { kind: "image", src }                      one picture, drawn from its own edges and brightness
     { kind: "graph", nodes, links }             blocks on a board joined by conduits
     { kind: "relief", cells, heights, blocks }  ground heights as stepped columns, with buildings standing on them
     { kind: "panels", srcs, square }            several pictures as boards standing one behind the other
     { kind: "specimen" }                        type and figures cut from the project's own title and facts

   Any of them also takes `ground` (a name from GROUNDS) and `view` (camera overrides: az, el, ta, span, persp).

   Without a `window` field a project gets the specimen, so a new project needs no drawing work at all. */
import { MAX_PARTS } from "./glsl.js?v=20270102v44";

/* lit and shaded colour of each pigment */
export const PIGMENTS = {
  board: ["#5fa9b4", "#15305f"], ochre: ["#f3a52a", "#8b3420"], vermilion: ["#f2401f", "#83123a"], cobalt: ["#2f74ee", "#171c6e"],
  viridian: ["#1fa67c", "#0b3b52"], titanium: ["#f1f0e8", "#5a6cae"], rose: ["#f487a0", "#6f2a72"], violet: ["#7f62ee", "#291a68"], slate: ["#5f7f92", "#172848"],
  sand: ["#f2d08c", "#7d4a5c"], mint: ["#a8dcc0", "#1d5a72"], blush: ["#f6bfae", "#7c3a6a"]
};
/* What the board itself is painted with: lit and shaded colour, a second colour it drifts into, and that one's shade.
   Drawings that share a ground look like prints of one picture, so every project names its own. */
export const GROUNDS = {
  lagoon: ["#5fa9b4", "#15305f", "#a8dcc0", "#1d5a72"], prussian: ["#2d5fa0", "#101b48", "#5d9cc4", "#1a2f66"], linen: ["#e6cfa2", "#7d5a55", "#f1e4c8", "#8a6a70"],
  plum: ["#7c4f86", "#2a1740", "#c98aa0", "#4b2354"], moss: ["#6f8f5c", "#1c3a3c", "#b9c98a", "#2f5a4c"], honey: ["#dca13f", "#6b2f33", "#f0cf86", "#85464a"], clay: ["#c9795a", "#5b2440", "#eebb95", "#7a3a4c"],
  brass: ["#d9a441", "#5c2f1e", "#f0d08a", "#7a4a2c"], meadow: ["#8fae62", "#27432f", "#d9d48c", "#4f5f34"], dusk: ["#3c4a8c", "#15143c", "#e08a5a", "#5c2b3f"], hemp: ["#d8b884", "#6d4a3a", "#efdcb2", "#8a6650"],
  rice: ["#e9dfca", "#7c6a62", "#f3b9a0", "#8d4a45"], walnut: ["#9a6238", "#3a1f22", "#d9a066", "#5c3328"], lead: ["#8797a5", "#232d3f", "#c8d2d6", "#48566a"]
};
const ORDER = Object.keys(PIGMENTS), CYCLE = ["vermilion", "ochre", "cobalt", "viridian", "violet", "rose"];
const linear = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
export const PALETTE = ORDER.flatMap((k) => PIGMENTS[k].flatMap(linear)).concat(Array(72).fill(.5)).slice(0, 72);
export function paletteFor(ground) { const g = GROUNDS[ground]; if (!g) return PALETTE; const p = PALETTE.slice(), put = (i, hex) => { linear(hex).forEach((v, k) => { p[i * 3 + k] = v; }); }; put(0, g[0]); put(1, g[1]); put(20, g[2]); put(21, g[3]); return p; }
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const FACE = { front: 0, top: 1, side: 2 };
const SANS = '"Instrument Sans", "Helvetica Neue", Arial, "Sun CJK", "PingFang SC", "Microsoft YaHei", sans-serif', MONO = '"IBM Plex Mono", ui-monospace, Menlo, Consolas, "Sun CJK", "PingFang SC", "Microsoft YaHei", monospace';

// Building a drawing takes some tens of milliseconds of script. It hands the page back every few, so no frame is lost.
const breathe = () => new Promise((ok) => setTimeout(ok));
function pacer(ms = 5) { let t = performance.now(); return async () => { if (performance.now() - t > ms) { await breathe(); t = performance.now(); } }; }

/* Felzenszwalb and Huttenlocher: exact distance transform, one row and one column pass */
async function edt(f, w, h, pace) {
  const n = Math.max(w, h), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1), g = new Float64Array(n);
  const line = (at, step, len) => { for (let q = 0; q < len; q++) g[q] = f[at + q * step]; let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let q = 1; q < len; q++) { let s; do { const r = v[k]; s = (g[q] + q * q - g[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; }
    k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; const r = v[k]; d[q] = g[r] + (q - r) * (q - r); } for (let q = 0; q < len; q++) f[at + q * step] = d[q]; };
  for (let x = 0; x < w; x++) { line(x, w, h); if (!(x & 31)) await pace(); } for (let y = 0; y < h; y++) { line(y * w, 1, w); if (!(y & 15)) await pace(); }
}

const AW = 1024, AH = 1024, SW = 1024, SH = 512, REACH = 14; // atlas, outline field, and how far the field reaches in pixels
class Kit {
  constructor(env) {
    this.env = env; this.parts = []; this.groups = []; this.gid = 0; this.solo = 1; this.lift = 0;
    const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
    this.atlas = mk(AW, AH); this.a = this.atlas.getContext("2d", { willReadFrequently: true }); this.ink = mk(SW, SH); this.s = this.ink.getContext("2d", { willReadFrequently: true }); this.pa = { x: 12, y: 12, h: 0 }; this.ps = { x: 0, y: 0, h: 0 };
  }
  room(p, W, H, w, h) { const gap = 12; if (p.x + w + gap > W) { p.x = gap; p.y += p.h + gap; p.h = 0; } if (p.y + h + gap > H) return null; const at = [p.x, p.y]; p.x += w + gap; p.h = Math.max(p.h, h); return at; }
  raise(q, y) { q.kind = 0; q.c[1] = y + .006; q.h[1] = .006; q.id = 1; q.pig = ORDER.indexOf("sand"); return q; } // a mark on top of a plinth is a very thin plate
  add(kind, c, h, o) { if (this.lift) c[1] += this.lift; if (this.parts.length >= MAX_PARTS) return null; const q = { kind, c, h, face: 0, pig: ORDER.indexOf(o.pig || "titanium"), id: o.id || ++this.solo, decal: 0, reach: 0, rect: [0, 0, 0, 0], g: this.gid }; this.parts.push(q); return q; }
  // x, z: centre on the board · y: underside · w, h, d: size
  box(x, y, z, w, h, d, pig, o = {}) { return this.add(0, [x, y + h / 2, z], [w / 2, h / 2, d / 2], { pig, ...o }); }
  drum(x, y, z, r, h, pig, o = {}) { return this.add(2, [x, y + h / 2, z], [r, h / 2, r], { pig, ...o }); }
  /* extruded type: standing on the board facing front, or lying on it facing up. h: height of the capitals */
  type(text, x, y, z, h, depth, pig, o = {}) {
    const c = this.s, px = o.px || 118, font = (o.weight || 700) + " " + px + "px " + (o.mono ? MONO : SANS); c.font = font; c.textBaseline = "alphabetic"; if ("letterSpacing" in c) c.letterSpacing = (o.track == null ? -.03 : o.track) * px + "px";
    const m = c.measureText(text), pad = REACH + 2, cap = px * .72, w = Math.min(SW - 24, Math.ceil(m.width + pad * 2)), t = Math.ceil(m.actualBoundingBoxAscent + pad), b = Math.ceil(m.actualBoundingBoxDescent + pad), at = this.room(this.ps, SW, SH, w, t + b); if (!at) return null;
    c.fillStyle = "#fff"; c.fillText(text, at[0] + pad, at[1] + t, w - pad * 2); if ("letterSpacing" in c) c.letterSpacing = "0px";
    const u = h / cap, W = w * u, H = (t + b) * u, lie = o.face === "top"; const cx = x + (o.align === "left" ? W / 2 - pad * u : 0); 
    const q = lie ? this.add(1, [cx, y + depth / 2, z], [W / 2, depth / 2, H / 2], { pig, ...o }) : this.add(1, [cx, y + H / 2 - pad * u - (o.sink || 0), z], [W / 2, H / 2, depth / 2], { pig, ...o });
    if (!q) return null; q.face = FACE[lie ? "top" : "front"]; q.rect = [at[0] / SW, at[1] / SH, (at[0] + w) / SW, (at[1] + t + b) / SH]; q.reach = 2 * REACH * u; q.width = W - 2 * pad * u; if (o.solid) q.decal = 3; return q;
  }
  write(text, px, o = {}) {
    const c = this.a, font = (o.weight || 500) + " " + px + "px " + (o.sans ? SANS : MONO); c.font = font; c.textBaseline = "alphabetic"; const lines = String(text).split("\n"), w = Math.min(AW - 24, Math.ceil(Math.max(...lines.map((l) => c.measureText(l).width)) + 8)), lh = px * 1.25, h = Math.ceil(lh * lines.length + px * .2), at = this.room(this.pa, AW, AH, w, h); if (!at) return null;
    c.fillStyle = "#fff"; lines.forEach((l, i) => c.fillText(l, at[0] + 4, at[1] + px * .98 + i * lh, w - 8)); return { rect: [at[0] / AW, at[1] / AH, (at[0] + w) / AW, (at[1] + h) / AH], w, h };
  }
  /* chalk lettering lying flat on the board. h: line height */
  mark(text, x, z, h, o = {}) { const r = this.write(text, 40, o); if (!r) return null; const u = h / 50, W = r.w * u, H = r.h * u, q = this.add(3, [x + (o.align === "left" ? W / 2 : o.align === "right" ? -W / 2 : 0), 0, z], [W / 2, .01, H / 2], { id: 1 }); if (q) { q.face = 1; q.decal = 1; q.rect = r.rect; } return q; }
  /* lettering or a picture on one face of a box, kept in proportion and centred */
  label(part, text, face, o = {}) {
    if (!part) return; const f = FACE[face], [hx, hy, hz] = part.h, fw = f === 2 ? hz : hx, fh = f === 1 ? hz : hy, r = this.write(text, o.px || 40, o); if (!r) return;
    const k = (o.fill || .82) * Math.min(fw / r.w, fh / r.h), sx = r.w * k / fw, sy = r.h * k / fh; // the decal rectangle is grown so the whole face maps into it and the margin samples blank atlas
    this.blank = this.blank || this.room(this.pa, AW, AH, 4, 4); this.lay(part, f, r, sx, sy, o.at || [0, 0]);
  }
  // Lettering smaller than its face is laid on as a thin plate, so the atlas rectangle never bleeds into a neighbour.
  lay(part, f, r, sx, sy, at) { const [x, y, z] = part.c, [hx, hy, hz] = part.h, e = .006; let c, h;
    if (f === 1) { h = [hx * sx, e, hz * sy]; c = [x + at[0] * hx, y + hy + e, z + at[1] * hz]; } else if (f === 0) { h = [hx * sx, hy * sy, e]; c = [x + at[0] * hx, y - at[1] * hy, z + hz + e]; } else { h = [e, hy * sy, hz * sx]; c = [x - hx - e, y - at[1] * hy, z + at[0] * hz]; }
    const q = this.add(0, c, h, { id: part.id }); if (q) { q.pig = part.pig; q.face = f; q.decal = 1; q.rect = r.rect; } }
  picture(part, img, face, crop) {
    if (!part || !img) return; const c = this.a, f = FACE[face], [hx, hy, hz] = part.h, ar = (f === 2 ? hz : hx) / (f === 1 ? hz : hy), w = Math.min(640, Math.round(crop && crop.px || 512)), h = Math.round(w / ar), at = this.room(this.pa, AW, AH, w, h); if (!at) return;
    const s = crop && crop.src || [0, 0, img.naturalWidth || img.width, img.naturalHeight || img.height]; let [sx, sy, sw, sh] = s; if (sw / sh > ar) { sx += (sw - sh * ar) / 2; sw = sh * ar; } else { sy += (sh - sw / ar) / 2; sh = sw / ar; }
    c.drawImage(img, sx, sy, sw, sh, at[0], at[1], w, h); part.face = f; part.decal = 2; part.rect = [(at[0] + .5) / AW, (at[1] + .5) / AH, (at[0] + w - .5) / AW, (at[1] + h - .5) / AH];
  }
  group(info) { this.groups.push(info); this.gid = this.groups.length; }

  async finish(cam) {
    const pace = pacer(); await breathe();
    const el = cam.el * Math.PI / 180, az = cam.az * Math.PI / 180, F = unit([-Math.sin(az) * Math.cos(el), -Math.sin(el), -Math.cos(az) * Math.cos(el)]), R = unit(cross(F, [0, 1, 0])), U = cross(R, F), P = new Float32Array(MAX_PARTS * 16);
    this.parts.forEach((q, i) => { P.set([...q.c, q.kind, ...q.h, q.face, q.pig, q.kind === 3 ? 0 : q.id, q.decal, q.reach, ...q.rect], i * 16); });
    const rows = Math.min(SH, this.ps.y + this.ps.h + 3), field = new Uint8Array(SW * SH).fill(255), out = new Float64Array(SW * rows), inn = new Float64Array(SW * rows);
    if (rows > 4) {
      const im = this.s.getImageData(0, 0, SW, rows).data; await pace();
      for (let y = 0; y < rows; y++) { for (let i = y * SW, e = i + SW; i < e; i++) { const a = im[i * 4 + 3] / 255; out[i] = a >= .999 ? 0 : a <= .001 ? 1e9 : Math.max(0, .5 - a) ** 2; inn[i] = a >= .999 ? 1e9 : a <= .001 ? 0 : Math.max(0, a - .5) ** 2; } if (!(y & 31)) await pace(); }
      await edt(out, SW, rows, pace); await edt(inn, SW, rows, pace);
      for (let y = 0; y < rows; y++) { for (let i = y * SW, e = i + SW; i < e; i++) field[i] = Math.max(0, Math.min(255, 127.5 + (Math.sqrt(out[i]) - Math.sqrt(inn[i])) / REACH * 127.5)); if (!(y & 31)) await pace(); }
    }
    return { data: P, count: this.parts.length, parts: this.parts, groups: this.groups, atlas: this.atlas, field, fw: SW, fh: SH, cam: { ...cam, R, U, F, dist: cam.dist || 40, persp: cam.persp || 0 }, gesture: cam.gesture, focal: cam.focal || [.5, .5], pal: paletteFor(this.env.ground) };
  }
}

// Which part is under a point of the window (0..1, y up). The same projection as the shader, one ray on the CPU.
export function pick(scene, sx, sy, aspect) {
  const { R, U, F, ta, dist, persp } = scene.cam, span = spanFor(scene.cam, aspect), px = (sx * 2 - 1) * aspect * span, py = (sy * 2 - 1) * span, side = [0, 1, 2].map((i) => R[i] * px + U[i] * py), rd = unit(F.map((v, i) => v + side[i] * persp / dist + 1e-6)), ro = ta.map((v, i) => v + side[i] * (1 - persp) - F[i] * dist); let best = rd[1] < 0 ? -ro[1] / rd[1] : 1e9, hit = null;
  scene.parts.forEach((q) => { if (q.kind === 3) return; let a = -1e9, b = 1e9; for (let i = 0; i < 3; i++) { const t0 = (q.c[i] - q.h[i] - ro[i]) / rd[i], t1 = (q.c[i] + q.h[i] - ro[i]) / rd[i]; a = Math.max(a, Math.min(t0, t1)); b = Math.min(b, Math.max(t0, t1)); } if (a <= b && a < best && b > 0) { best = a; hit = q; } });
  const at = ro.map((v, i) => v + rd[i] * best); let g = hit ? hit.g : 0;
  if (!g) { let d = 1e9; scene.groups.forEach((x, i) => { if (!x.at) return; const e = Math.max(Math.abs(at[0] - x.at[0]) - x.at[2], Math.abs(at[2] - x.at[1]) - x.at[3]); if (e < d) { d = e; if (e < .35) g = i + 1; } }); }
  return { group: g ? scene.groups[g - 1] : null, depth: best };
}
// Nearest and furthest board the window can see, measured from the focal plane, with room for what stands on it.
export function depthRange(cam, aspect) { const { R, U, F, ta, dist, persp } = cam, span = spanFor(cam, aspect), t = [-1, 1].map((y) => { const s = U.map((v) => v * y * span), rd = unit(F.map((v, i) => v + s[i] * persp / dist)), ro = ta.map((v, i) => v + s[i] * (1 - persp) - F[i] * dist); return rd[1] < -.05 ? -ro[1] / rd[1] - dist : 12; }); return [t[0] - .6, Math.min(26, t[1]) + .4]; }
// A window narrower than 3:2 keeps the drawing's width and shows more board above and below.
export function spanFor(cam, aspect) { return cam.span * Math.max(1, Math.min(1.45, 1.6 / aspect)); }

/* ---------------------------------------------------------------- modules: one small machine per project, chosen by its corridor motif */
const MODULE = {
  frames(k, x, z, p, env) { const img = env.images[p.media && p.media.poster]; for (let i = 0; i < 8; i++) { const f = k.box(x + .1, .12, z - 1.75 + i * .46, 3.0, 1.70, .07, i === 7 ? "titanium" : i % 3 === 1 ? "ochre" : i % 3 === 2 ? "titanium" : "vermilion"); if (i === 7) k.picture(f, img, "front", { px: 420 }); } k.box(x - 1.28, 0, z - .1, .2, .14, 4.0, "slate"); k.box(x + 1.48, 0, z - .1, .2, .14, 4.0, "slate"); },
  sheets(k, x, z, p) { const n = Math.min(4, (p.surfaces || [1, 2, 3]).length), size = [[2.3, 1.55], [.82, 1.5], [1.9, 1.25], [1.2, 1.2]]; k.drum(x + .55, 0, z - .9, .95, .34, "ochre"); k.drum(x + .55, .40, z - .9, .95, .34, "titanium"); k.drum(x + .55, .80, z - .9, .95, .34, "ochre"); let cx = x - 1.75;
    for (let i = 0; i < n; i++) { const [w, h] = size[i]; k.box(cx + w / 2, .1, z + 1.05 + (i % 2) * .35, w, h, .1, ["cobalt", "rose", "viridian", "violet"][i]); k.box(cx + w / 2, .1 + h - .34, z + 1.12 + (i % 2) * .35, w * .78, .14, .06, "titanium"); k.box(cx + w * .38, .1 + h - .68, z + 1.12 + (i % 2) * .35, w * .5, .12, .06, "titanium"); k.box(cx + w / 2, 0, z + 1.05 + (i % 2) * .35, w * .6, .1, .5, "slate"); cx += w + .28; } },
  wave(k, x, z, p, env) { const w = env.waveform, n = 17; for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const v = (w[(i * 4 + 20) % w.length] || 0) / 100, h = r ? .22 + v * 2.3 : .22 + .35 * (.5 + .5 * Math.sin(i * .9)); if (r && (i === 6 || i === 12)) continue; k.box(x - 1.9 + i * .235, 0, z - .85 + r * 1.35, .15, h, .62, r ? (i % 6 === 2 ? "vermilion" : "cobalt") : "titanium"); } },
  posts(k, x, z) { for (const s of [-1, 1]) { k.box(x + s * 1.35, 0, z - .5, .55, 2.5, .7, "viridian"); k.box(x + s * 1.35, 2.5, z - .5, .75, .16, .9, "titanium"); } k.box(x, 1.95, z - .5, 2.2, .3, .4, "titanium"); k.box(x + .1, .75, z - .5, 2.3, .16, .16, "vermilion"); for (let i = 0; i < 5; i++) k.box(x - 1.5 + i * .75, 0, z + 1.0, .3, .3 + (i === 2 ? .55 : 0), .3, i === 2 ? "vermilion" : "viridian"); },
  none(k, x, z) { const r = rng(531); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) k.box(x - 1.75 + i * .5, 0, z - 1.3 + j * .5, .4, .25 + r() * r() * 1.7, .4, (i * 3 + j) % 5 === 0 ? "titanium" : "violet"); k.box(x + .85, 0, z - .5, .09, 1.5, 3.0, "titanium"); for (let j = 0; j < 4; j++) k.box(x + 1.45, j % 2 ? .0 : .0, z - 1.3 + j * .62, .62, .16 + .16 * j, .46, "ochre"); },
  steps(k, x, z, p) { const n = Math.min(9, Math.max(3, parseInt((p.facts && p.facts[0] || {}).value, 10) || 7)); for (let i = 0; i < n; i++) k.box(x - 1.7 + i * (3.4 / n), 0, z - .4, 3.4 / n - .03, .26 + i * .30, 1.9, i === n - 1 ? "vermilion" : i % 2 ? "rose" : "titanium"); k.box(x + 2.15, 0, z - .4, .5, .26, 1.9, "viridian"); },
  ticks(k, x, z) { for (let i = 0; i < 15; i++) k.box(x - 1.8 + i * .26, 0, z, .12, i % 5 === 0 ? 1.7 : .8, 1.4, i % 5 === 0 ? "vermilion" : "titanium"); }
};

const DRAW = {
  /* every project on one board, in reading order, threaded by one conduit */
  assembly(k, spec, env) {
    const P = env.projects, cols = Math.max(2, Math.ceil(P.length / 2)), cx = 5.15, cz = 5.75, X = (i) => ((i % cols) - (cols - 1) / 2) * cx, Z = (i) => (Math.floor(i / cols) - .5) * cz - .1;
    P.forEach((p, i) => {
      const x = X(i), z = Z(i), f = (p.facts || [])[0], m = (p.room || {}).motif; k.group({ project: p.id, at: [x, z, 2.3, 2.4] }); k.box(x, 0, z, 4.62, .10, 4.5, ["sand", "mint", "blush"][i % 3]);
      k.lift = .10; (MODULE[m] || MODULE.ticks)(k, x, z - .25, p, env); k.lift = 0;
      const no = k.type(("0" + (i + 1)).slice(-2), x - 2.05, .10, z + 1.86, .56, .16, "slate", { face: "top", align: "left", px: 84, solid: true }); if (f && no) { const q = k.mark(f.value, x + 2.1, z + 1.86, .56, { align: "right" }); if (q) k.raise(q, .10); }
    });
    k.gid = 0; const end = cols * cx / 2 + 6; const bus = -.1; k.box(0, 0, bus, end * 2, .26, .34, "vermilion");
    P.forEach((p, i) => { const up = i < cols, x = X(i) + (up ? 1.5 : -1.5); k.box(x, 0, bus + (up ? -.42 : .42), .26, .20, .84, "vermilion"); k.drum(x, 0, bus, .36, .42, "ochre"); });
    return { az: -33, el: 35, ta: [-.1, .40, .42], span: 4.78, persp: .25, dist: 32, focal: [.5, .46], gesture: [[-.04, .30], [.14, .34], [.30, .52], [.44, .58], [.56, .47], [.70, .60], [.84, .80], [1.04, .86]] };
  },
  /* a stack of film frames on a rail. The nearest one carries the poster */
  video(k, spec, env) {
    const img = env.images[spec.poster], f = env.facts, n = 13; k.group({ fact: 0 });
    for (let i = 0; i < n; i++) { const last = i === n - 1, z = 3.0 - (n - 1 - i) * .74 - (last ? 0 : .5), b = k.box(0, .42, z, 7.4, 4.16, .09, last ? "titanium" : ["vermilion", "titanium", "ochre", "titanium"][i % 4]); if (last) k.picture(b, img, "front", { px: 640 }); }
    for (const s of [-1, 1]) { k.box(s * 3.2, 0, -1.2, .34, .30, 11, "slate"); for (let i = 0; i < 9; i++) k.box(s * 3.2, .30, 3.6 - i * 1.1, .5, .12, .14, "ochre"); }
    if (f[0]) { k.group({ fact: 0 }); k.type(f[0].value, 4.25, 0, 3.75, 1.05, .32, "vermilion", { align: "left", face: "top", solid: true }); } k.mark((spec.frames ? env.fmt(spec.frames) + " " + env.T({ en: "frames", zh: "帧" }) + "  " : "") + (spec.note || ""), -2.6, 4.15, .66, { align: "left" });
    if (f[2]) { k.group({ fact: 2 }); k.type(f[2].value, 4.55, 0, 1.95, .98, .28, "cobalt", { align: "left", face: "top", solid: true }); }
    return { az: -36, el: 26, ta: [1.7, 1.45, .4], span: 4.35, persp: .30, dist: 26, focal: [.5, .5], gesture: [[-.04, .36], [.18, .40], [.34, .62], [.50, .70], [.62, .52], [.74, .42], [.88, .58], [1.04, .70]], ...(spec.view || {}) };
  },
  image(k, spec, env) {
    const img = env.images[spec.src], ar = img ? (img.naturalWidth || img.width) / (img.naturalHeight || img.height) : 16 / 9, w = Math.min(9.6, 5.4 * ar), h = w / ar; k.group({ fact: 0 }); const b = k.box(0, .3, 0, w, h, .3, "titanium"); k.picture(b, img, "front", { px: 640 });
    k.box(0, 0, -.1, w * .7, .3, 1.2, "slate"); (env.facts[0] ? k.type(env.facts[0].value, -w / 2, 0, 2.2, .9, .3, "vermilion", { align: "left", face: "top" }) : k.mark(env.title, 0, 2.2, .7));
    return { az: -16, el: 14, ta: [0, h / 2 - .1, 0], span: h / 2 + .95, persp: .3, dist: 26, focal: [.5, .5], gesture: [[-.04, .7], [.2, .74], [.4, .5], [.6, .42], [.8, .6], [1.04, .5]], ...(spec.view || {}) };
  },
  /* cells: [across, down], north first · heights: metres, one per cell · blocks: [x, z] from 0 to 1 across the sheet */
  relief(k, spec, env) {
    const [nx, nz] = spec.cells, H = spec.heights, lo = Math.min(...H), hi = Math.max(...H), c = .72, W = nx * c, D = nz * c, tall = (m) => .16 + (m - lo) / (hi - lo) * 2.5, BAND = ["viridian", "mint", "sand", "ochre", "vermilion"]; k.group({ fact: 0 });
    k.box(0, 0, 0, W + .5, .12, D + .5, "slate"); k.lift = .12;
    H.forEach((m, i) => k.box(-W / 2 + (i % nx + .5) * c, 0, -D / 2 + (Math.floor(i / nx) + .5) * c, c * .95, tall(m), c * .95, BAND[Math.min(4, Math.floor((m - lo) / (hi - lo + .01) * 5))]));
    (spec.blocks || []).forEach(([x, z]) => { const i = Math.min(nx - 1, Math.floor(x * nx)), j = Math.min(nz - 1, Math.floor(z * nz)); k.box((x - .5) * W, tall(H[j * nx + i]), (z - .5) * D, .50, .34, .26, "titanium"); });
    k.lift = 0; if (env.facts[0]) k.type(env.facts[0].value, -W / 2, 0, D / 2 + 1.25, 1.15, .32, "vermilion", { align: "left", face: "top", solid: true });
    return { az: -36, el: 37, ta: [.1, .7, .75], span: 5.0, persp: .26, dist: 32, focal: [.46, .5], gesture: [[-.04, .34], [.16, .42], [.32, .64], [.46, .56], [.60, .42], [.74, .58], [.88, .70], [1.04, .62]], ...(spec.view || {}) };
  },
  /* srcs: pictures, the first in front */
  panels(k, spec, env) {
    const n = spec.srcs.length, sq = spec.square, w = sq ? 3.5 : 5.3, h = sq ? 3.5 : w * 9 / 16, dx = sq ? 2.5 : 2.15, dz = sq ? -1.5 : -1.75, EDGE = ["titanium", "ochre", "vermilion", "cobalt"]; k.group({ fact: 0 });
    for (let i = n - 1; i >= 0; i--) { const x = (i - (n - 1) / 2) * dx, z = 2.1 + i * dz; k.box(x, 0, z, w * .8, .2, .9, "slate"); k.box(x, .2, z - .09, w + .26, h + .26, .1, EDGE[i % 4]); k.picture(k.box(x, .33, z + .02, w, h, .1, "titanium"), env.images[spec.srcs[i]], "front", { px: sq ? 320 : 470 }); }
    const f = env.facts[0]; if (f) k.type(f.value, -(n - 1) / 2 * dx - w / 2, 0, 3.9, .98, .30, "vermilion", { align: "left", face: "top", solid: true });
    return { az: -17, el: 22, ta: [0, h / 2 - .05, .6], span: sq ? 3.55 : 3.95, persp: .34, dist: 26, focal: [.5, .5], gesture: [[-.04, .34], [.18, .42], [.34, .62], [.50, .58], [.64, .50], [.78, .66], [.90, .74], [1.04, .66]], ...(spec.view || {}) };
  },
  /* nodes: { id, at: [x, z], size: [w, h, d], shape: "block" | "drum" | "screen" | "cluster" | "gate", count, label, fact, pigment } · links: [from, to] */
  graph(k, spec, env) {
    const N = {}, r = rng(env.seed); spec.nodes.forEach((n, i) => {
      const [x, z] = n.at, [w, h, d] = n.size || [2, 1, 2], pig = n.pigment || CYCLE[i % CYCLE.length], name = env.T(n.label); N[n.id] = { x, z, w, d }; k.group({ fact: n.fact, label: n.label, at: [x, z, w / 2, d / 2] }); let top = null;
      if (n.shape === "drum") { const m = 3, g = h / m; for (let j = 0; j < m; j++) top = k.drum(x, j * g, z, w / 2, g * .82, j % 2 ? "titanium" : pig); }
      else if (n.shape === "screen") { k.box(x, 0, z, w * .5, .16, d, "slate"); const s = k.box(x, .16, z, w, h, .16, pig); k.box(x, .16 + h * .76, z + .11, w * .84, h * .10, .06, "titanium"); for (let j = 0; j < 3; j++) k.box(x - w * .42 + w * [.62, .46, .54][j] / 2, .16 + h * (.52 - j * .17), z + .11, w * [.62, .46, .54][j], h * .07, .06, "titanium"); top = s; }
      else if (n.shape === "cluster") { const c = Math.min(42, n.count > 60 ? 42 : n.count || 16), cols = Math.max(2, Math.round(Math.sqrt(c * w / d))), rows = Math.ceil(c / cols); for (let j = 0; j < c; j++) k.box(x - w / 2 + (j % cols + .5) * w / cols, 0, z - d / 2 + (Math.floor(j / cols) + .5) * d / rows, w / cols * .76, h * (.18 + .82 * r() * r()), d / rows * .76, r() < .16 ? "titanium" : pig); }
      else if (n.shape === "gate") { for (const s of [-1, 1]) { k.box(x + s * (w / 2 - .3), 0, z, .6, h, d * .5, pig); k.box(x + s * (w / 2 - .3), h, z, .8, .18, d * .66, "titanium"); } k.box(x, h * .76, z, w - 1.2, h * .13, d * .28, "titanium"); k.box(x, h * .30, z, w - 1.2, .16, .16, "vermilion"); }
      else { top = k.box(x, 0, z, w, h, d, pig); k.box(x, h, z, w * .82, .10, d * .82, "titanium"); }
      if (name) k.mark(name, x, z + d / 2 + .62, .64);
      if (n.fact != null && env.facts[n.fact]) k.type(env.facts[n.fact].value, x, 0, z + d / 2 + 1.82, .78, .16, "vermilion", { face: "top", px: 100, solid: true });
    });
    k.gid = 0; (spec.links || []).forEach(([a, b], i) => { const A = N[a], B = N[b]; if (!A || !B) return; const y = .05 + (i % 3) * .015, pig = "vermilion", bz = Math.min(A.z, B.z), kx = A.z > B.z ? A.x : B.x; // bend at the rear z so conduits never cross front labels
      if (Math.abs(A.x - B.x) > .05) k.box((A.x + B.x) / 2, y, bz, Math.abs(A.x - B.x) + .2, .16, .2, pig); if (Math.abs(A.z - B.z) > .05) k.box(kx, y, (A.z + B.z) / 2, .2, .16, Math.abs(A.z - B.z) + .2, pig); k.drum(kx, y, bz, .24, .24, "ochre"); });
    return { az: -34, el: 33, ta: [0, .6, .5], span: 4.6, persp: .22, dist: 32, focal: [.5, .5], gesture: [[-.04, .34], [.16, .40], [.32, .60], [.46, .52], [.60, .44], [.74, .62], [.88, .70], [1.04, .60]], ...(spec.view || {}) };
  },
  /* the project's own words: the first figure or the room name as a wall of type, the other figures as towers */
  specimen(k, spec, env) {
    const f = env.facts, big = spec.big ? env.T(spec.big) : f[0] ? f[0].value : env.name, wave = spec.wave ? env.waveform : null, short = big.length < 3; k.group({ fact: 0 });
    k.s.font = "700 100px " + SANS; const h = Math.min(short ? 3.7 : 3.1, 10.2 / (k.s.measureText(big).width / 72)), X = short ? -3.4 : 0, t = k.type(big, X, 0, 1.0, h, .95, "vermilion", { px: big.length > 6 ? 120 : 190 }), W = t ? t.width : 8; k.box(X, 0, 1.0, W + 1.2, .16, 2.0, "slate"); if (t) t.c[1] += .16;
    if (wave) for (let i = 0; i < 40; i++) { const v = (wave[(i * 3 + 5) % wave.length] || 0) / 100; k.box(-9.2 + i * .47, 0, -1.9, .30, .3 + v * 3.7, .7, i % 7 === 3 ? "ochre" : i % 2 ? "cobalt" : "titanium"); }
    else { const n = Math.max(5, Math.min(9, parseInt(f[0] && f[0].value, 10) || 7)); for (let i = 0; i < n; i++) k.box((short ? -.8 : -6) + i * (short ? 8.6 : 12) / n, 0, short ? -.2 : -2.5, (short ? 8.6 : 12) / n - .1, .5 + i * (3.1 / n), short ? 2.6 : 1.7, i === n - 1 ? "viridian" : i % 2 ? "ochre" : i % 4 ? "titanium" : "cobalt"); }
    if (!spec.big) f.slice(1, 4).forEach((x, i) => { k.group({ fact: i + 1 }); k.type(x.value, X - W / 2 + i * 4.4, 0, 4.4, .8, .26, "cobalt", { face: "top", align: "left", solid: true }); });
    k.gid = 1; k.mark(spec.note ? env.T(spec.note) : f[0] ? env.T(f[0].label) : env.title, X - W / 2 - .4, 2.75, .74, { align: "left" });
    return { az: -25, el: 24, ta: [0, 1.35, .3], span: 3.75, persp: .32, dist: 26, focal: [.5, .5], gesture: [[-.04, .30], [.16, .36], [.30, .60], [.46, .66], [.60, .48], [.74, .40], [.88, .62], [1.04, .72]], ...(spec.view || {}) };
  }
};

/* env: { projects, project, lang, T, fmt, load(path) → Promise<image> } */
export async function buildScene(spec, env) {
  const p = env.project, want = new Set(); if (spec.poster) want.add(spec.poster); if (spec.src) want.add(spec.src); (spec.srcs || []).forEach((q) => want.add(q)); if (spec.kind === "assembly") env.projects.forEach((q) => { if (q.media && q.media.poster) want.add(q.media.poster); });
  const images = {}; await Promise.all([...want].map((path) => env.load(path).then((im) => { images[path] = im; }, () => { /* the frame is drawn without its picture */ }))); await breathe();
  const reel = env.projects.find((q) => q.media && q.media.waveform), k = new Kit(env), facts = (p && p.facts) || [], id = (p && p.id) || "assembly"; let seed = 7; for (const c of id) seed = seed * 31 + c.charCodeAt(0) | 0;
  k.env = { ...env, ground: spec.ground }; const cam = (DRAW[spec.kind] || DRAW.specimen)(k, spec, { ...env, images, facts, seed, waveform: (p && p.media && p.media.waveform) || (reel && reel.media.waveform) || [20, 60, 40, 90, 30], title: p ? env.T(p.title) : "", name: p ? env.T((p.room && p.room.name) || p.title) : "" });
  return k.finish(cam);
}
export const KINDS = Object.keys(DRAW);
