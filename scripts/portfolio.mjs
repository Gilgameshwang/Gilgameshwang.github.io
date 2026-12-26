// node scripts/portfolio.mjs [--check]
// Generate the public HTML fallback, JSON-LD and a plain text portfolio from the
// local catalog. No API keys, network, package installs or running server.
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {resolve, dirname, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {strict as assert} from 'node:assert';
import {runInNewContext} from 'node:vm';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const base='https://sunning.dev/';
const check=process.argv.includes('--check');
const read=f=>readFileSync(resolve(root,f),'utf8').replaceAll('\r\n','\n');
function publish(name,str){
  if(existsSync(resolve(root,name))&&read(name)===str)return;
  assert(!check,'Stale '+name+'. Run node scripts/portfolio.mjs');
  writeFileSync(resolve(root,name),str);
  console.log('Updated '+name);
}
const win={};
win.self=win.top=win;
const env={window:win,document:{currentScript:{src:base+'data/profile.js'}},URL};
for(const file of ['data/profile.js','data/samples.js'])runInNewContext(read(file),env,{filename:file});
const {SN}=win;
const list=SN.projects,ids=new Set(),figs=new Set();
const target=id=>base+'#work/'+id;
const html=v=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const both=(v,where)=>assert(v?.en?.trim()&&v?.zh?.trim(),'Needs EN + ZH: '+where);
function local(file){
  const path=resolve(root,file);
  assert(path.startsWith(root+sep)&&existsSync(path),'Missing local asset '+file);
}
const benches=[...read('benches.js').matchAll(/^  B\.(\w+) = function/gm)].map(m=>m[1]);
// The shader window draws whatever a project asks for here. A typo would only show up as an empty drawing.
const pigments=[.../export const PIGMENTS = \{([\s\S]*?)\n\};/.exec(read('shader-window/scene.js'))[1].matchAll(/(\w+): \[/g)].map(m=>m[1]);
function drawing(p){
  const w=p.window,at=p.id+'.window';if(!w)return;
  assert(['video','image','graph','specimen'].includes(w.kind),at+' has an unknown kind: '+w.kind);
  if(w.kind==='video'){assert(w.poster,at+' needs a poster');local(w.poster)}
  if(w.kind==='image'){assert(w.src,at+' needs a src');local(w.src)}
  if(w.kind==='graph'){
    const nodes=new Set();
    assert(w.nodes?.length>1,at+' needs at least two nodes');
    for(const n of w.nodes){assert(n.id&&!nodes.has(n.id),at+' has a missing or duplicate node id');nodes.add(n.id);both(n.label,at+'.'+n.id);if(n.pigment)assert(pigments.includes(n.pigment),at+'.'+n.id+' uses an unknown pigment: '+n.pigment);if(n.fact!=null)assert(p.facts?.[n.fact],at+'.'+n.id+' points at a missing fact')}
    for(const [a,b] of w.links||[])assert(nodes.has(a)&&nodes.has(b),at+' links an unknown node: '+a+' to '+b);
  }
}
assert(list.length>0);
for(const p of list){
  assert(/^[a-z0-9-]+$/.test(p.id)&&!ids.has(p.id),'Invalid or duplicate project id '+p.id);ids.add(p.id);
  for(const f of ['title','short','summary'])both(p[f],p.id+'.'+f);
  if(p.bench)assert(benches.includes(p.bench),p.id+' asks for an unknown bench: '+p.bench);
  if(p.room?.tone)assert(['mist','paper','ink'].includes(p.room.tone),p.id+' room tone must be mist, paper or ink');
  for(const f of p.facts||[]){both(f.label,p.id+'.facts');if(f.fig){assert(!figs.has(f.fig),'Two facts use fig '+f.fig);figs.add(f.fig);both(f.means,p.id+'.facts.means');}}
  drawing(p);
  for(const l of p.links||[])assert.equal(new URL(l.href).protocol,'https:');
}
const reel=SN.project('motion-engine').media;
for(const f of ['app.js','benches.js','field.js','loupe.js','perf.js','shader-window/card.js','shader-window/engine.js','shader-window/scene.js','shader-window/glsl.js','media/window-still.jpg','style.css','gallery.html','resume.html','arsenal/vendor/three/build/three.module.js','arsenal/sfx/detent-click.mp3','arsenal/sfx/focus-lock.mp3','arsenal/sfx/paper-settle.mp3','arsenal/sfx/switch-tap.mp3',reel.video,reel.poster,reel.scrub.src,'media/social-preview.png'])local(f);
for(const match of read('resume.html').matchAll(/#work\/([a-z0-9-]+)/g))assert(ids.has(match[1]),'Broken résumé link '+match[1]);
const person={'@type':'Person','@id':base+'#author',name:'Sun Ning',alternateName:'孙柠',url:base,jobTitle:SN.person.role.en,sameAs:SN.links.map(l=>l.href)};
const schema={'@context':'https://schema.org','@type':'ProfilePage',url:base,mainEntity:person,
  hasPart:list.map(p=>({'@type':'CreativeWork',name:p.title.en,alternateName:p.title.zh,url:target(p.id),creator:{'@id':person['@id']},description:p.summary.en,inLanguage:['en','zh-Hans']}))};
const facts=(p,l)=>(p.facts||[]).map(f=>f.value+' '+f.label[l]).join(l==='en'?'; ':'；');
const text=[
  '# Sun Ning (孙柠)','',
  '> '+SN.person.role.en+'. '+SN.person.headline.en,'',
  '- [Résumé]('+base+'resume.html?lang=en)',
  '- [中文履历]('+base+'resume.html?lang=zh)',
  '- [18-second motion reel, 1080p60]('+base+reel.video+')',
  ...SN.links.map(l=>'- ['+l.label+']('+l.href+')'),
  '','## Projects','',
  ...list.flatMap(p=>['### ['+p.title.en+' / '+p.title.zh+']('+target(p.id)+')','',p.summary.en+(p.facts?' ('+facts(p,'en')+'.)':''),'',p.summary.zh+(p.facts?'（'+facts(p,'zh')+'）':''),''])
].join('\n');
const rows='<section class="fallback">\n<h1>Sun Ning <span lang="zh-Hans">孙柠</span></h1>\n<p>'+html(SN.person.headline.en)+'</p>\n<p lang="zh-Hans">'+html(SN.person.headline.zh)+'</p>\n<p><a href="'+reel.video+'">Watch the reel · 观看样片</a> · <a href="resume.html">Résumé · 履历</a> · '+SN.links.map(l=>'<a href="'+l.href+'">'+html(l.label)+'</a>').join(' · ')+'</p>\n'+
  list.map(p=>'<h2>'+html(p.title.en)+' · <span lang="zh-Hans">'+html(p.title.zh)+'</span></h2><p>'+html(p.summary.en)+'</p><p lang="zh-Hans">'+html(p.summary.zh)+'</p>').join('\n')+'\n</section>';
let home=read('index.html');
function replaceSection(id,body){
  const start='<!-- '+id+':start -->',end='<!-- '+id+':end -->';
  const i=home.indexOf(start),j=home.indexOf(end);
  assert(i>=0&&j>i,'Missing markers for '+id);
  home=home.slice(0,i)+start+'\n'+body+'\n'+end+home.slice(j+end.length);
}
replaceSection('static',rows);
replaceSection('profile','<script type="application/ld+json">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script>');
publish('index.html',home);publish('llms.txt',text);
console.log('Verified '+list.length+' projects, bilingual text, benches, media and static exports.');
