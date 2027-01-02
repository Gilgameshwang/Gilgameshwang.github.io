// node scripts/portfolio.mjs [--check]
// Generate the public HTML fallback, JSON-LD and a plain text portfolio from the
// local catalog. No API keys, network, package installs or running server.
// It also writes data/slots.js, the list of optional films that are already in media/. A project that names one in
// media.screen.slot shows its stills until then. Drop the file in, run this, and the room plays the film.
// It reads the pages the way a browser would and stops when one of these no longer holds:
//   every work is a leaf of the folded screen, has its painted pictures there, and has a cover that moves on the résumé
//   every script and stylesheet a page asks for exists, is part of this site, and carries the same ?v= as the rest
//   nothing published contains a price, a filing number, a phone number or a server address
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
  for(const f of ['title','short','summary'])both(p[f],p.id+'.'+f);
  if(p.bench)assert(benches.includes(p.bench),p.id+' asks for an unknown bench: '+p.bench);
  if(p.room?.tone)assert(['mist','paper','ink'].includes(p.room.tone),p.id+' room tone must be mist, paper or ink');
  for(const f of p.facts||[]){both(f.label,p.id+'.facts');if(f.fig){assert(!figs.has(f.fig),'Two facts use fig '+f.fig);figs.add(f.fig);both(f.means,p.id+'.facts.means');}}
  for(const l of p.links||[])assert.equal(new URL(l.href).protocol,'https:');
  for(const f of new Set(paths(p)))local(f);
}
// each project hangs in the corridor twice, once drawn and once painted. A new one has an empty, lit frame until it is baked
const bare=list.filter(p=>['line','paint'].some(f=>!existsSync(resolve(root,'media/gallery/'+p.id+'-'+f+'.webp'))));
if(bare.length)console.log('No wall pictures yet for '+bare.map(p=>p.id).join(', ')+'. Run: node scripts/bake-gallery.mjs '+bare.map(p=>p.id).join(' '));
const reel=SN.project('motion-engine').media;
for(const f of ['app.js','benches.js','benches-media.js','data/survey.js','covers.js','live.js','live.css','hall.js','fold.js','field.js','take.js','loupe.js','walls.js','folds.js','shader-window/card.js','shader-window/engine.js','shader-window/glsl.js','shader-window/scene.js','perf.js','style.css','gallery.html','resume.html','resume.js','resume.css','_headers','arsenal/sfx/detent-click.mp3','arsenal/sfx/focus-lock.mp3','arsenal/sfx/paper-settle.mp3','arsenal/sfx/switch-tap.mp3',reel.video,reel.poster,reel.strip,reel.scrub.src,'media/gallery/thumbs.webp','media/social-preview.png'])local(f);
for(const match of read('resume.html').matchAll(/#work\/([a-z0-9-]+)/g))assert(ids.has(match[1]),'Broken résumé link '+match[1]);

/* the folded screen and the covers, built from the same catalog by the page's own code */
const none=()=>({matches:false,addEventListener(){}}),stub={...env,document:{...env.document,addEventListener(){},createElement:()=>({getContext:()=>null,style:{}}),fonts:{ready:Promise.resolve()},querySelector:()=>null,querySelectorAll:()=>[]},navigator:{},IntersectionObserver:class{observe(){}unobserve(){}disconnect(){}},ResizeObserver:class{observe(){}},Path2D:class{},Image:class{},performance,setTimeout,clearTimeout,console};
Object.assign(win,{matchMedia:none,addEventListener(){},SNFold:null,IntersectionObserver:stub.IntersectionObserver});
for(const file of ['covers.js','live.js','hall.js'])runInNewContext(read(file),stub,{filename:file});
for(const lang of ['en','zh']){
  const say=v=>v==null?'':typeof v==='string'?v:v[lang];
  const hall=SN.hall.create({L:(en,zh)=>lang==='zh'?zh:en,T:say,esc:html,fig:html,clauses:html,lang:()=>lang,contact:()=>17,F:800,REDUCED:false,sfx(){},version:'',poster:'',held:()=>false,sway:()=>0,nod:()=>0,lit:()=>[0,0],ready:()=>true,running:()=>false,field:()=>null,kick(){},goRoom(){},cut(){},landed(){},reelOn:()=>false}).html('');
  for(const [i,p] of list.entries()){
    const leaf=hall.split('<li class="leaf').find(x=>x.includes(' data-leaf="'+(i+1)+'"'))||'',cover=SN.live.html(p,lang);
    assert(leaf.includes(html(say(p.room?.name||p.title))),p.id+' is missing from the folded screen ('+lang+')');
    assert(SN.live.kind(p)!=='pic',p.id+' has a cover that does not move');
    assert(cover.includes('href="#work/'+p.id+'"'),p.id+' has a cover that does not link to #work/'+p.id);
    for(const m of cover.matchAll(/src="([^"?]+)/g)){const f=decodeURIComponent(m[1].replace(base,''));assert(!/^https?:/.test(f),p.id+' loads '+f+' from another site');local(f);}
    if(['naiguang','yifang'].includes(p.id))assert(/excerpt|节选/.test(cover),p.id+' has to be labelled as an excerpt');
  }
}
for(const p of list)for(const f of ['paint','s'])local('media/fold/'+p.id+'-'+f+'.webp');
const site=SN.live.html(SN.project('voice-edu-platform'),'en');for(const f of ['media/platform-website-tall.webp','media/platform-miniprogram.mp4','media/platform-console.webp'])assert(site.includes(f),'The client platform cover needs '+f);
const takes=SN.samples.ledger.takes.filter(t=>t.grade);assert(takes[0].grade==='S5'&&takes.at(-1).grade==='S3'&&takes.every(t=>t.radar.length===9)&&SN.samples.ledger.badge.zh==='模拟数据','The grading bench opens on simulated, graded takes from S5 to S3 with nine axes');

/* pages and the files they ask for */
const PAGES=['index.html','resume.html','gallery.html'],CODE=readdirSync(root).filter(f=>/\.(js|css|html)$/.test(f)).concat(readdirSync(resolve(root,'data')).map(f=>'data/'+f),readdirSync(resolve(root,'shader-window')).map(f=>'shader-window/'+f)).filter(f=>/\.(js|css|html)$/.test(f));
const versions=new Set(CODE.flatMap(f=>[...read(f).matchAll(/\?v=(\d{8}v\w+)/g)].map(m=>m[1])).concat([...read('app.js').matchAll(/version: "(\w+)"/g)].map(m=>m[1])));
assert.equal(versions.size,1,'More than one asset version is in use: '+[...versions].join(', '));
for(const page of PAGES)for(const m of read(page).matchAll(/<(?:script[^>]*\ssrc|link[^>]*rel="(?:stylesheet|preload|modulepreload)"[^>]*\shref)="([^"]+)"/g)){
  const [file,query]=m[1].split('?');assert(!/^(https?:)?\/\//.test(file),page+' loads '+file+' from another site');local(file);if(!file.endsWith('.woff2'))assert(query==='v='+[...versions][0],page+' asks for '+file+' without the current version');
}
for(const f of CODE){
  const text=read(f);if(/\.css$/.test(f)||/<style/.test(text))for(const m of text.matchAll(/(?:url\(|@import\s+)['"]?(https?:)?\/\//g))assert.fail(f+' loads a file from another site: '+m[0]);
  for(const m of text.matchAll(/(?:font(?:-family)?:|--[\w-]+:|SANS = |MONO = )[^;{}]*PingFang SC/g))assert(m[0].includes('Microsoft YaHei'),f+' has to name Microsoft YaHei before PingFang SC');
}
for(const ext of ['html','js','css'])assert(read('_headers').includes('/*.'+ext+'\n  Cache-Control: public, max-age=0, must-revalidate'),'_headers must revalidate .'+ext);

/* what must never be published */
const SECRET=[[/[¥￥]\s?\d|\d\s?元(?!素)|\bRMB\b|\bCNY\b/,'a price'],[/ICP备|ICP证|公网安备/,'a filing number'],[/(?<![\d.])1[3-9]\d{9}(?!\d)/,'a phone number'],[/(?<![\d.\w])(?!127\.0\.0\.1)(?:[1-9]\d?|1\d\d|2[0-4]\d|25[0-5])(?:\.(?:0|[1-9]\d{0,2})){3}(?![\d.\w])/,'a server address']];
for(const f of [...CODE,'llms.txt']){const text=read(f).replace(/\sd="[^"]*"/g,'');for(const [re,what] of SECRET){const m=re.exec(text);assert(!m,f+' contains '+what+': '+(m&&m[0]));}}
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
console.log('Verified '+list.length+' projects, bilingual text, benches, media, the folded screen, moving covers, asset version '+[...versions][0]+' and static exports.');
