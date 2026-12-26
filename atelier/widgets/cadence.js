/* voice-lab: the same line read flat (A) and directed (B). Timing is drawn, and the colonnade follows it. */
import { t, ta, say, $, $$, S, sfx, loop, esc } from '../util.js';

export default function (root, ctx) {
  const spec = ctx.project.spec, beats = spec.beats, N = beats.length; let gap = 240, take = 'b', stop = null; const M = { v: 1 };
  const total0 = beats.reduce((s, b) => s + b.d, 0);
  // A keeps the same speaking time but evens it out: equal syllables, level pitch, no pause.
  const syl = beats.flatMap((b) => Array.from(b.w).map((c, i, a) => ({ c, b, i, n: a.length })));
  const per = total0 / syl.length;
  function plan(k, g = gap) { let x = 0; if (k === 'a') return { end: total0, s: syl.map((y, i) => ({ ...y, t: i * per, d: per, p: .5, st: 0 })) }; const s = []; beats.forEach((b, bi) => { const a = Array.from(b.w); a.forEach((c, i) => { const u = (i + .5) / a.length; s.push({ c, t: x + b.d * i / a.length, d: b.d / a.length, p: b.p[0] + (b.p[1] - b.p[0]) * u, st: b.s ? 1 : 0, first: i === 0, bi }); }); x += b.d + (bi === 1 ? g : 0); }); return { end: x, s }; }
  const MAX = total0 + 480;
  const lane = (k, name) => `<div class="lane" data-k="${k}"><button type="button" class="play" ${ta('aria-label', k === 'a' ? ['Play the flat read', '播放平读'] : ['Play the directed read', '播放导演版'])}><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 1l9 5-9 5z"/></svg></button><div class="track-h"><b>${t(name)}</b><output></output></div><div class="track" lang="zh-Hans"></div></div>`;
  root.innerHTML = `<div class="w-head"><h4 lang="zh-Hans">${beats.map((b) => esc(b.w)).join('')}</h4><span class="gloss">${t(spec.gloss)}</span></div>${lane('a', ['A · Flat read', 'A · 平读'])}${lane('b', ['B · Directed', 'B · 导演后'])}
  <label class="pause">${t(['Pause after 代码', '“代码”之后的停顿'])}<input type="range" min="0" max="480" step="10" value="240" list="p240"><output></output></label><datalist id="p240"><option value="240"></option></datalist>
  <p class="verdict" aria-live="polite"></p><p class="note">${t(['Turn on sound in the top bar to hear a recorded click on each onset. Voice recordings are private.', '在顶栏打开声音，每个字起音时会有一声实录的轻响。人声录音未公开。'])}</p>`;
  const lanes = { a: $('[data-k=a]', root), b: $('[data-k=b]', root) }, rng = $('input[type=range]', root);
  function track(k) { const p = plan(k), el = $('.track', lanes[k]); el.innerHTML = p.s.map((s) => `<i class="${s.st ? 'st' : ''}" style="left:${(s.t / MAX * 100).toFixed(2)}%;width:${(s.d / MAX * 100).toFixed(2)}%;--p:${s.p.toFixed(2)}">${esc(s.c)}</i>`).join('') + (k === 'b' && gap > 20 ? `<u style="left:${((beats[0].d + beats[1].d) / MAX * 100).toFixed(2)}%;width:${(gap / MAX * 100).toFixed(2)}%"><span>${gap}</span></u>` : '') + '<s></s>'; $('output', lanes[k]).textContent = Math.round(p.end) + ' ms'; }
  const X = (ms, end) => (ms - end / 2) / 1000 * 2.75;
  function columns() { // blend the two readings, so the drawing morphs between them
    const a = plan('a'), b = plan('b'), m = M.v; ctx.stage((st) => st.columns(b.s.map((s, i) => { const q = a.s[i], xa = X(q.t + q.d / 2, a.end), xb = X(s.t + s.d / 2, b.end); return [xa + (xb - xa) * m, 1.15 + 2 * (q.p + (s.p - q.p) * m), .135 + .04 * s.st * m, s.st * m > .5 ? 1 : 0]; })));
  }
  const morph = (k) => { take = k; Object.keys(lanes).forEach((x) => lanes[x].classList.toggle('on', x === k)); if (S.reduced) { M.v = k === 'b' ? 1 : 0; columns(); } else window.gsap.to(M, { v: k === 'b' ? 1 : 0, duration: .7, ease: 'power3.inOut', overwrite: true, onUpdate: columns }); };
  const line = () => say($('.verdict', root), gap === 240 ? ['240 ms: long enough for “code” to land before the sentence turns.', '240 毫秒：“代码”两个字先落稳，句子再转弯。'] : gap < 100 ? [`${gap} ms: the two halves run together and the stress on “code” is lost.`, `${gap} 毫秒：前后两半连在一起，“代码”的重音就被吞掉了。`] : gap > 360 ? [`${gap} ms: long enough to sound like the line was forgotten.`, `${gap} 毫秒：停得太久，听起来像忘词了。`] : [`${gap} ms. The directed read uses 240.`, `${gap} 毫秒。导演版用的是 240。`]);
  function play(k) {
    stop && stop(); morph(k); const p = plan(k), el = lanes[k], head = $('.track s', el), cells = $$('.track i', el); let n = -1; el.classList.add('playing');
    if (S.reduced) { cells.forEach((c) => c.classList.add('said')); ctx.set(null, [9, 1]); return; }
    stop = loop((ms0) => { const ms = ms0 - 120; if (ms < 0) return; head.style.left = Math.min(ms, p.end) / MAX * 100 + '%';
      while (n + 1 < p.s.length && p.s[n + 1].t <= ms) { n++; cells[n] && cells[n].classList.add('said'); if (k === 'a' || p.s[n].first) sfx('detent', p.s[n].st ? .9 : .45); }
      ctx.set(null, [X(Math.min(ms, p.end), p.end), 1], true); if (ms > p.end + 500) { cells.forEach((c) => c.classList.remove('said')); el.classList.remove('playing'); head.style.left = 0; ctx.set(null, [9, 0]); return false; } });
  }
  Object.keys(lanes).forEach((k) => { $('.play', lanes[k]).addEventListener('click', () => { Object.values(lanes).forEach((l) => { l.classList.remove('playing'); $$('.track i', l).forEach((c) => c.classList.remove('said')); }); play(k); }); });
  const set = (g) => { if (Math.abs(g - 240) < 14) g = 240; if (g === 240 && gap !== 240) sfx('lock', .4); gap = g; rng.value = g; $('.pause output', root).textContent = g + ' ms'; stop && stop(); stop = null; ctx.set(null, [9, 0]); track('b'); line(); if (take !== 'b') morph('b'); else columns(); };
  rng.addEventListener('input', () => set(+rng.value)); track('a'); set(240); morph('b');
  return { live: { A: [0, 0, 0, 0], B: [9, 0, 0, 0] }, enter: columns };
}
