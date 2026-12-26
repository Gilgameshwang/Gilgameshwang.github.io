/* campus-meal: the canteen counter, one bay per deploy. Four lamps on every bay: four steps before an answer, in all seven. */
import { mix, clamp, noise } from './kit.js';

export default function () {
  const S0 = 104, O = [250, 268], n = 7, bay = 1.24, L = n * bay, D = 1.5, H0 = .98;
  const iso = (x, y, z) => [O[0] + (x - y) * S0 * .866, O[1] + (x + y) * S0 * .5 - z * S0], mid = (i) => (i + .5) * bay;
  return {
    state: { n: 7, glow: [0, 0, 0, 0, 0, 0, 1], picks: 0 }, focus: () => iso(mid(4), 1.6, .9),
    spots: () => Object.fromEntries(Array.from({ length: n }, (_, i) => [['pan' + (i + 1), iso(mid(i), .6, H0)], ['tray' + (i + 1), iso(mid(i), 2.1, .8)], ['flag' + (i + 1), iso(mid(i), .1, 2.35)], ['step' + (i + 1), iso(mid(i), D, .4)]]).flat()),
    draw(k, S) {
      const P = k.P, steel = mix(P.sky, '#ffffff', .45), dark = P.shade; k.iso(O[0], O[1], S0);
      k.still('hall', (k) => {
        k.iso(O[0], O[1], S0); k.face([[-.6, -.5, 0], [L + .7, -.5, 0], [L + .7, 4.5, 0], [-.6, 4.5, 0]], { fill: mix(P.ground, '#ffffff', .42), z: .15 }); for (let x = -.5; x < L + .7; x += .62) k.path([[x, 1.5, 0], [x, 4.5, 0]], { lw: 1, alpha: .3 }); for (let y = 1.6; y < 4.5; y += .62) k.path([[-.6, y, 0], [L + .7, y, 0]], { lw: 1, alpha: .3 });
        // back wall with the menu board
        k.face([[-.6, -.5, 0], [L + .7, -.5, 0], [L + .7, -.5, 3.15], [-.6, -.5, 3.15]], { fill: mix(P.haze, '#ffffff', .35), z: .18 }); for (let z = .35; z < 3.1; z += .35) k.path([[-.6, -.5, z], [L + .7, -.5, z]], { lw: 1, alpha: .22 }); for (let i = 0; i <= n; i++) k.path([[i * bay, -.5, 0], [i * bay, -.5, 3.15]], { lw: 1, alpha: .3 });
        [[-.6, -.5, 0, L + 2, -.5, 0], [-.6, -.5, 0, -.6, 5.6, 0], [-.6, -.5, 3.15, L + 1.6, -.5, 3.15]].forEach(([a, b, c, d, e, f]) => { const p = k.at(a, b, c), q = k.at(d, e, f); k.guide(p[0], p[1], q[0], q[1], 60); });
        // counter body, steel top, tray rail
        k.box(0, 0, 0, L, D, H0, [steel, dark, mix(dark, '#12302c', .4)], { z: .42 }); k.box(-.04, -.04, H0, L + .08, D + .08, .06, [steel, mix(steel, dark, .35), mix(steel, dark, .6)], { z: .46 });
        [0, 1, 2].forEach((i) => k.path([[-.1, D + .32 + i * .26, .74], [L + .1, D + .32 + i * .26, .74]], { lw: 6, stroke: steel, z: .5 })); [0, 1, 2].forEach((i) => k.path([[-.1, D + .32 + i * .26, .765], [L + .1, D + .32 + i * .26, .765]], { lw: 1.5 })); for (let i = 0; i <= n; i++) k.path([[i * bay, D, .62], [i * bay, D + .9, .72]], { lw: 5, stroke: dark });
      });

      for (let i = 0; i < n; i++) {
        const x = i * bay, on = i < Math.round(S.n), hot = clamp(S.glow[i]) > .5, oil = hot ? 1 : 0, c = [[P.second, P.haze], ['#3f8f4e', '#a9cf5e'], [P.ribbon, P.second], [P.haze, '#ffffff'], ['#8a4a2a', '#d08a4a'], ['#e9883a', '#f5c05a'], ['#5aa04a', P.ribbon]][i];
        // the pan
        k.face([[x + .12, .16, H0 + .06], [x + bay - .12, .16, H0 + .06], [x + bay - .12, 1.2, H0 + .06], [x + .12, 1.2, H0 + .06]], { fill: mix(steel, dark, .55), z: .4, lw: 2 }); k.face([[x + .18, .24, H0 + .02], [x + bay - .18, .24, H0 + .02], [x + bay - .18, 1.12, H0 + .02], [x + .18, 1.12, H0 + .02]], { fill: on ? c[0] : mix(c[0], '#ffffff', .62), z: .44, oil });
        for (let j = 0; j < 34; j++) { const u = noise(i * 50 + j), v = noise(i * 70 + j * 2.3), [a, b] = k.at(x + .25 + u * (bay - .5), .31 + v * .74, H0 + .05), r = 5 + 6 * noise(j + i * 9); k.disc(a, b, r, { flat: i === 1 || i === 4 ? .42 : .74, fill: on ? c[j % 3 ? 1 : 0] : mix(c[1], '#ffffff', .6), stroke: true, lw: 1.1, z: .5, oil }); }
        // tray and bowl
        const ty = D + .22, tz = .79; k.box(x + .14, ty, tz, bay - .28, .74, .045, [on ? P.light : mix(P.light, '#ffffff', .6), mix(P.secondShade, P.light, .3), P.secondShade], { z: .62, oil }); k.drum(x + .47, ty + .36, tz + .045, .21, .16, [on ? '#fffaf0' : '#ffffff', mix(P.sky, '#ffffff', .3)], { z: .72, oil }); k.ring(x + .47, ty + .36, tz + .205, .15, { fill: on ? c[1] : '#ffffff', z: .74 }); k.path([[x + .84, ty + .12, tz + .06], [x + .84, ty + .62, tz + .06]], { lw: 3 }); k.path([[x + .91, ty + .12, tz + .06], [x + .91, ty + .62, tz + .06]], { lw: 3 });
        // four lamps on the front: tapped through before any lunch appears
        for (let j = 0; j < 4; j++) k.on('left', x + .20 + j * .22, D, .30, (u) => { k.rect(0, 0, .15 * u, .22 * u, { fill: on ? P.ribbon : mix(dark, '#ffffff', .22), stroke: true, lw: 1.5, z: .5, oil }); });
      }
      // sneeze guard stands in front of the pans, flags above
      k.face([[0, 1.32, H0 + .5], [L, 1.32, H0 + .5], [L, .95, H0 + 1.02], [0, .95, H0 + 1.02]], { fill: '#ffffff', alpha: .22, lw: 2.2 }); for (let i = 0; i <= n; i++) { k.path([[i * bay, 1.38, H0 + .06], [i * bay, 1.32, H0 + .5], [i * bay, .95, H0 + 1.02]], { lw: 3.4 }); } k.path([[0, .95, H0 + 1.02], [L, .95, H0 + 1.02]], { lw: 4 });
      for (let i = 0; i < n; i++) { const x = mid(i), on = i < Math.round(S.n), hot = clamp(S.glow[i]) > .5, z = 2.28; k.path([[x, .02, H0], [x, .02, z]], { lw: 3.6 }); k.on('left', x - .30, .02, z + .66, (u) => { k.rect(0, 0, .60 * u, .62 * u, { fill: hot ? P.ribbon : on ? P.second : mix(P.haze, '#ffffff', .4), stroke: true, lw: 2.4, z: .66, oil: hot ? 1 : 0 }); k.text(String(i + 1), .30 * u, .47 * u, { size: 42, weight: 600, align: 'center', fill: hot ? '#fff8ea' : k.ink, major: true }); }); }
      const y = 3.35, p = k.at(0, y, 0), q = k.at(L, y, 0); k.dim(p[0], p[1], q[0], q[1], ['4 steps to an answer, in every deploy', '每一次部署，离答案都是 4 步'], { size: 22, side: 1, font: 'mono' });
    }
  };
}
