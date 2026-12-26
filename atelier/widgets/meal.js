/* campus-meal: seven deploys against the friction none of them could remove. The visitor's own taps are timed. */
import { t, ta, say, $, $$, S, sfx } from '../util.js';
const OLD = [['Open a browser', '打开浏览器'], ['Find the page', '找到网页'], ['Tap the filters', '点选筛选'], ['Read the pick', '看推荐结果']], NEW = [['Open. The pick is already there', '打开就是推荐']];

export default function (root, ctx) {
  const P = ctx.project; let dep = 7, best = { old: null, new: null }, run = null;
  root.innerHTML = `<div class="w-head"><h4>${t(['Seven deploys in one week', '一周七次部署'])}</h4></div>
  <div class="deploys" role="group" ${ta('aria-label', ['Deploys', '部署次数'])}>${[1, 2, 3, 4, 5, 6, 7].map((n) => `<button type="button" data-n="${n}">${n}</button>`).join('')}</div><p class="verdict dep" aria-live="polite"></p>
  <div class="two queue"><section class="pane" data-m="old"><h5>${t(['What I shipped', '我上线的版本'])}</h5><button type="button" class="tap"></button><output></output></section><section class="pane" data-m="new"><h5>${t(['What it should be', '它本该是这样'])}</h5><button type="button" class="tap"></button><output></output></section></div>
  <p class="verdict cmp" aria-live="polite"></p>
  <dl class="retro"><div><dt>${t(['Shipped', '上线'])}</dt><dd>${t(P.retro.shipped)}</dd></div><div><dt>${t(['Observed', '实测'])}</dt><dd>${t(P.retro.observed)}</dd></div><div><dt>${t(['Lesson', '结论'])}</dt><dd>${t(P.retro.lesson)}</dd></div></dl>`;
  function deploys(n, loud) { dep = n; $$('.deploys button', root).forEach((b) => { const k = +b.dataset.n; b.classList.toggle('on', k <= n); b.setAttribute('aria-pressed', String(k === n)); }); say($('.dep', root), n < 7 ? [`Deploy ${n} of 7. Steps before an answer: still four.`, `第 ${n} 次部署，共 7 次。看到答案之前，仍然要四步。`] : ['Deploy 7 of 7. The answer was still four steps away.', '第 7 次部署。离答案还是四步。']); const glow = Array(7).fill(0); glow[n - 1] = 1; ctx.plate({ glow }); ctx.plate({ n }, loud ? 420 : 0); if (loud) { sfx('detent', .3 + n * .08); ctx.brush(['step' + n, 'tray' + n, 'pan' + n, 'flag' + n], { ms: 620, r: .085 }); } }
  $$('.deploys button', root).forEach((b) => b.addEventListener('click', () => deploys(+b.dataset.n, true)));
  const pane = (m) => $(`[data-m=${m}]`, root), steps = { old: OLD, new: NEW };
  const idle = (m) => { say($('.tap', pane(m)), ['Hungry. Start.', '饿了，开始']); pane(m).classList.remove('run'); };
  function cmp() { const { old: a, new: b } = best; say($('.cmp', root), a && b ? [`Your own taps: ${(a / 1000).toFixed(1)} s against ${(b / 1000).toFixed(1)} s, before any page has loaded.`, `你自己的操作：${(a / 1000).toFixed(1)} 秒对 ${(b / 1000).toFixed(1)} 秒，还没算网页加载。`] : ['Tap through both and compare your own times.', '两边都点一遍，比比你自己的用时。']); }
  ['old', 'new'].forEach((m) => { idle(m); const btn = $('.tap', pane(m)), out = $('output', pane(m)); btn.addEventListener('click', () => {
    if (!run || run.m !== m) { if (run) idle(run.m); run = { m, i: 0, t0: performance.now() }; pane(m).classList.add('run'); say(btn, steps[m][0]); out.textContent = `0 / ${steps[m].length}`; sfx('switch'); return; }
    run.i++; sfx('detent'); ctx.brush(m === 'old' ? ['step' + dep, 'tray' + dep] : ['pan' + dep, 'flag' + dep], { ms: 260, r: .06 + run.i * .01 }); out.textContent = `${run.i} / ${steps[m].length}`; if (run.i < steps[m].length) { say(btn, steps[m][run.i]); return; }
    best[m] = performance.now() - run.t0; out.textContent = (best[m] / 1000).toFixed(1) + ' s'; run = null; idle(m); sfx('lock'); ctx.wave('pan' + dep, .7); cmp(); }); });
  cmp(); deploys(7);
  let seen = false; // the first visit counts the bays up, one per deploy
  return { enter() { if (S.reduced || seen) return; seen = true; ctx.plate({ n: 0 }); setTimeout(() => ctx.plate({ n: dep }, 1500), 350); } };
}
