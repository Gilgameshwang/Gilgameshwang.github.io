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
// A clause of a dozen characters breaks only at its punctuation, and a longer one never leaves a stub before it.
const CLAUSE = /[^，。？！：；、]+[，。？！：；、”’）]*/g;
const words = (s) => { if (S.lang !== 'zh' || !seg) return esc(s); return s.replace(/(\d) (?=[\u3400-\u9fff])/g, '$1\u00a0').replace(CLAUSE, (c) => {
  if (c.length < 13) return esc(c); let out = '', last = '', n = 0;
  for (const { segment: w } of seg.segment(c)) { out += (n > 3 && c.length - n > 5 && HAN.test(last.slice(-1)) && HAN.test(w) && (HEAD.test(w) || (last.length > 1 && w.length > 1)) ? '<wbr>' : '') + esc(w); last = w; n += w.length; } return out; }); };
const html = (v) => words(tt(v)).replace(/[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+/g, (m) => m.length < 17 ? `<span class="nb">${m}</span>` : m);
/** Bilingual text node. Re-rendered in place when the language changes, so widgets keep their state. */
export const t = (v) => `<span data-t="${reg.push(v) - 1}">${html(v)}</span>`;
/** Bilingual attribute, e.g. ta('aria-label', ['Play', '播放']). */
export const ta = (attr, v) => `data-ta="${attr}:${reg.push(v) - 1}" ${attr}="${esc(tt(v))}"`;
/** Set (and remember) the text of one element. */
export function say(el, v) { if (!el) return; el._v = v; el.setAttribute('data-ts', ''); if (el.textContent.replace(/\u00a0/g, ' ') !== tt(v)) el.innerHTML = html(v); }
export function relang(root = document) {
  root.querySelectorAll('[data-t]').forEach((e) => { e.innerHTML = html(reg[+e.dataset.t]); });
  root.querySelectorAll('[data-ta]').forEach((e) => { const [a, i] = e.dataset.ta.split(':'); e.setAttribute(a, tt(reg[+i])); });
  root.querySelectorAll('[data-ts]').forEach((e) => { e.innerHTML = html(e._v); });
}
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** "163/163" stays whole; "60fps" sets its unit small. */
export const figure = (v) => { const m = /^([<≈~]?[\d.,/]+\+?)\s*([a-zA-Z%]+)$/.exec(v); return m ? `${esc(m[1])}<small>${esc(m[2])}</small>` : esc(v); };
/** Call fn once, the first time an element comes into view. */
export const onSight = (el, fn, margin = '0px 0px -12%') => { const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: margin }); io.observe(el); };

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
