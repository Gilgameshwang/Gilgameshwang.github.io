// node scripts/perf.mjs [--url http://localhost:8000/] [--size 1920x1080] [--lang en] [--json out.json]
//                       [--headless] [--channel chrome] [--swiftshader] [--strict]
// Measures the page under continuous input and prints avgFps, p50, p90, p95, p99 and maxMs.
//   wheel   120 px every 35 ms from the entry to the last room and back
//   sweep   the pointer runs across the shader window without stopping
//   rest    nothing moves, so nothing may be drawn
// It serves this folder itself unless --url names a server. Playwright must be installed (npm i -g playwright), and
// nothing else is needed. Run it with a visible window on the machine whose GPU you want to know about.
import {createServer} from 'node:http';
import {createReadStream, statSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {extname, join, normalize, resolve, dirname, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const arg=(name,or)=>{const i=process.argv.indexOf('--'+name);return i<0?or:process.argv[i+1]};
const has=name=>process.argv.includes('--'+name);
let chromium;
try{({chromium}=createRequire(import.meta.url)('playwright'))}
catch{console.error('Playwright is missing. npm i -g playwright, then set NODE_PATH to `npm root -g`.');process.exit(2)}

const GATE={avgFps:57,p95:18,maxMs:50};       // GTX 1050 Ti class GPU, 1920x1080, first second left out
const WHEEL={px:120,every:35};
const [width,height]=arg('size','1920x1080').split('x').map(Number);

const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.mp4':'video/mp4','.mp3':'audio/mpeg','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'};
function serve(){
  const server=createServer((req,res)=>{
    let file=normalize(join(root,decodeURIComponent(new URL(req.url,'http://x').pathname)));
    try{
      if(file!==root&&!file.startsWith(root+sep))throw 0;
      if(statSync(file).isDirectory())file=join(file,'index.html');
      const size=statSync(file).size,type=types[extname(file)]||'application/octet-stream',r=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
      if(!r){res.writeHead(200,{'content-type':type,'content-length':size,'accept-ranges':'bytes'});createReadStream(file).pipe(res);return}
      const a=+r[1],b=r[2]?Math.min(+r[2],size-1):size-1;
      res.writeHead(206,{'content-type':type,'content-length':b-a+1,'content-range':`bytes ${a}-${b}/${size}`});createReadStream(file,{start:a,end:b}).pipe(res);
    }catch{res.writeHead(404).end()}
  });
  return new Promise(ok=>server.listen(0,'127.0.0.1',()=>ok(server)));
}

// Runs in the page before any of its scripts: a frame clock, and a count of shader work after the first paint.
function probe(){
  const P=window.__perf={on:false,frames:[],wheels:[],late:0,longtasks:0};
  const G=WebGL2RenderingContext.prototype;
  for(const name of ['compileShader','linkProgram']){const real=G[name];G[name]=function(...a){if(P.on)P.late++;return real.apply(this,a)}}
  let last=0;(function beat(now){if(P.on&&last)P.frames.push([now,now-last]);last=now;requestAnimationFrame(beat)})(0);
  addEventListener('wheel',()=>{if(P.on)P.wheels.push(performance.now())},{capture:true,passive:true});
}

function stats(frames){
  const ms=frames.map(f=>f[1]).sort((a,b)=>a-b),at=k=>ms[Math.min(ms.length-1,Math.floor(ms.length*k))]||0,sum=ms.reduce((a,b)=>a+b,0);
  return{frames:ms.length,seconds:sum/1000,avgFps:1000*ms.length/sum,p50:at(.5),p90:at(.9),p95:at(.95),p99:at(.99),maxMs:ms.at(-1)||0,over50:ms.filter(v=>v>50).length};
}
const n=(v,d=1)=>Number(v).toFixed(d);
const line=(name,s)=>console.log(`${name.padEnd(8)} avgFps ${n(s.avgFps)}  p50 ${n(s.p50)}  p90 ${n(s.p90)}  p95 ${n(s.p95)}  p99 ${n(s.p99)}  maxMs ${n(s.maxMs)}  (${s.frames} frames, ${n(s.seconds)} s, ${s.over50} over 50 ms)`);

const server=arg('url')?null:await serve();
const url=new URL(arg('url')||`http://127.0.0.1:${server.address().port}/`);url.searchParams.set('lang',arg('lang','en'));
const soft=has('swiftshader');
const browser=await chromium.launch({headless:has('headless')||soft,channel:arg('channel'),args:['--ignore-gpu-blocklist','--force_high_performance_gpu',...(soft?['--use-gl=angle','--use-angle=swiftshader']:[])]});
try{
  const page=await (await browser.newContext({viewport:{width,height},deviceScaleFactor:1})).newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(probe);
  await page.goto(url.href);
  // Ready: the corridor stands, and the window (where the page has one) has its first drawing.
  await page.waitForFunction(()=>window.SN?.stage&&(!window.SN.gpu||(SN.gpu.compiledAt&&(SN.shaderWindow.failed||SN.shaderWindow.engine?.set))),null,{timeout:60000});
  await page.waitForTimeout(1500);
  const info=await page.evaluate(()=>{const gl=SN.stage.field.gl,x=gl.getExtension('WEBGL_debug_renderer_info');return{gpu:gl.getParameter(x?x.UNMASKED_RENDERER_WEBGL:gl.RENDERER),ready:SN.gpu?.compiledAt,rooms:document.querySelectorAll('#gauge [data-room]').length,windowed:!!SN.shaderWindow&&!SN.shaderWindow.failed}});
  const cdp=await page.context().newCDPSession(page),send=e=>cdp.send('Input.dispatchMouseEvent',e).catch(()=>{});
  const at=()=>page.evaluate(()=>SN.stage.nav.p);
  // Input goes out on a clock and does not wait for the page, the way a hand does.
  const clock=(every,step)=>{let i=0;const t=setInterval(()=>step(i++),every);return()=>clearInterval(t)};
  const phase=async run=>{const from=await page.evaluate(()=>{__perf.on=true;return __perf.frames.length});const w0=await page.evaluate(()=>__perf.wheels.length);await run();return page.evaluate(([a,w])=>({frames:__perf.frames.slice(a),wheels:__perf.wheels.slice(w)}),[from,w0])};

  await page.mouse.move(width/2,height*.97);
  const wheel=await phase(async()=>{
    for(const dir of [1,-1]){
      const stop=clock(WHEEL.every,()=>send({type:'mouseWheel',x:width/2,y:Math.round(height*.97),deltaX:0,deltaY:WHEEL.px*dir})),goal=dir>0?info.rooms-1.02:.02,t=Date.now();
      while(Date.now()-t<30000){await page.waitForTimeout(120);const p=await at();if(dir>0?p>=goal:p<=goal)break}
      stop();
    }
  });
  await page.waitForTimeout(1200);

  const box=await page.evaluate(()=>{const e=document.querySelector('.win__v')||document.querySelector('.reel__v');const b=e.getBoundingClientRect();return[b.left,b.top,b.width,b.height]});
  const sweep=await phase(async()=>{
    const stop=clock(8,i=>{const s=i*.008;send({type:'mouseMoved',x:Math.round(box[0]+box[2]*(.5+.46*Math.sin(s*2.1))),y:Math.round(box[1]+box[3]*(.5+.44*Math.sin(s*3.3+.6)))})});
    await page.waitForTimeout(+arg('sweep',7000));stop();
  });

  await page.mouse.move(width/2,height*.97);await page.waitForTimeout(soft?6000:3500);
  const rest=info.ready==null?null:await page.evaluate(async()=>{const G=SN.gpu,a=[G.corridor,G.window,G.loupe];await new Promise(r=>setTimeout(r,1000));return G.corridor-a[0]+G.window-a[1]+G.loupe-a[2]});
  const end=await page.evaluate(()=>({late:__perf.late,overlaps:SN.gpu?.overlaps,drawn:SN.gpu&&{corridor:SN.gpu.corridor,window:SN.gpu.window,loupe:SN.gpu.loupe},canvas:[SN.stage.field.gl.drawingBufferWidth,SN.stage.field.gl.drawingBufferHeight],sheet:SN.shaderWindow?.engine?.set?[SN.shaderWindow.engine.set.w,SN.shaderWindow.engine.set.h]:null}));

  // The first second of input is left out, as the gate asks.
  const cut=p=>{const t=p.frames[0]?.[0]??0;return p.frames.filter(f=>f[0]-t>1000)};
  const A=cut(wheel),B=cut(sweep),total=stats([...A,...B]),w=wheel.wheels,cadence=w.length>1?(w.at(-1)-w[0])/(w.length-1):0;
  const software=/swiftshader|llvmpipe|software|basic render/i.test(info.gpu);
  console.log(`${url.origin}  ${width}x${height}  ${info.gpu}`);
  if(info.ready!=null)console.log(`ready    every program linked ${info.ready} ms after navigation`);
  line('wheel',stats(A));line(info.windowed?'sweep':'pointer',stats(B));line('total',total);
  console.log(`input    ${w.length} wheel events of ${WHEEL.px} px, one every ${n(cadence)} ms as received`);
  console.log(`shaders  ${end.late} compiled or linked during input`);
  if(end.overlaps!=null)console.log(`contexts ${end.overlaps} frames with two contexts drawing, ${rest} draws in one second at rest (corridor ${end.drawn.corridor}, window ${end.drawn.window}, loupe ${end.drawn.loupe} in all)`);
  console.log(`canvas   corridor ${end.canvas.join('x')}${end.sheet?', window '+end.sheet.join('x'):''}`);
  if(errors.length)console.log('errors   '+errors.join(' | '));
  const pass=total.avgFps>=GATE.avgFps&&total.p95<=GATE.p95&&total.over50===0&&!end.late&&!end.overlaps&&!rest;
  console.log(software?'verdict  none: this is a software renderer, and the gate is for a GTX 1050 Ti class GPU':`verdict  ${pass?'PASS':'FAIL'} (avgFps >= ${GATE.avgFps}, p95 <= ${GATE.p95} ms, no frame over ${GATE.maxMs} ms, nothing compiled, no overlap, still at rest)`);
  if(arg('json'))writeFileSync(arg('json'),JSON.stringify({url:url.origin,width,height,gpu:info.gpu,software,ready:info.ready,wheel:stats(A),sweep:stats(B),total,wheelEvery:cadence,late:end.late,overlaps:end.overlaps,restDraws:rest,...{canvas:end.canvas,sheet:end.sheet}},null,1)+'\n');
  if(has('strict')&&!pass)process.exitCode=1;
}finally{await browser.close();server?.close()}
