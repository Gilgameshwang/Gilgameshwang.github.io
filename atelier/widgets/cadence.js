/* voice-lab: the same line read flat (A) and directed (B). The plate draws the same timing as pitch, energy and milliseconds. */
import { t, ta, say, $, $$, S, sfx, loop, esc } from '../util.js';

export default function (root, ctx) {
  const spec = ctx.project.spec, beats = spec.beats, N = beats.length; let gap = 240, stop = null, take = 'b';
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
  const morph = (k) => { take = k; Object.keys(lanes).forEach((x) => lanes[x].classList.toggle('on', x === k)); ctx.plate({ m: k === 'b' ? 1 : 0 }, 620); };
  const line = () => say($('.verdict', root), gap === 240 ? ['240 ms: long enough for “code” to land before the sentence turns.', '240 毫秒：“代码”两个字先落稳，句子再转弯。'] : gap < 100 ? [`${gap} ms: the two halves run together and the stress on “code” is lost.`, `${gap} 毫秒：前后两半连在一起，“代码”的重音就被吞掉了。`] : gap > 360 ? [`${gap} ms: long enough to sound like the line was forgotten.`, `${gap} 毫秒：停得太久，听起来像忘词了。`] : [`${gap} ms. The directed read uses 240.`, `${gap} 毫秒。导演版用的是 240。`]);
  function play(k) {
    stop && stop(); morph(k); const p = plan(k), el = lanes[k], head = $('.track s', el), cells = $$('.track i', el); let n = -1, mark = 0; el.classList.add('playing');
    if (S.reduced) { cells.forEach((c) => c.classList.add('said')); return; }
    let at = null; const from = beats[0].d + beats[1].d, silent = (ms) => k === 'b' && ms > from + 60 && ms < from + gap;
    stop = loop((ms0) => { const ms = ms0 - 120; if (ms < 0) return; head.style.left = Math.min(ms, p.end) / MAX * 100 + '%';
      while (n + 1 < p.s.length && p.s[n + 1].t <= ms) { n++; cells[n] && cells[n].classList.add('said'); if (k === 'a' || p.s[n].first) sfx('detent', p.s[n].st ? .9 : .45); }
      ctx.plate({ ms: Math.min(ms, p.end) });
      if (ms - mark > 90 && ms < p.end + 60) { const a = [ctx.spot('now'), ctx.spot('voice')]; if (at && !silent(ms)) { ctx.brush([at[0], a[0]], { ms: 110, r: .105 }); ctx.brush([at[1], a[1]], { ms: 110, r: .05 }); } at = a; mark = ms; } // the brush reads the line, and lifts for the pause
      if (ms > p.end + 500) { cells.forEach((c) => c.classList.remove('said')); el.classList.remove('playing'); head.style.left = 0; ctx.plate({ ms: -1 }); return false; } });
  }
  Object.keys(lanes).forEach((k) => { $('.play', lanes[k]).addEventListener('click', () => { Object.values(lanes).forEach((l) => { l.classList.remove('playing'); $$('.track i', l).forEach((c) => c.classList.remove('said')); }); play(k); }); });
  const set = (g) => { if (Math.abs(g - 240) < 14) g = 240; if (g === 240 && gap !== 240) sfx('lock', .4); gap = g; rng.value = g; $('.pause output', root).textContent = g + ' ms'; stop && stop(); stop = null; ctx.plate({ ms: -1, gap: g }); track('b'); line(); if (take !== 'b') morph('b'); };
  let swept = 0; rng.addEventListener('input', () => { set(+rng.value); const [x, y] = ctx.spot('pause'); if (performance.now() - swept > 260) { swept = performance.now(); ctx.brush([[x - 150, y - 60], [x + 40, y - 10], [x + 170, y + 90]], { ms: 420, r: .085 }); } }); track('a'); set(240); morph('b');
  return { leave() { if (!stop) return; stop(); stop = null; Object.values(lanes).forEach((l) => l.classList.remove('playing')); ctx.plate({ ms: -1 }); } };
}
