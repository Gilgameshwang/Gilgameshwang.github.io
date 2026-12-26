/* The default bench for any project without its own demo: media if there is some, then what each figure means. Needs nothing but data. */
import { t, tt, esc, figure } from '../util.js';

const film = (p) => { const m = p.media || {}, src = m.image || p.cover; return m.video ? `<video controls playsinline preload="none" ${m.poster ? `poster="${esc(m.poster)}"` : ''} src="${esc(m.video)}"></video>` : src ? `<img src="${esc(src)}" alt="${esc(tt(p.title))}" loading="lazy" decoding="async">` : ''; };
const more = (p) => p.features || p.surfaces || [];
/** True when one figure is all there is to show. It then goes on the bench, and the text column leaves it out. */
export const bare = (p) => (p.facts || []).length < 2 && !film(p) && !more(p).length;

export default function (root, { project: p }) {
  const f = (p.facts || []).slice(bare(p) ? 0 : 1), list = more(p), pic = film(p);
  root.innerHTML = `${pic ? `<figure class="film">${pic}</figure>` : ''}${f.length || list.length || !pic ? `<div class="specimen sheet">
    ${f.length ? `<ol class="readings">${f.map((x) => `<li><b>${figure(x.value)}</b><div><h3>${t(x.gist || x.label)}</h3>${x.gist || x.means ? `<p>${t(x.gist ? x.means || x.label : x.means)}</p>` : ''}</div></li>`).join('')}</ol>` : list.length ? '' : `<p class="says">${t(p.short || p.title)}</p>`}
    ${list.length ? `<ul class="tags">${list.map((x) => `<li>${t(x)}</li>`).join('')}</ul>` : ''}</div>` : ''}`;
  return {};
}
