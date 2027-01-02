// node scripts/portfolio.mjs [--check]
// Generate the public HTML fallback, JSON-LD and a plain text portfolio from the
// local catalog. No API keys, network, package installs or running server.
// It also writes data/slots.js, the list of optional films that are already in media/. A project that names one in
// media.screen.slot shows its stills until then. Drop the file in, run this, and its page plays the film.
//
// --check writes nothing and fails when something is wrong: a generated file is stale, a project lacks a field, a
// picture or its two plates, a link points nowhere, local files carry different cache keys, a page asks another host
// for a font or a script, the cut-down Chinese font lacks a character, or a text breaks the privacy rules.
import {readFileSync, writeFileSync, existsSync, readdirSync} from 'node:fs';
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
const benches=['benches.js','benches-media.js'].flatMap(f=>[...read(f).matchAll(/^  B\.(\w+) = function/gm)].map(m=>m[1]));
// every path under media/ that the catalog names, apart from the optional ones
const slots=[...new Set(list.flatMap(p=>p.media?.screen?.slot||[]))],ready=slots.filter(f=>existsSync(resolve(root,f)));
const paths=v=>typeof v==='string'?(v.startsWith('media/')&&!slots.includes(v)?[v]:[]):v&&typeof v==='object'?Object.values(v).flatMap(paths):[];
const wings=SN.wings||[],rooms=list.map(p=>p.wing);
for(const w of wings)for(const f of ['name','short','line'])both(w[f],'wings.'+w.id+'.'+f);
assert(rooms.every((w,i)=>wings.some(x=>x.id===w)&&(!i||w===rooms[i-1]||!rooms.slice(0,i).includes(w))),'Every project needs a wing, and the projects of one wing stand together');
assert(list.length>0);
for(const p of list){
  assert(/^[a-z0-9-]+$/.test(p.id)&&!ids.has(p.id),'Invalid or duplicate project id '+p.id);ids.add(p.id);
  for(const f of ['title','short','summary','name','headline','act'])both(p[f],p.id+'.'+f);
  assert(p.name.en.length<=18&&p.name.zh.length<=6,p.id+'.name has to fit under a narrow fold');
  const fold=p.fold||{};assert(fold.weight>0&&fold.weight<3,p.id+'.fold.weight must be a width between 0 and 3');
  if(fold.clip)assert(!fold.to||fold.to>(fold.at||0),p.id+'.fold loops backwards');
  assert(fold.cover||p.window,p.id+' needs fold.cover or window, the picture on its fold');
  // each fold is drawn in graphite first and painted when somebody touches it
  for(const f of ['line','paint'])assert(existsSync(resolve(root,'media/fold/'+p.id+'-'+f+'.webp')),p.id+' has no '+f+' plate. Run: node scripts/bake-plates.mjs '+p.id);
  if(p.bench)assert(benches.includes(p.bench),p.id+' asks for an unknown bench: '+p.bench);
  for(const f of p.facts||[]){both(f.label,p.id+'.facts');if(f.fig){assert(!figs.has(f.fig),'Two facts use fig '+f.fig);figs.add(f.fig);both(f.means,p.id+'.facts.means');}}
  for(const l of p.links||[])assert.equal(new URL(l.href).protocol,'https:');
  for(const f of new Set(paths(p)))local(f);
}
for(const f of readdirSync(resolve(root,'media/fold')))assert(ids.has(f.replace(/-(line|paint)\.webp$/,'')),'media/fold/'+f+' belongs to no project');
// the easel shows these when it cannot run
const bare=list.filter(p=>['line','paint'].some(f=>!existsSync(resolve(root,'media/gallery/'+p.id+'-'+f+'.webp'))));
if(bare.length)console.log('No easel pictures yet for '+bare.map(p=>p.id).join(', ')+'. Run: node scripts/bake-gallery.mjs '+bare.map(p=>p.id).join(' '));
const reel=SN.project('motion-engine').media;
const pages=['index.html','resume.html'],code=['app.js','fold.js','benches.js','benches-media.js','resume.js','covers.js','data/profile.js','data/samples.js','data/survey.js','data/slots.js','shader-window/easel.js','shader-window/engine.js','shader-window/glsl.js','shader-window/scene.js'],styles=['style.css','bench.css','resume.css'],site=[...pages,...code,...styles];
for(const f of [...site,'_headers','gallery.html','arsenal/sfx/detent-click.mp3','arsenal/sfx/focus-lock.mp3','arsenal/sfx/paper-settle.mp3','arsenal/sfx/switch-tap.mp3',reel.video,reel.poster,reel.strip,reel.scrub.src,'media/gallery/thumbs.webp','media/social-preview.png'])local(f);

/* one cache key everywhere, and nothing from another host */
const text0=Object.fromEntries(site.map(f=>[f,read(f)])),keys=new Map();
for(const f of site)for(const m of text0[f].matchAll(/\?v=([\w.-]+)/g))keys.set(m[1],[...(keys.get(m[1])||[]),f]);
assert.equal(keys.size,1,'Local files carry different cache keys: '+[...keys].map(([k,f])=>k+' in '+[...new Set(f)].join(', ')).join('; '));
for(const f of pages)for(const m of text0[f].matchAll(/<(script|link|img|video|source)\b[^>]*?\b(?:src|href)="([^"]+)"/g)){
  const [tag,el,to]=m;if(/rel="(canonical|alternate|me|author)"/.test(tag)||to.startsWith('data:')||to.startsWith('#'))continue;
  assert(!/^(https?:)?\/\//.test(to),f+' loads '+to+' from another host');
  const [path,query='']=to.split('?');local(path);if(/\.(js|css)$/.test(path)&&el!=='img')assert(query.startsWith('v='),f+' loads '+path+' without a cache key');
}
for(const f of styles)for(const m of text0[f].matchAll(/url\(["']?([^"')]+)/g))if(!/^(data:|#)/.test(m[1])){assert(!/^(https?:)?\/\//.test(m[1]),f+' loads '+m[1]+' from another host');local(m[1].split(/[?#]/)[0]);}
for(const f of code)for(const m of text0[f].matchAll(/(?:fetch|import|importScripts|new Worker)\(\s*["'](https?:)?\/\//g))assert.fail(f+' reaches another host: '+m[0]);

/* privacy: no filing numbers, no prices, no phone numbers, no server addresses */
for(const f of [...site,'llms.txt'])for(const [re,what] of [[/ICP\s*备\s*\d|备\s*\d{6,}\s*号|公网安备/,'a filing number'],[/[¥￥]\s*\d|\d\s*(元|RMB|CNY)(?![a-z])/,'a price'],[/(?<![\d.])1[3-9]\d{9}(?!\d)/,'a phone number'],[/(?<![\d.])(?:\d{1,3}\.){3}\d{1,3}(?![\d.])/,'a server address']]){
  const m=re.exec(read(f));assert(!m,f+' contains '+what+': '+(m&&m[0]));
}
/* what has to stay said: two works are excerpts, and the grading bench is labelled as simulated next to what is live */
for(const [id,word] of [['naiguang',/excerpt/i],['yifang',/excerpt/i]])assert(word.test(SN.project(id).title.en)&&/节选/.test(SN.project(id).title.zh+SN.project(id).summary.zh),id+' has to be called an excerpt');
{const v=SN.project('voice-edu-platform').provenance;for(const k of ['live','demo'])both(v[k],'provenance.'+k);assert(/production/.test(v.live.en)&&/simulated/.test(v.demo.en)&&/模拟/.test(v.demo.zh),'The notice on the grading bench is incomplete');}

/* the Chinese font holds only the characters in use. subset-cjk.py writes down which */
const held=new Set(read('assets/fonts/noto-sans-sc/characters.txt')),wanted=new Set(site.flatMap(f=>[...text0[f]].filter(c=>/[\u2e80-\u9fff\uff00-\uffef]/.test(c)))),lost=[...wanted].filter(c=>!held.has(c));
assert(!lost.length,'The Chinese font lacks '+lost.join('')+'. Run scripts/subset-cjk.py');
for(const f of pages)for(const match of text0[f].matchAll(/#work\/([a-z0-9-]+)/g))assert(ids.has(match[1]),'Broken résumé link '+match[1]);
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
  '',
  ...list.flatMap((p,i)=>[...(p.wing!==list[i-1]?.wing?wings.filter(w=>w.id===p.wing).map(w=>'## '+w.name.en+' / '+w.name.zh+'\n'):[]),'### ['+p.title.en+' / '+p.title.zh+']('+target(p.id)+')','',p.summary.en+(p.facts?' ('+facts(p,'en')+'.)':''),'',p.summary.zh+(p.facts?'（'+facts(p,'zh')+'）':''),''])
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
publish('index.html',home);publish('llms.txt',text);publish('data/slots.js','/* Written by scripts/portfolio.mjs: optional films that are in media/ now. */\n(window.SN = window.SN || {}).slots = '+JSON.stringify(ready)+';\n');
console.log('Verified '+list.length+' projects: bilingual text, folds and plates, benches, media, links, cache key '+[...keys.keys()][0]+', local fonts, privacy rules and static exports.');
