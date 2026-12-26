/* motion-engine: one composition cut for three screens, on the edit bench. The three pictures are the real reel, live. */
import { mix, clamp } from './kit.js';
import { spring } from '../widgets/motion.js';

// at: the frame on the board. crop: the part of the 16:9 picture it shows (x, y from the bottom, w, h).
const F = [{ at: [28, 64, 800, 450], crop: [0, 0, 1, 1], n: '16:9' }, { at: [500, 586, 328, 328], crop: [.03, 0, .5625, 1], n: '1:1' }, { at: [892, 64, 280, 498], crop: [.602, 0, .3164, 1], n: '9:16' }];
const T = { x: 28, y: 962, w: 1144, h: 58 }; // the film strip

export default function (plate) {
  const m = plate.project.media || {}, R = m.reel, wave = m.waveform || []; let strip = null;
  return {
    state: { s: [1, 1, 1], f: 250, k: 170, c: 13 }, fast: ['s', 'f'],
    async load() { if (plate.cfg.strip) strip = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = plate.cfg.strip; }); },
    focus: () => [600, 330],
    spots: (S) => ({ wide: [F[0].at[0] + 400, F[0].at[1] + 225], square: [664, 750], tall: [1032, 313], spring: [240, 750], strip: [T.x + T.w * S.f / 1080, T.y + 28],
      ...Object.fromEntries(F.map(({ at: [x, y, w, h] }, i) => ['at' + i, [x + w * (.04 + .92 * S.f / 1080), y + h * (.5 + .24 * Math.sin(S.f / 74 + i * 2))]])) }), // at0…at2: the playhead's place across each frame
    screens: (S) => F.map((f, i) => { const [x, y, w, h] = f.at, s = clamp(S.s[i], .2, 1.06); return { at: [x + w * (1 - s) / 2, y + h * (1 - s) / 2, w * s, h * s], crop: f.crop }; }),
    mark: (S) => [T.x + T.w * S.f / 1080, T.y - 26, T.y + 122],
    draw(k, S) {
      const P = k.P;
      k.still('bench', (k) => {
        // setting-out: every frame edge runs on across the sheet
        F.forEach(({ at: [x, y, w, h] }) => { k.guide(x, y, x + w, y, 70); k.guide(x, y + h, x + w, y + h, 70); k.guide(x, y, x, y + h, 70); k.guide(x + w, y, x + w, y + h, 70); });
        k.axis(F[0].at[0] + 400, -60, F[0].at[0] + 400, 1130); k.axis(-60, 289, 1260, 289);
        F.forEach(({ at: [x, y, w, h], n }, i) => {
          k.slab(x - 13, y - 13, w + 26, h + 26, 22, [P.light, P.second, P.haze][i], { z: .62 - i * .1, side: mix(P.shade, P.sky, .35) });
          k.rect(x - 4, y - 4, w + 8, h + 8, { fill: '#26282b', stroke: true, z: .6 }); k.rect(x, y, w, h, { fill: '#e8e3d6' });
          // focus chart underneath: what you see while a spring still has the picture in the air
          k.line([[x, y], [x + w, y + h]], { lw: 1.2, alpha: .6 }); k.line([[x + w, y], [x, y + h]], { lw: 1.2, alpha: .6 }); const r = Math.min(w, h); [.46, .3, .12].forEach((q) => k.arc(x + w / 2, y + h / 2, r * q, 0, 7, { lw: 1.4 })); k.cross(x + w / 2, y + h / 2, r * .5, { alpha: .6 });
          for (let a = 0; a < 6; a++) { const e = (c) => { c.moveTo(x + w / 2, y + h / 2); c.arc(x + w / 2, y + h / 2, r * .12, a * Math.PI / 3, a * Math.PI / 3 + Math.PI / 6); }; k.shape(e, { fill: '#26282b' }); }
          const L = 20, g = 21; [[x - g, y - g, 1, 1], [x + w + g, y - g, -1, 1], [x - g, y + h + g, 1, -1], [x + w + g, y + h + g, -1, -1]].forEach(([a, b, u, v]) => { k.line([[a, b + v * -L], [a, b - v * 6]], { lw: 1.6 }); k.line([[a - u * L, b], [a - u * 6, b]], { lw: 1.6 }); });
          if (i === 1) k.text(n, x - 30, y + 18, { size: 24, weight: 600, major: true, align: 'right' }); else k.text(n, x + 2, y - 27, { size: 24, weight: 600, major: true });
        });
        k.text('1920 × 1080', F[0].at[0] + 800, F[0].at[1] - 27, { size: 19, align: 'right', alpha: .8 });

        // nested formats: three crops of one centre
        const cx = 1032, cy = 754, h = 150; [[16 / 9, P.sky], [1, P.second], [9 / 16, P.ribbon]].forEach(([a, col], i) => { const w = a * h * (i ? 1 : 1), hh = i ? h * [0, 1.28, 1.72][i] : h, ww = i ? hh * a : w; k.rect(cx - ww / 2, cy - hh / 2, ww, hh, { fill: col, alpha: .30, z: .3 + i * .06 }); k.rect(cx - ww / 2, cy - hh / 2, ww, hh, { stroke: true, lw: 2 }); });
        k.line([[cx - 150, cy - 84], [cx + 150, cy + 84]], { lw: 1, alpha: .5 }); k.line([[cx - 150, cy + 84], [cx + 150, cy - 84]], { lw: 1, alpha: .5 }); k.cross(cx, cy, 150, { alpha: .45, lw: 1 }); k.arc(cx, cy, 75, 0, 7, { lw: 1.2, alpha: .7 }); k.disc(cx, cy, 6, { fill: P.ribbon, stroke: true, oil: 1 });

        // the strip: frames of the reel itself, its audio, and its chapters
        k.rect(T.x - 10, T.y - 14, T.w + 20, T.h + 28, { fill: '#2a2c31', stroke: true, z: .55 }); for (let x = T.x - 2; x < T.x + T.w; x += 21) { k.rect(x, T.y - 10, 11, 6, { fill: '#e8e3d6', r: 2 }); k.rect(x, T.y + T.h + 4, 11, 6, { fill: '#e8e3d6', r: 2 }); }
        const n = 11, fw = T.w / n; for (let i = 0; i < n; i++) { if (strip) k.c.drawImage(strip, strip.width / n * i, 0, strip.width / n, strip.height, T.x + i * fw + 2, T.y, fw - 4, T.h); else k.rect(T.x + i * fw + 2, T.y, fw - 4, T.h, { fill: i % 2 ? P.sky : P.haze }); k.rect(T.x + i * fw + 2, T.y, fw - 4, T.h, { stroke: true, lw: 1.2 }); }
        const y0 = T.y + 106; wave.forEach((v, i) => { const x = T.x + (i + .5) / wave.length * T.w, a = 1.5 + v * .19; k.line([[x, y0 - a], [x, y0 + a]], { lw: 3.4, stroke: v > 55 ? P.ribbon : k.ink }); }); k.line([[T.x, y0], [T.x + T.w, y0]], { lw: 1 });
        if (R) R.chapters.forEach((c) => { const x = T.x + T.w * c.f / R.frames; k.poly([[x, T.y - 18], [x - 8, T.y - 34], [x + 8, T.y - 34]], { fill: P.ribbon, stroke: true, lw: 1.2 }); });
        if (R) k.text(['1,080 frames', '1080 帧'], T.x + T.w * 1005 / 1080 - 16, T.y - 22, { size: 17, align: 'right', alpha: .85 });
      });

      // the spring in your hands, drawn for all three frames
      const x = 40, y = 616, w = 372, h = 262, v = (a) => y + h - a * h * .66; k.rect(x, y, w, h, { fill: mix(P.haze, '#ffffff', .35), stroke: true, z: .4 }); for (let i = 1; i < 8; i++) k.line([[x + w * i / 8, y], [x + w * i / 8, y + h]], { lw: 1, alpha: .22 }); for (let i = 1; i < 6; i++) k.line([[x, y + h * i / 6], [x + w, y + h * i / 6]], { lw: 1, alpha: .22 });
      k.line([[x - 16, v(1)], [x + w + 24, v(1)]], { lw: 1.4, dash: [14, 7] }); [P.sky, P.second, P.ribbon].forEach((col, i) => { const f = (t) => [x + t * w, clamp(v(spring(Math.max(0, t * 1.15 - i * .09), S.k, S.c)), y + 4, y + h)]; k.curve(f, 90, { lw: 9, stroke: mix(col, P.shade, .1), z: .5 }); k.curve(f, 90, { lw: 2 }); });
      k.text([`stiffness ${Math.round(S.k)}   damping ${Math.round(S.c)}`, `刚度 ${Math.round(S.k)}   阻尼 ${Math.round(S.c)}`], x, y + h + 27, { size: 17 });
    }
  };
}
