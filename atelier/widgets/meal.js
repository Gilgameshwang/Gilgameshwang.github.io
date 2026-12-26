/* campus-meal: seven deploys against the friction none of them could remove. The visitor's own taps are timed. */
import { t, ta, say, $, $$, sfx } from '../util.js';
const OLD = [['Open a browser', '打开浏览器'], ['Find the page', '找到网页'], ['Tap the filters', '点选筛选'], ['Read the pick', '看推荐结果']], NEW = [['Open. The pick is already there', '打开就是推荐']];

export default function (root, { project }) {
  const R = project.retro, N = 7; let best = { old: null, new: null }, run = null;
  const pips = (n) => `<span class="pips" aria-hidden="true">${'<i></i>'.repeat(n)}</span>`;
  root.innerHTML = `<div class="week sheet"><h3>${t(['Seven deploys in one week', '一周七次部署'])}</h3>
    <div class="deploys" role="group" ${ta('aria-label', ['Deploys', '部署次数'])}>${Array.from({ length: N }, (_, i) => `<button type="button" data-n="${i + 1}"><b>${i + 1}</b>${pips(OLD.length)}</button>`).join('')}<div class="next"><b>${t(['Next', '下一版'])}</b>${pips(1)}</div></div>
    <p class="axis">${t(['Each dot is one step between being hungry and seeing an answer.', '每个点是一步：从“饿了”到看见答案。'])}</p><p class="verdict dep" aria-live="polite"></p></div>
  <div class="race"><section data-m="old" class="sheet"><h3>${t(['What I shipped', '我上线的版本'])}</h3><button type="button" class="tap"></button><output></output></section><section data-m="new" class="sheet"><h3>${t(['What it should be', '它本该是这样'])}</h3><button type="button" class="tap"></button><output></output></section></div>
  <p class="verdict cmp" aria-live="polite"></p>
  <dl class="retro"><div><dt>${t(['Shipped', '上线'])}</dt><dd>${t(R.shipped)}</dd></div><div><dt>${t(['Observed', '实测'])}</dt><dd>${t(R.observed)}</dd></div><div><dt>${t(['Lesson', '结论'])}</dt><dd>${t(R.lesson)}</dd></div></dl>`;
  function deploys(n, loud) { $$('.deploys button', root).forEach((b) => { const k = +b.dataset.n; b.classList.toggle('on', k <= n); b.setAttribute('aria-pressed', String(k === n)); }); say($('.dep', root), n < N ? [`Deploy ${n} of ${N}. Steps before an answer: still four.`, `第 ${n} 次部署，共 ${N} 次。看到答案之前，仍然要四步。`] : [`Deploy ${N} of ${N}. The answer was still four steps away.`, `第 ${N} 次部署。离答案还是四步。`]); if (loud) sfx('detent', .3 + n * .08); }
  $$('.deploys button', root).forEach((b) => b.addEventListener('click', () => deploys(+b.dataset.n, true)));
  const pane = (m) => $(`[data-m=${m}]`, root), steps = { old: OLD, new: NEW }, idle = (m) => { say($('.tap', pane(m)), ['Hungry. Start.', '饿了，开始']); pane(m).classList.remove('run'); };
  function cmp() { const { old: a, new: b } = best; say($('.cmp', root), a && b ? [`Your own taps: ${(a / 1000).toFixed(1)} s against ${(b / 1000).toFixed(1)} s, before any page has loaded.`, `你自己的操作：${(a / 1000).toFixed(1)} 秒对 ${(b / 1000).toFixed(1)} 秒，还没算网页加载。`] : ['Tap through both and compare your own times.', '两边都点一遍，比比你自己的用时。']); }
  ['old', 'new'].forEach((m) => { idle(m); const btn = $('.tap', pane(m)), out = $('output', pane(m)); say(out, [`${steps[m].length} ${steps[m].length > 1 ? 'steps' : 'step'}`, `${steps[m].length} 步`]); btn.addEventListener('click', () => {
    if (!run || run.m !== m) { if (run) idle(run.m); run = { m, i: 0, t0: performance.now() }; pane(m).classList.add('run'); say(btn, steps[m][0]); say(out, `0 / ${steps[m].length}`); sfx('switch'); return; }
    run.i++; sfx('detent'); say(out, `${run.i} / ${steps[m].length}`); if (run.i < steps[m].length) { say(btn, steps[m][run.i]); return; }
    best[m] = performance.now() - run.t0; say(out, (best[m] / 1000).toFixed(1) + ' s'); run = null; idle(m); sfx('lock'); cmp(); }); });
  cmp(); deploys(N); return {};
}
