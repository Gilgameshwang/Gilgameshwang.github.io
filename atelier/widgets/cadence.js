/* voice-lab: the same line read flat (A) and directed (B), scored like two staves on one millisecond ruler. */
import { t, ta, say, $, $$, S, sfx, loop, esc, clamp } from '../util.js';

export default function (root, { project }) {
  const spec = project.spec, beats = spec.beats, CUT = beats.findIndex((b) => b.gap > 0), HOLD = beats[CUT].gap; let gap = HOLD, stop = null, drag = null;
  const spoken = beats.reduce((s, b) => s + b.d, 0), before = beats.slice(0, CUT + 1).reduce((s, b) => s + b.d, 0), MAX = spoken + 480, pc = (ms) => (ms / MAX * 100).toFixed(3) + '%';
  // A keeps the same speaking time but evens it out: equal syllables, level pitch, no pause.
  const syl = beats.flatMap((b) => Array.from(b.w)), per = spoken / syl.length;
  function plan(k) {
    if (k === 'a') return { end: spoken, s: syl.map((c, i) => ({ c, t: i * per, d: per, p: .5, st: 0, first: true, run: 0 })) };
    let x = 0; const s = []; beats.forEach((b, bi) => { const a = Array.from(b.w); a.forEach((c, i) => s.push({ c, t: x + b.d * i / a.length, d: b.d / a.length, p: b.p[0] + (b.p[1] - b.p[0]) * (i + .5) / a.length, st: b.s ? 1 : 0, first: i === 0, run: bi > CUT ? 1 : 0 })); x += b.d + (bi === CUT ? gap : 0); }); return { end: x, s };
  }
  const lane = (k, title, line) => `<div class="lane" data-k="${k}"><header><button type="button" class="play" ${ta('aria-label', k === 'a' ? ['Play the flat read', '播放平读'] : ['Play the directed read', '播放导演版'])}><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 1l9 5-9 5z"/></svg></button><div><h3>${t(title)}</h3><p>${t(line)}</p></div><output></output></header><div class="staff" lang="zh-Hans"></div></div>`;
  const ticks = Array.from({ length: Math.floor(MAX / 500) + 1 }, (_, i) => `<span style="left:${pc(i * 500)}">${i * 500}${i ? '' : ' ms'}</span>`).join('');
  root.innerHTML = `<div class="score sheet">${lane('a', ['Flat read', '平读'], ['Equal syllables, level pitch, no pause.', '每个字一样长，音高不变，没有停顿。'])}${lane('b', ['Directed read', '导演后'], ['Stress on 代码 and 每一块, with a held beat between.', '“代码”和“每一块”加重，中间停一拍。'])}<div class="ruler" aria-hidden="true">${ticks}</div>
    <div class="direct"><label class="pause">${t(['Pause after 代码', '“代码”之后的停顿'])}<output></output><input type="range" min="0" max="480" step="10" value="${HOLD}"></label><p class="verdict" aria-live="polite"></p></div></div>`;
  const lanes = { a: $('[data-k=a]', root), b: $('[data-k=b]', root) }, rng = $('.pause input', root);
  const y = (p) => 88 - p * 62; // percent of the staff, high pitch at the top
  function track(k) {
    const p = plan(k), el = $('.staff', lanes[k]); let d = '', run = -1; p.s.forEach((s) => { d += `${s.run === run ? 'L' : 'M'}${((s.t + s.d / 2) / MAX * 1000).toFixed(1)} ${y(s.p).toFixed(1)}`; run = s.run; });
    el.innerHTML = `<svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path class="lines" d="M0 20H1000M0 38H1000M0 56H1000M0 74H1000M0 92H1000"/><path class="melody" d="${d}"/></svg>` + p.s.map((s) => `<i class="${s.st ? 'st' : ''}" style="left:${pc(s.t)};width:${pc(s.d)};top:${y(s.p).toFixed(1)}%">${esc(s.c)}</i>`).join('') + (k === 'b' ? `<u style="left:${pc(before)};width:${pc(gap)}"><span>${gap || ''}</span></u>` : '') + '<s></s>';
    $('output', lanes[k]).textContent = Math.round(p.end) + ' ms';
  }
  const line = () => say($('.verdict', root), gap === HOLD ? ['240 ms: long enough for “code” to land before the sentence turns.', '240 毫秒：“代码”两个字先落稳，句子再转弯。'] : gap < 100 ? [`${gap} ms: the two halves run together and the stress on “code” is lost.`, `${gap} 毫秒：前后两半连在一起，“代码”的重音就被吞掉了。`] : gap > 360 ? [`${gap} ms: long enough to sound like the line was forgotten.`, `${gap} 毫秒：停得太久，听起来像忘词了。`] : [`${gap} ms. The directed read uses ${HOLD}.`, `${gap} 毫秒。导演版用的是 ${HOLD}。`]);
  const rest = () => { stop && stop(); stop = null; Object.values(lanes).forEach((l) => { l.classList.remove('playing'); $$('.staff i', l).forEach((c) => c.classList.remove('said')); }); };
  function play(k) {
    rest(); const p = plan(k), el = lanes[k], head = $('.staff s', el), cells = $$('.staff i', el), w = $('.staff', el).clientWidth; let n = -1; el.classList.add('playing');
    if (S.reduced) { cells.forEach((c) => c.classList.add('said')); return; }
    stop = loop((ms0) => { const ms = ms0 - 120; if (ms < 0) return; head.style.transform = `translateX(${(Math.min(ms, p.end) / MAX * w).toFixed(1)}px)`; while (n + 1 < p.s.length && p.s[n + 1].t <= ms) { n++; cells[n].classList.add('said'); if (p.s[n].first) sfx('detent', p.s[n].st ? .9 : .45); } if (ms > p.end + 500) { rest(); return false; } });
  }
  Object.keys(lanes).forEach((k) => $('.play', lanes[k]).addEventListener('click', () => play(k)));
  const set = (g) => { g = clamp(Math.round(g / 10) * 10, 0, 480); if (Math.abs(g - HOLD) < 14) g = HOLD; if (g === gap && $('.staff i', lanes.b)) return; if (g === HOLD) sfx('lock', .4); gap = g; rng.value = g; $('.pause output', root).textContent = g + ' ms'; rest(); track('b'); line(); };
  rng.addEventListener('input', () => set(+rng.value));
  const staff = $('.staff', lanes.b); // the marked pause can be pulled open or shut in place
  staff.addEventListener('pointerdown', (e) => { if (!e.target.closest('u')) return; drag = { x: e.clientX, g: gap }; staff.setPointerCapture(e.pointerId); });
  staff.addEventListener('pointermove', (e) => { if (drag) set(drag.g + (e.clientX - drag.x) / staff.clientWidth * MAX); }); ['pointerup', 'pointercancel'].forEach((k) => staff.addEventListener(k, () => { drag = null; }));
  track('a'); set(HOLD); return { leave: rest };
}
