/* Bilingual text, tabs, sound. Every visible string is a { en, zh } object or an [en, zh] pair. */
export const S = { lang: 'en', reduced: matchMedia('(prefers-reduced-motion: reduce)').matches };
const reg = [];
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const tt = (v) => v == null ? '' : Array.isArray(v) ? v[S.lang === 'zh' ? 1 : 0] : typeof v === 'object' ? (v[S.lang] ?? v.en) : String(v);
// Short hyphenated words (Voice-Sync, BGE-M3) stay on one line.
// Chinese gets a break opportunity between words, so headings (word-break: keep-all) never split one.
// Single characters stay with their neighbours (竖屏, 一顿), except the small words that can open a line.
const seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter('zh', { granularity: 'word' }) : null;
const HAN = /^[\u3400-\u9fff]/, HEAD = /^[把和与在从让到也再不给对就都用]$/;
const words = (s) => { if (S.lang !== 'zh' || !seg) return esc(s); let out = '', last = ''; for (const { segment: w } of seg.segment(s)) { out += (last && HAN.test(last.slice(-1)) && HAN.test(w) && (HEAD.test(w) || (last.length > 1 && w.length > 1)) ? '<wbr>' : '') + esc(w); last = w; } return out; };
const html = (v) => words(tt(v)).replace(/[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+/g, (m) => m.length < 17 ? `<span class="nb">${m}</span>` : m);
/** Bilingual text node. Re-rendered in place when the language changes, so widgets keep their state. */
export const t = (v) => `<span data-t="${reg.push(v) - 1}">${html(v)}</span>`;
/** Bilingual attribute, e.g. ta('aria-label', ['Play', '播放']). */
export const ta = (attr, v) => `data-ta="${attr}:${reg.push(v) - 1}" ${attr}="${esc(tt(v))}"`;
/** Set (and remember) the text of one element. */
export function say(el, v) { if (!el) return; el._v = v; el.setAttribute('data-ts', ''); if (el.textContent !== tt(v)) el.innerHTML = html(v); }
export function relang(root = document) {
  root.querySelectorAll('[data-t]').forEach((e) => { e.innerHTML = html(reg[+e.dataset.t]); });
  root.querySelectorAll('[data-ta]').forEach((e) => { const [a, i] = e.dataset.ta.split(':'); e.setAttribute(a, tt(reg[+i])); });
  root.querySelectorAll('[data-ts]').forEach((e) => { e.innerHTML = html(e._v); });
}
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Tab strip. Panels are the elements with [data-panel]. */
export function tabs(root, onChange) {
  const btns = $$('[role=tab]', root), panels = $$('[data-panel]', root);
  const pick = (i, focus) => {
    btns.forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    panels.forEach((p, k) => { p.inert = k !== i; p.classList.toggle('off', k !== i); }); // stacked in one grid cell, so switching never changes the page height
    if (focus) btns[i].focus(); onChange && onChange(i);
  };
  btns.forEach((b, i) => {
    b.addEventListener('click', () => { sfx('switch'); pick(i); });
    b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick((i + d + btns.length) % btns.length, true); } });
  });
  pick(0); return pick;
}
export const tabBar = (label, names) => `<div class="tabs" role="tablist" ${ta('aria-label', label)}>${names.map((n) => `<button type="button" role="tab">${t(n)}</button>`).join('')}</div>`;

/* Recorded foley only, and silent until the visitor asks for it. */
const FILES = { detent: 'detent-click', lock: 'focus-lock', paper: 'paper-settle', switch: 'switch-tap' }, pool = {};
export const sound = { on: false };
export function sfx(name, vol = .5) {
  if (!sound.on || !FILES[name]) return;
  const list = pool[name] || (pool[name] = Array.from({ length: 4 }, () => new Audio(`arsenal/sfx/${FILES[name]}.mp3`)));
  const a = list.find((x) => x.paused || x.ended) || list[0]; a.volume = vol; a.currentTime = 0; a.play().catch(() => {});
}
/** rAF loop that calls fn(ms) until it returns false. Returns a stop function. */
export function loop(fn) { let id, on = true; const t0 = performance.now(); (function f(n) { if (!on) return; if (fn(Math.max(0, (n || t0) - t0)) === false) { on = false; return; } id = requestAnimationFrame(f); })(); return () => { on = false; cancelAnimationFrame(id); }; }
