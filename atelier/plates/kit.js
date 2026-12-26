/*
 * Drafting tools for procedural plates. Everything is drawn twice: once in colour on the plate, and, where a shape
 * says so, once on a small hint sheet that tells the baker how near it is (z), whether it is always in oil, and
 * whether paint must keep it legible. The graphite and the brushwork themselves come from the shaders.
 *
 * Plates are drawn on a 1200 × 1100 board. Drawing past the edge is fine: the sheet is larger than the board.
 */
import { tt } from '../util.js';

export const W = 1200, H = 1100;
const C30 = Math.cos(Math.PI / 6), S30 = .5;
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
export const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const noise = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

export class Kit {
  /** c: colour context, a: hint context, both already scaled to the board. unit: CSS pixels per board unit. */
  constructor(c, a, { pig, ink, unit, small, dark }) { this.c = c; this.a = a; this.P = pig; this.ink = ink; this.unit = unit; this.small = small; this.dark = dark; this.o = { s: 100, x: 600, y: 200 }; }
  both(fn) { fn(this.c); fn(this.a); }
  hint({ z = 0, oil = 0, clear = 0 }) { return `rgb(${Math.round(clamp(z) * 255)},${Math.round(clamp(oil) * 255)},${Math.round(clamp(clear) * 255)})`; }

  /* ---- shapes. opts: fill, stroke (true = ink), lw, alpha, dash, z, oil, clear */
  shape(trace, o = {}) {
    const { c, a } = this, { fill, stroke, lw = 1.6, alpha = 1, dash } = o;
    c.save(); c.globalAlpha = alpha; c.beginPath(); trace(c); if (fill) { c.fillStyle = fill; c.fill(o.rule || 'nonzero'); }
    if (stroke) { c.strokeStyle = stroke === true ? this.ink : stroke; c.lineWidth = Math.max(lw, .85 / this.unit); c.lineJoin = c.lineCap = 'round'; if (dash) c.setLineDash(dash); c.stroke(); } c.restore();
    if (o.z !== undefined || o.oil || o.clear) { a.beginPath(); trace(a); if (fill) { a.fillStyle = this.hint(o); a.fill(o.rule || 'nonzero'); } else if (o.oil) { a.strokeStyle = this.hint(o); a.lineWidth = Math.max(lw * 1.5, 7); a.lineJoin = a.lineCap = 'round'; a.stroke(); } }
    return this;
  }
  poly(pts, o = {}) { return this.shape((c) => { pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (o.open !== true) c.closePath(); }, o); }
  line(pts, o = {}) { return this.poly(pts, { stroke: true, ...o, open: true }); }
  rect(x, y, w, h, o = {}) { return this.shape((c) => (o.r ? c.roundRect(x, y, w, h, o.r) : c.rect(x, y, w, h)), o); }
  disc(x, y, r, o = {}) { return this.shape((c) => c.ellipse(x, y, r, r * (o.flat || 1), 0, 0, 7), o); }
  arc(x, y, r, a0, a1, o = {}) { return this.shape((c) => c.arc(x, y, r, a0, a1), { stroke: true, ...o }); }
  curve(fn, n, o = {}) { const p = []; for (let i = 0; i <= n; i++) p.push(fn(i / n)); return this.line(p, o); }

  /* ---- lettering. Never smaller than about 10 CSS pixels; on phones secondary labels are dropped instead. */
  size(n, min = 10.5) { return Math.max(n, min / this.unit); }
  text(s, x, y, { size = 18, min, font = 'mono', align = 'left', base = 'alphabetic', fill = this.ink, weight = 500, alpha = 1, major = false, clear = 1, turn = 0, max } = {}) {
    if (this.small && !major) return this; const { c, a } = this, str = tt(s), dense = font !== 'serif' && /[\u3400-\u9fff]/.test(str), px = this.size(dense ? size * 1.2 : size, dense ? 13 : min); if (!str) return this; if (dense) weight = Math.max(weight, 600); // Chinese has more strokes to fit in the same square
    const fam = { mono: '"JetBrains Mono","PingFang SC","Microsoft YaHei","Noto Sans CJK SC",monospace', sans: '"Instrument Sans","PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif', serif: 'Fraunces,"Noto Serif SC Subset","Songti SC","Noto Serif CJK SC",serif' }[font];
    c.save(); c.translate(x, y); if (turn) c.rotate(turn); c.font = `${weight} ${px}px ${fam}`; c.textAlign = align; c.textBaseline = base; c.fillStyle = fill; c.globalAlpha = alpha; const w = c.measureText(str).width, f = max && w > max ? max / w : 1; if (f < 1) c.scale(f, f); c.fillText(str, 0, 0); c.restore();
    if (clear) { const x0 = align === 'center' ? -w * f / 2 : align === 'right' ? -w * f : 0; a.save(); a.translate(x, y); if (turn) a.rotate(turn); a.globalCompositeOperation = 'lighter'; a.fillStyle = 'rgba(0,0,255,1)'; a.fillRect(x0 - 5, base === 'middle' ? -px * .62 : -px * .92, w * f + 10, px * 1.24); a.restore(); }
    return this;
  }

  /* ---- drafting conventions */
  guide(x0, y0, x1, y1, over = 46, alpha = .34) { const l = Math.hypot(x1 - x0, y1 - y0) || 1, dx = (x1 - x0) / l * over, dy = (y1 - y0) / l * over; return this.line([[x0 - dx, y0 - dy], [x1 + dx, y1 + dy]], { lw: 1, alpha }); }
  axis(x0, y0, x1, y1) { return this.line([[x0, y0], [x1, y1]], { lw: 1, alpha: .5, dash: [26, 7, 4, 7] }); }
  /** Dimension line with architect's slashes. off moves it away from the thing it measures. */
  dim(x0, y0, x1, y1, label, { off = 0, side = -1, color = this.ink, size = 17, major, font } = {}) {
    const l = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / l, uy = (y1 - y0) / l, nx = -uy * side, ny = ux * side, A = [x0 + nx * off, y0 + ny * off], B = [x1 + nx * off, y1 + ny * off], t = 7;
    if (off) { this.line([[x0 + nx * 6, y0 + ny * 6], [A[0] + nx * 8, A[1] + ny * 8]], { lw: 1, alpha: .5, stroke: color }); this.line([[x1 + nx * 6, y1 + ny * 6], [B[0] + nx * 8, B[1] + ny * 8]], { lw: 1, alpha: .5, stroke: color }); }
    this.line([[A[0] - ux * 8, A[1] - uy * 8], [B[0] + ux * 8, B[1] + uy * 8]], { lw: 1.3, stroke: color }); [A, B].forEach(([x, y]) => this.line([[x - (ux - nx) * t, y - (uy - ny) * t], [x + (ux - nx) * t, y + (uy - ny) * t]], { lw: 2.2, stroke: color }));
    let ang = Math.atan2(uy, ux); if (ang > Math.PI / 2 || ang <= -Math.PI / 2) ang += Math.PI; const gap = side < 0 ? 9 : -9; return label ? this.text(label, (A[0] + B[0]) / 2 + nx * 9, (A[1] + B[1]) / 2 + ny * 9, { align: 'center', size, fill: color, turn: ang, base: gap > 0 ? 'alphabetic' : 'top', major, font }) : this;
  }
  note(x, y, x1, y1, label, o = {}) { const r = x1 >= x; this.disc(x, y, 3.4, { fill: o.fill || this.ink }); this.line([[x, y], [x1, y1], [x1 + (r ? 16 : -16), y1]], { lw: 1.1, alpha: .8, stroke: o.fill || true }); return this.text(label, x1 + (r ? 23 : -23), y1, { align: r ? 'left' : 'right', base: 'middle', size: 17, ...o }); }
  cross(x, y, r = 12, o = {}) { this.line([[x - r, y], [x + r, y]], { lw: 1.2, ...o }); return this.line([[x, y - r], [x, y + r]], { lw: 1.2, ...o }); }
  arrow(pts, o = {}) { const n = pts.length, [x, y] = pts[n - 1], [px, py] = pts[n - 2], a = Math.atan2(y - py, x - px), h = o.head || 15; this.line(pts, o); return this.poly([[x + Math.cos(a) * 3, y + Math.sin(a) * 3], [x - Math.cos(a - .42) * h, y - Math.sin(a - .42) * h], [x - Math.cos(a + .42) * h, y - Math.sin(a + .42) * h]], { fill: o.stroke && o.stroke !== true ? o.stroke : this.ink, alpha: o.alpha, z: o.z, oil: o.oil }); }

  /* ---- isometric projection: x runs down to the right, y down to the left, z up */
  iso(x, y, s) { this.o = { x, y, s }; return this; }
  at(x, y, z = 0) { const { o } = this; return [o.x + (x - y) * o.s * C30, o.y + (x + y) * o.s * S30 - z * o.s]; }
  face(pts, o) { return this.poly(pts.map((p) => this.at(...p)), { stroke: true, ...o }); }
  path(pts, o) { return this.line(pts.map((p) => this.at(...p)), o); }
  /** Three visible faces. col: [top, left, right] or one colour to be shaded. */
  box(x, y, z, w, d, h, col, o = {}) {
    const [t, l, r] = Array.isArray(col) ? col : [mix(col, '#ffffff', .22), col, mix(col, this.P.shade, .55)], q = { stroke: true, lw: 1.5, z: .5, ...o };
    this.face([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], { ...q, fill: l }); this.face([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], { ...q, fill: r });
    return this.face([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], { ...q, fill: t });
  }
  /** Upright cylinder on the isometric floor. */
  drum(x, y, z, r, h, col, o = {}) {
    const [cx, cy] = this.at(x, y, z), rx = r * this.o.s * 1.2247, ry = rx * .5774, H = h * this.o.s, q = { stroke: true, lw: 1.5, z: .5, ...o }, [t, s] = Array.isArray(col) ? col : [mix(col, '#ffffff', .2), mix(col, this.P.shade, .25)];
    this.shape((c) => { c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI); c.lineTo(cx - rx, cy - H); c.ellipse(cx, cy - H, rx, ry, 0, Math.PI, 0, true); c.closePath(); }, { ...q, fill: s }); return this.shape((c) => c.ellipse(cx, cy - H, rx, ry, 0, 0, 7), { ...q, fill: t });
  }
  ring(x, y, z, r, o = {}) { const [cx, cy] = this.at(x, y, z), rx = r * this.o.s * 1.2247; return this.shape((c) => c.ellipse(cx, cy, rx, rx * .5774, 0, 0, 7), { stroke: true, lw: 1.2, ...o }); }
  /** Draw flat things on an isometric plane, in units of the board. top: u→x, v→y. left (y = const): u→x, v→down. right (x = const): u→-y, v→down. */
  on(plane, x, y, z, fn) { const [ox, oy] = this.at(x, y, z), m = { top: [C30, S30, -C30, S30], left: [C30, S30, 0, 1], right: [C30, -S30, 0, 1] }[plane]; this.both((c) => { c.save(); c.transform(...m, ox, oy); }); const { small } = this; fn(this.o.s); this.small = small; this.both((c) => c.restore()); return this; }

  /* ---- frontal slab with a little thickness, for elevations */
  slab(x, y, w, h, d, col, o = {}) { const q = { stroke: true, lw: 1.6, z: .5, ...o }, e = d * .72, s = o.side || mix(col, this.P.shade, .5); this.poly([[x + w, y], [x + w + d, y + e], [x + w + d, y + h + e], [x + w, y + h]], { ...q, fill: s }); this.poly([[x, y + h], [x + d, y + h + e], [x + w + d, y + h + e], [x + w, y + h]], { ...q, fill: mix(s, this.P.shade, .3) }); return this.rect(x, y, w, h, { ...q, fill: col }); }
}
