/* dual-rag: two indexes in two glass vaults. The right one holds exactly 531 points, one per passage. Merge them and the wall comes down. */
import { mix, lerp, smooth, noise } from './kit.js';

const NF = 531, NS = 64, GA = 2.39996;
export default function () {
  const S0 = 96, O = [452, 262], A = [0, 0, 3.1, 4.2, 2.55], B = [3.9, 0, 4.6, 4.2, 2.75]; // vaults: x, y, w, d, h
  const fact = Array.from({ length: NF }, (_, i) => { const l = i % 9, j = Math.floor(i / 9), r = Math.sqrt((j + .5) / 59) * 1.86, a = j * GA + l * .22; return [B[0] + 2.3 + Math.cos(a) * r, 2.1 + Math.sin(a) * r, .22 + l * .275]; });
  const hand = (u) => { const a = u * Math.PI * 11, r = .30 + .12 * Math.sin(u * 9); return [A[0] + .42 + 2.2 * u + r * Math.sin(a), 2.5 - 1.1 * Math.sin(u * 3.1) + .10 * Math.sin(a), 1.15 + .42 * u - (r + .26 * Math.abs(Math.sin(u * 4.4))) * Math.cos(a)]; }; // joined-up loops, like a line of cursive
  const style = Array.from({ length: NS }, (_, i) => hand(i / (NS - 1)));
  // where everything ends up once there is only one index
  const all = (i, n, s) => { const u = noise(i * 1.7 + s), v = noise(i * 3.1 + s + 9), w = noise(i * 5.3 + s + 21); return [lerp(.3, 8.2, u), lerp(.3, 3.9, v), lerp(.2, 2.4, w)]; };
  const factM = fact.map((p, i) => all(i, NF, 1)), styleM = style.map((p, i) => all(i, NS, 77)); const P3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const Q = [3.5, 4.75, 3.15], iso = (x, y, z) => [O[0] + (x - y) * S0 * .866, O[1] + (x + y) * S0 * .5 - z * S0], pick = (l, n, m, b) => l.map((i) => (n === NF ? (i * 97 + 41) % NF : (i * 13 + 5) % NS));
  return {
    state: { mix: 0, fact: [0], style: [0] }, focus: () => [640, 520],
    spots: (S) => ({ query: iso(...Q), wall: iso(3.5, 2.1, 1.3), style: iso(1.5, 2.1, 1.3), fact: iso(6.2, 2.1, 1.3), hitFact: iso(...P3(fact[pick(S.fact.length ? S.fact : [0], NF)[0]], factM[pick(S.fact.length ? S.fact : [0], NF)[0]], S.mix)), hitStyle: iso(...P3(style[pick(S.style.length ? S.style : [0], NS)[0]], styleM[pick(S.style.length ? S.style : [0], NS)[0]], S.mix)) }),
    draw(k, S) {
      const P = k.P, m = smooth(S.mix), glass = mix(P.sky, '#ffffff', .55); k.iso(O[0], O[1], S0);
      k.still('floor', (k) => {
        k.iso(O[0], O[1], S0); k.box(-.45, -.45, -.62, 9.4, 5.1, .34, [mix(P.ground, '#ffffff', .25), P.shade, P.groundShade], { z: .2 }); k.box(-.2, -.2, -.28, 8.9, 4.6, .28, [mix(P.haze, '#ffffff', .4), mix(P.ground, P.shade, .35), mix(P.shade, P.groundShade, .4)], { z: .3 });
        for (let i = 0; i <= 8.5; i += .5) k.path([[i, 0, 0], [i, 4.2, 0]], { lw: 1, alpha: i % 1 ? .16 : .34 }); for (let i = 0; i <= 4.2; i += .5) k.path([[0, i, 0], [8.5, i, 0]], { lw: 1, alpha: i % 1 ? .16 : .34 });
        [[-.45, -.45, 10.4, -.45], [-.45, -.45, -.45, 6.2], [8.95, -.45, 8.95, 6.2], [-.45, 4.65, 10.2, 4.65]].forEach(([a, b, c, d]) => { const p = k.at(a, b, -.28), q = k.at(c, d, -.28); k.guide(p[0], p[1], q[0], q[1], 40); });
        // back walls carry shelves on the fact side and loose rules on the style side
        const wall = (V, col) => { const [x, y, w, d, h] = V; k.face([[x, y, 0], [x + w, y, 0], [x + w, y, h], [x, y, h]], { fill: mix(col, '#ffffff', .30), z: .32 }); k.face([[x, y, 0], [x, y + d, 0], [x, y + d, h], [x, y, h]], { fill: mix(col, P.shade, .18), z: .34 }); };
        wall(B, P.second); for (let l = 0; l < 9; l++) { k.path([[B[0], 0, .22 + l * .275], [B[0] + B[2], 0, .22 + l * .275]], { lw: 1.2, alpha: .6 }); k.path([[B[0], 0, .22 + l * .275], [B[0], B[3], .22 + l * .275]], { lw: 1.2, alpha: .6 }); } for (let i = 1; i < 23; i++) k.path([[B[0] + i * .2, 0, .22], [B[0] + i * .2, 0, 2.42]], { lw: 1, alpha: .3 });
        wall(A, P.light); for (let l = 0; l < 7; l++) k.curve((u) => k.at(A[0] + u * A[2], 0, .35 + l * .33 + .09 * Math.sin(u * 13 + l * 2)), 40, { lw: 1.3, alpha: .55 });
      });
      // the wall between, solid until the indexes are shared
      const wh = lerp(2.95, .05, m); k.box(3.28, -.12, 0, .44, 4.44, wh, [P.haze, mix(P.shade, P.secondShade, .3), mix(P.shade, P.groundShade, .3)], { z: .46 }); if (m < .5) for (let i = 1; i < 6; i++) k.path([[3.28, 4.32, wh * i / 6], [3.72, 4.32, wh * i / 6]], { lw: 1.2, alpha: .6 });

      // points stand on stems, so their height reads. Farther ones first.
      const F = fact.map((p, i) => [P3(p, factM[i], m), 0, i]), T = style.map((p, i) => [P3(p, styleM[i], m), 1, i]), hf = pick(S.fact, NF), hs = pick(S.style, NS);
      if (m < .98) for (let l = 0; l < 9; l++) k.ring(B[0] + 2.3, 2.1, .22 + l * .275, 1.95, { lw: 1.1, alpha: .5 * (1 - m) });
      [...F, ...T].sort((a, b) => (a[0][0] + a[0][1] + a[0][2] * .5) - (b[0][0] + b[0][1] + b[0][2] * .5)).forEach(([p, s, i]) => { const [x, y] = k.at(...p), [gx, gy] = k.at(p[0], p[1], 0); if (i % 3 === 0 || s) k.line([[x, y], [gx, gy]], { lw: 1, alpha: s ? .4 : .22 }); k.disc(x, y, s ? 7.5 : 5.6, { fill: s ? P.ribbon : mix(P.second, i % 9 > 4 ? '#ffffff' : P.secondShade, .28), stroke: true, lw: 1.3, z: .5 + p[2] * .1 }); });
      // the hand: one continuous stroke through every sentence it learned from
      if (m < .9) { const pts = []; for (let i = 0; i <= 260; i++) pts.push(k.at(...hand(i / 260))); k.line(pts, { lw: 9, stroke: P.ribbon, alpha: 1 - m, z: .6, oil: m < .4 ? 1 : 0 }); k.line(pts, { lw: 1.6, alpha: (1 - m) * .9 }); }
      // glass and corner posts in front
      const cage = ([x, y, w, d, h], a) => { [[x, y + d], [x + w, y + d], [x + w, y]].forEach(([p, q]) => k.path([[p, q, 0], [p, q, h]], { lw: 4.4, alpha: a })); k.path([[x, y + d, h], [x + w, y + d, h], [x + w, y, h], [x, y, h], [x, y + d, h]], { lw: 3.4, alpha: a }); k.face([[x, y + d, 0], [x + w, y + d, 0], [x + w, y + d, h], [x, y + d, h]], { fill: glass, alpha: .12, stroke: false }); }; cage(A, 1 - m * .7); cage(B, 1 - m * .7);

      // one question, asked of each
      const q = k.at(...Q), lead = (p, col, w) => { const e = k.at(...p); k.line([q, e], { lw: w, stroke: col, oil: 1 }); k.line([q, e], { lw: 1.3 }); k.disc(e[0], e[1], 17, { fill: col, stroke: true, lw: 2.4, oil: 1, z: .9 }); k.arc(e[0], e[1], 27, 0, 7, { lw: 1.6 }); }; hs.forEach((i) => lead(T[i][0], P.ribbon, 6)); hf.forEach((i) => lead(F[i][0], mix(P.second, P.secondShade, .25), 6)); k.poly([[q[0], q[1] - 34], [q[0] + 27, q[1]], [q[0], q[1] + 34], [q[0] - 27, q[1]]], { fill: P.haze, stroke: true, lw: 2.4, z: 1, oil: 1 }); k.line([[q[0] - 27, q[1]], [q[0], q[1] + 9], [q[0] + 27, q[1]]], { lw: 1.6 }); k.line([[q[0], q[1] - 34], [q[0], q[1] + 9]], { lw: 1.6 });
      k.on('left', B[0] + .1, 4.4, 0, () => k.text(['facts · 531', '事实 · 531'], 8, 22, { size: 25, weight: 600, fill: '#fbf4e4', major: true })); k.on('left', A[0] - .1, 4.4, 0, () => k.text(['style', '文风'], 8, 22, { size: 25, weight: 600, fill: '#fbf4e4', major: true }));
    }
  };
}
