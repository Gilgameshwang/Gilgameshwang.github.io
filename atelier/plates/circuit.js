/* resilient-ops: a blueprint of two mechanisms. Above, an encrypted snapshot on its way between machines. Below, a policy lock and a breaker on the job line. */
import { mix, lerp, clamp } from './kit.js';

const RULES = ['secrets', 'recursive-delete', 'history-rewrite', 'open-ended-spend', 'install-script'];
export default function () {
  const L = { x: 236, y: 560, w: 484, h: 330 }, bus = 800, cx = (i) => L.x + 58 + i * 92, B = { x: 838, y: 560, w: 306, h: 330 };
  return {
    state: { rule: -1, pin: [0, 0, 0, 0, 0], open: 0, verdict: 'allow', cmd: 'restic backup ~/workspace', spend: 0, cap: 0 },
    focus: () => [560, 700],
    spots: (S) => ({ ticket: [70, bus], lock: [L.x + 20, bus], rule: [cx(Math.max(0, S.rule)), 700], breaker: [B.x + 80, bus], arc: [B.x + 170, 700], cloud: [1185, bus], a: [130, 250], aes: [470, 245], repo: [770, 260], b: [1070, 250] }),
    draw(k, S) {
      const P = k.P, I = k.ink, deep = mix(P.groundShade, P.sky, .35);
      k.still('plan', (k) => {
        for (let x = -60; x <= 1260; x += 40) k.line([[x, -60], [x, 1160]], { lw: .8, alpha: x % 200 ? .07 : .16 }); for (let y = -60; y <= 1160; y += 40) k.line([[-60, y], [1260, y]], { lw: .8, alpha: y % 200 ? .07 : .16 });
        // two machines
        const laptop = (x, y) => { k.slab(x, y, 206, 142, 14, P.light, { z: .5 }); k.rect(x + 12, y + 12, 182, 112, { fill: P.shade, stroke: true, z: .5 }); [0, 1, 2, 3, 4].forEach((i) => { k.rect(x + 24 + (i % 3) * 13, y + 25 + i * 19, 9, 9, { fill: [P.haze, P.second, P.second, P.haze, P.second][i], stroke: true, lw: 1 }); k.line([[x + 42 + (i % 3) * 13, y + 30 + i * 19], [x + 112 + (i * 37) % 60, y + 30 + i * 19]], { lw: 3, alpha: .8 }); }); k.poly([[x - 22, y + 184], [x + 228, y + 184], [x + 210, y + 142], [x - 4, y + 142]], { fill: P.ground, stroke: true, z: .55 }); for (let r = 0; r < 3; r++) k.line([[x + 8 - r * 4, y + 152 + r * 9], [x + 198 + r * 4, y + 152 + r * 9]], { lw: 5, stroke: P.shade, dash: [11, 5] }); };
        k.line([[250, 236], [962, 236]], { lw: 15, stroke: deep }); k.line([[250, 228], [962, 228]], { lw: 1.6 }); k.line([[250, 244], [962, 244]], { lw: 1.6 }); laptop(26, 150); laptop(966, 150);
        // the workspace leaves in chunks
        [[262, 0], [300, 1], [338, 0]].forEach(([x, a]) => k.slab(x, 218 + a * 3, 30, 34, 7, P.haze, { z: .6 })); [[622, 0], [654, 0]].forEach(([x]) => { k.slab(x, 218, 24, 34, 7, P.shade, { z: .6 }); for (let i = 0; i < 4; i++) k.line([[x + 3, 224 + i * 8], [x + 21, 224 + i * 8]], { lw: 2, dash: [3 + i, 3] }); }); [[894, 0], [928, 1]].forEach(([x, a]) => k.slab(x, 218 + a * 3, 26, 34, 7, P.haze, { z: .6 }));
        // AES works on a 4 × 4 state; each row shifts one further than the last
        const ax = 396, ay = 140, q = 48; k.slab(ax - 16, ay - 16, q * 4 + 32, q * 4 + 32, 22, P.ground, { z: .7 }); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const s = (c + r) % 4; k.rect(ax + c * q + 2, ay + r * q + 2, q - 4, q - 4, { fill: [P.second, P.sky, P.light, P.shade][s], stroke: true, lw: 1.4, z: .74 }); } for (let r = 1; r < 4; r++) k.arrow([[ax + q * 4 - 10, ay + r * q + q / 2], [ax + q * 4 - 10 - r * q * .8, ay + r * q + q / 2]], { lw: 3.4, head: 13 });
        k.dim(ax - 16, ay - 16, ax + q * 4 + 16, ay - 16, 'AES-256', { off: 30, size: 23, major: true }); k.guide(ax - 16, ay + q * 4 + 16, ax + q * 4 + 16, ay + q * 4 + 16, 60);
        // the repository: deduplicated packs
        for (let i = 0; i < 5; i++) { const y = 336 - i * 38; k.shape((c) => { c.ellipse(772, y, 74, 21, 0, 0, Math.PI); c.lineTo(698, y - 30); c.ellipse(772, y - 30, 74, 21, 0, Math.PI, 0, true); c.closePath(); }, { fill: i % 2 ? P.sky : P.ground, stroke: true, z: .55 }); k.disc(772, y - 30, 74, { flat: .284, fill: P.haze, stroke: true, z: .56 }); k.line([[716, y - 4], [742, y + 5]], { lw: 4, dash: [6, 4] }); } k.disc(772, 154, 26, { flat: .284, stroke: true, lw: 2 });
        k.text('restic', 772, 396, { size: 23, align: 'center', major: true }); k.text(['machine A', '电脑 A'], 129, 372, { size: 19, align: 'center' }); k.text(['machine B', '电脑 B'], 1069, 372, { size: 19, align: 'center' });
        k.axis(-60, 470, 1260, 470);

        // lock body, in section
        k.slab(L.x, L.y, L.w, L.h, 24, P.ground, { z: .5 }); for (let i = -9; i < 15; i++) { const a = Math.max(0, -i * 34), b = Math.min(L.h, L.w - i * 34); if (b > a) k.line([[L.x + i * 34 + a, L.y + L.h - a], [L.x + i * 34 + b, L.y + L.h - b]], { lw: 1.1, alpha: .4 }); } k.rect(L.x + 16, L.y + 168, L.w - 32, 4, { fill: I, alpha: .8 });
        k.rect(L.x - 34, bus - 30, L.w + 92, 60, { fill: P.groundShade, stroke: true, z: .46 });
        // breaker bed
        k.slab(B.x, B.y, B.w, B.h, 24, P.shade, { z: .5 }); [[14, 14], [B.w - 14, 14], [14, B.h - 14], [B.w - 14, B.h - 14]].forEach(([x, y]) => { k.disc(B.x + x, B.y + y, 7, { fill: P.light, stroke: true }); }); [B.x + 74, B.x + 236].forEach((x) => { k.rect(x - 24, bus - 26, 48, 74, { fill: P.second, stroke: true, z: .66 }); k.rect(x - 7, bus - 52, 14, 54, { fill: P.light, stroke: true, z: .68 }); k.disc(x, bus + 30, 8, { fill: P.shade, stroke: true }); }); k.arc(B.x + 236, bus - 34, 176, Math.PI, Math.PI * 1.42, { lw: 1.2, alpha: .8, dash: [8, 7] });
        k.line([[720, bus], [B.x + 52, bus]], { lw: 22, stroke: deep }); k.line([[B.x + 262, bus], [1260, bus]], { lw: 22, stroke: deep });
        k.dim(L.x, L.y + L.h, L.x + L.w, L.y + L.h, ['policy', '策略'], { off: 46, side: 1, size: 20 }); k.dim(B.x, B.y + B.h, B.x + B.w, B.y + B.h, ['breaker', '熔断'], { off: 46, side: 1, size: 20 });
      });

      // the job line: it runs as far as it is allowed to
      const stop = S.verdict === 'allow' || S.verdict === 'trip' ? 1 : 0, live = P.ribbon, xr = S.rule >= 0 ? cx(S.rule) - 22 : L.x + L.w; k.line([[-60, bus], [stop ? B.x + 52 : xr, bus]], { lw: 15, stroke: live, z: .52, oil: 1 }); k.line([[-60, bus - 8], [stop ? B.x + 52 : xr, bus - 8]], { lw: 1.4 }); k.line([[-60, bus + 8], [stop ? B.x + 52 : xr, bus + 8]], { lw: 1.4 });
      const flow = stop && S.open < .08; if (flow) k.line([[B.x + 262, bus], [1260, bus]], { lw: 15, stroke: live, oil: 1 });

      // five rules, five pins. A match drops its pin across the line.
      RULES.forEach((r, i) => { const x = cx(i), d = clamp(S.pin[i]), hit = i === S.rule, tip = lerp(712, bus + 24, d), top = L.y + 18, w = 34; k.rect(x - w / 2 - 6, L.y - 10, w + 12, 168, { fill: P.groundShade, stroke: true, z: .44 }); k.rect(x - w / 2 - 14, L.y - 22, w + 28, 18, { fill: P.second, stroke: true, z: .6 });
        const s0 = top - 8, s1 = lerp(640, 716, d), turns = 7; for (let j = 0; j < turns; j++) { const y = lerp(s0, s1, j / turns), e = (s1 - s0) / turns; k.line([[x - w / 2 + 3, y], [x + w / 2 - 3, y + e * .5], [x - w / 2 + 3, y + e]], { lw: 3 }); }
        k.poly([[x - w / 2, s1], [x + w / 2, s1], [x + w / 2, tip - 16], [x, tip], [x - w / 2, tip - 16]], { fill: hit ? (S.verdict === 'ask' ? P.haze : P.ribbon) : P.light, stroke: true, lw: 2, z: .72, oil: hit ? 1 : 0 }); k.line([[x - w / 2, s1 + 14], [x + w / 2, s1 + 14]], { lw: 2 });
        k.text(r, x - 4, L.y - 36, { size: 17, turn: -.62, fill: hit ? P.haze : I, weight: hit ? 700 : 500 }); });

      // knife switch
      const hx = B.x + 236, hy = bus - 34, a = Math.PI + clamp(S.open) * .98, len = 178, dx = Math.cos(a), dy = Math.sin(a), n = [-dy, dx], at = (u, v) => [hx + dx * u + n[0] * v, hy + dy * u + n[1] * v]; k.poly([at(-16, -10), at(len, -8), at(len, 8), at(-16, 10)], { fill: S.open > .5 ? P.ribbon : P.second, stroke: true, lw: 2, z: .85, oil: S.open > .5 ? 1 : 0 }); k.poly([at(len - 4, -13), at(len + 58, -10), at(len + 58, 10), at(len - 4, 13)], { fill: P.shade, stroke: true, lw: 2, z: .88 }); k.disc(hx, hy, 13, { fill: P.light, stroke: true, z: .9 }); k.disc(hx, hy, 4, { fill: P.shade });
      if (S.open > .12) for (let i = 0; i < 9; i++) { const t = i / 9 * 6.28, r = 12 + 16 * ((i * 7) % 3) * S.open; k.line([[B.x + 74 + Math.cos(t) * 10, bus - 60 + Math.sin(t) * 10], [B.x + 74 + Math.cos(t) * (14 + r), bus - 60 + Math.sin(t) * (14 + r)]], { lw: 3, stroke: P.haze, oil: 1 }); }

      // the command under test, on its ticket
      k.rect(-14, bus - 86, 222, 50, { fill: P.haze, stroke: true, z: .7, oil: 1 }); k.text(S.cmd, -2, bus - 54, { size: 20, fill: '#101a24', max: 198, major: true });
      const V = { allow: [['allowed', '放行'], P.haze], ask: [['needs a person', '等人确认'], P.haze], block: [['blocked', '已拦截'], P.second], trip: [['tripped', '已熔断'], P.second] }[S.verdict]; k.text(V[0], -12, bus + 52, { size: 26, font: 'serif', fill: V[1], major: true });
    }
  };
}
