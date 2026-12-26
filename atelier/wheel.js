/*
 * A mouse wheel on Windows moves the page in steps. This turns each notch into a push on a critically
 * damped spring, so the page glides and never overshoots. Everything that already scrolls smoothly is
 * left to the browser: touch, trackpads, the keyboard, the scrollbar, zoom, and any control or panel
 * under the pointer that has its own use for the wheel.
 */
const STIFF = 15; // 1/s. About a third of a second from notch to rest.

export function smoothWheel({ force = false } = {}) {
  const windows = /win/i.test((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '');
  if (!force && !(windows && matchMedia('(hover: hover) and (pointer: fine)').matches)) return () => {};
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), page = document.scrollingElement;
  let x = 0, v = 0, goal = 0, last = 0, raf = 0, fluid = 0;
  const limit = () => page.scrollHeight - innerHeight;
  const halt = () => { cancelAnimationFrame(raf); raf = 0; v = 0; };

  // Notched wheels report whole multiples of 120. Trackpads and free-spinning wheels report a stream of small ones.
  const notched = (e) => { const d = Math.abs(e.wheelDeltaY || 0), one = e.deltaMode === 1 || (d >= 120 && d % 120 === 0); if (!one) fluid = e.timeStamp; return one && e.timeStamp - fluid > 400; };
  const claimed = (e) => e.composedPath().some((n) => {
    if (n === document.body || n === page || !(n instanceof Element)) return false;
    if (n.matches('select, textarea, input:focus, [data-wheel]')) return true;
    if (n.scrollHeight <= n.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(n).overflowY)) return false;
    return e.deltaY < 0 ? n.scrollTop > 0 : n.scrollTop + n.clientHeight < n.scrollHeight - 1;
  });

  function step(now) {
    const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now;
    if (Math.abs(scrollY - x) > 2) return halt();               // the scrollbar, a link or the keyboard took over
    const y = x - goal, c = v + STIFF * y, k = Math.exp(-STIFF * dt); // exact solution, stable at any frame rate
    x = goal + (y + c * dt) * k; v = (v - STIFF * c * dt) * k;
    if (Math.abs(x - goal) < .4 && Math.abs(v) < 8) { scrollTo({ top: goal, behavior: 'instant' }); return halt(); }
    scrollTo({ top: x, behavior: 'instant' }); raf = requestAnimationFrame(step);
  }
  function wheel(e) {
    if (calm.matches || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.deltaX || !e.deltaY || !notched(e) || claimed(e)) { if (raf && !e.defaultPrevented) halt(); return; }
    e.preventDefault(); const px = e.deltaMode === 1 ? e.deltaY * 100 / 3 : e.deltaY;
    if (!raf) { x = goal = scrollY; v = 0; last = performance.now(); raf = requestAnimationFrame(step); }
    if (Math.sign(px) !== Math.sign(goal - x) && goal !== x) goal = x;  // turning back answers at once
    goal = Math.max(0, Math.min(limit(), goal + px));
  }
  addEventListener('wheel', wheel, { passive: false }); ['pointerdown', 'touchstart', 'keydown'].forEach((k) => addEventListener(k, halt, { passive: true }));
  return halt;
}
