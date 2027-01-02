// node scripts/perf-scroll.mjs [options]
// Measures everything that moves on the site, with real input, and prints how evenly the page drew:
//   sheet      the pointer goes back and forth over the thirteen folds, so they keep opening, closing and being painted
//   scroll     the home page from top to bottom and back on the wheel (120 px every 35 ms), the pointer still on the sheet
//   pages      into six works and back out again, each time through the transition
//   easel      a brush going over the easel on the InkBloom page without a pause
// Needs Playwright: npm i --no-save playwright && npx playwright install chromium
//
//   --channel=chrome    use the installed Chrome or Edge (msedge), which is the way to reach the real GPU
//   --headed            show the window. The default wherever there is a display; --headless forces it off
//   --size=1920x1080    window size in CSS pixels
//   --passes=10         how many times to cross the sheet, about two seconds each
//   --paint=10          seconds of painting on the easel. 0 leaves that part out
//   --root=dir          serve another checkout, to compare two versions on one machine
//   --executable=path   use this browser binary
//   --url=address       measure a page that is already being served
//   --json=file         also write the result as JSON
//   --arg=--flag        pass a flag to the browser. May be repeated
//
// Frame times are the gaps between requestAnimationFrame timestamps. The first second of the sheet and the easel is
// left out. The gate, for each part, is avgFps >= 58, p95 <= 18 ms and no frame above 50 ms on a GTX 1050 Ti class GPU
// at 1920x1080. On a software renderer those numbers are printed but not judged. These are judged everywhere:
//   no shader is compiled or linked after the page is lit      no two WebGL contexts draw in the same frame
//   nothing is drawn and no frame is requested at rest: on     the sheet draws nothing behind a work page, and the easel
//   the sheet, on a work page and at the easel                 nothing once it is out of sight
//   every fold opens, and every work page shows its work       no request leaves the site, and no script error
import {createServer} from 'node:http';
import {createReadStream, statSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname, extname, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const opt={},extra=[],argv=process.argv.slice(2),FLAGS=['headed','headless'],VALUES=['channel','size','passes','paint','root','url','json','arg','executable'];
while(argv.length){
  const a=argv.shift(),m=/^--([a-z]+)(?:=(.*))?$/.exec(a),flag=m&&FLAGS.includes(m[1]);
  if(!m||!(flag||VALUES.includes(m[1]))){console.error('Unknown option '+a);process.exit(2);}
  const v=flag?true:m[2]??argv.shift();if(!v){console.error('Missing value for '+a);process.exit(2);}      // --name=value or --name value
  if(m[1]==='arg')extra.push(v);else opt[m[1]]=v;
}
const [width,height]=(opt.size||'1920x1080').split('x').map(Number),passes=+(opt.passes||10),paintFor=+(opt.paint??10),STEP=35,WHEEL=120;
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
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});

/* Count contexts, shader work, draw calls and requested frames without touching the page's own code. Every draw is
   booked to its canvas and to the frame it happened in, so two canvases drawing in one frame can't go unnoticed. */
await page.addInitScript(()=>{
  const P=window.__perf={contexts:0,compiles:0,links:0,draws:0,asked:0,by:{},overlaps:0,frames:[]},seen=new WeakMap(),get=HTMLCanvasElement.prototype.getContext,raf=window.requestAnimationFrame;let at=-1,who=null;
  P.raf=raf.bind(window);window.requestAnimationFrame=f=>{P.asked++;return raf.call(window,f);};
  HTMLCanvasElement.prototype.getContext=function(type,...rest){const c=get.call(this,type,...rest);if(c&&/webgl/.test(type)&&!seen.has(c)){seen.set(c,this);P.contexts++;}return c;};
  const name=c=>{const e=seen.get(c);return e?e.id||e.className.split(' ')[0]||'canvas':'canvas';};
  for(const C of [window.WebGL2RenderingContext,window.WebGLRenderingContext]){
    if(!C)continue;const p=C.prototype,wrap=(fn,then)=>{const f=p[fn];if(f)p[fn]=function(...a){then(this);return f.apply(this,a);};};
    wrap('compileShader',()=>P.compiles++);wrap('linkProgram',()=>P.links++);
    const drew=c=>{const n=name(c),t=document.timeline.currentTime;P.draws++;P.by[n]=(P.by[n]||0)+1;if(t===at&&who!==n&&who!=='both'){P.overlaps++;who='both';}else if(t!==at){at=t;who=n;}};
    for(const n of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'])wrap(n,drew);
  }
});
await page.goto(url,{waitUntil:'load'});
await page.waitForFunction(()=>document.documentElement.classList.contains('is-lit'),null,{timeout:60000});
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
const lit=await page.evaluate(()=>({compiles:window.__perf.compiles,links:window.__perf.links}));
await page.waitForFunction(()=>document.documentElement.classList.contains('is-loaded')&&window.SN.app.sheet.settled,null,{timeout:60000,polling:200});await page.evaluate(()=>document.fonts.ready);await sleep(1200);
const before=await page.evaluate(()=>{
  const c=document.createElement('canvas').getContext('webgl2'),x=c&&c.getExtension('WEBGL_debug_renderer_info'),P=window.__perf,mine=P.contexts-(c?1:0);
  const renderer=c?c.getParameter(x?x.UNMASKED_RENDERER_WEBGL:c.RENDERER):'no WebGL2';if(c){const l=c.getExtension('WEBGL_lose_context');if(l)l.loseContext();}
  P.contexts=mine;P.watch=true;(function tick(t){P.frames.push(t);if(P.watch)P.raf(tick);})(performance.now());
  return {renderer,contexts:mine,compiles:P.compiles,links:P.links,overlaps:P.overlaps};
});
const software=/swiftshader|llvmpipe|basic render|softpipe/i.test(before.renderer);
const count=()=>page.evaluate(()=>{const P=window.__perf;return {t:performance.now(),compiles:P.compiles,links:P.links,draws:P.draws,asked:P.asked,overlaps:P.overlaps,by:{...P.by},n:P.frames.length};});
const watch=on=>page.evaluate(on=>{const P=window.__perf;if(P.watch===on)return;P.watch=on;if(on)(function tick(t){P.frames.push(t);if(P.watch)P.raf(tick);})(performance.now());},on);
let open=0;const send=q=>{open++;q.catch(()=>{}).finally(()=>open--);};
const still=async()=>{while(open)await sleep(20);await page.waitForFunction(()=>!window.SN.app.sheet.moving,null,{timeout:30000,polling:200});};
const drawn=async ms=>{const a=await count();await sleep(ms);const b=await count();return {draws:b.draws-a.draws,asked:b.asked-a.asked};};
// wait until it goes quiet, then watch it for a second and a half
const quiet=async()=>{await watch(false);for(let i=0;i<20&&(await drawn(400)).draws;i++);return drawn(1500);};

const fold=()=>page.evaluate(()=>{const b=document.querySelector('#fold').getBoundingClientRect();return {x:b.left,y:b.top,w:b.width,h:Math.min(b.bottom,innerHeight)-b.top};});
const spot=i=>page.evaluate(i=>{const r=window.SN.app.sheet.rect(i),b=document.querySelector('#fold').getBoundingClientRect();return [b.left+r.x+r.w/2,b.top+r.y+r.h/2];},i);
const go=async hash=>{await page.evaluate(h=>{location.hash=h;},hash);await page.waitForFunction(id=>{const w=document.querySelector('#work');return id?!w.hidden&&!!w.querySelector('.stage')&&window.SN.projects[window.SN.app.at]?.id===id:w.hidden;},hash.replace('#work/',''),{timeout:15000,polling:50});};

/* the sheet: the pointer crosses it in about two seconds, on a fixed clock */
const box=await fold(),opened=new Set();await page.mouse.move(box.x+box.w*.5,box.y+box.h*.5);
const a0=await count(),t0=performance.now(),perPass=Math.round(2000/STEP);let sent=0,late=0;
const pace=async()=>{const due=t0+sent*STEP,wait=due-performance.now();if(wait>0)await sleep(wait);else if(wait<-STEP)late++;while(open>12)await sleep(2);sent++;};   // a slow machine is given its input late rather than all at once
for(let pass=0;pass<passes;pass++)for(let i=0;i<perPass;i++){await pace();const k=(i+.5)/perPass,x=pass%2?1-k:k;send(page.mouse.move(box.x+box.w*(.01+.98*x),box.y+box.h*(.5+.3*Math.sin(sent*.09))));}
const a1=await count();await still();
// every fold answers the pointer
const ids=await page.evaluate(()=>window.SN.projects.map(p=>p.id));
for(let i=0;i<ids.length;i++){await page.mouse.move(...await spot(i),{steps:2});await page.waitForFunction(i=>window.SN.app.sheet.cur===i,i,{timeout:4000,polling:50}).then(()=>opened.add(i),()=>{});}
await still();await sleep(900);const rest=await quiet();

/* the page on the wheel, down and up */
await watch(true);const s0=await count(),w0=performance.now();let wheels=0;
for(let pass=0;pass<4;pass++)for(let i=0;i<24;i++){const wait=w0+wheels*STEP-performance.now();if(wait>0)await sleep(wait);while(open>12)await sleep(2);send(page.mouse.wheel(0,pass%2?-WHEEL:WHEEL));wheels++;}
const s1=await count();await still();await page.evaluate(()=>scrollTo(0,0));await sleep(300);

/* in and out of six works */
const v0=await count(),shown=new Set(),loops=[],noButton=[];let behind=0;
for(const id of ids.filter((_,i)=>i%2===0).slice(0,6)){
  await go('#work/'+id);await sleep(700);const q0=await count();await sleep(300);const q1=await count();behind+=(q1.by.sheet||0)-(q0.by.sheet||0);await go('');await sleep(700);
}
const v1=await count();
for(const id of ids){await go('#work/'+id);if(await page.evaluate(()=>{const s=document.querySelector('#work .stage'),h=document.querySelector('#work h1');return !!s&&s.getBoundingClientRect().height>200&&!!h&&!!h.textContent.trim();}))shown.add(id);
  // a film with sound opens as a silent loop, which must offer its play button
  const loop=await page.evaluate(()=>{const p=document.querySelector('#work .sc.is-preview'),b=p&&p.querySelector('.sc__big');return !p?'':b.getBoundingClientRect().width>40?'ok':'hidden';});if(loop)loops.push(id);if(loop==='hidden')noButton.push(id);}
await go('#work/dual-rag');await sleep(900);const calm=await quiet();

/* the easel: open its page, let the drawing bake, then brush over it */
let paint=null;
if(paintFor>0&&await page.evaluate(()=>!!window.SN.easel.engine)){
  await go('#work/inkbloom');await page.evaluate(()=>document.querySelector('.easel__v').scrollIntoView({block:'center'}));
  await page.waitForFunction(()=>window.SN.easel.on&&window.SN.easel.engine.shown,null,{timeout:60000,polling:200});await sleep(800);await watch(true);
  const b=await page.locator('.easel__v').boundingBox(),at=t=>page.mouse.move(b.x+b.width*(.5+.44*Math.sin(t*2.3)),b.y+b.height*(.5+.42*Math.sin(t*3.7+.6)));
  await at(0);const p0=await count(),c0=performance.now();
  for(let t=0;t<paintFor+1;t=(performance.now()-c0)/1000){while(open>6)await sleep(2);send(at(t));await sleep(8);}
  const p1=await count();
  // leave in the middle of a stroke: the easel has to stop at once and stay stopped while the sheet draws
  send(at(paintFor+.05));await go('');await sleep(200);const p2=await count();
  for(const i of [1,8,4]){await page.mouse.move(...await spot(i),{steps:3});await sleep(350);}const p3=await count();await still();
  // come back: the picture is still in memory. Leave the pointer elsewhere and it has to fall silent
  await go('#work/inkbloom');await page.evaluate(()=>document.querySelector('.easel__v').scrollIntoView({block:'center'}));await page.mouse.move(width*.5,20);await sleep(900);
  const bakes=await page.evaluate(()=>window.SN.easel.engine.stats.bakes),silent=await quiet();
  paint={p0,p1,leaving:(p3.by.easel__cv||0)-(p2.by.easel__cv||0),silent,bakes,sheet:await page.evaluate(()=>{const c=document.querySelector('.easel__cv');return c.width+'x'+c.height;})};
}
const end=await count(),frames=await page.evaluate(()=>window.__perf.frames);
await browser.close();server.close();

const r=(v,n=1)=>+v.toFixed(n);
function stats(from,to){
  const f=frames.filter(t=>t>=from&&t<=to),gaps=f.slice(1).map((t,i)=>t-f[i]),sorted=[...gaps].sort((a,b)=>a-b),total=gaps.reduce((a,b)=>a+b,0),p=k=>sorted[Math.min(sorted.length-1,Math.floor(sorted.length*k))]??NaN;
  return {frames:gaps.length,seconds:r(total/1000),avgFps:r(1000*gaps.length/total),p50:r(p(.5)),p90:r(p(.9)),p95:r(p(.95)),p99:r(p(.99)),maxMs:r(sorted.at(-1)??NaN),over50:gaps.filter(g=>g>50).length};
}
const out={url:opt.url||'local checkout',renderer:before.renderer,software,headless,size:`${width}x${height}`,contexts:before.contexts,
  sheet:{...stats(a0.t+1000,a1.t),moves:sent,lateMoves:late},scroll:{...stats(s0.t,s1.t),wheelEvents:wheels},pages:{...stats(v0.t,v1.t)},
  easel:paint&&{...stats(paint.p0.t+1000,paint.p1.t),sheet:paint.sheet,bakes:paint.bakes,drawsWhileLeaving:paint.leaving},
  shadersCompiledAfterLit:end.compiles-lit.compiles,programsLinkedAfterLit:end.links-lit.links,framesWithTwoContexts:end.overlaps,sheetDrawsBehindPages:behind,
  foldsOpened:opened.size,pagesShown:shown.size,works:ids.length,atRest:{sheet:rest,page:calm,easel:paint&&paint.silent},externalHosts:[...outside],errors};
const line=(k,v)=>console.log(k.padEnd(11)+v);
line('renderer',out.renderer);line('window',`${out.size}, ${headless?'headless':'headed'}, ${out.contexts} WebGL context${out.contexts===1?'':'s'}`);
const parts=[['sheet',out.sheet,`${sent} pointer moves${late?`, ${late} sent late`:''}`],['scroll',out.scroll,`${wheels} wheel events`],['pages',out.pages,'six works, in and out']];if(out.easel)parts.push(['easel',out.easel,`painting on ${out.easel.sheet}`]);
for(const [name,o,note] of parts){line(name,`${o.frames} frames over ${o.seconds} s, ${note}`);line('',`avgFps ${o.avgFps}   p50 ${o.p50}   p90 ${o.p90}   p95 ${o.p95}   p99 ${o.p99}   max ${o.maxMs} ms   ${o.over50} above 50 ms`);}
if(!out.easel)line('easel','left out, or its engine is off');
const silent=(name,q)=>[`${name} at rest: ${q.draws} draws, ${q.asked} frames requested in 1.5 s`,!q.draws&&!q.asked];
const always=[[`nothing compiled after the page was lit (${out.shadersCompiledAfterLit} shaders, ${out.programsLinkedAfterLit} programs)`,!out.shadersCompiledAfterLit&&!out.programsLinkedAfterLit],
  [`one context per frame (${out.framesWithTwoContexts} frames with two)`,!out.framesWithTwoContexts],
  [`${opened.size} of ${ids.length} folds opened under the pointer`,opened.size===ids.length],[`${shown.size} of ${ids.length} work pages show their work`,shown.size===ids.length],
  [`${loops.length-noButton.length} of ${loops.length} silent film loops offer their play button${noButton.length?`, not ${noButton.join(', ')}`:''}`,loops.length>0&&!noButton.length],
  silent('sheet',rest),silent('work page',calm),[`sheet behind a work page: ${behind} draws`,!behind],
  ...(paint?[silent('easel',paint.silent),[`easel after leaving its page: ${paint.leaving} draws`,!paint.leaving]]:[]),
  [outside.size?'requests to '+[...outside].join(', '):'no other hosts',!outside.size],[errors.length?'errors: '+errors.join(' | '):'no script errors',!errors.length]];
for(const [name,ok] of always)line(ok?'pass':'FAIL',name);
const gate=parts.flatMap(([name,o])=>[[`${name} avgFps >= 58`,o.avgFps>=58],[`${name} p95 <= 18 ms`,o.p95<=18],[`${name} no frame above 50 ms`,o.over50===0]]);
if(software)line('gate','frame times not judged: this browser draws on the CPU');else for(const [name,ok] of gate)line(ok?'pass':'FAIL',name);
if(opt.json)writeFileSync(opt.json,JSON.stringify(out,null,2)+'\n');
process.exit(always.some(g=>!g[1])||(!software&&gate.some(g=>!g[1]))?1:0);
