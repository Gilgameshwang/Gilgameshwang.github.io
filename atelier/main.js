/*
 * Page wiring: builds the document from data/profile.js + data/portfolio.js, follows the scroll,
 * and hands each project's `stage` state to the canvas. Text works before (and without) WebGL.
 */
import { S, t, ta, tt, say, esc, relang, $, $$, sfx, sound } from './util.js';

const SN = window.SN, gsap = window.gsap, ScrollTrigger = window.ScrollTrigger, Flip = window.Flip, params = new URLSearchParams(location.search);
gsap.registerPlugin(ScrollTrigger, Flip); gsap.config({ nullTargetWarn: false });
S.lang = SN.getLang();
const root = document.documentElement, me = SN.person;
const caseOf = (id) => (window.PORTFOLIO || []).find((p) => p.id === id && !p.draft) || {};
const focus = (params.get('focus') || '').split(',').filter((id, i, a) => SN.project(id) && a.indexOf(id) === i).slice(0, 3);
const projects = [...focus.map(SN.project), ...SN.projects.filter((p) => !focus.includes(p.id))];
const mail = SN.contact.email.join('@'), wechat = SN.contact.wechat.join('');
const role = (p) => caseOf(p.id).role || p.status || p.short, keyFact = (p) => (p.facts || [])[0];

/* ------------------------------------------------------------------ markup */
const li = (x) => `<li>${x}</li>`;
$('#index').innerHTML = projects.map((p, i) => `<li><a href="#work/${p.id}" data-go="${i}"><b data-flip-id="t-${p.id}">${t(p.title)}</b><span class="stamp">${t(p.stamp || '')}</span></a></li>`).join('');
$('#hero-text').innerHTML = `<h1><span data-flip-id="name">${t(me.name)}</span> <small>${t(me.nameAlt)}</small></h1><p class="statement">${t(me.statement)}</p>`;

$('#work').innerHTML = projects.map((p, i) => {
  const c = caseOf(p.id), facts = p.facts || [];
  return `<section class="project" id="work/${p.id}" data-i="${i}" aria-labelledby="h-${p.id}"><div class="col">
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
  S.lang = l; root.lang = l === 'zh' ? 'zh-Hans' : 'en'; relang(); widgets.forEach((w) => w.api && w.api.lang && w.api.lang());
  document.title = tt(['Sun Ning · AI-native full-stack and real-time visuals', '孙柠 · AI 原生全栈与实时视觉']);
  $$('[data-page]').forEach((a) => { a.href = a.dataset.page + '?lang=' + l; }); $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
  if (save) { SN.saveLang(l); const u = new URL(location.href); u.searchParams.set('lang', l); history.replaceState(null, '', u.href); }
  ScrollTrigger.refresh(); layout();
}
$$('[data-lang]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.lang === S.lang) return; sfx('switch'); setLang(b.dataset.lang, true); }));
SN.onExternalLang((l) => l !== S.lang && setLang(l));

/* ------------------------------------------------------------------ canvas states */
let stage = null, current = null, reading = false; const wide = matchMedia('(min-width: 1000px)');
const opening = { ...SN.stage.opening, live: { A: [0, 0, 0, 0], B: [0, 0, 0, 0] } }, closing = { ...SN.stage.closing, live: opening.live };
const widgets = [];
projects.forEach((p, i) => { widgets[i] = { p, state: p.stage ? { ...p.stage, live: { A: [0, 0, 0, 0], B: [0, 0, 0, 0] } } : { ...opening, caption: p.short }, api: null, active: false }; });

function paint(state) { // page colours follow the sheet
  const P = state.pigments, s = root.style; s.setProperty('--paper', state.paper); s.setProperty('--ink', state.ink); s.setProperty('--accent', state.accent || '#a32c10'); s.setProperty('--pig1', P.ribbon); s.setProperty('--pig2', P.second); root.classList.toggle('night', !!state.night); $('meta[name=theme-color]').content = state.paper;
}
let origin = [.24, .55];
function go(state, w) {
  if (current === state) return; const prev = widgets.find((x) => x.active); if (prev) { prev.active = false; prev.api && prev.api.leave && prev.api.leave(); }
  current = state; if (!reading) paint(state); say($('#caption span'), state.caption); $$('#rail a').forEach((a, i) => a.toggleAttribute('aria-current', !!w && widgets[i] === w)); root.classList.toggle('in-work', !!w);
  if (w) { w.active = true; mount(w); w.api && w.api.enter && w.api.enter(); }
  if (stage) { stage.setScene(state, wide.matches ? origin : [.5, .72]); if (w && w.api && w.api.enter && w.p.stage.widget === 'cadence') w.api.enter(); } origin = [.24, .55]; if (S.moved) sfx('lock', .35);
}

/* ------------------------------------------------------------------ widgets, mounted as they come near */
const mods = { motion: () => import('./widgets/motion.js'), practice: () => import('./widgets/practice.js'), cadence: () => import('./widgets/cadence.js'), ops: () => import('./widgets/ops.js'), rag: () => import('./widgets/rag.js'), meal: () => import('./widgets/meal.js') };
function mount(w) {
  if (w.loading || !w.p.stage || !w.p.stage.widget) return; w.loading = true; const el = $(`[id="work/${w.p.id}"] .widget`);
  w.ready = mods[w.p.stage.widget]().then((m) => {
    const live = w.state.live, ctx = { project: w.p, get active() { return w.active; }, stage: (fn) => { if (stage) fn(stage); }, wave: (x, y, k) => { if (w.active && stage && !reading) stage.wave(...(wide.matches ? [x, y] : [.5, .72]), k); },
      set(A, B, snap) { [[A, live.A], [B, live.B]].forEach(([s, d]) => s && s.forEach((v, i) => { if (v != null) d[i] = v; })); if (w.active && stage && stage.state === w.state) stage[snap ? 'snap' : 'set'](A, B); } };
    w.api = m.default(el, ctx); ['A', 'B'].forEach((k) => w.api.live[k].forEach((v, i) => { if (!live[k][i]) live[k][i] = v; }));
    if (w.active) { if (stage && stage.state === w.state) stage.set(live.A, live.B); w.api.enter && w.api.enter(); } ScrollTrigger.refresh();
  }).catch((e) => { console.error(e); el.textContent = ''; });
}

/* ------------------------------------------------------------------ scroll */
const sections = [[$('#top'), opening], ...$$('.project').map((s, i) => [s, widgets[i].state, widgets[i]]), [$('#method'), closing], [$('#offers'), closing]];
const near = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { const w = widgets[+e.target.dataset.i]; mount(w); near.unobserve(e.target); } }), { rootMargin: '120% 0px' });
sections.forEach(([el, state, w]) => {
  if (w) near.observe(el);
  ScrollTrigger.create({ trigger: el, start: 'top 58%', end: 'bottom 58%', onToggle: (s) => { if (s.isActive && !reading) go(state, w); } });
  ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onUpdate: (s) => { if (stage && current === state) stage.progress = s.progress - .5; } });
});
const bar = () => root.classList.toggle('scrolled', scrollY > 80); addEventListener('scroll', bar, { passive: true }); bar();

function layout() { // tell the drawing where the text column is, so it stays off it
  if (!stage || reading) return; const w = innerWidth, h = innerHeight;
  if (wide.matches) { const r = $('.col').getBoundingClientRect().right; stage.setClear(-900, -900, r + 6, h + 900, Math.min(210, w * .13), 50); } else stage.setClear(-900, h + 500, w + 900, h + 900, 60, 40);
}
// Land with the title just under the bar on wide screens, and on the drawing first on phones.
const landing = (el) => { const h = wide.matches && $('h2', el); return h ? h.getBoundingClientRect().top + scrollY - 92 : el.getBoundingClientRect().top + scrollY - (el.id === 'contact' ? 40 : 0); };
const jump = (id, e) => { const el = document.getElementById(id); if (!el) return false; if (e) { e.preventDefault(); origin = [e.clientX / innerWidth, 1 - e.clientY / innerHeight]; if (!e.clientX) origin = [.24, .55]; } const was = reading; if (was) reader(false, true); const y = landing(el); scrollTo({ top: y, behavior: S.reduced || was ? 'auto' : 'smooth' }); history.replaceState(null, '', '#' + id); return true; };
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a) { const id = a.getAttribute('href').slice(1); if (id === 'top') { e.preventDefault(); scrollTo({ top: 0, behavior: S.reduced ? 'auto' : 'smooth' }); history.replaceState(null, '', location.pathname + location.search); } else jump(id, e); } });
addEventListener('hashchange', () => jump(decodeURIComponent(location.hash.slice(1))));

/* ------------------------------------------------------------------ reader mode */
const rBtn = $('#reader-btn');
function reader(on, quiet) {
  if (on === reading) return; const seen = (s) => $$(s).filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight; });
  const st = !quiet && !S.reduced && seen('[data-flip-id]').length ? Flip.getState(seen(reading ? '#reader [data-flip-id]' : '#stage-doc [data-flip-id]'), { props: 'color,fontSize' }) : null;
  if (on) reader.y = scrollY; reading = on; root.classList.toggle('reading', on); $('#reader').hidden = !on; $('#stage-doc').hidden = on; rBtn.setAttribute('aria-pressed', String(on));
  if (on) { stage && stage.stop(); widgets.forEach((w) => w.api && w.api.leave && w.api.leave()); paint({ ...opening, paper: '#f4f6f5' }); scrollTo(0, 0); } else { paint(current || opening); ScrollTrigger.refresh(); scrollTo(0, reader.y || 0); layout(); if (stage) stage.start(); }
  if (st) { const T = $$(on ? '#reader [data-flip-id]' : '#index [data-flip-id], #hero-text [data-flip-id]'); Flip.from(st, { targets: T, duration: .55, ease: 'power3.inOut', scale: true, stagger: .02, onEnter: (e) => gsap.fromTo(e, { opacity: 0 }, { opacity: 1, duration: .4 }) }); gsap.fromTo(on ? '#reader .r-num, #reader .r-role, #reader .r-two, #reader p' : '#stage-doc .cta', { opacity: 0 }, { opacity: 1, duration: .45, delay: .12, clearProps: 'opacity' }); }
  const u = new URL(location.href); on ? u.searchParams.set('view', 'reader') : u.searchParams.delete('view'); history.replaceState(null, '', u.href);
}
rBtn.addEventListener('click', () => { sfx('paper', .7); reader(!reading); });

/* ------------------------------------------------------------------ sound, copy, pointer */
$('#sound').addEventListener('click', (e) => { sound.on = !sound.on; e.currentTarget.setAttribute('aria-pressed', String(sound.on)); sfx('switch', .7); });
const toast = $('#toast'); let tt0; const flash = (v) => { say(toast, v); toast.classList.add('on'); clearTimeout(tt0); tt0 = setTimeout(() => toast.classList.remove('on'), 2200); };
async function copy(text, v) { try { await navigator.clipboard.writeText(text); flash(v); } catch { flash([text, text]); } }
document.addEventListener('click', (e) => { const o = e.target.closest('[data-offer]'), c = e.target.closest('[data-copy]'); if (o) { sfx('switch'); copy(tt(SN.offers.find((x) => x.id === o.dataset.offer).message), ['Brief copied. Paste it into an email or WeChat.', '模板已复制，粘贴到邮件或微信即可。']); } if (c) copy(wechat, ['WeChat ID copied.', '微信号已复制。']); });
addEventListener('pointermove', (e) => { S.moved = true; if (stage && e.pointerType !== 'touch') stage.move(e.clientX / innerWidth, 1 - e.clientY / innerHeight); }, { passive: true });
addEventListener('pointerdown', (e) => { if (!stage || reading || e.target.closest('a,button,input,label,.widget,.sheet,header.top')) return; stage.wave(e.clientX / innerWidth, 1 - e.clientY / innerHeight, 1); sfx('detent', .5); });
$$('#index a').forEach((a, i) => a.addEventListener('pointerenter', () => { if (stage && !S.reduced && wide.matches && performance.now() - (S.hv || 0) > 700) { S.hv = performance.now(); stage.wave(.6 + i * .05, .62 - i * .07, .8); sfx('detent', .2); } }));
addEventListener('resize', () => { clearTimeout(S.rz); S.rz = setTimeout(() => { if (stage) { stage.resize(); layout(); stage.kick(); } }, 120); });
document.addEventListener('visibilitychange', () => { if (!stage || reading) return; document.hidden ? stage.stop() : stage.start(); });

/* ------------------------------------------------------------------ start */
setLang(S.lang); paint(opening); say($('#caption span'), opening.caption);
if (params.get('view') === 'reader') reader(true, true);
(async () => {
  try {
    if (!document.createElement('canvas').getContext('webgl2')) throw new Error('no WebGL 2');
    const { Stage } = await import('./stage.js'); const s = new Stage($('#gl'), { reduced: S.reduced, quality: params.has('q') ? +params.get('q') : null, onfps: (f) => { $('#fps').textContent = f >= 50 ? `${f} fps` : ''; } });
    const want = current || opening; await s.init(want); stage = s; window.__stage = s; layout(); s.clear.copy(s.clearT); if (current && current !== want) s.setScene(current);
    const w = widgets.find((x) => x.active); if (w && w.api && w.api.enter) w.api.enter();
    if (!reading) s.start(); root.classList.add('gl'); await s.images; s.warm(projects.filter((p) => p.stage).map((p) => p.stage.scene).concat('plate'));
  } catch (e) { console.warn('WebGL stage unavailable, text continues without it.', e); root.classList.add('no-gl'); }
})();
if (location.hash.length > 1) requestAnimationFrame(() => { const el = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (el) { scrollTo(0, landing(el)); ScrollTrigger.refresh(); } });
document.fonts && document.fonts.ready.then(() => { ScrollTrigger.refresh(); layout(); });
