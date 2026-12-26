/*
 * Wheel smoothing for notched mouse wheels, and nothing else.
 *
 * A Windows wheel notch moves the page 100-odd pixels at once. Here each notch moves a target instead, and the
 * page follows it on a critically damped spring, solved exactly per frame, so it never overshoots and does not
 * depend on the frame rate. Everything that already scrolls well is left to the browser: touch, precision
 * trackpads, macOS, reduced motion, zoom and sideways gestures, and any inner element that can scroll by itself.
 */
const STIFF = 15, FAR = 6.5; // spring rate per second: 95% there in about 0.32 s for a notch, slower for a jump across the page

export const isMac = /mac|iphone|ipad/i.test((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '');

/** Is this one click of a notched wheel? Notches arrive in whole multiples of 120, trackpads report exactly 3 × their pixels. */
export function notch(e) {
  if (e.deltaX || !e.deltaY) return false; if (e.deltaMode) return true;
  const w = Math.abs(e.wheelDeltaY || 0), d = Math.abs(e.deltaY); return w >= 120 && w % 120 === 0 && d >= 30 && Math.abs(w - d * 3) > .5;
}
/** Would the browser scroll something smaller than the page here? */
export function inner(el, dy) {
  for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    if (el.matches('textarea,select,input[type=number],[data-wheel=native]')) return true;
    if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY) && (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0)) return true;
  }
  return false;
}

export class Glide {
  constructor({ reduced = false } = {}) {
    this.reduced = reduced; this.x = this.v = this.goal = 0; this.raf = 0; this.soft = 0; this.count = 0; this.wheel = this.wheel.bind(this); this.step = this.step.bind(this);
    if (!reduced && !isMac && matchMedia('(any-pointer: fine)').matches) this.arm(true);
    const drop = () => this.cancel(); addEventListener('touchstart', drop, { passive: true }); addEventListener('pointerdown', drop, { passive: true }); addEventListener('keydown', (e) => { if (/^(Arrow|Page|Home|End| )/.test(e.key)) this.cancel(); });
  }
  // A blocking listener costs trackpads their compositor scrolling, so it is swapped for a passive one while a trackpad is in use.
  arm(on) { removeEventListener('wheel', this.wheel); this.armed = on; addEventListener('wheel', this.wheel, { passive: !on }); }
  max() { return document.documentElement.scrollHeight - innerHeight; }
  wheel(e) {
    if (e.defaultPrevented || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return;
    if (!notch(e)) { this.cancel(); if (this.armed && ++this.soft > 3) this.arm(false); return; }
    this.soft = 0; if (!this.armed) { this.arm(true); return; } if (inner(e.target, e.deltaY)) return;
    e.preventDefault(); const px = e.deltaY * (e.deltaMode === 1 ? 100 / 3 : e.deltaMode === 2 ? innerHeight * .9 : 1);
    if (!this.raf || this.far) { this.x = scrollY; this.goal = scrollY; this.finish(); } this.far = false; this.goal = Math.max(0, Math.min(this.max(), this.goal + px)); this.count++; this.run();
  }
  /** Travel to a position. Resolves when it arrives or when the visitor takes over. */
  to(y) { this.cancel(); y = Math.max(0, Math.min(this.max(), y)); if (this.reduced || Math.abs(y - scrollY) < 2) { scrollTo(0, y); return Promise.resolve(); } this.x = scrollY; this.v = 0; this.goal = y; this.far = true; return new Promise((ok) => { this.done = ok; this.run(); }); }
  run() { if (!this.raf) { this.last = 0; this.set = scrollY; this.raf = requestAnimationFrame(this.step); } }
  step(now) {
    if (Math.abs(scrollY - this.set) > 2) { this.cancel(); return; } // someone else moved the page: a key, the scrollbar, find in page
    const dt = Math.min(.12, this.last ? (now - this.last) / 1000 : 1 / 60), w = this.far ? FAR : STIFF, d = this.x - this.goal, k = this.v + w * d, e = Math.exp(-w * dt); this.last = now;
    this.x = this.goal + (d + k * dt) * e; this.v = (this.v - w * k * dt) * e;
    if (Math.abs(this.x - this.goal) < .35 && Math.abs(this.v) < 12) { scrollTo(0, this.goal); this.cancel(); return; }
    scrollTo(0, this.x); this.set = scrollY; this.raf = requestAnimationFrame(this.step);
  }
  finish() { const f = this.done; this.done = null; if (f) f(); }
  cancel() { cancelAnimationFrame(this.raf); this.raf = 0; this.v = 0; this.far = false; this.finish(); }
}
