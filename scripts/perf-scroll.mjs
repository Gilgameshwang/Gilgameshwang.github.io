// node scripts/perf-scroll.mjs [options]
// Scrolls the whole corridor there and back with real wheel input (120 px every 35 ms) while the pointer sweeps the
// window, and prints how evenly the page drew. Needs Playwright: npm i --no-save playwright && npx playwright install chromium
//
//   --channel=chrome    use the installed Chrome or Edge (msedge), which is the way to reach the real GPU
//   --headed            show the window. The default wherever there is a display; --headless forces it off
//   --size=1920x1080    window size in CSS pixels
//   --passes=10         how many times to cross the site, about two seconds each
//   --root=dir          serve another checkout, to compare two versions on one machine
//   --executable=path   use this browser binary
//   --url=address       measure a page that is already being served
//   --json=file         also write the result as JSON
//   --arg=--flag        pass a flag to the browser. May be repeated
//
// Frame times are the gaps between requestAnimationFrame timestamps. The first second of scrolling is left out.
// The gate is avgFps >= 57, p95 <= 18 ms and no frame above 50 ms, on a GTX 1050 Ti class GPU at 1920x1080. On a
// software renderer the numbers are printed but not judged.
import {createServer} from 'node:http';
import {createReadStream, statSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname, extname, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const opt={},extra=[],argv=process.argv.slice(2),FLAGS=['headed','headless'],VALUES=['channel','size','passes','root','url','json','arg','executable'];
while(argv.length){
  const a=argv.shift(),m=/^--([a-z]+)(?:=(.*))?$/.exec(a),flag=m&&FLAGS.includes(m[1]);
  if(!m||!(flag||VALUES.includes(m[1]))){console.error('Unknown option '+a);process.exit(2);}
  const v=flag?true:m[2]??argv.shift();if(!v){console.error('Missing value for '+a);process.exit(2);}      // --name=value or --name value
  if(m[1]==='arg')extra.push(v);else opt[m[1]]=v;
}
const [width,height]=(opt.size||'1920x1080').split('x').map(Number),passes=+(opt.passes||10),STEP=35,WHEEL=120;
const root=resolve(opt.root||resolve(dirname(fileURLToPath(import.meta.url)),'..'));
const need=createRequire(import.meta.url);let chromium;
for(const name of ['playwright','@playwright/test','playwright-core'])try{({chromium}=need(name));break;}catch{/* try the next name */}
if(!chromium){console.error('Playwright is not installed. Run: npm i --no-save playwright && npx playwright install chromium');process.exit(2);}

/* a small static server with byte ranges, so the video seeks as it does in production */
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.mp4':'video/mp4','.mp3':'audio/mpeg'};
const server=createServer((q,r)=>{
  let f=resolve(root,'.'+decodeURIComponent(new URL(q.url,'http://x').pathname));
  if(f!==root&&!f.startsWith(root+sep))return r.writeHead(403).end();
  try{
    if(statSync(f).isDirectory())f=resolve(f,'index.html');
    const n=statSync(f).size,head={'content-type':TYPES[extname(f)]||'application/octet-stream','accept-ranges':'bytes'},m=/bytes=(\d+)-(\d*)/.exec(q.headers.range||'');
    if(m){const a=+m[1],b=m[2]?Math.min(+m[2],n-1):n-1;r.writeHead(206,{...head,'content-range':`bytes ${a}-${b}/${n}`,'content-length':b-a+1});createReadStream(f,{start:a,end:b}).pipe(r);}
    else{r.writeHead(200,{...head,'content-length':n});createReadStream(f).pipe(r);}
  }catch{r.writeHead(404).end();}
});
let url=opt.url;if(!url){await new Promise(ok=>server.listen(0,'127.0.0.1',ok));url='http://127.0.0.1:'+server.address().port+'/?lang=en';}

const display=process.platform==='win32'||process.platform==='darwin'||!!(process.env.DISPLAY||process.env.WAYLAND_DISPLAY);
const headless=opt.headless?true:opt.headed?false:!display;
const browser=await chromium.launch({headless,channel:opt.channel||undefined,executablePath:opt.executable||undefined,args:['--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--autoplay-policy=no-user-gesture-required',...extra]});
const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
const outside=new Set(),errors=[],home=new URL(url).origin;
page.on('request',q=>{const u=new URL(q.url());if(/^https?:/.test(u.protocol)&&u.origin!==home)outside.add(u.origin);});
page.on('pageerror',e=>errors.push(e.message));

/* count contexts, shader work and draw calls without touching the page's own code */
await page.addInitScript(()=>{
  const P=window.__perf={contexts:0,compiles:0,links:0,draws:0,frames:[]},seen=new WeakSet(),get=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...rest){const c=get.call(this,type,...rest);if(c&&/webgl/.test(type)&&!seen.has(c)){seen.add(c);P.contexts++;}return c;};
  for(const C of [window.WebGL2RenderingContext,window.WebGLRenderingContext]){
    if(!C)continue;const p=C.prototype,wrap=(name,key)=>{const f=p[name];if(f)p[name]=function(...a){P[key]++;return f.apply(this,a);};};
    wrap('compileShader','compiles');wrap('linkProgram','links');for(const n of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'])wrap(n,'draws');
  }
});
await page.goto(url,{waitUntil:'load'});
await page.waitForFunction(()=>window.SN&&window.SN.stage&&window.SN.stage.field&&window.SN.stage.field.ready!==false,null,{timeout:60000}).catch(()=>{});
await page.evaluate(()=>document.fonts.ready);
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
await sleep(2500);
const before=await page.evaluate(()=>{
  const c=document.createElement('canvas').getContext('webgl2'),x=c&&c.getExtension('WEBGL_debug_renderer_info'),P=window.__perf,mine=P.contexts-(c?1:0);
  const renderer=c?c.getParameter(x?x.UNMASKED_RENDERER_WEBGL:c.RENDERER):'no WebGL2';if(c){const l=c.getExtension('WEBGL_lose_context');if(l)l.loseContext();}
  P.contexts=mine;(function tick(t){P.frames.push(t);P.raf=requestAnimationFrame(tick);})(performance.now());
  return {renderer,contexts:mine,compiles:P.compiles,links:P.links};
});
const software=/swiftshader|llvmpipe|basic render|softpipe/i.test(before.renderer);

/* input: a wheel notch every 35 ms on a fixed clock, and a pointer move in between */
await page.mouse.move(width*.5,height*.5);
const began=await page.evaluate(()=>performance.now()),t0=performance.now(),perPass=53;let sent=0,late=0,open=0;
for(let pass=0;pass<passes;pass++)for(let i=0;i<perPass;i++){
  const due=t0+sent*STEP,wait=due-performance.now();if(wait>0)await sleep(wait);else if(wait<-STEP)late++;
  while(open>12)await sleep(2);                                   // a slow machine is given its input late rather than all at once
  open++;page.mouse.wheel(0,pass%2?-WHEEL:WHEEL).catch(()=>{}).finally(()=>open--);
  if(sent%2){const a=sent*.11;open++;page.mouse.move(width*(.5+.42*Math.sin(a)),height*(.5+.36*Math.sin(a*1.7))).catch(()=>{}).finally(()=>open--);}
  sent++;
}
const run=await page.evaluate(()=>{const P=window.__perf;cancelAnimationFrame(P.raf);const s=window.SN&&window.SN.stage;return {frames:P.frames,contexts:P.contexts,compiles:P.compiles,links:P.links,room:s&&s.nav?s.nav.p:null,scale:s&&s.field?s.field.scale:null};});

/* at rest, away from the entry's playing reel, nothing should be drawn */
while(open)await sleep(20);                                        // let input that is still queued play out first
await page.waitForFunction(()=>{const n=window.SN&&window.SN.stage&&window.SN.stage.nav;return !n||(n.v===0&&n.p===n.t);},null,{timeout:30000,polling:300}).catch(()=>{});await sleep(600);
await page.evaluate(()=>{location.hash='#room-4';});await sleep(1500);
const drawn=async ms=>{const a=await page.evaluate(()=>window.__perf.draws);await sleep(ms);return await page.evaluate(()=>window.__perf.draws)-a;};
for(let i=0;i<14&&await drawn(500);i++);
const idle=await drawn(1500);
await browser.close();server.close();

const from=began+1000,f=run.frames.filter(t=>t>=from),gaps=f.slice(1).map((t,i)=>t-f[i]),sorted=[...gaps].sort((a,b)=>a-b),total=gaps.reduce((a,b)=>a+b,0);
const p=k=>sorted[Math.min(sorted.length-1,Math.floor(sorted.length*k))]??NaN,r=(v,n=1)=>+v.toFixed(n);
const out={url:opt.url||'local checkout',renderer:before.renderer,software,headless,size:`${width}x${height}`,frames:gaps.length,seconds:r(total/1000),wheelEvents:sent,lateEvents:late,
  avgFps:r(1000*gaps.length/total),p50:r(p(.5)),p90:r(p(.9)),p95:r(p(.95)),p99:r(p(.99)),maxMs:r(sorted.at(-1)??NaN),over50:gaps.filter(g=>g>50).length,
  sceneScaleAtEnd:run.scale,contexts:run.contexts,shadersCompiledWhileScrolling:run.compiles-before.compiles,programsLinkedWhileScrolling:run.links-before.links,drawCallsAtRest:idle,externalHosts:[...outside],errors};
const line=(k,v)=>console.log(k.padEnd(10)+v);
line('renderer',out.renderer);line('window',`${out.size}, ${headless?'headless':'headed'}`);line('sample',`${out.frames} frames over ${out.seconds} s, ${sent} wheel events${late?`, ${late} sent late`:''}`);
for(const k of ['avgFps','p50','p90','p95','p99','maxMs'])line(k,out[k]);
line('over 50',out.over50+' frames above 50 ms');line('contexts',out.contexts+' WebGL');line('shaders',`${out.shadersCompiledWhileScrolling} compiled and ${out.programsLinkedWhileScrolling} linked while scrolling`);line('at rest',out.drawCallsAtRest+' draw calls in 1.5 s, in room 04');
line('network',outside.size?'requests to '+[...outside].join(', '):'no other hosts');if(errors.length)line('errors',errors.join(' | '));
const gate=[['avgFps >= 57',out.avgFps>=57],['p95 <= 18 ms',out.p95<=18],['no frame above 50 ms',out.over50===0]];
if(software)line('gate','not judged: this browser draws on the CPU');else for(const [name,ok] of gate)line(ok?'pass':'FAIL',name);
if(opt.json)writeFileSync(opt.json,JSON.stringify(out,null,2)+'\n');
process.exit(!software&&gate.some(g=>!g[1])?1:0);
