// node scripts/bake-plates.mjs [id ...]
// Draws and paints the thirteen pictures on the folded sheet. For each project it writes into media/fold/:
//   <id>-line.webp    the picture as graphite and white chalk on bare paper, one grey channel, mid grey = paper
//   <id>-paint.webp   the same picture in oil
// The picture is `fold.cover` in data/profile.js. Without one it is the project's own drawing from `window`
// (shader-window/scene.js), rendered clean at 1280x720, and then the oil plate is also what the work page shows.
// Needs Playwright: npm i --no-save playwright && npx playwright install chromium. A machine without a GPU is fine.
import {createServer} from 'node:http';
import {readFileSync, writeFileSync, mkdirSync, statSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname, extname, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),need=createRequire(import.meta.url);let chromium;
for(const name of ['playwright','@playwright/test','playwright-core'])try{({chromium}=need(name));break;}catch{/* try the next name */}
if(!chromium){console.error('Playwright is not installed. Run: npm i --no-save playwright && npx playwright install chromium');process.exit(2);}
const W=1280,H=720,TYPES={'.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const page0=`<!DOCTYPE html><meta charset="utf-8"><style>
@font-face{font-family:"Instrument Sans";font-weight:400 700;src:url(/assets/fonts/instrument-sans/instrument-sans-latin-wght-normal.woff2)}
@font-face{font-family:"IBM Plex Mono";font-weight:500 600;src:url(/assets/fonts/ibm-plex-mono/ibm-plex-mono-latin-500-normal.woff2)}
#h{position:fixed;left:0;top:0;width:${W}px;height:${H}px}canvas{width:100%;height:100%}</style><div id="h"></div><script src="/data/profile.js"></script>`;
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);if(path==='/')return r.writeHead(200,{'content-type':'text/html; charset=utf-8'}).end(page0);
  const f=resolve(root,'.'+path);if(!f.startsWith(root+sep))return r.writeHead(403).end();try{const buf=readFileSync(f);r.writeHead(200,{'content-type':TYPES[extname(f)]||'application/octet-stream'}).end(buf);}catch{r.writeHead(404).end();}});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const browser=await chromium.launch({channel:process.env.PW_CHANNEL||undefined,args:['--ignore-gpu-blocklist']}),out=resolve(root,'media/fold');mkdirSync(out,{recursive:true});

async function studio(){
  const page=await browser.newPage({viewport:{width:W,height:H},deviceScaleFactor:1});page.on('pageerror',e=>console.error(e.message));page.on('console',m=>m.type()==='error'&&console.error(m.text()));await page.goto('http://127.0.0.1:'+server.address().port+'/');
  await page.evaluate(async([W,H])=>{
    const P=await import('/shader-window/plates.js'),{NOISE}=await import('/shader-window/glsl.js');
    const c=document.createElement('canvas');c.width=W;c.height=H;const gl=c.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});gl.getExtension('EXT_color_buffer_float');gl.getExtension('OES_texture_float_linear');gl.bindVertexArray(gl.createVertexArray());
    const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x;},vs=sh(gl.VERTEX_SHADER,P.PLATE_VERT);
    const prog=s=>{const p=gl.createProgram();gl.attachShader(p,vs);gl.attachShader(p,sh(gl.FRAGMENT_SHADER,s));gl.linkProgram(p);return p;},G={noise:prog(NOISE),tensor:prog(P.TENSOR),line:prog(P.LINE),oil:prog(P.OIL),lit:prog(P.LIT)};
    const tex=(w,h,f,mip,wrap)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,mip?Math.floor(Math.log2(Math.max(w,h)))+1:1,f,w,h);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,wrap?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);return t;};
    const into=t=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return f;};
    const run=(p,fb,w,h,v)=>{gl.useProgram(p);let s=0;for(const [k,x] of Object.entries(v)){const at=gl.getUniformLocation(p,k);if(!at)continue;if(k[0]==='t'){gl.activeTexture(gl.TEXTURE0+s);gl.bindTexture(gl.TEXTURE_2D,x);gl.uniform1i(at,s++);}else if(x.length)gl.uniform2fv(at,x);else if(k==='uZero')gl.uniform1i(at,x);else gl.uniform1f(at,x);}gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,w,h);gl.drawArrays(gl.TRIANGLES,0,3);};
    const noise=tex(512,512,gl.RGBA8,true,true);run(G.noise,into(noise),512,512,{});gl.bindTexture(gl.TEXTURE_2D,noise);gl.generateMipmap(gl.TEXTURE_2D);
    const dir=tex(W/2,H/2,gl.RGBA16F),fDir=into(dir),oil=tex(W,H,gl.RGBA16F),fOil=into(oil);
    const pack=(q,k=1)=>{const o=document.createElement('canvas');o.width=W*k;o.height=H*k;const x=o.getContext('2d');x.imageSmoothingQuality='high';x.filter=k<1?'grayscale(1)':'none';x.drawImage(c,0,0,W*k,H*k);return o.toDataURL('image/webp',q).split(',')[1];};
    window.plates=async src=>{ // src: a 2D canvas, W x H
      const d=src.getContext('2d').getImageData(0,0,W,H).data,hist=new Uint32Array(256);for(let i=0;i<d.length;i+=16)hist[Math.round(d[i]*.3+d[i+1]*.59+d[i+2]*.11)]++;let n=0;const all=d.length/16;let lo=0,hi=255;for(let i=0;i<256;i++){n+=hist[i];if(n<all*.03)lo=i;if(n<all*.97)hi=i;}
      const t=tex(W,H,gl.RGBA8,true);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.generateMipmap(gl.TEXTURE_2D);
      const u={tSrc:t,tDir:dir,tNoise:noise,tOil:oil,uRes:[W,H],uTone:[lo/255,Math.max(hi,lo+40)/255],uZero:0};
      run(G.tensor,fDir,W/2,H/2,u);run(G.line,null,W,H,u);const a=pack(.5,.75);run(G.oil,fOil,W,H,u);run(G.lit,null,W,H,u);const b=pack(.8);gl.deleteTexture(t);return [a,b];
    };
    window.cover=async path=>{const i=new Image();i.src=SN.resolve(path);await i.decode();const o=document.createElement('canvas');o.width=W;o.height=H;const x=o.getContext('2d',{willReadFrequently:true}),k=Math.max(W/i.width,H/i.height);x.imageSmoothingQuality='high';x.drawImage(i,(W-i.width*k)/2,(H-i.height*k)/2,i.width*k,i.height*k);return o;};
    // a project without a picture: its own 3D drawing, before any chalk or paint goes on
    window.scene=async id=>{
      if(!window.E){await Promise.all([document.fonts.load('700 40px "Instrument Sans"'),document.fonts.load('500 40px "IBM Plex Mono"')]);const {Engine}=await import('/shader-window/engine.js'),cv=document.createElement('canvas');document.getElementById('h').append(cv);window.E=new Engine({canvas:cv,reduced:true,quality:2,busy:()=>false,mark(){},onState(){},onLost(){}});await E.init();E.running=true;
        const bands=E.bands.bind(E);E.bands=async(name,to,v,live)=>{const ok=await bands(name,to,v,live);if(name==='world'){const g=E.gl,w=to.w,h=to.h,buf=new Float32Array(w*h*4);g.bindFramebuffer(g.FRAMEBUFFER,to.fb);g.readBuffer(g.COLOR_ATTACHMENT1);g.readPixels(0,0,w,h,g.RGBA,g.FLOAT,buf);g.readBuffer(g.COLOR_ATTACHMENT0);E.raw={w,h,buf};}return ok;};}
      const p=SN.project(id);await E.load(id,p.window||{kind:'specimen'},{projects:SN.projects,project:p,lang:'en',T:v=>v&&(v.en||v),fmt:n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,','),load:path=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=SN.resolve(path);})});
      const {w,h,buf}=E.raw,im=new ImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=((h-1-y)*w+x)*4,b=(y*w+x)*4;for(let k=0;k<3;k++)im.data[b+k]=255*Math.pow(Math.min(1,Math.max(0,buf[a+k])),1/2.2);im.data[b+3]=255;}
      const s=document.createElement('canvas');s.width=w;s.height=h;s.getContext('2d').putImageData(im,0,0);const o=document.createElement('canvas');o.width=W;o.height=H;const x=o.getContext('2d',{willReadFrequently:true}),m=.03;x.imageSmoothingQuality='high';x.drawImage(s,w*m,h*m,w*(1-2*m),h*(1-2*m),0,0,W,H);return o;
    };
  },[W,H]);
  return page;
}
const probe=await studio(),ids=await probe.evaluate(()=>SN.projects.map(p=>p.id)),asked=process.argv.slice(2),jobs=ids.filter(i=>!asked.length||asked.includes(i));
if(jobs.length<(asked.length||1)){console.error('Unknown project. Known: '+ids.join(', '));process.exit(2);}
const save=(name,b64)=>{const f=resolve(out,name);writeFileSync(f,Buffer.from(b64,'base64'));console.log('media/fold/'+name+'  '+Math.round(statSync(f).size/1024)+' KB');};
await Promise.all([probe,await studio(),await studio()].map(async page=>{for(let id;(id=jobs.shift());){const [line,paint]=await page.evaluate(async id=>{const p=SN.project(id),c=p.fold&&p.fold.cover;return plates(c?await cover(c):await scene(id));},id);save(id+'-line.webp',line);save(id+'-paint.webp',paint);}}));
await browser.close();server.close();
