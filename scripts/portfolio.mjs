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
for(const file of ['data/profile.js','data/portfolio.js','data/site.js','site/resume.js'])runInNewContext(read(file),env,{filename:file});
const {SN,PORTFOLIO,RESUME}=win;
const list=PORTFOLIO.filter(p=>!p.draft),ids=new Set();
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
    assert(p[f]?.length===2&&p[f].every(s=>typeof s==='string'&&s.trim()),p.id+' needs EN + ZH for '+f);
  }
  if(p.cover)local(p.cover);
  if(p.url)assert.equal(new URL(p.url).protocol,'https:');
  if(p.demo)assert(['retrieval','practice','reel','beats','app'].includes(p.demo),'Unknown demo for '+p.id);
}
assert(list.length>0);
for(const p of SN.projects)assert(ids.has(p.id),'Write the case copy for '+p.id+' in data/portfolio.js');
// The hero animates the headline phrase by phrase, so its beats have to spell the headline.
for(const lang of ['en','zh']){
  const beats=SN.person.headlineBeats[lang].map(b=>b.w).join('').replace(/\s/g,'');
  assert.equal(beats,SN.person.headline[lang].replace(/\s/g,''),'headlineBeats.'+lang+' must spell the headline');
}
// Both languages, everywhere: any object with one language has to have the other.
(function walk(v,path){
  if(!v||typeof v!=='object')return;
  if('en' in v||'zh' in v)assert('en' in v&&'zh' in v&&(typeof v.en!=='string'||v.en.trim()&&v.zh.trim()),'Needs EN + ZH: '+path);
  for(const k of Object.keys(v))walk(v[k],path+'.'+k);
})({SN:{person:SN.person,projects:SN.projects,offers:SN.offers,principles:SN.principles},SITE:win.SITE},'data');
const reel=SN.project('motion-engine').media;
for(const f of ['app.js','style.css','gallery.html','resume.html','assets/playhead.svg','media/og-card.jpg','arsenal/video/motion-reel-scrub.mp4','arsenal/plates/cycles-85mm-color.jpg',reel.video,reel.poster])local(f);
// Every script, style and image the two pages load has to be a file in this repo.
for(const page of ['index.html','resume.html']){
  for(const m of read(page).matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+)"/g)){
    if(m[1].startsWith(base)&&m[0].includes('canonical'))continue;
    assert(!/^(https?:)?\/\//.test(m[1]),page+' loads a remote file '+m[1]);
    local(m[1]);
  }
}
const person={'@type':'Person','@id':base+'#author',name:'Sun Ning',alternateName:'孙柠',url:base,sameAs:SN.links.map(l=>l.href)};
const schema={'@context':'https://schema.org','@type':'ProfilePage',url:base,mainEntity:person,
  hasPart:list.map(p=>({'@type':'CreativeWork',name:p.title[0],alternateName:p.title[1],url:target(p.id),creator:{'@id':person['@id']},description:p.built[0],inLanguage:['en','zh-Hans']}))};
const text=[
  '# Sun Ning (孙柠) — AI Builder','',
  '> A personal collection of AI tools, client work and experiments. Project descriptions and evidence are provided by Sun Ning.','',
  '- [Résumé]('+base+'resume.html?lang=en)',
  '- [中文履历]('+base+'resume.html?lang=zh)',
  '- [18-second motion reel]('+base+reel.video+')',
  ...SN.links.map(l=>'- ['+l.label+']('+l.href+')'),
  '','## Selected projects','',
  ...list.map(p=>'- ['+p.title.join(' / ')+']('+target(p.id)+') — '+p.built[0]+' '+p.evidence[0]+' '+p.built[1]+' '+p.evidence[1]),''
].join('\n');
const rows=list.map(p=>'    <article><h3>'+p.title.map(html).join(' · ')+'</h3><p>'+html(p.built[0])+'</p><p lang="zh-Hans">'+html(p.built[1])+'</p><p>'+html(p.evidence[0])+'</p></article>');
function fill(doc,id,body){
  const start='<!-- '+id+':start -->',end='<!-- '+id+':end -->';
  const i=doc.indexOf(start),j=doc.indexOf(end);
  assert(i>=0&&j>i,'Missing markers for '+id);
  return doc.slice(0,i)+start+'\n'+body+'\n'+end+doc.slice(j+end.length);
}
const home=fill(fill(read('index.html'),'static',rows.join('\n')),'profile','<script type="application/ld+json">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script>');
// The no-script résumé is the English sheet, without the email address.
const cv=fill(read('resume.html'),'static',RESUME(SN,PORTFOLIO,'en'));
publish('index.html',home);publish('resume.html',cv);publish('llms.txt',text);
console.log('Verified '+list.length+' case studies, bilingual data, headline beats, local files and static exports.');
