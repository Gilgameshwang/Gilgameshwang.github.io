/*
 * Page wiring: builds the document from data/profile.js + data/portfolio.js, follows the scroll,
 * and hands each project's plate to the canvas. Text works before (and without) WebGL.
 *
 * Everything is mounted and measured once, at boot. Scrolling then changes nothing in the document except
 * which rail mark is lit, the caption, and the opacity of two layers behind the top bar.
 */
import { S, t, ta, tt, say, esc, relang, $, $$, sfx, sound } from './util.js';
import { Glide } from './glide.js';

const SN = window.SN, gsap = window.gsap, ScrollTrigger = window.ScrollTrigger, Flip = window.Flip, params = new URLSearchParams(location.search);
gsap.registerPlugin(ScrollTrigger, Flip); gsap.config({ nullTargetWarn: false }); ScrollTrigger.config({ autoRefreshEvents: 'none', syncInterval: 1e9 }); // measured by hand, see measure()
// ScrollTrigger keeps requesting an empty frame for ever, an old Firefox workaround this page does not need because it
// has its own loop while it scrolls. Swallow one request and the chain ends, so a page at rest really is at rest.
{ const raf = window.requestAnimationFrame; window.requestAnimationFrame = (f) => { if (f.name !== '_rafBugFix') return raf.call(window, f); window.requestAnimationFrame = raf; return 0; }; }
S.lang = SN.getLang();
const root = document.documentElement, me = SN.person;
const caseOf = (id) => (window.PORTFOLIO || []).find((p) => p.id === id && !p.draft) || {};
const focus = (params.get('focus') || '').split(',').filter((id, i, a) => SN.project(id) && a.indexOf(id) === i).slice(0, 3);
const projects = [...focus.map(SN.project), ...SN.projects.filter((p) => !focus.includes(p.id))];
const mail = SN.contact.email.join('@'), wechat = SN.contact.wechat.join('');
const tone = (s = {}) => { const g = s.pigments || {}; return `style="--paper:${s.paper || PAPER};--accent:${s.accent || '#a5280f'}${g.ribbon ? `;--pig1:${g.ribbon}` : ''}${g.second ? `;--pig2:${g.second}` : ''}"`; }, PAPER = '#dadcd9';
const role = (p) => caseOf(p.id).role || p.status || p.short, keyFact = (p) => (p.facts || [])[0];

/* ------------------------------------------------------------------ markup */
const li = (x) => `<li>${x}</li>`;
$('#index').innerHTML = projects.map((p, i) => `<li><a href="#work/${p.id}" data-go="${i}"><b data-flip-id="t-${p.id}">${t(p.title)}</b><span class="stamp">${t(p.stamp || '')}</span></a></li>`).join('');
$('#hero-text').innerHTML = `<h1><span data-flip-id="name">${t(me.name)}</span> <small>${t(me.nameAlt)}</small></h1><p class="statement">${t(me.statement)}</p>`;

$('#work').innerHTML = projects.map((p, i) => {
  const c = caseOf(p.id), facts = p.facts || [];
  return `<section class="project tone" ${tone(p.stage)} id="work/${p.id}" data-i="${i}" aria-labelledby="h-${p.id}"><div class="col">
    <div class="sheet text"><header><h2 id="h-${p.id}">${t(p.title)}</h2><p class="meta">${t(role(p))}${p.status ? `<span class="live">${t(p.status)}</span>` : ''}</p></header>
      ${c.pitch ? `<p class="pitch">${t(c.pitch)}</p>` : ''}<p>${t(c.built || p.summary)}</p>
      ${facts.length ? `<dl class="facts">${facts.map((f) => `<div><dt>${esc(f.value)}</dt><dd>${t(f.label)}</dd></div>`).join('')}</dl>` : ''}
      <p class="foot"><span>${(p.stack || []).map(esc).join('<i>/</i>')}</span>${(p.links || []).map((l) => `<a class="link" href="${l.href}" target="_blank" rel="noopener">${t(l.label)} ↗</a>`).join('')}</p></div>
    ${p.stage && p.stage.widget ? `<div class="window" aria-hidden="true"></div><div class="sheet demo"><p class="cap-m">${t(p.stage.caption)}</p><div class="widget ${p.stage.widget}" data-w="${p.stage.widget}"></div>${c.evidence ? `<p class="evidence">${t(c.evidence)}</p>` : ''}</div>` : ''}
  </div></section>`;
}).join('');

$('#method').innerHTML = `<div class="col"><div class="sheet"><h2>${t(['How the work gets done', '我怎么做事'])}</h2><p class="pitch">${t(me.method)}</p>
  <ol class="principles">${SN.principles.map((p) => li(`<h3>${t(p.title)}</h3><p>${t(p.body)}</p>`)).join('')}</ol>
  <div class="edge"><h3>${t(me.edge.title)}</h3><p>${t(me.edge.body)}</p><p class="small">${t(me.study)}<br>${t(me.edge.proof)}</p></div></div></div>`;
$('#offers').innerHTML = `<div class="col"><div class="sheet"><h2>${t(['What you can hire me for', '可以找我做什么'])}</h2><p class="pitch">${t(SN.mode)}</p>
  <ol class="offer">${SN.offers.map((o) => li(`<h3>${t(o.title)}</h3><p>${t(o.body)}</p><ul>${o.points.map((x) => li(t(x))).join('')}</ul><button type="button" class="btn copy" data-offer="${o.id}">${t(['Copy a brief to fill in', '复制需求模板'])}</button>`)).join('')}</ol>
  <div class="contact" id="contact"><h2>${t(['Write to me', '写信给我'])}</h2><a class="mail" href="mailto:${mail}">${mail}</a>
    <p class="chan"><button type="button" class="link" data-copy="wechat">${t([`WeChat: ${wechat}`, `微信：${wechat}`])}</button>${SN.links.map((l) => `<a class="link" href="${l.href}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join('')}<a class="link" data-page="resume.html" href="resume.html">${t(['Résumé', '个人履历'])}</a></p><p class="small">${t(SN.seeking)}</p></div></div></div>`;

$('#reader').innerHTML = `<div class="r-side"><h1><span data-flip-id="name">${t(me.name)}</span> <small>${t(me.nameAlt)}</small></h1><p class="r-field">${t(me.field)}</p><p>${t(me.statement)}</p><p>${t(me.status)}</p>
  <p class="r-contact"><a href="mailto:${mail}">${mail}</a><button type="button" class="link" data-copy="wechat">${t([`WeChat: ${wechat}`, `微信：${wechat}`])}</button>${SN.links.map((l) => `<a class="link" href="${l.href}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join('')}<a class="link" data-page="resume.html" href="resume.html">${t(['One-page résumé', '一页履历'])}</a></p></div>
  <div class="r-main"><h2>${t(['Six projects', '六个项目'])}</h2><ol class="r-list">${projects.map((p) => { const f = keyFact(p); return li(`<div class="r-num">${f ? `<b>${esc(f.value)}</b><span>${t(f.label)}</span>` : ''}</div><div><h3><a href="#work/${p.id}" data-flip-id="t-${p.id}">${t(p.title)}</a></h3><p>${t(p.short)}</p></div><p class="r-role">${t(role(p))}${p.status ? `<br><span class="live">${t(p.status)}</span>` : ''}</p>`); }).join('')}</ol>
  <div class="r-two"><section><h2>${t(['Available for', '可以合作'])}</h2><ul>${SN.offers.map((o) => li(`<b>${t(o.title)}</b>`)).join('')}</ul></section><section><h2>${t(['Working method', '工作方式'])}</h2><ul>${SN.principles.map((p) => li(`<b>${t(p.title)}</b>`)).join('')}</ul></section><section><h2>${t(['The edge', '特别之处'])}</h2><p>${t(me.edge.title)}</p><p class="small">${t(me.study)}</p></section></div></div>`;
$('#rail').innerHTML = projects.map((p, i) => `<a href="#work/${p.id}" data-go="${i}"><i></i><span>${t(p.title)}</span></a>`).join('');
say($('#reader-btn .a'), ['Clean reader', '清爽阅读']); say($('#reader-btn .b'), ['Live stage', '回到画布']); say($('#cv'), ['Résumé', '履历']);
const stat = $('#static'); if (stat) stat.remove();

/* ------------------------------------------------------------------ language */
function setLang(l, save) {
  const hold = keep(); S.lang = l; root.lang = l === 'zh' ? 'zh-Hans' : 'en'; relang(); widgets.forEach((w) => w.api && w.api.lang && w.api.lang());
  document.title = tt(['Sun Ning · AI-native full-stack and real-time visuals', '孙柠 · AI 原生全栈与实时视觉']);
  $$('[data-page]').forEach((a) => { a.href = a.dataset.page + '?lang=' + l; }); $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
  if (save) { SN.saveLang(l); const u = new URL(location.href); u.searchParams.set('lang', l); history.replaceState(null, '', u.href); }
  if (booted) { hold.restore(); measure(); if (stage) stage.relayout(true); }
}
$$('[data-lang]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.lang === S.lang) return; sfx('switch'); setLang(b.dataset.lang, true); }));
SN.onExternalLang((l) => l !== S.lang && setLang(l));

/* ------------------------------------------------------------------ canvas states */
let stage = null, current = null, reading = false, booted = false, travelling = false, next = null; const wide = matchMedia('(min-width: 1000px)');
const BASE = { ink: '#171b1e', paper: PAPER, accent: '#a5280f', optics: { disperse: .3 } }, opening = { ...BASE, ...SN.stage.opening }, closing = { ...BASE, ...SN.stage.closing, plate: null };
const widgets = projects.map((p) => ({ p, state: { ...BASE, caption: p.short, ...p.stage, plate: null }, patch: {}, api: null, active: false }));
const states = [opening, ...widgets.map((w) => w.state), closing];

// The bar has two paper layers and crossfades their opacity. Nothing else on the page changes colour.
const veil = $$('header.top .veil'); let front = 0;
function bar(paper) { if (veil[front].dataset.c === paper) return; front ^= 1; veil[front].dataset.c = paper; veil[front].style.setProperty('--paper', paper); veil[front].classList.add('on'); veil[front ^ 1].classList.remove('on'); $('meta[name=theme-color]').content = paper; }
const caption = $('#caption'), rail = $('#rail'), ORIGIN = [.24, .55]; let origin = ORIGIN;
function go(state, w) {
  if (travelling) { next = [state, w]; return; } if (current === state) return;
  const prev = widgets.find((x) => x.active); if (prev) { prev.active = false; if (prev.api && prev.api.leave) prev.api.leave(); }
  current = state; if (!reading) bar(state.paper); say($('span', caption), state.caption); $$('a', rail).forEach((a, i) => a.toggleAttribute('aria-current', !!w && widgets[i] === w)); rail.classList.toggle('on', !!w);
  if (stage) stage.setScene(state, wide.matches ? origin : [.5, .72]);
  if (w) { w.active = true; if (w.api && w.api.enter) w.api.enter(); } origin = ORIGIN; if (S.moved) sfx('lock', .35);
}

/* ------------------------------------------------------------------ widgets: every one mounted at boot, none while scrolling */
const live = (w) => w.active && stage && !reading && stage.state === w.state;
function mount(w) {
  const name = w.p.stage && w.p.stage.widget, el = name && $(`[id="work/${w.p.id}"] .widget`); if (!el) return null;
  const spot = (at) => (w.plate ? w.plate.spot(at) : [600, 550]), ctx = {
    project: w.p, get active() { return w.active; },
    /** Change what the plate shows. Numbers glide over `ms`. */
    plate(patch, ms = 0) { if (w.plate) { w.plate.to(patch, S.reduced ? 0 : ms); if (live(w)) stage.wake(); } else Object.assign(w.patch, patch); },
    /** Send the brush through named places on the plate, or [x, y] points on its 1200 × 1100 board. */
    brush(path, opts) { if (live(w)) stage.stroke(path.map((at) => stage.spot(spot(at))), opts); },
    wave(at, k) { if (live(w)) stage.wave(...stage.spot(spot(at)), k); },
    spot, video(v) { if (stage) stage.video(v); else mount.video = v; }
  };
  return import(`./widgets/${name}.js`).then((m) => { w.api = m.default(el, ctx) || {}; if (w.active && w.api.enter) w.api.enter(); }).catch((e) => { console.error(e); el.textContent = ''; });
}

/* ------------------------------------------------------------------ scroll */
const glide = new Glide({ reduced: S.reduced }), sections = [[$('#top'), opening], ...$$('.project').map((s, i) => [s, widgets[i].state, widgets[i]]), [$('#method'), closing], [$('#offers'), closing]];
const follow = () => sections.forEach(([el, state, w]) => {
  ScrollTrigger.create({ trigger: el, start: 'top 58%', end: 'bottom 58%', onToggle: (s) => { if (s.isActive && !reading) go(state, w); } });
  ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onUpdate: (s) => { if (stage && current === state) stage.scroll(s.progress - .5); } });
});
let last = -1e9; const top = $('header.top'), onscroll = () => { last = performance.now(); top.classList.toggle('scrolled', scrollY > 80); if (stage && !reading) stage.scroll(); };
addEventListener('scroll', onscroll, { passive: true });

// ScrollTrigger measures once, after the fonts have settled. Again only if the page really changed height, and only at rest.
let tall = 0, due = 0; const doc = $('#stage-doc');
function measure() { clearTimeout(due); if (!booted || reading) return; if (performance.now() - last < 260 || glide.raf) { due = setTimeout(measure, 300); return; } tall = doc.offsetHeight; ScrollTrigger.refresh(); layout(); }
new ResizeObserver(() => { if (booted && !reading && Math.abs(doc.offsetHeight - tall) > 1) { clearTimeout(due); due = setTimeout(measure, 300); } }).observe(doc);
/** Keep the section under the reader's eyes where it is while text around it changes length. */
function keep() { const s = !reading && booted && sections.find(([el]) => { const r = el.getBoundingClientRect(); return r.top <= innerHeight * .58 && r.bottom > innerHeight * .58; }), y = s && s[0].getBoundingClientRect().top; return { restore() { if (s) scrollBy(0, s[0].getBoundingClientRect().top - y); } }; }

function layout(s = stage) { // where the text column is, so the drawing stays off it, and where the plates go
  if (!s || reading) return; const w = innerWidth, h = s.h || $('#gl').clientHeight || innerHeight;
  if (wide.matches) { const r = $('.hero-col').getBoundingClientRect().right; s.setFrame({ x: r - 14, y: -44, w: w - r + 44, h: h + 88 }, { x: r + 44, y: 84, w: w - r - 44 - 30, h: h - 84 - 112 }); s.setClear(-900, -900, r + 10, h + 900, Math.min(150, w * .085), 50); }
  else { const v = h > w ? h * .47 : h * .62; s.setFrame({ x: -20, y: -30, w: w + 40, h: v + 90 }, { x: 14, y: 64, w: w - 28, h: v - 76 }); s.setClear(-900, h + 500, w + 900, h + 900, 60, 40); }
}
// Land with the title just under the bar on wide screens, and on the drawing first on phones.
const landing = (el) => { const h = wide.matches && $('h2', el); return h ? h.getBoundingClientRect().top + scrollY - 104 : el.getBoundingClientRect().top + scrollY - (el.id === 'contact' ? 40 : 0); };
async function travel(y, now) { // straight to the destination: the sheets in between are not painted on the way
  travelling = true; next = null; if (now) scrollTo(0, y); else await glide.to(y); ScrollTrigger.update(); travelling = false; if (next) go(...next); next = null;
}
const jump = (id, e) => { const el = document.getElementById(id); if (!el) return false; if (e) { e.preventDefault(); origin = e.clientX ? [e.clientX / innerWidth, 1 - e.clientY / innerHeight] : ORIGIN; } const was = reading; if (was) reader(false, true); travel(landing(el), S.reduced || was); history.replaceState(null, '', '#' + id); return true; };
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a) { const id = a.getAttribute('href').slice(1); if (id === 'top') { e.preventDefault(); travel(0, S.reduced); history.replaceState(null, '', location.pathname + location.search); } else jump(id, e); } });
addEventListener('hashchange', () => jump(decodeURIComponent(location.hash.slice(1))));

/* ------------------------------------------------------------------ reader mode */
const rBtn = $('#reader-btn'); let unread = null; // set while the stage waits for the reader to close
function reader(on, quiet) {
  if (on === reading) return; const seen = (s) => $$(s).filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight; });
  const st = !quiet && !S.reduced && seen('[data-flip-id]').length ? Flip.getState(seen(reading ? '#reader [data-flip-id]' : '#stage-doc [data-flip-id]'), { props: 'color,fontSize' }) : null;
  if (on) reader.y = scrollY; reading = on; root.classList.toggle('reading', on); $('#reader').hidden = !on; $('#stage-doc').hidden = on; rBtn.setAttribute('aria-pressed', String(on));
  if (on) { glide.cancel(); if (stage) stage.stop(); widgets.forEach((w) => w.api && w.api.leave && w.api.leave()); bar('#f4f6f5'); scrollTo(0, 0); } else { bar((current || opening).paper); if (booted) { tall = doc.offsetHeight; ScrollTrigger.refresh(); } scrollTo(0, reader.y || 0); layout(); if (stage) { if (S.resized) { stage.resize(); layout(); stage.relayout(); } stage.start(); } S.resized = false; if (unread) unread(); const w = widgets.find((x) => x.active); if (w && w.api && w.api.enter) w.api.enter(); }
  if (st) { const T = $$(on ? '#reader [data-flip-id]' : '#index [data-flip-id], #hero-text [data-flip-id]'); Flip.from(st, { targets: T, duration: .55, ease: 'power3.inOut', scale: true, stagger: .02, onEnter: (e) => gsap.fromTo(e, { opacity: 0 }, { opacity: 1, duration: .4 }) }); gsap.fromTo(on ? '#reader .r-num, #reader .r-role, #reader .r-two, #reader p' : '#stage-doc .cta', { opacity: 0 }, { opacity: 1, duration: .45, delay: .12, clearProps: 'opacity' }); }
  const u = new URL(location.href); on ? u.searchParams.set('view', 'reader') : u.searchParams.delete('view'); history.replaceState(null, '', u.href);
}
rBtn.addEventListener('click', () => { sfx('paper', .7); reader(!reading); });

/* ------------------------------------------------------------------ sound, copy, pointer */
$('#sound').addEventListener('click', (e) => { sound.on = !sound.on; e.currentTarget.setAttribute('aria-pressed', String(sound.on)); sfx('switch', .7); });
const toast = $('#toast'); let tt0; const flash = (v) => { say(toast, v); toast.classList.add('on'); clearTimeout(tt0); tt0 = setTimeout(() => toast.classList.remove('on'), 2200); };
async function copy(text, v) { try { await navigator.clipboard.writeText(text); flash(v); } catch { flash([text, text]); } }
document.addEventListener('click', (e) => { const o = e.target.closest('[data-offer]'), c = e.target.closest('[data-copy]'); if (o) { sfx('switch'); copy(tt(SN.offers.find((x) => x.id === o.dataset.offer).message), ['Brief copied. Paste it into an email or WeChat.', '模板已复制，粘贴到邮件或微信即可。']); } if (c) copy(wechat, ['WeChat ID copied.', '微信号已复制。']); });
const at = (e) => [e.clientX / innerWidth, 1 - e.clientY / stage.h];
addEventListener('pointermove', (e) => { S.moved = true; if (!stage || reading || (e.pointerType === 'touch' && e.target.id !== 'gl')) return; const list = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (list.length ? list : [e]).forEach((x) => stage.move(...at(x))); }, { passive: true });
addEventListener('pointerdown', (e) => { if (!stage || reading || e.target.closest('a,button,input,label,.widget,.sheet,header.top')) return; if (e.pointerType === 'touch') stage.move(...at(e)); stage.wave(...at(e), 1); sfx('detent', .5); });
$$('#index a').forEach((a, i, all) => a.addEventListener('pointerenter', (e) => { // each title pulls one loaded brush across the drawing
  if (!stage || S.reduced || e.pointerType === 'touch' || !wide.matches || current !== opening) return; const x = $('.hero-col').getBoundingClientRect().right / innerWidth, y = .80 - .56 * i / Math.max(1, all.length - 1); stage.stroke([[x + .07, y - .02], [x + .22, y + .03], [.97, y - .04]], { ms: 620, r: .075 }); sfx('detent', .2);
}));
let size = [0, 0]; addEventListener('resize', () => { clearTimeout(S.rz); S.rz = setTimeout(() => { // a phone's address bar sliding away is not a resize
  const now = [innerWidth, $('#gl').clientHeight || innerHeight]; if (now[0] === size[0] && now[1] === size[1]) return; size = now; if (reading) { S.resized = true; return; } measure(); if (stage) { stage.resize(); layout(); stage.relayout(); }
}, 140); });
document.addEventListener('visibilitychange', () => { if (!stage || reading) return; if (document.hidden) stage.stop(); else stage.start(); });

/* ------------------------------------------------------------------ start */
const linked = () => (location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null), home = linked(), first = home && sections.find(([el]) => el === home || el.contains(home));
setLang(S.lang); go(...(first ? first.slice(1) : [opening])); size = [innerWidth, $('#gl').clientHeight || innerHeight];
if (params.get('view') === 'reader') reader(true, true);

const mounted = Promise.all(widgets.map(mount)), fonts = document.fonts ? Promise.race([document.fonts.ready, new Promise((ok) => setTimeout(ok, 2500))]) : null;
mounted.then(() => { if (home && !reading) scrollTo(0, landing(home)); return fonts; }).then(() => { // one measurement for the whole page
  const untouched = !S.moved && last < performance.now() - 200; follow(); booted = true; tall = doc.offsetHeight; if (!reading) ScrollTrigger.refresh(); layout(); if (home && !reading && untouched) scrollTo(0, landing(home)); onscroll();
});

(async () => {
  try {
    if (!document.createElement('canvas').getContext('webgl2')) throw new Error('no WebGL 2');
    if (reading) await new Promise((ok) => { unread = () => { unread = null; ok(); }; }); // nothing to draw on, or measure against, until the reader closes
    const [{ Stage }, { Plate }] = await Promise.all([import('./stage.js'), import('./plates/index.js')]);
    widgets.forEach((w) => { w.plate = w.state.plate = new Plate(w.p, w.p.stage, { ink: w.state.ink }); w.plate.to(w.patch); }); closing.plate = new Plate({}, SN.stage.closing, { ink: closing.ink });
    const s = new Stage($('#gl'), { reduced: S.reduced, quality: params.has('q') ? +params.get('q') : null, onfps: (f) => { say($('#fps'), f ? (f >= 50 ? `${f} fps` : '') : ['At rest, nothing is drawing', '已静止，不再绘制']); if (!f && !gsap.globalTimeline.getChildren().some((x) => x.isActive())) gsap.ticker.sleep(); } }); // GSAP's clock rests too, and wakes itself for the next tween
    s.queue = states; layout(s); const want = current || opening; await s.init(want); stage = s; window.__stage = s; layout(); if (current !== want) s.setScene(current); if (mount.video) s.video(mount.video);
    const w = widgets.find((x) => x.active); if (w && w.api && w.api.enter) w.api.enter();
    if (!reading) s.start(); root.classList.add('gl'); s.warm();
  } catch (e) { console.warn('WebGL stage unavailable, text continues without it.', e); root.classList.add('no-gl'); }
})();
