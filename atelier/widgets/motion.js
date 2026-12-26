/*
 * motion-engine: a cinema and a spring rig.
 * The cinema has two prints of the same reel: the 1080p60 master for playing, and a 720p copy in which
 * every frame is a keyframe, for scrubbing. Neither is fetched until someone reaches for it.
 */
import { t, ta, tt, say, $, $$, S, sfx, loop, clamp, esc, onSight } from '../util.js';

// Closed-form damped spring from 0 to 1 (mass 1), the same model Remotion's spring() integrates.
export function spring(s, k, c) {
  const w = Math.sqrt(k), z = c / (2 * w);
  if (z < 1) { const d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * s) * (Math.cos(d * s) + z * w / d * Math.sin(d * s)); }
  const q = Math.sqrt(Math.max(z * z - 1, 1e-6)), a = -w * (z - q), b = -w * (z + q); return 1 + (b * Math.exp(a * s) - a * Math.exp(b * s)) / (a - b);
}
const settle = (k, c) => { let last = 0; for (let i = 0; i < 480; i++) if (Math.abs(spring(i / 120, k, c) - 1) > .01) last = i; return Math.round((last + 1) / 120 * 1000); };
const DEF = ['Ship it in every frame', '一句话，三种画幅'];
const icon = (d) => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d}"/></svg>`;
const PLAY = 'M6 3.500v13l10.500-6.500z', PAUSE = 'M5.500 3.500h3v13h-3zM11.500 3.500h3v13h-3z', BACK = 'M13.500 4v12l-8-6z', NEXT = 'M6.500 4v12l8-6z';

export default function (root, { project }) {
  const M = project.media, R = M.reel, STOPS = R.frames / 2, FR = [['16:9', 16 / 9], ['1:1', 1], ['9:16', 9 / 16]]; // the scrub copy keeps every second frame
  const wave = M.waveform.map((v, i, a) => { const x = (i + .5) / a.length * 600, h = Math.max(.6, v / 100 * 15); return `M${x.toFixed(1)} ${(16 - h).toFixed(1)}V${(16 + h).toFixed(1)}`; }).join('');
  root.innerHTML = `<div class="cinema">
    <div class="screen"><video class="master" playsinline preload="none" poster="${M.poster}" src="${M.video}" ${ta('aria-label', ['Motion reel, 18 seconds, 1920 by 1080 at 60 frames per second', '动效样片，18 秒，1920×1080，60fps'])}></video><video class="cut" muted playsinline preload="none" tabindex="-1" aria-hidden="true"></video>
      <button type="button" class="start">${icon(PLAY)}<span><b>${t(['Play the master', '播放成片'])}</b>${t(['18 s, 1080p, 60 fps', '18 秒，1080p，60fps'])}</span></button></div>
    <div class="timeline"><div class="strip" style="background-image:url(${M.strip})"></div><svg class="wave" viewBox="0 0 600 32" preserveAspectRatio="none" aria-hidden="true"><path d="${wave}"/></svg><i class="needle"></i>
      <input type="range" min="0" max="${STOPS - 1}" step="1" value="125" ${ta('aria-label', ['Scrub the reel. Arrow keys move one stop at a time', '拖动样片，方向键逐格移动'])}></div>
    <div class="chapters">${R.chapters.map((c, i, a) => `<button type="button" data-f="${c.f}" style="flex:${(a[i + 1] ? a[i + 1].f : R.frames) - c.f} 1 0">${t(c.title)}</button>`).join('')}</div>
    <div class="transport"><button type="button" class="go" aria-pressed="false" ${ta('aria-label', ['Play or pause', '播放或暂停'])}></button><button type="button" class="prev" ${ta('aria-label', ['One stop back', '后退一格'])}>${icon(BACK)}</button><button type="button" class="next" ${ta('aria-label', ['One stop forward', '前进一格'])}>${icon(NEXT)}</button>
      <output class="tc"></output><output class="state" aria-live="polite"></output>
      <button type="button" class="mute"></button><button type="button" class="full">${t(['Full screen', '全屏'])}</button></div>
  </div>
  <div class="rig sheet"><div class="rig-ctl">
      <form><h3>${t(['One title, three screens', '一个标题，三块屏幕'])}</h3><div class="row"><input type="text" maxlength="32" ${ta('aria-label', ['Your title', '你的标题'])}><button class="btn">${t(['Replay', '重播'])}</button></div></form>
      <div class="knobs"><label>${t(['Stiffness', '刚度'])}<output></output><input type="range" class="k" min="40" max="400" value="170"></label><label>${t(['Damping', '阻尼'])}<output></output><input type="range" class="c" min="5" max="40" value="13"></label></div>
      <figure class="curve"><svg viewBox="0 0 320 92"></svg><figcaption aria-live="polite"></figcaption></figure></div>
    <div class="frames">${FR.map(([n, a]) => `<figure style="--a:${a.toFixed(4)}"><div class="fr"><b></b><i></i></div><figcaption>${n}</figcaption></figure>`).join('')}</div></div>`;

  /* ------------------------------------------------ cinema */
  const box = $('.cinema', root), screen = $('.screen', box), master = $('.master', box), cut = $('.cut', box), rng = $('.timeline input', box), go = $('.go', box), state = $('.state', box), mute = $('.mute', box);
  let pos = 125, mode = 'still', busy = false, seen = 0, seenAt = 0, stopHead = null;
  const show = () => { const f = Math.min(R.frames - 1, Math.round(pos * 2)); box.style.setProperty('--at', (pos / (STOPS - 1)).toFixed(5)); rng.value = Math.round(pos); $('.tc', box).textContent = `${String(f).padStart(4, '0')} / ${R.frames}   ${window.SN.tc(f, R.fps)}`; };
  const setMode = (m) => { mode = m; box.dataset.mode = m; const on = m === 'play'; go.innerHTML = icon(on ? PAUSE : PLAY); go.setAttribute('aria-pressed', String(on)); if (m === 'scrub') say(state, ['720p scrub copy, every frame stored whole', '720p 拖动副本，每帧完整存储']); else if (m === 'still') say(state, ['', '']); };
  const quiet = () => say(mute, master.muted ? ['Sound off', '静音中'] : ['Sound on', '有声音']);

  // Scrub copy. One seek in flight at a time, always chasing the newest position.
  const seek = () => { if (busy || cut.readyState < 1) return; const at = Math.min((Math.round(pos) + .5) / 30, 17.98); if (Math.abs(cut.currentTime - at) < .008) { box.dataset.cut = 'on'; return; } busy = true; cut.currentTime = at; };
  cut.addEventListener('seeked', () => { busy = false; if (mode === 'scrub') box.dataset.cut = 'on'; seek(); });
  cut.addEventListener('loadeddata', () => {
    const r = cut.seekable; if (r.length && r.end(r.length - 1) > 1) { seek(); return; }     // a server without range requests can't seek a stream, so take the whole file
    if (!cut.whole) { cut.whole = true; fetch(M.scrub).then((x) => x.blob()).then((b) => { cut.src = URL.createObjectURL(b); }).catch(() => {}); }
  });
  const load = () => { if (cut.src) return; cut.src = M.scrub; cut.preload = 'auto'; cut.load(); };
  const to = (n) => { load(); if (!master.paused) master.pause(); n = clamp(Math.round(n), 0, STOPS - 1); if (Math.floor(n / 30) !== Math.floor(pos / 30)) sfx('detent', .25); pos = n; if (mode !== 'scrub') setMode('scrub'); show(); seek(); };

  function play() {
    if (pos >= STOPS - 2) pos = 0; const at = pos / 30; sfx('switch'); master.preload = 'auto'; if (Math.abs(master.currentTime - at) > .06) master.currentTime = at;
    master.play().then(() => { setMode('play'); box.dataset.cut = ''; seen = 0; seenAt = 0; follow(); }).catch(() => setMode('still'));
  }
  // Follow the picture that is really on screen, and count how many arrive in a second.
  function follow() {
    stopHead && stopHead(); if (master.requestVideoFrameCallback) { const f = (now, m) => { if (mode !== 'play') return; if (!seenAt) { seenAt = now; seen = m.presentedFrames; } else if (now - seenAt >= 1000) { const n = Math.min(R.fps, Math.round((m.presentedFrames - seen) / (now - seenAt) * 1000)); say(state, [`${n} fps on your screen`, `你的屏幕上：${n} fps`]); seenAt = now; seen = m.presentedFrames; } master.requestVideoFrameCallback(f); }; master.requestVideoFrameCallback(f); }
    stopHead = loop(() => { if (mode !== 'play') return false; pos = Math.min(STOPS - 1, master.currentTime * 30); show(); });
  }
  const toggle = () => { if (master.paused) play(); else master.pause(); };
  master.addEventListener('pause', () => { if (mode === 'play') { pos = Math.min(STOPS - 1, master.currentTime * 30); setMode('still'); box.dataset.held = 'on'; show(); } });
  box.addEventListener('pointerenter', load, { once: true }); rng.addEventListener('focus', load, { once: true }); rng.addEventListener('input', () => to(+rng.value));
  go.addEventListener('click', toggle); $('.start', box).addEventListener('click', play); $('.prev', box).addEventListener('click', () => to(Math.round(pos) - 1)); $('.next', box).addEventListener('click', () => to(Math.round(pos) + 1));
  $$('.chapters button', box).forEach((b) => b.addEventListener('click', () => { sfx('detent'); to(+b.dataset.f / 2 + 14); }));
  mute.addEventListener('click', () => { master.muted = !master.muted; quiet(); }); master.muted = true; quiet();
  $('.full', box).addEventListener('click', () => { const f = master.requestFullscreen || master.webkitEnterFullscreen; if (f) { Promise.resolve(f.call(master)).catch(() => {}); master.controls = true; } }); document.addEventListener('fullscreenchange', () => { master.controls = document.fullscreenElement === master; });
  let sx = 0, sf = 0, drag = false; // drag to scrub, click to play or pause
  screen.addEventListener('pointerdown', (e) => { if (e.target.closest('button') || e.button) return; sx = e.clientX; sf = pos; drag = false; screen.setPointerCapture(e.pointerId); });
  screen.addEventListener('pointermove', (e) => { if (!screen.hasPointerCapture(e.pointerId)) return; const d = e.clientX - sx; if (!drag && Math.abs(d) < 4) return; drag = true; to(sf + d / screen.clientWidth * STOPS); });
  screen.addEventListener('pointerup', (e) => { if (screen.hasPointerCapture(e.pointerId) && !drag) toggle(); });
  setMode('still'); show();

  /* ------------------------------------------------ spring rig */
  const rig = $('.rig', root), inp = $('input[type=text]', rig), K = $('.k', rig), C = $('.c', rig), outs = $$('.knobs output', rig), frs = $$('.fr', rig), svg = $('.curve svg', rig), SPAN = 1.6; let stop = null, touched = false; inp.value = tt(DEF);
  const X = (s) => 6 + s / SPAN * 308, Y = (v) => 82 - v * 50;
  function fit() {
    const s = inp.value.trim() || tt(DEF), cjk = /[\u3400-\u9fff]/.test(s), parts = cjk ? s.split(/(?<=[，。！？、])|(?=[A-Za-z])/).flatMap((x) => /[\u3400-\u9fff]/.test(x) ? x.match(/.{1,2}[，。！？、]?/gu) || [x] : [x]) : s.split(/\s+/);
    const size = frs.map((f) => [f.clientWidth, f.clientHeight]);
    frs.forEach((f, j) => { const [w, h] = size[j]; if (!w) return; const n = cjk ? s.length * 1.02 : s.length * .56, longest = Math.max(...parts.map((p) => cjk ? p.length : p.length * .60)); const fs = Math.min(Math.sqrt(w * h * .50 / n / 1.12), w * .84 / longest, h * .30); const b = $('b', f); b.innerHTML = parts.map((p) => `<span>${esc(p)}</span>`).join(cjk ? '' : ' '); for (let z = fs, i = 0; i < 16; i++, z *= .93) { b.style.fontSize = z.toFixed(1) + 'px'; if (b.offsetHeight <= h * .72 && b.scrollWidth <= w * .92) break; } });
  }
  function curve(k, c, ms) {
    let d = '', top = 1; for (let s = 0; s <= SPAN + 1e-6; s += .01) { const v = spring(s, k, c); top = Math.max(top, v); d += (d ? 'L' : 'M') + X(s).toFixed(1) + ' ' + Y(v).toFixed(1); }
    const e = Math.min(SPAN, ms / 1000); svg.innerHTML = `<line class="one" x1="6" x2="314" y1="${Y(1)}" y2="${Y(1)}"/><line class="end" x1="${X(e)}" x2="${X(e)}" y1="${Y(1) - 6}" y2="82"/><path d="${d}"/><line class="hair" style="display:none" y1="4" y2="82"/><circle r="4" cx="6" cy="82"/>`;
    const over = Math.round((top - 1) * 100); say($('.curve figcaption', rig), [`Settles in ${ms} ms, ${over ? `overshoots by ${over}%` : 'no overshoot'}.`, `${ms} 毫秒后静止，${over ? `冲过头 ${over}%` : '没有过冲'}。`]);
  }
  function paint(s, k, c) {
    frs.forEach((f, j) => { $$('span', f).forEach((w, i) => { const x = spring(Math.max(0, s - i * .06 - j * .05), k, c); w.style.transform = `translateY(${((1 - x) * 1.1).toFixed(3)}em) rotate(${((1 - x) * -5).toFixed(2)}deg)`; w.style.opacity = clamp(x * 2.2, 0, 1); }); const b = spring(Math.max(0, s - .16 - j * .05), k * .7, c); $('i', f).style.transform = `scaleX(${b.toFixed(3)})`; });
    const dot = $('circle', svg); if (dot) { const q = Math.min(s, SPAN); dot.setAttribute('cx', X(q)); dot.setAttribute('cy', Y(spring(q, k, c))); }
  }
  function run(still) { stop && stop(); stop = null; const k = +K.value, c = +C.value, ms = settle(k, c); outs[0].textContent = k; outs[1].textContent = c; fit(); curve(k, c, ms); if (S.reduced || still) { paint(9, k, c); return; } stop = loop((n) => { paint(n / 1000, k, c); return n / 1000 < ms / 1000 + .7; }); }
  svg.addEventListener('pointermove', (e) => { const r = svg.getBoundingClientRect(), s = clamp(((e.clientX - r.left) / r.width * 320 - 6) / 308 * SPAN, 0, SPAN), l = $('.hair', svg); l.style.display = ''; l.setAttribute('x1', X(s)); l.setAttribute('x2', X(s)); const v = Math.round(spring(s, +K.value, +C.value) * 100); say($('.curve figcaption', rig), [`At ${Math.round(s * 1000)} ms the title is ${v}% of the way.`, `第 ${Math.round(s * 1000)} 毫秒，标题走到 ${v}%。`]); });
  svg.addEventListener('pointerleave', () => curve(+K.value, +C.value, settle(+K.value, +C.value)));
  inp.addEventListener('input', () => { touched = true; run(); }); [K, C].forEach((e) => e.addEventListener('input', () => run())); $('form', rig).addEventListener('submit', (e) => { e.preventDefault(); sfx('switch'); run(); });
  let width = 0; new ResizeObserver(([e]) => { const w = Math.round(e.contentRect.width); if (w && w !== width) { width = w; if (!stop) run(true); } }).observe($('.frames', rig)); document.fonts.ready.then(() => { if (!stop) run(true); }); onSight($('.frames', rig), () => run());
  return { leave() { master.pause(); }, lang() { if (!touched) { inp.value = tt(DEF); } run(true); } };
}
