/* dual-rag: the same question against two isolated indexes, or one shared one. Scoring is real, the corpus is a public sample. */
import { t, ta, tt, say, $, $$, S, sfx, esc } from '../util.js';

// Facts are the public notes on this page. Style lines are invented samples of old drafts, stale numbers included on purpose.
const FACTS = [
  { x: ['The motion reel runs 18 seconds: 1,080 frames at 60 fps.', '动效样片时长 18 秒，共 1080 帧，每秒 60 帧。'], k: 'reel video long seconds frames fps duration motion 样片 视频 多长 时长 帧' },
  { x: ['The practice platform passed 163 of 163 automated smoke tests.', '听评平台的 163 项自动化冒烟测试全部通过。'], k: 'practice platform tests passed checks many smoke 测试 平台 通过 多少 听评' },
  { x: ['The practice back end stays under 50 MB of resident memory.', '听评平台后端常驻内存不到 50MB。'], k: 'practice platform memory ram back end server 内存 后端 平台' },
  { x: ['The meal picker shipped seven deploys in one week.', '选餐工具一周内部署了七次。'], k: 'meal picker deploys week many times lunch 选餐 部署 几次 食堂 多少' },
  { x: ['531 reference passages sit in the fact index.', '事实库里有 531 段参考资料。'], k: 'fact index passages many reference rag 事实 资料 多少 段 索引' }
];
const STYLE = [
  { x: ['“Twelve seconds. That is how long a reel gets before a thumb moves on.”', '“十二秒。样片只有这么长的机会，拇指就划走了。”'], k: 'reel video long seconds gets motion 样片 视频 多长 秒 时长', stale: ['12 seconds', '12 秒'], a: ['short opener, then the reason', '短句开头，再给理由'] },
  { x: ['“Ninety tests passed. I still opened it on a bad phone.”', '“九十项测试都过了，我还是拿一台旧手机又试了一遍。”'], k: 'tests passed platform practice many checks 测试 通过 多少 平台', stale: ['90 tests', '90 项测试'], a: ['result first, then doubt it', '先说结果，再自己挑刺'] },
  { x: ['“Three deploys before lunch, and the menu still won.”', '“午饭前部署了三次，还是菜单赢了。”'], k: 'deploys lunch meal many times 部署 几次 选餐 食堂 多少', stale: ['3 deploys', '部署 3 次'], a: ['a dry joke at my own cost', '拿自己开个冷玩笑'] },
  { x: ['“Say the number once. Then say what it changed.”', '“数字说一遍就够，接着说它改变了什么。”'], k: 'number memory index passages back end 内存 索引 资料 后端 段', a: ['one number, one consequence', '一个数字，一个后果'] }
];
const QS = [['How long is the reel?', '样片有多长？'], ['How many tests passed?', '通过了多少项测试？'], ['How many deploys for the meal picker?', '选餐工具部署了几次？']];
const words = (s) => { s = s.toLowerCase(); const en = (s.match(/[a-z0-9]+/g) || []).map((w) => w.replace(/s$/, '')), zh = (s.match(/[\u4e00-\u9fff]+/g) || []).flatMap((r) => Array.from({ length: Math.max(1, r.length - 1) }, (_, i) => r.slice(i, i + 2))); return new Set([...en, ...zh]); };
const score = (q, d) => { const a = words(q), b = words(d.k + ' ' + d.x.join(' ')); let n = 0; a.forEach((w) => { if (b.has(w)) n += w.length > 3 || /[\u4e00-\u9fff]/.test(w) ? 1 : .35; }); const f = tt(d.x).length; return n / Math.sqrt(a.size || 1) * (1 + 12 / (60 + f)); };
const top = (q, list, n) => list.map((d) => ({ d, s: score(q, d) })).filter((r) => r.s > .3).sort((a, b) => b.s - a.s).slice(0, n);

export default function (root, ctx) {
  let q = QS[0], split = true, typed = false, key = '';
  root.innerHTML = `<form class="row"><input type="text" maxlength="70" autocomplete="off" ${ta('aria-label', ['Ask the archive', '向资料库提问'])}><button class="btn">${t(['Search', '检索'])}</button></form>
  <div class="picks">${QS.map((x, i) => `<button type="button" data-q="${i}">${t(x)}</button>`).join('')}</div>
  <div class="seg" role="radiogroup" ${ta('aria-label', ['Index layout', '索引方式'])}><label><input type="radio" name="ix" value="1" checked><span>${t(['Two isolated indexes', '两个隔离的索引'])}</span></label><label><input type="radio" name="ix" value="0"><span>${t(['One shared index', '一个共用索引'])}</span></label></div>
  <canvas class="field" height="72" role="img" ${ta('aria-label', ['531 dots, one for each passage in the fact index', '531 个点，对应事实库的 531 段资料'])}></canvas>
  <div class="hits two"></div><p class="verdict" aria-live="polite"></p>
  <p class="note">${t(['The dots stand for the 531 real passages, which stay private. The search itself runs on nine sample notes in your browser.', '圆点代表 531 段真实资料，内容不公开。检索本身在你的浏览器里，对九条示例笔记进行。'])}</p>`;
  const inp = $('input[type=text]', root), hits = $('.hits', root), cv = $('canvas', root);
  const row = (r, k) => `<li class="${k}"><span>${esc(tt(r.d.x))}</span><em>${r.s.toFixed(2)}</em></li>`;
  function field(lit) { // 531 dots for facts, a loose cluster for style; mixed when the indexes are merged
    const w = cv.clientWidth, h = 72, d = Math.min(devicePixelRatio || 1, 2); if (!w) return; cv.width = w * d; cv.height = h * d; const g = cv.getContext('2d'); g.scale(d, d); const sty = (ctx.project.stage.pigments || {}).ribbon || '#e2361a', fac = '#2b7fb0', rows = 9, cols = 59, x0 = split ? w * .30 : 0, pw = (w - x0) / cols, ph = h / rows;
    for (let i = 0; i < 531; i++) { const c = Math.floor(i / rows), r = i % rows, on = lit.fact.includes(i); g.globalAlpha = on ? 1 : .55; g.fillStyle = fac; g.beginPath(); g.arc(x0 + (c + .5) * pw, (r + .5) * ph, on ? 5 : Math.min(1.7, pw * .24), 0, 7); g.fill(); }
    for (let i = 0; i < 64; i++) { const a = i * 2.399, rr = Math.sqrt(i / 64), sx = split ? w * .12 + Math.cos(a) * rr * w * .095 : (i * 37 % 64 + .5) / 64 * w, sy = split ? h / 2 + Math.sin(a) * rr * 31 : ((i * 23) % 9 + .5) * ph, on = lit.style.includes(i); g.globalAlpha = on ? 1 : .8; g.fillStyle = sty; g.beginPath(); g.arc(sx, sy, on ? 5 : 2.3, 0, 7); g.fill(); } g.globalAlpha = 1; }
  function run(loud) {
    const s = inp.value.trim(); $$('.picks button', root).forEach((b) => b.setAttribute('aria-pressed', String(QS[+b.dataset.q].includes(s))));
    const f = top(s, FACTS, split ? 1 : 4), y = top(s, STYLE, split ? 1 : 4), id = (l, a) => l.map((r) => a.indexOf(r.d)); const none = !f.length && !y.length;
    hits.className = 'hits' + (split ? ' two' : '');
    if (split) { const st = y[0] || { d: STYLE[3], s: 0 }; hits.innerHTML = `<section class="pane sty"><h5>${esc(tt(['Style index', '风格库']))}</h5><ol>${row(st, '')}</ol><p>${esc(tt(['Used for: ', '只用来学：']) + tt(st.d.a))}</p></section><section class="pane fac"><h5>${esc(tt(['Fact index', '事实库']))}</h5><ol>${f.length ? row(f[0], '') : `<li><span>${esc(tt(['No matching passage.', '没有匹配的资料。']))}</span></li>`}</ol><p>${esc(tt(['Used for: what the draft may claim', '只用来核对：稿子能写什么']))}</p></section>`; say($('.verdict', root), f.length ? ['The draft borrows a voice from the left and its number from the right.', '语气从左边借，数字只从右边取。'] : ['No fact, no claim. The draft would leave a gap instead of guessing.', '没有事实依据就不写，宁可留空也不猜。']); }
    else { const all = [...f.map((r) => ({ ...r, k: 'fac' })), ...y.map((r) => ({ ...r, k: 'sty' }))].sort((a, b) => b.s - a.s).slice(0, 3); hits.innerHTML = `<section class="pane mix"><h5>${esc(tt(['Shared index, ranked together', '共用索引，混在一起排序']))}</h5><ol>${all.length ? all.map((r) => row(r, r.k)).join('') : `<li><span>${esc(tt(['No match.', '没有匹配。']))}</span></li>`}</ol></section>`; const lead = all.find((r) => r.d.stale), first = all[0]; say($('.verdict', root), none ? ['Nothing matched.', '没有匹配结果。'] : lead ? (first === lead ? [`An old draft ranks first, so the answer would cite “${lead.d.stale[0]}”. It was only ever a turn of phrase.`, `旧稿排在第一，答案就会引用“${lead.d.stale[1]}”，而它原本只是一句修辞。`] : [`An old draft with “${lead.d.stale[0]}” sits beside the real figure, and the model cannot tell them apart.`, `写着“${lead.d.stale[1]}”的旧稿和真实数字排在一起，模型分不清哪个是事实。`]) : ['Style lines and facts share one list. Nothing marks which is which.', '文风和事实混在同一个列表里，没有任何标记。']); }
    const fi = id(f, FACTS).map((i) => (i * 97 + 41) % 531), si = id(y, STYLE).map((i) => i * 13 + 5); field({ fact: fi, style: si }); if (key === (key = [fi, si, split].join())) return;
    ctx.plate({ fact: fi, style: si }); ctx.plate({ mix: split ? 0 : 1 }, 720); if (!loud) return; sfx(split ? 'lock' : 'paper');
    if (fi.length) ctx.brush(['query', 'hitFact'], { ms: 620, r: .085 }); if (si.length) ctx.brush(['query', 'hitStyle'], { ms: 620, r: .085, delay: 160 }); if (!split) ctx.brush(['style', 'wall', 'fact'], { ms: 900, r: .12, delay: 200 });
  }
  inp.value = tt(q); inp.addEventListener('input', () => { typed = true; run(); }); $('form', root).addEventListener('submit', (e) => { e.preventDefault(); run(true); });
  $$('.picks button', root).forEach((b) => b.addEventListener('click', () => { q = QS[+b.dataset.q]; typed = false; inp.value = tt(q); run(true); }));
  $$('.seg input', root).forEach((r) => r.addEventListener('change', () => { split = r.value === '1'; run(true); }));
  new ResizeObserver(() => run()).observe(cv);
  return { lang() { if (!typed) inp.value = tt(q); run(); } };
}
