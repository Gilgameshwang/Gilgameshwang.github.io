/* motion-engine: the real 1080p60 render, an all-intra scrub stream, and a spring-driven title rig. The scrub stream also plays on the plate. */
import { t, ta, tt, say, tabs, tabBar, $, $$, S, sfx, loop, clamp, esc } from '../util.js';

// Closed-form damped spring from 0 to 1 (mass 1), the same model Remotion's spring() integrates.
export function spring(s, k, c) {
  const w = Math.sqrt(k), z = c / (2 * w);
  if (z < 1) { const d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * s) * (Math.cos(d * s) + z * w / d * Math.sin(d * s)); }
  const q = Math.sqrt(Math.max(z * z - 1, 1e-6)), a = -w * (z - q), b = -w * (z + q); return 1 + (b * Math.exp(a * s) - a * Math.exp(b * s)) / (a - b);
}
const settle = (k, c) => { let last = 0; for (let i = 0; i < 480; i++) if (Math.abs(spring(i / 120, k, c) - 1) > .01) last = i; return Math.round((last + 1) / 120 * 1000); };
const DEF = ['Ship it in every frame', '一句话，三种画幅'];

export default function (root, ctx) {
  const M = ctx.project.media, R = M.reel, FR = [['16:9', 16 / 9], ['1:1', 1], ['9:16', 9 / 16]];
  root.innerHTML = tabBar(['Motion demos', '动效演示'], [['60 fps reel', '60fps 成片'], ['Frame scrub', '逐帧拖动'], ['Title rig', '标题弹簧']]) + `<div class="panels">
  <div data-panel class="reel"><video controls playsinline preload="none" poster="${M.poster}" src="${M.video}" ${ta('aria-label', ['18-second motion reel, 1920 by 1080 at 60 frames per second', '18 秒动效样片，1920×1080，60fps'])}></video>
    <p class="note">${t(['The actual render: 1920 × 1080, 60 fps, 1,080 frames. No mock-up.', '引擎真实渲染的成片：1920×1080，60fps，共 1080 帧。'])}</p></div>
  <div data-panel class="scrub"><div class="scrub-view"><video muted playsinline preload="none" poster="${M.poster}" tabindex="-1" aria-hidden="true"></video><output class="tc"></output></div>
    <input type="range" min="0" max="539" value="125" ${ta('aria-label', ['Scrub the reel frame by frame', '逐帧拖动样片'])}>
    <div class="chapters">${R.chapters.map((c) => `<button type="button" data-f="${c.f}">${t(c.title)}</button>`).join('')}</div>
    <p class="note">${t(['Drag the picture or the slider. This stream stores every frame as a keyframe, so a drag lands on the exact picture. The three frames on the bench follow.', '拖动画面或滑杆。这条视频流的每一帧都是关键帧，拖到哪里就准确停在哪里，剪辑台上的三块屏会同步跟随。'])}</p></div>
  <div data-panel class="rig">
    <div class="row"><input type="text" maxlength="32" ${ta('aria-label', ['Your title', '你的标题'])}><button type="button" class="btn go">${t(['Replay', '重播'])}</button></div>
    <div class="frames">${FR.map(([n, a]) => `<figure style="flex:${a.toFixed(4)} 1 0"><div class="fr" style="aspect-ratio:${a}"><b></b><i></i></div><figcaption>${n}</figcaption></figure>`).join('')}</div>
    <div class="knobs"><label>${t(['Stiffness', '刚度'])}<input type="range" class="k" min="40" max="400" value="170"><output></output></label><label>${t(['Damping', '阻尼'])}<input type="range" class="c" min="5" max="40" value="13"><output></output></label></div>
    <p class="note settle" aria-live="polite"></p></div></div>`;

  /* scrub */
  const v = $('.scrub video', root), view = $('.scrub-view', root), rng = $('.scrub input', root), tc = $('.tc', root); let want = 125, busy = false, scrubbing = false, from = null, painted = 0;
  const show = () => { const f = Math.round(want * 2); tc.textContent = `${String(f).padStart(4, '0')} / 1080   ${window.SN.tc(f, 60)}`; rng.value = want; ctx.plate({ f }); };
  // Each drag carries a brush across all three frames, at the playhead, so the real picture comes through where you scrub.
  const sweep = () => { const now = performance.now(), p = [0, 1, 2].map((i) => ctx.spot('at' + i)); if (from && now - painted < 90) return; painted = now; p.forEach((q, i) => ctx.brush(from ? [from[i], q] : [[q[0] - 60, q[1] + 40], q], { ms: 150, r: [.15, .11, .15][i] })); ctx.brush(['strip'], { ms: 120, r: .035 }); from = p; };
  const seek = () => { if (busy || v.readyState < 1) return; const tm = (want + .5) / 30; if (Math.abs(v.currentTime - tm) < .008) return; busy = true; v.currentTime = Math.min(tm, 17.98); };
  v.addEventListener('seeked', () => { busy = false; seek(); }); v.addEventListener('loadeddata', () => { if (scrubbing || S.reduced) seek(); else if (ctx.active) roll(); });
  const tick = (_, m) => { if (v.paused) return; ctx.plate({ f: Math.min(1080, m.mediaTime * 60) }); v.requestVideoFrameCallback(tick); };
  const roll = () => { if (S.reduced || scrubbing || v.readyState < 2) return; if (v.ended) v.currentTime = 0; v.play().then(() => v.requestVideoFrameCallback && v.requestVideoFrameCallback(tick)).catch(() => {}); };
  const load = () => { if (!v.src) { v.src = 'arsenal/video/motion-reel-scrub.mp4'; v.preload = 'auto'; v.load(); } };
  const to = (f) => { load(); scrubbing = true; v.pause(); const n = clamp(Math.round(f), 0, 539); if (n !== want && n % 30 === 0) sfx('detent', .25); want = n; show(); seek(); sweep(); };
  rng.addEventListener('input', () => to(+rng.value));
  let sx = 0, sf = 0; view.addEventListener('pointerdown', (e) => { sx = e.clientX; sf = want; view.setPointerCapture(e.pointerId); to(want); });
  view.addEventListener('pointermove', (e) => { if (view.hasPointerCapture(e.pointerId)) to(sf + (e.clientX - sx) / view.clientWidth * 540); });
  $$('.chapters button', root).forEach((b) => b.addEventListener('click', () => { from = null; painted = 0; to(+b.dataset.f / 2 + 14); sfx('detent'); })); show();

  /* title rig */
  const inp = $('.rig input[type=text]', root), K = $('.k', root), C = $('.c', root), outs = $$('.knobs output', root), frs = $$('.fr', root); let stop = null, touched = false; inp.value = tt(DEF);
  function fit() {
    const s = inp.value.trim() || tt(DEF), cjk = /[\u3400-\u9fff]/.test(s), parts = cjk ? s.split(/(?<=[，。！？、])|(?=[A-Za-z])/).flatMap((x) => /[\u3400-\u9fff]/.test(x) ? x.match(/.{1,2}[，。！？、]?/gu) || [x] : [x]) : s.split(/\s+/);
    frs.forEach((f) => { const w = f.clientWidth, h = f.clientHeight; if (!w) return; const n = cjk ? s.length * 1.02 : s.length * .56, longest = Math.max(...parts.map((p) => cjk ? p.length : p.length * .60)); const fs = Math.min(Math.sqrt(w * h * .50 / n / 1.12), w * .84 / longest, h * .30); const b = $('b', f); b.innerHTML = parts.map((p) => `<span>${esc(p)}</span>`).join(cjk ? '' : ' '); for (let z = fs, i = 0; i < 16; i++, z *= .93) { b.style.fontSize = z.toFixed(1) + 'px'; if (b.offsetHeight <= h * .72 && b.scrollWidth <= w * .92) break; } });
  }
  function play() {
    fit(); stop && stop(); const k = +K.value, c = +C.value, end = settle(k, c) / 1000; outs[0].textContent = k; outs[1].textContent = c;
    say($('.settle', root), [`This spring settles in ${Math.round(end * 1000)} ms. One value drives all three layouts, and the frames on the bench.`, `这组弹簧 ${Math.round(end * 1000)} 毫秒后静止。同一个数值同时驱动三种画幅，以及剪辑台上的三块屏。`]);
    ctx.plate({ k, c }); if (S.reduced) { paint(9, k, c); return; } if (performance.now() - painted > 700) { painted = performance.now(); ctx.brush(['spring', 'square', 'wide', 'tall'], { ms: 900, r: .10 }); }
    stop = loop((ms) => { paint(ms / 1000, k, c); return ms / 1000 < end + .7; });
  }
  function paint(s, k, c) {
    frs.forEach((f, j) => { $$('span', f).forEach((w, i) => { const x = spring(Math.max(0, s - i * .06 - j * .05), k, c); w.style.transform = `translateY(${((1 - x) * 1.1).toFixed(3)}em) rotate(${((1 - x) * -5).toFixed(2)}deg)`; w.style.opacity = clamp(x * 2.2, 0, 1); }); const b = spring(Math.max(0, s - .16 - j * .05), k * .7, c); $('i', f).style.transform = `scaleX(${b.toFixed(3)})`; });
    ctx.plate({ s: [0, 1, 2].map((j) => .72 + .28 * spring(Math.max(0, s - j * .09), k, c)) });
  }
  inp.addEventListener('input', () => { touched = true; play(); }); [K, C].forEach((e) => e.addEventListener('input', play)); $('.go', root).addEventListener('click', () => { sfx('switch'); play(); });
  tabs(root, (i) => { if (i === 1) { load(); } if (i === 2) requestAnimationFrame(play); if (i !== 0) $('.reel video', root).pause(); });
  return { /* once through per visit, then it rests */ enter() { load(); ctx.video(v); roll(); }, leave() { v.pause(); $('.reel video', root).pause(); }, lang() { if (!touched) inp.value = tt(DEF); if (!inp.closest('.off')) play(); } };
}
