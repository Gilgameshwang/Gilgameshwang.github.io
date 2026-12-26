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
for(const file of ['data/profile.js','data/portfolio.js'])runInNewContext(read(file),env,{filename:file});
const {SN,PORTFOLIO}=win;
const pair=v=>v?[v.en,v.zh]:undefined,written=PORTFOLIO.filter(p=>!p.draft),ids=new Set();
// A project that exists only in data/profile.js is published from its own title, summary and evidence.
const list=[...written,...SN.projects.filter(p=>!PORTFOLIO.some(c=>c.id===p.id)).map(p=>({id:p.id,group:'lab',title:pair(p.title),role:pair(p.short),category:pair(p.short),pitch:pair(p.short),built:pair(p.summary),
  evidence:pair(p.evidence?.how)||[0,1].map(i=>p.facts?.length?p.facts.map(f=>f.value+' '+pair(f.label)[i]).join(i?'；':'; ')+(i?'。':'.'):'')}))];
const target=id=>base+'#work/'+id;
const html=v=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function local(file){
  const path=resolve(root,file);
  assert(path.startsWith(root+sep)&&existsSync(path),'Missing local asset '+file);
}
for(const p of list){
  assert(/^[a-z0-9-]+$/.test(p.id)&&!ids.has(p.id),'Invalid or duplicate project id '+p.id);ids.add(p.id);
  assert(['ai','product','lab'].includes(p.group),'Choose ai, product or lab for '+p.id);
  for(const f of ['title','role','category','pitch','built','evidence']){
    assert(p[f]?.length===2&&p[f].every(s=>typeof s==='string'&&(s.trim()||f==='evidence'&&!written.includes(p))),p.id+' needs EN + ZH for '+f);
  }
  if(p.cover)local(p.cover);
  if(p.url)assert.equal(new URL(p.url).protocol,'https:');
  if(p.demo)assert(['retrieval','practice','reel','beats','app'].includes(p.demo),'Unknown demo for '+p.id);
}
assert(list.length>0);
for(const p of SN.projects)assert(ids.has(p.id),'Keep legacy project link working for '+p.id);
const reel=SN.project('motion-engine').media;
for(const f of ['app.js','style.css','gallery.html','resume.html','practice-demo.html','assets/mark.svg',reel.video,reel.poster,'media/atelier-card.jpg','media/atelier-still.jpg',
  'atelier/main.js','atelier/stage.js','atelier/shaders.js','atelier/util.js','atelier/wheel.js','atelier/atelier.css','atelier/widgets/specimen.js',reel.scrub,reel.strip,...['paper','daub-1','daub-2','daub-3'].map(f=>'assets/paint/'+f+'.webp'),'arsenal/plates/cycles-85mm-color.jpg','arsenal/plates/cycles-85mm-depth.jpg'])local(f);
for(const p of SN.projects){
  if(p.stage?.widget)local('atelier/widgets/'+p.stage.widget+'.js');
  for(const f of ['image','video','poster','scrub','strip'])if(p.media?.[f])local(p.media[f]);
}
for(const match of read('resume.html').matchAll(/data-project="([^"]+)"/g))assert(ids.has(match[1]),'Broken résumé link '+match[1]);
const person={'@type':'Person','@id':base+'#author',name:'Sun Ning',alternateName:'孙柠',url:base,sameAs:SN.links.map(l=>l.href)};
const schema={'@context':'https://schema.org','@type':'ProfilePage',url:base,mainEntity:person,
  hasPart:list.map(p=>({'@type':'CreativeWork',name:p.title[0],alternateName:p.title[1],url:target(p.id),creator:{'@id':person['@id']},description:p.built[0],inLanguage:['en','zh-Hans']}))};
const text=[
  '# Sun Ning (孙柠): AI-native full-stack and real-time visuals','',
  '> A personal collection of AI tools, client work and experiments. Project descriptions and evidence are provided by Sun Ning.','',
  '- [Résumé]('+base+'resume.html?lang=en)',
  '- [中文履历]('+base+'resume.html?lang=zh)',
  '- [18-second motion reel]('+base+reel.video+')',
  ...SN.links.map(l=>'- ['+l.label+']('+l.href+')'),
  '','## Selected projects','',
  ...list.map(p=>'- ['+p.title.join(' / ')+']('+target(p.id)+') — '+[p.built[0],p.evidence[0],p.built[1],p.evidence[1]].filter(Boolean).join(' ')),''
].join('\n');
const rows=list.map(p=>'    <article><h3>'+p.title.map(html).join(' · ')+'</h3><p>'+html(p.built[0])+'</p><p lang="zh-Hans">'+html(p.built[1])+'</p>'+(p.evidence[0]?'<p>'+html(p.evidence[0])+'</p>':'')+'</article>');
let home=read('index.html');
function replaceSection(id,body){
  const start='<!-- '+id+':start -->',end='<!-- '+id+':end -->';
  const i=home.indexOf(start),j=home.indexOf(end);
  assert(i>=0&&j>i,'Missing markers for '+id);
  home=home.slice(0,i)+start+'\n'+body+'\n'+end+home.slice(j+end.length);
}
replaceSection('static',rows.join('\n'));
replaceSection('profile','<script type="application/ld+json">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script>');
publish('index.html',home);publish('llms.txt',text);
console.log('Verified '+list.length+' case studies, bilingual data, résumé links, media and static exports.');
