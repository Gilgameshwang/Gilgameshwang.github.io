/* voice-lab: one line of Mandarin as a score. Pitch on a five-level staff, energy as terrain, time in milliseconds. The pause is a real valley. */
import { mix, lerp, smooth, noise } from './kit.js';

const X0 = 40, X1 = 1160, MAX = 2800, N = 25, GAP = 18.6;
const tx = (ms) => X0 + (X1 - X0) * ms / MAX;

export function timing(beats, gap, m) { // m: 0 is the flat read, 1 the directed one
  const total = beats.reduce((s, b) => s + b.d, 0), n = beats.reduce((s, b) => s + Array.from(b.w).length, 0), per = total / n; let t = 0, i = 0; const out = [], B = [];
  beats.forEach((b, bi) => { const w = Array.from(b.w), t0 = t, i0 = i; w.forEach((c, j) => { const u = (j + .5) / w.length, dt = b.d * j / w.length + t0; out.push({ c, b: bi, t: lerp(i * per, dt, m), d: lerp(per, b.d / w.length, m), p: lerp(.5, b.p[0] + (b.p[1] - b.p[0]) * u, m), s: b.s ? m : 0 }); i++; }); B.push({ t0: lerp(i0 * per, t0, m), t1: lerp(i * per, t0 + b.d, m), b }); t += b.d + (bi === 1 ? gap : 0); });
  return { syl: out, beats: B, end: lerp(total, t, m) };
}

export default function (plate) {
  const beats = plate.project.spec.beats;
  return {
    state: { gap: 240, m: 1, ms: -1 }, fast: ['ms'],
    focus: (S) => [tx(770 + S.gap / 2), 640],
    spots: (S) => ({ pause: [tx(770 + S.gap / 2), 700], start: [tx(0), 690], end: [tx(timing(beats, S.gap, S.m).end), 690], now: [tx(Math.max(0, S.ms)), 740 + 90 * Math.sin(S.ms / 150)], voice: [tx(Math.max(0, S.ms)), 250] }),
    mark: (S) => (S.ms >= 0 ? [tx(S.ms), 40, 1052] : null),
    draw(k, S) {
      const P = k.P, T = timing(beats, S.gap, S.m), col = [P.sky, P.second, P.light, P.ribbon, P.ground];
      k.still('staff', (k) => {
        for (let i = 0; i < 5; i++) { const y = 88 + i * 52; k.line([[X0 - 60, y], [X1 + 60, y]], { lw: 1.5, alpha: .75 }); k.text(String(5 - i), X0 - 16, y + 7, { size: 19, align: 'right', major: true }); }
        k.guide(X0, 20, X0, 1070, 40, .5); k.line([[X0, 990], [X1, 990]], { lw: 2 });
        for (let ms = 0; ms <= MAX; ms += 20) { const x = tx(ms), a = ms % 500 === 0 ? 22 : ms % 100 === 0 ? 14 : 7; k.line([[x, 990], [x, 990 + a]], { lw: ms % 100 ? 1 : 1.8, alpha: ms % 100 ? .6 : 1 }); if (ms % 500 === 0) k.text(ms ? String(ms) : '0 ms', x, 1036, { size: 18, align: ms ? 'center' : 'left', major: true }); }
      });

      // onsets fall through the whole sheet
      T.beats.forEach(({ t0, t1 }) => { k.line([[tx(t0), 60], [tx(t0), 990]], { lw: 1, alpha: .45, dash: [10, 7] }); k.line([[tx(t1), 60], [tx(t1), 990]], { lw: 1, alpha: .3, dash: [4, 7] }); });
      const g0 = T.beats[1].t1, g1 = T.beats[2].t0, wide = tx(g1) - tx(g0) > 8;
      if (wide) k.poly([[tx(g0), 60], [tx(g1), 60], [tx(g1), 990], [tx(g0), 990]], { fill: mix(P.ribbon, '#ffffff', .62), alpha: .5 });

      // pitch contours, one ribbon per phrase
      const py = (p) => 88 + 208 * (1 - p); T.beats.forEach(({ t0, t1, b }, i) => { const a = lerp(.5, b.p[0], S.m), z = lerp(.5, b.p[1], S.m), f = (u) => [lerp(tx(t0) + 9, tx(t1) - 9, u), py(lerp(a, z, smooth(u)) + Math.sin(u * Math.PI) * .05 * S.m)]; k.curve(f, 26, { lw: b.s ? 30 : 20, stroke: mix(col[i], P.shade, .12), z: .7, oil: b.s && S.m > .5 ? 1 : 0 }); k.curve((u) => { const q = f(u); return [q[0], q[1] - (b.s ? 15 : 10)]; }, 26, { lw: 2.2 }); k.curve((u) => { const q = f(u); return [q[0], q[1] + (b.s ? 15 : 10)]; }, 26, { lw: 1.6 }); });
      T.syl.forEach((s) => k.text(s.c, tx(s.t + s.d / 2), 392, { font: 'serif', size: 42 + 16 * s.s, align: 'center', weight: 500, major: true }));

      // terrain: bands from high to low, nearest last. Silence is flat ground.
      const step = 6.4, n = Math.floor((X1 - X0) / step), one = (X1 - X0) / MAX, glyph = T.syl.map((s) => { const q = s.c.charCodeAt(0); return [.84 - .10 * noise(q), .50 + .20 * noise(q + 3), .17]; });
      const near = [], E = []; for (let i = 0, c = 0; i <= n; i++) { const ms = i * step / one; while (c < T.syl.length - 1 && T.syl[c + 1].t <= ms) c++; near.push(c); let v = 0; for (let j = Math.max(0, c - 1); j <= Math.min(T.syl.length - 1, c + 1); j++) { const s = T.syl[j], u = (ms - s.t) / s.d; if (u > -.12 && u < 1.16) v = Math.max(v, smooth((u + .10) / .24) * (1 - smooth((u - .52) / .62)) * (.72 + .5 * s.s)); } E.push(v); }
      k.rect(X0, 492, X1 - X0, 494, { fill: mix(P.haze, '#ffffff', .35), z: .22 });
      for (let j = 0; j < N; j++) {
        const f = j / (N - 1), y = 512 + j * GAP, form = glyph.map(([a, b, c]) => Math.exp(-(((f - a) / .11) ** 2)) + .85 * Math.exp(-(((f - b) / .09) ** 2)) + .5 * Math.exp(-(((f - c) / .08) ** 2)) + .14), pts = []; for (let i = 0; i <= n; i++) { const c = near[i], e = E[i]; pts.push([X0 + i * step, e < .01 ? y : y - 122 * e * form[c] * (.74 + .26 * Math.sin(i * (.84 + T.syl[c].p * .5) + j * .55) + .16 * Math.sin(i * .36 + j * 1.9))]); }
        T.beats.forEach(({ t0, t1 }, i) => { const seg = pts.slice(Math.max(0, Math.round(t0 * one / step)), Math.min(n, Math.round(t1 * one / step)) + 1); if (seg.length > 2) k.poly([...seg, [seg[seg.length - 1][0], y + GAP], [seg[0][0], y + GAP]], { fill: mix(col[i], P.shade, .05 + .34 * (1 - f) + .10 * (j % 2)), z: .3 + f * .5 }); });
        k.line(pts, { lw: 1.9 });
      }

      // the figures
      T.beats.forEach(({ t0, t1, b }) => k.dim(tx(t0), 1068, tx(t1), 1068, k.small ? null : String(Math.round(t1 - t0)), { size: 17 }));
      if (wide) { const a = tx(g0), b = tx(g1), y = 452; k.line([[a, y - 12], [a, y + 12]], { lw: 3.4, stroke: P.ribbon, oil: 1 }); k.line([[b, y - 12], [b, y + 12]], { lw: 3.4, stroke: P.ribbon, oil: 1 }); k.line([[a, y], [b, y]], { lw: 4.4, stroke: P.ribbon, oil: 1 }); k.text(`${Math.round(g1 - g0)} ms`, (a + b) / 2, y - 18, { size: 25, weight: 600, align: 'center', fill: P.ribbonShade, major: true }); }
    }
  };
}
