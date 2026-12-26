// node scripts/portfolio.mjs [--check]
// Checks the data files, then writes everything that is derived from them: the static fallback and
// JSON-LD in index.html, the static English copy in resume.html, and llms.txt.
// No API keys, network, package installs or running server.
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
for(const file of ['data/profile.js','data/portfolio.js','data/proofs.js','js/resume.js'])runInNewContext(read(file),env,{filename:file});
const {SN,PORTFOLIO,SN_PROOFS}=win;
// Case copy follows the order of SN.projects, so the ring, the reader and llms.txt always agree.
const order=SN.projects.map(p=>p.id),ids=new Set();
const list=PORTFOLIO.filter(p=>!p.draft).sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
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
}
assert(list.length>0);
const pair=(v,what)=>assert(typeof v==='string'||(v&&v.en?.trim()&&v.zh?.trim()),what+' needs { en, zh }');
const widgets=read('js/proofs.js');
for(const p of SN.projects){
  assert(ids.has(p.id),'data/portfolio.js has no case copy for '+p.id);
  pair(p.title,p.id+' title');pair(p.summary,p.id+' summary');(p.stack||[]).forEach(s=>pair(s,p.id+' stack'));
  (p.facts||[]).forEach(f=>pair(f.label,p.id+' fact '+f.value));
  if(p.proof)assert(widgets.includes('PROOFS.'+p.proof+' = '),'No widget named '+p.proof+' in js/proofs.js');
  for(const l of p.links||[])assert.equal(new URL(l.href).protocol,'https:');
}
// The guardrail drill claims its sample cases match: hold it to that.
{
  const g=SN_PROOFS.policy,judge=c=>(g.rules.find(r=>r.re.test(c))||{verdict:'allow'}).verdict;
  assert.equal(g.cases.length,34,'The guardrail suite should hold 34 cases');
  for(const [cmd,want] of g.cases)assert.equal(judge(cmd),want,'Policy verdict changed for: '+cmd);
}
const reel=SN.project('motion-engine').media;
for(const f of [reel.video,reel.poster,reel.scrub,'gallery.html','media/social-preview.png',
  'arsenal/plates/cycles-85mm-color.jpg','arsenal/plates/cycles-85mm-depth.jpg','arsenal/vendor/three/build/three.module.js',
  ...['detent-click','focus-lock','paper-settle','switch-tap'].map(n=>'arsenal/sfx/'+n+'.mp3')])local(f);
// Everything the two pages load must be a local file.
for(const page of ['index.html','resume.html','style.css']){
  const src=read(page);
  for(const m of src.matchAll(/(?:<(?:script|img)[^>]*\ssrc=|<link[^>]*rel="(?:icon|preload|stylesheet)"[^>]*href=|<link[^>]*href=(?="[^"]*"[^>]*rel="(?:icon|preload|stylesheet)"))"([^"]+)"|url\(([^)]+)\)/g)){
    const f=(m[1]||m[2]).replace(/^"|"$/g,'');
    assert(!/^(https?:)?\/\//.test(f),page+' loads something from the network: '+f);
    if(!f.startsWith('data:'))local(f);
  }
}
const person={'@type':'Person','@id':base+'#author',name:'Sun Ning',alternateName:'孙柠',url:base,sameAs:SN.links.map(l=>l.href)};
const schema={'@context':'https://schema.org','@type':'ProfilePage',url:base,mainEntity:person,
  hasPart:list.map(p=>({'@type':'CreativeWork',name:p.title[0],alternateName:p.title[1],url:target(p.id),creator:{'@id':person['@id']},description:p.built[0],inLanguage:['en','zh-Hans']}))};
const text=[
  '# Sun Ning (孙柠): '+SN.person.role.en,'',
  '> '+SN.person.hook.en,'','> '+SN.person.hook.zh,'',
  '- [Résumé]('+base+'resume.html?lang=en)',
  '- [中文履历]('+base+'resume.html?lang=zh)',
  '- [18-second motion reel]('+base+reel.video+')',
  ...SN.links.map(l=>'- ['+l.label+']('+l.href+')'),
  '','## Selected projects','',
  ...list.map(p=>'- ['+p.title.join(' / ')+']('+target(p.id)+') — '+p.built[0]+' '+p.evidence[0]+' '+p.built[1]+' '+p.evidence[1]),''
].join('\n');
const rows=list.map(p=>'    <article><h3>'+p.title.map(html).join(' · ')+'</h3><p>'+html(p.built[0])+'</p><p lang="zh-Hans">'+html(p.built[1])+'</p><p>'+html(p.evidence[0])+'</p></article>');
function replaceSection(doc,id,body){
  const start='<!-- '+id+':start -->',end='<!-- '+id+':end -->';
  const i=doc.indexOf(start),j=doc.indexOf(end);
  assert(i>=0&&j>i,'Missing markers for '+id);
  return doc.slice(0,i)+start+'\n'+body+'\n'+end+doc.slice(j+end.length);
}
let home=replaceSection(read('index.html'),'static',rows.join('\n'));
home=replaceSection(home,'profile','<script type="application/ld+json">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script>');
publish('index.html',home);publish('llms.txt',text);
publish('resume.html',replaceSection(read('resume.html'),'resume',SN.resumeHTML('en')));
console.log('Verified '+list.length+' projects: bilingual copy, widgets, links, local assets and static exports.');
