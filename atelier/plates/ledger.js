/* voice-edu-platform: three surfaces around one record. The rows on the register are the visitor's own sandbox. */
import { mix, clamp } from './kit.js';

export default function () {
  const S0 = 88, O = [596, 214];
  const phone = [.55, 7.0], reg = [3.05, 3.05, 3.7, 3.9]; // register: x, y, width, depth
  const row = (i) => reg[1] + .95 + i * .47;
  return {
    state: { takes: [{ n: 1 }], open: 1, bound: true, glow: [1, 0, 0, 0, 0, 0] },
    focus: () => [640, 560],
    spots: () => { const at = (x, y, z) => [O[0] + (x - y) * S0 * .866, O[1] + (x + y) * S0 * .5 - z * S0]; return { phone: at(phone[0] + .7, phone[1], 1.5), door: at(2.6, 6.2, 0), register: at(reg[0] + 1.9, row(1), .8), console: at(6.6, .5, 1.5), step: at(6.9, 2.6, 0), site: at(.5, 3, 1.6) }; },
    draw(k, S) {
      const P = k.P, paper = '#fbf6ea', dark = P.shade; k.iso(O[0], O[1], S0);
      k.still('room', (k) => {
        k.iso(O[0], O[1], S0); k.face([[0, 0, 0], [8.6, 0, 0], [8.6, 8.2, 0], [0, 8.2, 0]], { fill: mix(P.ground, '#ffffff', .30), z: .2 }); for (let i = 1; i < 9; i++) { k.path([[i, 0, 0], [i, 8.2, 0]], { lw: 1, alpha: .28 }); if (i < 8.2) k.path([[0, i, 0], [8.6, i, 0]], { lw: 1, alpha: .28 }); }
        [[0, 0, 9.8, 0], [0, 0, 0, 9.6], [8.6, 0, 8.6, 9.2], [0, 8.2, 9.6, 8.2]].forEach(([a, b, c, d]) => { const p = k.at(a, b), q = k.at(c, d); k.guide(p[0], p[1], q[0], q[1], 60); });
        // conduits let into the floor, one each way
        const run = (pts, col, w = .34) => { k.path(pts.map(([x, y]) => [x, y, .01]), { stroke: dark, lw: w * S0 + 7, alpha: .9 }); k.path(pts.map(([x, y]) => [x, y, .02]), { stroke: col, lw: w * S0, z: .25 }); };
        run([[1.5, 7], [1.5, 5], [3.2, 5]], P.ribbon); run([[6.7, 4.2], [7.5, 4.2], [7.5, .9]], P.ribbon); run([[7.0, .9], [7.0, 3.5], [6.6, 3.5]], P.second, .2); run([[3.2, 5.7], [2.3, 5.7], [2.3, 7.4], [1.9, 7.4]], P.second, .2); run([[.7, 3.2], [2.2, 3.2], [2.2, 4.1], [3.1, 4.1]], P.sky, .16);

        // left wall: the brand site
        k.box(.12, 1.0, 0, .22, 4.5, 3.05, [P.haze, mix(P.sky, P.shade, .3), P.sky], { z: .3 });
        k.on('right', .34, 5.5, 3.05, (u) => { const w = 4.5 * u, h = 3.05 * u; k.rect(12, 12, w - 24, h - 24, { fill: paper, stroke: true, z: .32 }); k.rect(12, 12, w - 24, 26, { fill: mix(P.sky, P.shade, .25), stroke: true, z: .33 }); [0, 1, 2].forEach((i) => k.disc(28 + i * 15, 25, 4.4, { fill: paper })); k.text('https://', 82, 31, { size: 15, fill: paper }); k.rect(28, 58, w * .47, 96, { fill: P.light, stroke: true }); k.poly([[28, 154], [92, 92], [130, 126], [166, 78], [28 + w * .47, 154]], { fill: P.shade, stroke: true }); k.disc(196, 82, 13, { fill: P.second, stroke: true }); [0, 1, 2, 3].forEach((i) => k.rect(w * .47 + 48, 62 + i * 24, [116, 134, 92, 60][i], 9, { fill: i ? mix(k.ink, paper, .45) : k.ink })); [0, 1, 2].forEach((i) => { k.rect(28 + i * 116, 178, 102, 62, { fill: [P.haze, P.ground, mix(P.sky, paper, .4)][i], stroke: true }); }); });

        // right wall: the teacher's console, frame only
        k.box(3.7, .12, 0, 4.7, .22, 3.25, [P.haze, mix(P.second, P.ground, .3), mix(P.secondShade, P.shade, .3)], { z: .34 });

        // the register and what it stands on
        k.box(reg[0] - .35, reg[1] - .35, 0, reg[2] + .7, reg[3] + .7, .30, [mix(P.sky, '#ffffff', .25), P.shade, mix(P.shade, '#0b2a26', .5)], { z: .4 });
        for (let i = 0; i < 9; i++) k.box(reg[0] - .04 * (i % 2), reg[1] + .03 * (i % 3), .30 + i * .05, reg[2], reg[3], .05, [paper, mix(P.ground, paper, .45), mix(P.ground, P.shade, .35)], { lw: 1, z: .5 });
        k.on('left', reg[0] - .35, reg[1] + reg[3] + .35, .3, () => k.text('SQLite · WAL', 150, 21, { size: 17, fill: '#f4efe0' }));
        k.box(phone[0] - .12, phone[1] - .3, 0, 1.68, .62, .12, [P.ground, P.groundShade, P.shade], { z: .55 });
        k.box(phone[0], phone[1] - .1, .12, 1.44, .2, 2.75, ['#3a4048', '#1d2126', '#121418'], { z: .7 });
      });

      const takes = S.takes, vis = takes.slice(-6), glow = (i) => clamp(S.glow[i] || 0), G = { A: P.sky, B: P.second, C: P.light };
      // register page: one line per take, grade bound to its own row
      const X = reg[0], Y = reg[1], Z = .76; k.face([[X, Y, Z], [X + reg[2], Y, Z], [X + reg[2], Y + reg[3], Z], [X, Y + reg[3], Z]], { fill: paper, z: .56, lw: 2 });
      k.on('top', X, Y, Z, (u) => {
        const w = reg[2] * u; k.rect(0, 0, w, .62 * u, { fill: P.shade, stroke: true, z: .57 }); k.text(['TAKE', '练习'], 18, 36, { size: 19, fill: paper, major: true }); k.text(['GRADE', '评级'], w - 18, 36, { size: 19, fill: paper, align: 'right', major: true });
        for (let i = 0; i < 6; i++) { const y = (row(i) - Y - .18) * u, h = .41 * u, t = vis[i]; k.line([[10, y + h], [w - 10, y + h]], { lw: 1, alpha: .5 }); if (!t) continue; const hot = glow(i); k.rect(8, y + 2, w - 16, h - 4, { fill: t.wrong ? mix(paper, P.ribbon, .55) : t.g ? mix(paper, G[t.g] || P.second, .55) : mix(paper, P.haze, .6), z: .58, oil: hot > .5 ? 1 : 0 }); k.text(String(t.n).padStart(2, '0'), 22, y + h * .72, { size: 23, weight: 600, major: true }); if (!k.small) for (let j = 0; j < 26; j++) { const a = 3 + 9 * Math.abs(Math.sin(j * 1.7 + t.n * 2.1) * Math.sin(j * .5 + t.n)); k.line([[74 + j * 5.4, y + h / 2 - a], [74 + j * 5.4, y + h / 2 + a]], { lw: 2.2, alpha: .75 }); } k.rect(w - 62, y + 5, 46, h - 10, { fill: t.g ? (t.wrong ? P.ribbon : k.ink) : paper, stroke: true, z: .6 }); k.text(t.g || '·', w - 39, y + h * .73, { size: 22, weight: 600, fill: t.g ? paper : k.ink, align: 'center', major: true }); }
      });

      // console face: the take on the desk, and three grades
      k.on('left', 3.7, .34, 3.25, (u) => {
        const w = 4.7 * u, h = 3.25 * u, t = takes[S.open - 1]; k.rect(12, 12, w - 24, h - 24, { fill: paper, stroke: true, z: .36 }); k.rect(12, 12, 84, h - 24, { fill: P.shade, stroke: true }); for (let i = 0; i < Math.min(6, takes.length); i++) { const a = i === S.open - 1; k.rect(22, 26 + i * 36, 64, 27, { fill: a ? P.second : mix(P.shade, paper, .25), stroke: true, lw: 1.2 }); k.text(String(i + 1), 54, 46 + i * 36, { size: 17, align: 'center', fill: a ? k.ink : paper }); }
        k.text([`Take ${S.open}`, `第 ${S.open} 次`], 118, 50, { size: 27, font: 'serif', major: true }); for (let j = 0; j < 44; j++) { const a = (t ? 1 : .15) * (4 + 34 * Math.abs(Math.sin(j * .9 + S.open * 2.1) * Math.sin(j * .21 + .4))); k.line([[120 + j * 6, 112 - a], [120 + j * 6, 112 + a]], { lw: 3, stroke: j < 18 ? P.ribbon : k.ink }); } k.line([[116, 112], [388, 112]], { lw: 1 });
        ['A', 'B', 'C'].forEach((g, i) => { const on = t && t.g === g; k.rect(118 + i * 92, 176, 80, 62, { fill: on ? P.ribbon : mix(G[g], paper, .25), stroke: true, lw: 2, z: .4, oil: on ? 1 : 0 }); k.text(g, 158 + i * 92, 218, { size: 32, weight: 600, align: 'center', fill: on ? paper : k.ink, major: true }); });
      });

      // the Mini Program
      k.on('left', phone[0], phone[1] + .1, 2.87, (u) => {
        const w = 1.44 * u, h = 2.75 * u; k.rect(7, 9, w - 14, h - 18, { fill: paper, stroke: true, r: 9, z: .74 }); k.rect(7, 9, w - 14, 30, { fill: P.sky, stroke: true, z: .74 }); k.disc(w / 2, h - 34, 15, { fill: P.ribbon, stroke: true, z: .76 }); const last = takes.slice(-4); last.forEach((t, i) => { k.rect(15, 50 + i * 34, w - 30, 27, { fill: t.g ? mix(G[t.g] || P.second, paper, .35) : P.haze, stroke: true, lw: 1.3, z: .75 }); k.text(String(t.n), 24, 69 + i * 34, { size: 16 }); if (t.g) k.text(t.g, w - 24, 69 + i * 34, { size: 16, align: 'right', weight: 600 }); });
      });
      const p = k.at(phone[0] + .7, phone[1] + .4, 0), c = k.at(8.4, .4, 3.25), s = k.at(.3, 5.5, 3.05); k.note(p[0] - 30, p[1] + 2, p[0] - 58, p[1] + 128, ['Student · Mini Program', '学生 · 小程序'], { align: 'left' }); k.line([[p[0] - 58, p[1] + 128], [p[0] - 36, p[1] + 128]], { lw: 1.1 }); k.note(c[0] - 150, c[1] - 78, c[0] - 176, c[1] - 236, ['Teacher · Console', '老师 · 后台'], { align: 'right' }); k.note(s[0] + 150, s[1] - 86, s[0] + 122, s[1] - 170, ['Brand site', '品牌官网'], { align: 'right' });
    }
  };
}
