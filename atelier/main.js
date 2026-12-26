/*
 * Page wiring: builds the document from data/profile.js and data/portfolio.js, mounts every demo once,
 * and runs the painted frontispiece only while it is on screen. Text works before (and without) WebGL.
 */
import { S, t, tt, say, esc, relang, figure, $, $$, sfx, sound } from './util.js';
import { smoothWheel } from './wheel.js';
import motion from './widgets/motion.js';
import practice from './widgets/practice.js';
import cadence from './widgets/cadence.js';
import ops from './widgets/ops.js';
import rag from './widgets/rag.js';
import meal from './widgets/meal.js';
import specimen, { bare } from './widgets/specimen.js';

const WIDGETS = { motion, practice, cadence, ops, rag, meal, specimen };
const SN = window.SN, params = new URLSearchParams(location.search), root = document.documentElement, me = SN.person;
S.lang = SN.getLang();
const caseOf = (id) => (window.PORTFOLIO || []).find((p) => p.id === id && !p.draft) || {};
const focus = (params.get('focus') || '').split(',').filter((id, i, a) => SN.project(id) && a.indexOf(id) === i).slice(0, 3);
const projects = [...focus.map(SN.project), ...SN.projects.filter((p) => !focus.includes(p.id))];
const mail = SN.contact.email.join('@'), wechat = SN.contact.wechat.join(''), look = SN.stage.opening;
const role = (p) => caseOf(p.id).role || p.short || '', keyFact = (p) => (p.facts || [])[0], stamp = (p) => p.stamp || (keyFact(p) ? keyFact(p).value : '');
const widgetOf = (p) => { const w = p.stage && p.stage.widget; return w && WIDGETS[w] ? w : 'specimen'; };

/* ------------------------------------------------------------------ markup */
const li = (x) => `<li>${x}</li>`, out = (l) => `<a class="link" href="${esc(l.href)}" target="_blank" rel="noopener">${typeof l.label === 'string' ? esc(l.label) : t(l.label)} ↗</a>`;
const wechatBtn = `<button type="button" class="link" data-copy="wechat">${t([`WeChat: ${wechat}`, `微信：${wechat}`])}</button>`;
$('#hero-text').innerHTML = `<h1><span data-vt="name">${t(me.name)}</span> <small>${t(me.nameAlt)}</small></h1><p class="statement">${t(me.statement)}</p>`;
$('#index').innerHTML = projects.map((p) => li(`<a href="#work/${p.id}"><b data-vt="t-${p.id}">${t(p.title)}</b><span class="stamp">${t(stamp(p))}</span></a>`)).join('');

$('#work').innerHTML = projects.map((p, i) => {
  const c = caseOf(p.id), st = p.stage || {}, facts = p.facts || [], w = widgetOf(p), sheet = w === 'specimen', lead = sheet && bare(p) ? null : facts[0], rest = sheet ? [] : facts.slice(1), body = c.built || (c.pitch ? p.summary : ''), proof = c.evidence || (p.evidence && p.evidence.how);
  const vars = [['--pig', st.pigment], ['--pig2', st.second], ['--accent', st.accent]].filter((v) => /^#[0-9a-f]{6}$/i.test(v[1])).map((v) => v.join(':')).join(';');
  return `<section class="project p-${w}" id="work/${p.id}" data-i="${i}" aria-labelledby="h-${p.id}" style="${vars}"><div class="wrap">
    <header class="plate"><i class="daub" aria-hidden="true"></i><span class="num" aria-hidden="true">${i + 1}</span><div><h2 id="h-${p.id}">${t(p.title)}</h2><p class="meta"><span>${t(role(p))}</span>${p.status ? `<span class="live">${t(p.status)}</span>` : ''}</p></div></header>
    <div class="spread">
      <div class="tell"><div class="stick">
        <p class="pitch">${t(c.pitch || p.summary || p.short || '')}</p>
        ${lead ? `<p class="lead" style="--n:${String(lead.value).length}"><b>${figure(lead.value)}</b><span>${t(lead.label)}</span></p>` : ''}
        ${body ? `<p>${t(body)}</p>` : ''}
        ${rest.length ? `<dl class="facts">${rest.map((f) => `<div><dt>${figure(f.value)}</dt><dd>${t(f.label)}</dd></div>`).join('')}</dl>` : ''}
        ${p.stack ? `<ul class="tags">${p.stack.map((x) => li(esc(x))).join('')}</ul>` : ''}
        ${proof ? `<div class="proof"><h3>${t(['Evidence and scope', '证据与范围'])}</h3><p>${t(proof)}</p></div>` : ''}
        ${p.links ? `<p>${p.links.map(out).join(' ')}</p>` : ''}
      </div></div>
      <div class="bench"><div class="widget ${w}"></div>${st.caption ? `<p class="caption">${t(st.caption)}</p>` : ''}</div>
    </div></div></section>`;
}).join('');

$('#method').innerHTML = `<div class="wrap spread"><div class="tell"><h2>${t(['How the work gets done', '我怎么做事'])}</h2></div><div>
  <p class="pitch">${t(me.method)}</p><ol class="principles">${SN.principles.map((p) => li(`<h3>${t(p.title)}</h3><p>${t(p.body)}</p>`)).join('')}</ol>
  <div class="edge"><h3>${t(me.edge.title)}</h3><p>${t(me.edge.body)}</p><p class="small">${t(me.study)}<br>${t(me.edge.proof)}</p></div></div></div>`;
$('#offers').innerHTML = `<div class="wrap"><header class="offer-h"><h2>${t(['What you can hire me for', '可以找我做什么'])}</h2><p class="pitch">${t(SN.mode)}</p></header>
  <ol class="offer">${SN.offers.map((o) => li(`<i class="daub" aria-hidden="true"></i><h3>${t(o.title)}</h3><p>${t(o.body)}</p><ul>${o.points.map((x) => li(t(x))).join('')}</ul><button type="button" class="btn" data-offer="${o.id}">${t(['Copy a brief to fill in', '复制需求模板'])}</button>`)).join('')}</ol>
  <div class="contact" id="contact"><h2>${t(['Write to me', '写信给我'])}</h2><div><a class="mail" href="mailto:${mail}">${mail}</a>
    <p class="chan">${wechatBtn}${SN.links.map(out).join('')}<a class="link" data-page="resume.html" href="resume.html">${t(['Résumé', '个人履历'])}</a></p><p class="small">${t(SN.seeking)}</p></div></div></div>`;

$('#reader').innerHTML = `<div class="r-side"><h1><span data-vt="name">${t(me.name)}</span> <small>${t(me.nameAlt)}</small></h1><p class="r-field">${t(me.field)}</p><p>${t(me.statement)}</p><p>${t(me.status)}</p>
  <p class="r-contact"><a href="mailto:${mail}">${mail}</a>${wechatBtn}${SN.links.map(out).join('')}<a class="link" data-page="resume.html" href="resume.html">${t(['One-page résumé', '一页履历'])}</a></p></div>
  <div class="r-main"><h2>${t(SN.projectCount())}</h2><ol class="r-list">${projects.map((p) => { const f = keyFact(p); return li(`<div class="r-num">${f ? `<b>${esc(f.value)}</b><span>${t(f.label)}</span>` : ''}</div><div><h3><a href="#work/${p.id}" data-vt="t-${p.id}">${t(p.title)}</a></h3><p>${t(p.short || p.summary || '')}</p></div><p class="r-role">${t(role(p))}${p.status ? `<br><span class="live">${t(p.status)}</span>` : ''}</p>`); }).join('')}</ol>
  <div class="r-two"><section><h2>${t(['Available for', '可以合作'])}</h2><ul>${SN.offers.map((o) => li(`<b>${t(o.title)}</b>`)).join('')}</ul></section><section><h2>${t(['Working method', '工作方式'])}</h2><ul>${SN.principles.map((p) => li(`<b>${t(p.title)}</b>`)).join('')}</ul></section><section><h2>${t(['The edge', '特别之处'])}</h2><p>${t(me.edge.title)}</p><p class="small">${t(me.study)}</p></section></div></div>`;
$('#rail').innerHTML = projects.map((p) => `<a href="#work/${p.id}"><i></i><span>${t(p.title)}</span></a>`).join('');
say($('#reader-btn .a'), ['Clean reader', '清爽阅读']); say($('#reader-btn .b'), ['Full exhibit', '回到展览']); say($('#cv'), ['Résumé', '履历']); say($('#caption'), look.caption);
const stat = $('#static'); if (stat) stat.remove();

/* ------------------------------------------------------------------ demos: all mounted once, here, so nothing changes height mid-scroll */
const demos = projects.map((p) => {
  const el = $(`[id="work/${p.id}"] .widget`);
  try { return WIDGETS[widgetOf(p)](el, { project: p }) || {}; } catch (e) { console.error(p.id, e); return {}; }
});

/* ------------------------------------------------------------------ language */
function setLang(l, save) {
  const y = innerHeight * .35, hold = save && !reading && $$('.project, #method, #offers').find((s) => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y; }), was = hold && hold.getBoundingClientRect();
  S.lang = l; root.lang = l === 'zh' ? 'zh-Hans' : 'en'; relang(); demos.forEach((d) => d.lang && d.lang());
  document.title = tt(['Sun Ning · AI-native full-stack and real-time visuals', '孙柠 · AI 原生全栈与实时视觉']);
  $$('[data-page]').forEach((a) => { a.href = a.dataset.page + '?lang=' + l; }); $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
  if (hold) { const r = hold.getBoundingClientRect(); scrollBy({ top: r.top + (y - was.top) / was.height * r.height - y, behavior: 'instant' }); } // stay on the same paragraph
  if (save) { SN.saveLang(l); const u = new URL(location.href); u.searchParams.set('lang', l); history.replaceState(null, '', u.href); }
}
$$('[data-lang]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.lang === S.lang) return; sfx('switch'); setLang(b.dataset.lang, true); }));
SN.onExternalLang((l) => l !== S.lang && setLang(l));

/* ------------------------------------------------------------------ frontispiece: runs while #top is on screen, and never otherwise */
let stage = null, reading = false, heroSeen = true; const hero = $('#top'), sheet = $('#gl'), wide = matchMedia('(min-width: 1000px)');
const gate = () => { if (stage) heroSeen && !reading && !document.hidden ? stage.start() : stage.stop(); };
new IntersectionObserver((es) => { heroSeen = es[es.length - 1].isIntersecting; gate(); }, { rootMargin: '-60px 0px 0px' }).observe(hero); // 60px: the bar covers the last strip
document.addEventListener('visibilitychange', gate);
function clear(stage) { // tell the drawing where the text column is, so it stays off it
  const w = hero.clientWidth, h = hero.clientHeight; if (wide.matches) stage.setClear(-900, -900, $('.hero-col').getBoundingClientRect().right + 6, h + 900, Math.min(210, w * .13), 50); else stage.setClear(-900, h + 500, w + 900, h + 900, 60, 40);
}
let ticking = false; const native = CSS.supports('animation-timeline: scroll()');
function scrolled() { ticking = false; const k = Math.min(1, scrollY / (hero.clientHeight || 1)); root.classList.toggle('scrolled', scrollY > 80); if (k < 1 && stage) stage.recede(k); if (!native && k <= 1) sheet.style.opacity = String(Math.max(0, 1 - Math.max(0, k - .08) / .78)); }
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(scrolled); } }, { passive: true });

const at = (e) => { const r = hero.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height]; };
hero.addEventListener('pointermove', (e) => stage && stage.move(...at(e)), { passive: true });
['pointerleave', 'pointercancel', 'pointerup'].forEach((k) => hero.addEventListener(k, (e) => { if (stage && (k === 'pointerleave' || e.pointerType === 'touch')) stage.P.on = false; }));
hero.addEventListener('click', (e) => { if (!stage || e.target.closest('a,button')) return; stage.splash(...at(e), wide.matches ? .3 : .22); sfx('detent', .5); });
let hv = 0; $$('#index a').forEach((a, i, all) => a.addEventListener('pointerenter', (e) => { if (!stage || !wide.matches || e.pointerType === 'touch' || performance.now() - hv < 260) return; hv = performance.now(); const u = i / Math.max(1, all.length - 1); stage.splash(.60 + .34 * u, .80 - .46 * u, .10); sfx('detent', .2); }));

/* ------------------------------------------------------------------ where the visitor is */
const rail = $$('#rail a'), spreads = $$('.project');
const here = new IntersectionObserver((es) => { es.forEach((e) => { rail[+e.target.dataset.i].toggleAttribute('aria-current', e.isIntersecting); if (e.isIntersecting && S.moved) sfx('lock', .3); }); root.classList.toggle('in-work', rail.some((a) => a.hasAttribute('aria-current'))); }, { rootMargin: '-45% 0px -55%' });
const away = new IntersectionObserver((es) => es.forEach((e) => { const d = demos[+e.target.dataset.i]; if (!e.isIntersecting && d.leave) d.leave(); })); // a demo out of sight does no work
spreads.forEach((s) => { here.observe(s); away.observe(s); });
addEventListener('pointerdown', () => { S.moved = true; }, { once: true, passive: true });

const halt = smoothWheel({ force: params.get('wheel') === '1' });
function jump(id, e) {
  const el = document.getElementById(id); if (!el) return false; if (e) e.preventDefault(); halt(); const was = reading; if (was) reader(false, true);
  el.scrollIntoView({ behavior: S.reduced || was ? 'instant' : 'smooth', block: 'start' }); history.replaceState(null, '', '#' + id); return true;
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return; const id = a.getAttribute('href').slice(1); if (id !== 'top') { jump(id, e); return; }
  e.preventDefault(); halt(); if (reading) reader(false, true); scrollTo({ top: 0, behavior: S.reduced ? 'instant' : 'smooth' }); history.replaceState(null, '', location.pathname + location.search);
});
addEventListener('hashchange', () => jump(decodeURIComponent(location.hash.slice(1))));

/* ------------------------------------------------------------------ reader: every project on one screen, titles travel to their new place */
const rBtn = $('#reader-btn'); let readerY = 0;
function swap(on) {
  if (on) readerY = scrollY; reading = on; root.classList.toggle('reading', on); $('#reader').hidden = !on; $('#stage-doc').hidden = on; rBtn.setAttribute('aria-pressed', String(on));
  if (on) demos.forEach((d) => d.leave && d.leave()); scrollTo({ top: on ? 0 : readerY, behavior: 'instant' }); gate();
  const u = new URL(location.href); if (on) u.searchParams.set('view', 'reader'); else u.searchParams.delete('view'); history.replaceState(null, '', u.href);
}
function reader(on, quiet) {
  if (on === reading) return; halt(); if (quiet || S.reduced || !document.startViewTransition) { swap(on); return; }
  const tag = (put) => { const used = new Set(); $$('[data-vt]').forEach((e) => { const r = e.getBoundingClientRect(), k = e.dataset.vt, show = put && r.width && r.bottom > 0 && r.top < innerHeight && !used.has(k); if (show) used.add(k); e.style.viewTransitionName = show ? k : ''; }); };
  tag(true); const vt = document.startViewTransition(() => { tag(false); swap(on); tag(true); }); vt.ready.catch(() => {}); vt.finished.finally(() => tag(false));
}
rBtn.addEventListener('click', () => { sfx('paper', .7); reader(!reading); });

/* ------------------------------------------------------------------ sound, copy */
$('#sound').addEventListener('click', (e) => { sound.on = !sound.on; e.currentTarget.setAttribute('aria-pressed', String(sound.on)); sfx('switch', .7); });
const toast = $('#toast'); let toastT; const flash = (v) => { say(toast, v); toast.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('on'), 2200); };
async function copy(text, v) { try { await navigator.clipboard.writeText(text); flash(v); } catch { flash([text, text]); } }
document.addEventListener('click', (e) => {
  const o = e.target.closest('[data-offer]'), c = e.target.closest('[data-copy]');
  if (o) { sfx('switch'); copy(tt(SN.offers.find((x) => x.id === o.dataset.offer).message), ['Brief copied. Paste it into an email or WeChat.', '模板已复制，粘贴到邮件或微信即可。']); }
  if (c) copy(wechat, ['WeChat ID copied.', '微信号已复制。']);
});

/* ------------------------------------------------------------------ start */
setLang(S.lang); scrolled(); root.classList.add('set'); // the page shows itself once, complete, so nothing shifts
if (params.get('view') === 'reader') reader(true, true);
else if (location.hash.length > 1) {
  const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (el) { const land = () => el.scrollIntoView({ behavior: 'instant', block: 'start' }); land(); const y = scrollY; document.fonts.ready.then(() => { if (Math.abs(scrollY - y) < 2) land(); }); }
}
// Arriving on a project link, or in the reader, costs no GPU at all: the drawing is made when the visitor heads back up.
const near = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { near.disconnect(); paint(); } }, { rootMargin: '-60px 0px 70%' }); near.observe(hero);
async function paint() {
  try {
    const { Stage } = await import('./stage.js'), s = new Stage(sheet, look, { reduced: S.reduced, quality: params.has('q') ? +params.get('q') : null });
    clear(s); await s.init(); stage = window.__stage = s; root.classList.add('gl'); gate();
    let rz; new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(() => { if (reading) return; clear(s); s.resize(); }, 160); }).observe(hero);
  } catch (e) { console.info('No live canvas here, showing the still.', e.message); root.classList.add('no-gl'); }
}
