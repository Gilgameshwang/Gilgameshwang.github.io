/*
 * A drawing described in data, for a project that has no picture yet.
 *
 *   plate: { nodes: [{ id: 'app', at: [2, 3], shape: 'screen', label: { en: 'App', zh: '应用' }, pigment: 'second' }, …], links: [['app', 'db'], …] }
 *
 * at is a position on a floor grid, in any units: if the shapes would touch or leave the floor, the grid is stretched to fit.
 * Leave it out and the nodes are laid out in rows. Shapes: block, screen, phone, stack, drum, gate.
 * Without nodes, the project's own title, figures and tools become the drawing.
 */
import { mix, clamp } from './kit.js';

const CYCLE = ['second', 'sky', 'light', 'ribbon', 'ground', 'haze'];
export default function (plate, spec) {
  const p = plate.project, auto = () => { const f = (p.facts || []).slice(0, 3), s = (p.stack || []).slice(0, 4), N = [{ id: '_', at: [3.4, 3.2], size: [2.4, 2.4, 1.5], shape: 'block', label: p.stamp || p.title, pigment: 'ribbon', oil: 1 }]; f.forEach((x, i) => N.push({ id: 'f' + i, at: [[.4, 6.2], [3.4, 7.0], [6.6, 6.2]][i], shape: ['stack', 'drum', 'stack'][i], label: x.value, pigment: CYCLE[i] })); s.forEach((x, i) => N.push({ id: 's' + i, at: [[.3, .6], [3.4, .1], [6.8, .6], [7.4, 3.4]][i], shape: ['screen', 'block', 'screen', 'drum'][i], label: x, pigment: CYCLE[(i + 3) % 6] })); return { nodes: N, links: N.slice(1).map((n) => [n.id, '_']) }; };
  const base = { block: [1.6, 1.6, 1], screen: [2.4, .24, 1.8], phone: [1.1, .22, 2.1], stack: [1.7, 1.5, .9], drum: [1.5, 1.5, 1.2], gate: [1.9, .5, 1.9] }, dims = (n) => n.size || base[n.shape || 'block'] || base.block, S0 = 82, O = [588, 236], mid = (n) => { const [w, d] = dims(n); return [n.at[0] + w / 2, n.at[1] + d / 2]; }, iso = (x, y, z) => [O[0] + (x - y) * S0 * .866, O[1] + (x + y) * S0 * .5 - z * S0];
  const fit = (list) => { // rows when no position is given, and room between the shapes either way
    const c = Math.ceil(Math.sqrt(list.length)), N = list.map((n, i) => ({ pigment: CYCLE[i % 6], ...n, at: (n.at || [i % c, Math.floor(i / c)]).slice() })), far = (a, b, k) => Math.abs(mid(a)[k] - mid(b)[k]) > (dims(a)[k] + dims(b)[k]) / 2 + .6;
    if (N.every((a, i) => a.at[0] >= 0 && a.at[1] >= 0 && a.at[0] + dims(a)[0] < 9.2 && a.at[1] + dims(a)[1] < 8.6 && N.every((b, j) => j <= i || far(a, b, 0) || far(a, b, 1)))) return N;
    [9, 8.2].forEach((room, k) => { const v = N.map((n) => n.at[k]), lo = Math.min(...v), span = Math.max(...v) - lo, w = Math.max(...N.map((n) => dims(n)[k])); N.forEach((n) => { n.at[k] = span ? .3 + (n.at[k] - lo) / span * (room - w - .6) : (room - dims(n)[k]) / 2; }); }); return N;
  };
  const { nodes: raw, links = [] } = spec && spec.nodes ? spec : auto(), nodes = fit(raw), by = Object.fromEntries(nodes.map((n) => [n.id, n]));
  return {
    state: { on: null }, focus: () => iso(...mid(nodes[0]), .6), spots: () => Object.fromEntries(nodes.map((n) => [n.id, iso(...mid(n), dims(n)[2] * .6)])),
    draw(k, S) {
      const P = k.P; k.iso(O[0], O[1], S0); k.face([[-.4, -.4, 0], [9.2, -.4, 0], [9.2, 8.6, 0], [-.4, 8.6, 0]], { fill: mix(P.haze, '#ffffff', .45), z: .2 }); for (let i = 0; i < 9.2; i++) k.path([[i, -.4, 0], [i, 8.6, 0]], { lw: 1, alpha: .26 }); for (let i = 0; i < 8.6; i++) k.path([[-.4, i, 0], [9.2, i, 0]], { lw: 1, alpha: .26 });
      [[-.4, -.4, 10.6, -.4], [-.4, -.4, -.4, 10], [9.2, -.4, 9.2, 10]].forEach(([a, b, c, d]) => { const p = k.at(a, b), q = k.at(c, d); k.guide(p[0], p[1], q[0], q[1], 50); });
      links.forEach(([a, b, o = {}]) => { if (!by[a] || !by[b]) return; const p = mid(by[a]), q = mid(by[b]), pts = [[...p, .02], [q[0], p[1], .02], [...q, .02]]; k.path(pts, { lw: 25, stroke: P.shade }); k.path(pts, { lw: 17, stroke: P[o.pigment] || P.ribbon, z: .3 }); });
      nodes.slice().sort((a, b) => a.at[0] + a.at[1] - b.at[0] - b.at[1]).forEach((n) => {
        const [x, y] = n.at, [w, d, h] = dims(n), c = P[n.pigment] || P.second, z = clamp(.4 + h * .12), hot = n.oil || S.on === n.id ? 1 : 0, q = { z, oil: hot }, shape = n.shape || 'block';
        if (shape === 'drum') for (let i = 0; i < 3; i++) k.drum(x + w / 2, y + d / 2, i * h / 3, w * .42, h / 3 - .05, c, q); else if (shape === 'stack') for (let i = 0; i < 5; i++) k.box(x + .05 * (i % 2), y, i * h / 5, w, d, h / 5 - .02, [mix(c, '#ffffff', .4), c, mix(c, P.shade, .5)], q);
        else if (shape === 'gate') { k.box(x, y, 0, .4, d, h, c, q); k.box(x + w - .4, y, 0, .4, d, h, c, q); k.box(x - .1, y - .05, h, w + .2, d + .1, .32, c, q); } else k.box(x, y, 0, w, d, h, [mix(c, '#ffffff', .35), c, mix(c, P.shade, .5)], q);
        if (shape === 'screen' || shape === 'phone') k.on('left', x, y + d, h, (u) => { const W = w * u, H = h * u; k.rect(8, 8, W - 16, H - 16, { fill: '#fbf6ea', stroke: true, r: shape === 'phone' ? 8 : 0 }); k.rect(8, 8, W - 16, 20, { fill: c, stroke: true }); for (let i = 0; i < 4; i++) k.rect(18, 42 + i * 22, (W - 36) * [.9, .7, .8, .5][i], 9, { fill: mix(k.ink, '#fbf6ea', .4) }); });
        if (n.label) { const flat = shape === 'block' || shape === 'stack' ? h : 0; if (flat && w > 2) k.on('top', x, y, h, (u) => k.text(n.label, w * u / 2, d * u / 2 + 10, { size: 28, align: 'center', weight: 600, major: true, max: w * u - 16 })); else { const [lx, ly] = k.at(x + w, y + d, 0); k.text(n.label, lx, ly + 26, { size: 21, align: 'center', weight: 600, major: true }); } }
      });
    }
  };
}
