// node scripts/bake-gallery.mjs [id ...]
// Paints the pictures that hang on the corridor walls, with the same engine and the same drawings the atelier runs live
// (shader-window/). For each project it writes two plates into media/gallery/, one in chalk and one in oil, and then a
// strip of thumbnails. Run it after changing a project's `window`, title or facts, or after adding a project.
// Needs Playwright: npm i --no-save playwright && npx playwright install chromium. A machine without a GPU is fine.
import {createServer} from 'node:http';
import {readFileSync, writeFileSync, mkdirSync, statSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname, extname, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),need=createRequire(import.meta.url);let chromium;
for(const name of ['playwright','@playwright/test','playwright-core'])try{({chromium}=need(name));break;}catch{/* try the next name */}
if(!chromium){console.error('Playwright is not installed. Run: npm i --no-save playwright && npx playwright install chromium');process.exit(2);}
const W=800,H=600,TW=288,TH=216,TYPES={'.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const page0=`<!DOCTYPE html><meta charset="utf-8"><style>
@font-face{font-family:"Instrument Sans";font-weight:400 700;src:url(/assets/fonts/instrument-sans/instrument-sans-latin-wght-normal.woff2)}
@font-face{font-family:"IBM Plex Mono";font-weight:500 600;src:url(/assets/fonts/ibm-plex-mono/ibm-plex-mono-latin-500-normal.woff2)}
#h{position:fixed;left:0;top:0;width:${W}px;height:${H}px}canvas{width:100%;height:100%}</style><div id="h"></div><script src="/data/profile.js"></script>`;
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);if(path==='/')return r.writeHead(200,{'content-type':'text/html; charset=utf-8'}).end(page0);
  const f=resolve(root,'.'+path);if(!f.startsWith(root+sep))return r.writeHead(403).end();try{const buf=readFileSync(f);r.writeHead(200,{'content-type':TYPES[extname(f)]||'application/octet-stream'}).end(buf);}catch{r.writeHead(404).end();}});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const browser=await chromium.launch({channel:process.env.PW_CHANNEL||undefined,args:['--ignore-gpu-blocklist']}),out=resolve(root,'media/gallery');mkdirSync(out,{recursive:true});
async function studio(){
  const page=await browser.newPage({viewport:{width:W,height:H},deviceScaleFactor:2});page.on('pageerror',e=>console.error(e.message));await page.goto('http://127.0.0.1:'+server.address().port+'/');
  await page.evaluate(async()=>{
    await Promise.all([document.fonts.load('700 40px "Instrument Sans"'),document.fonts.load('500 40px "IBM Plex Mono"')]);
    const {Engine}=await import('/shader-window/engine.js'),c=document.createElement('canvas');document.getElementById('h').append(c);
    window.E=new Engine({canvas:c,reduced:true,quality:0,busy:()=>false,mark(){},onState(){},onLost(){}});await E.init();E.running=true;
    // half size, in linear steps of two, so the bristles stay crisp
    window.shoot=(w,h)=>{const o=document.createElement('canvas');o.width=w;o.height=h;const x=o.getContext('2d');x.imageSmoothingQuality='high';E.compose(0);x.drawImage(E.canvas,0,0,w,h);return o;};
    window.pack=(o,q)=>o.toDataURL('image/webp',q).split(',')[1];
  });
  return page;
}
const probe=await studio(),ids=await probe.evaluate(()=>SN.projects.map(p=>p.id)),asked=process.argv.slice(2),jobs=ids.filter(i=>!asked.length||asked.includes(i));
if(jobs.length<(asked.length||1)){console.error('Unknown project. Known: '+ids.join(', '));process.exit(2);}
const save=(name,b64)=>{const f=resolve(out,name);writeFileSync(f,Buffer.from(b64,'base64'));console.log('media/gallery/'+name+'  '+Math.round(statSync(f).size/1024)+' KB');};
await Promise.all([probe,await studio(),await studio()].map(async page=>{for(let id;(id=jobs.shift());){
  const [line,paint]=await page.evaluate(async([id,W,H])=>{
    const p=SN.project(id);await E.load(id,p.window||{kind:'specimen'},{projects:SN.projects,project:p,lang:'en',T:v=>v&&(v.en||v),fmt:n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,','),load:path=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=SN.resolve(path);})});
    E.on=[1,0,0];E.wipe();const a=pack(shoot(W,H),.84);E.chan={line:1,depth:0,paint:1};E.still();return [a,pack(shoot(W,H),.84)];
  },[id,W,H]);save(id+'-line.webp',line);save(id+'-paint.webp',paint);}}));
const strip=await probe.evaluate(async([ids,TW,TH])=>{const o=document.createElement('canvas');o.width=TW*ids.length;o.height=TH;const x=o.getContext('2d');x.imageSmoothingQuality='high';
  for(const [i,id] of ids.entries()){const im=new Image();im.src='/media/gallery/'+id+'-paint.webp?'+Date.now();await im.decode();x.drawImage(im,i*TW,0,TW,TH);}return pack(o,.82);},[ids,TW,TH]);
save('thumbs.webp',strip);await browser.close();server.close();
