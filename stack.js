/* Orthographic exploded view. All faces and circuitry are drawn locally.
   Face textures are cached. Reprojection runs only while the camera moves. */
(() => {
  const canvas = document.getElementById('machine');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const tau = 2 * Math.PI, { sin, cos, abs, min, max, sqrt } = Math;
  const clamp = (n,a,b) => min(b,max(a,n));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const W = 640, H = 540, S = 360;
  let a=.658, targetA=a, tilt=.446, targetT=tilt, spread=1, targetS=1, zoom=1;
  let sx,sy,sz, raf=0, last=0, picked=-1, drag=null;
  let seed=918;
  function random(){ seed=seed*16807%2147483647; return seed/2147483647; }
  function stops(g, colors) {
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function rect(c,x,y,w,h,r,fill,line,lw=1) {
    c.beginPath();
    if(c.roundRect) c.roundRect(x,y,w,h,r); else c.rect(x,y,w,h);
    if(fill){c.fillStyle=fill;c.fill();}
    if(line){c.strokeStyle=line;c.lineWidth=lw;c.stroke();}
  }
  function circle(c,x,y,r,col){
    c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function gradient(c,x1,y1,x2,y2,colors){return stops(c.createLinearGradient(x1,y1,x2,y2),colors)}
  const chrome=['#59626c','#dae2e9','#fff','#969daa','#454e5a','#ebf2f6'];
  function rivet(c,x,y,r) {
    circle(c,x,y,r+1,'#fbfdffb3');
    circle(c,x,y-.6,r+.4,'#0c1627');
    circle(c,x,y,r,gradient(c,x-r,y-r,x+r,y+r,chrome));
    circle(c,x,y,r*.75,'#b7bec8');
    c.save();c.translate(x,y);c.rotate(random()*tau);
    rect(c,-r*.57,-.6,r*1.14,1.4,0,'#2b3542');rect(c,-.55,-r*.56,1.1,r*1.12,0,'#242e3b');
    c.restore();
  }
  function tracks(c,blue) {
    for(let side=0;side<4;side++){
      for(let i=-25;i<=25;i++){
        const x=i*4.7, length=87+random()*49;
        const bend=Math.sign(x)*(10+max(0,abs(i)-10)*.9);
        const edge=length+abs(bend);
        c.lineWidth=random()>.9?1.25:.63;
        c.strokeStyle=blue?(i%5?'#c8faff46':'#91efffa1'):(i%5?'#809fc69c':'#b0ccff');
        c.beginPath();c.moveTo(x,-60);c.lineTo(x,-length);c.lineTo(x+bend,-edge);c.lineTo(x+bend,-edge-8);c.stroke();
        circle(c,x+bend,-edge-8,1.24,blue?'#c5fbffb5':'#f8d9a3');
      }
      c.rotate(tau/4);
    }
  }
  function texture(id) {
    const m=document.createElement('canvas');m.width=m.height=1024;
    const c=m.getContext('2d');c.translate(512,512);c.scale(1024/S,1024/S);
    if(id===2) {
      rect(c,-180,-180,360,360,26,gradient(c,-175,-145,160,168,['#76b8ff','#2460ff','#1232ed','#0825e2','#0215b6','#214dff']));
      rect(c,-171,-171,342,342,21,null,'#bae6ff9c',1.5);
      rect(c,-160,-160,320,320,16,null,'#1521aeb0',3);
      c.globalAlpha=.41;tracks(c,true);c.globalAlpha=1;
      for(let x=-152;x<=152;x+=8) for(let y=-152;y<=152;y+=8)
        circle(c,x,y,.52,'#bbdeff73');
      rect(c,-158,-158,316,316,17,gradient(c,-150,-170,60,90,['#ffffff18','#ffffff37','#809dff00','#1812e72b']));
      c.fillStyle='#e1f3ff';c.font='bold 7.5px monospace';c.fillText('S N   /   0 1',-131,-139);
      for(let j=0;j<18;j++)rect(c,74+j*3.5,134,random()*2+.4,8,0,'#eafcff');
      for(let k=0;k<4;k++){
        circle(c,-155,-155,6,'#142bb8');circle(c,-155,-155,4.8,'#a1dfff');circle(c,-155,-155,3.2,'#1650ff');
        c.rotate(tau/4);
      }
      c.save();c.rotate(-.55);
      const poly=(pts,color)=>{c.fillStyle=color;c.beginPath();pts.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fill();};
      // The mark is also used in the page header.
      c.shadowColor='#051188';c.shadowBlur=22;c.shadowOffsetY=7;
      poly([[0,-86],[93,-40],[0,6],[-93,-40]],'#f9fdff');
      for(const yy of [3,46])poly([[-93,yy],[-68,yy-12],[0,yy+21],[68,yy-12],[93,yy],[0,yy+46]],'#edf8ff');
      c.restore();
      rect(c,-180,-180,360,360,26,gradient(c,-124,-175,84,164,['#ffffff42','#ffffff16','#e9feff0a','#1822ff00','#51adff3f']));
    } else if(id===1){
      rect(c,-180,-180,360,360,24,gradient(c,-170,-170,150,140,['#414956','#0c1421','#071020','#202732']));
      tracks(c,false);
      for(let k=0;k<4;k++){
        for(let j=0;j<64;j++){
          const x=-128+j*4;
          rect(c,x,161,2.3,9,1,'#bec8d6');
          rect(c,x,166,2.3,3,0,'#caa771');
        }
        for(let j=0;j<85;j++) {
          const x=random()*285-142, y=100+random()*55,w=random()*8+3;
          rect(c,x,y,w,3.5,.65,'#010507','#9eaab7',.3);
          rect(c,x,y+.5,1.35,2.5,0,'#cccbd9');rect(c,x+w-1.35,y+.5,1.35,2.5,0,'#d4d4c4');
        }
        for(let j=0;j<3;j++) {
          const x=j*68-96;
          rect(c,x,88,56,39,2,'#181d28','#7c92a6',.6);
          rect(c,x+3,91,50,33,1,gradient(c,x,91,x+20,121,['#3e4858','#141920','#10141b']));
          c.fillStyle='#85909e';c.font='4px monospace';c.fillText('SN – 08',x+6,102);
          for(let l=0;l<16;l++)rect(c,x+4+l*3,125,1,4,0,'#d2ddeb');
        }
        rivet(c,155,155,7);
        c.rotate(tau/4);
      }
      rect(c,-81,-81,162,162,8,'#172743','#718993',2);
      rect(c,-69,-69,138,138,6,gradient(c,-70,-70,70,70,['#88a9ff','#122877','#eee','#7584a5']));
      rect(c,-58,-58,116,116,6,'#242e45','#56a0ff',2);
    } else {
      rect(c,-180,-180,360,360,26,gradient(c,-164,-160,145,166,['#fcfdff','#a9b4c0','#f1f6fc','#c0cad7','#f8fafb']));
      rect(c,-173,-173,346,346,21,null,'#ffffff',1.6);
      rect(c,-160,-160,320,320,18,'#818e9d','#5a6a81',1.4);
      for(let j=-147;j<=147;j+=5.4)rect(c,j,-152,3.4,304,1,'#bdc8d2','#f4f7f9',.6);
      for(let k=0;k<4;k++){rivet(c,-161,-161,7);c.rotate(tau/4);}
    }
    if(id!==2){
      for(let i=0;i<18000;i++)rect(c,random()*356-178,random()*356-178,random()+.2,.38,0,random()>.5?'#ffffff20':'#00051522');
    }
    return m;
  }
  const faces=[0,1,2].map(texture);
  const depths=[25,14,29];
  const edges=[
    ['#626d7a','#fff','#c3cbd6','#adb7c1','#858e9d','#d5e1ef','#6e798a','#697484','#e8eef9'],
    ['#454e5f','#a1a8b4','#303643','#0a1120','#50586b','#1a2134','#111723','#10172a','#777c94'],
    ['#72c8ff','#183dff','#0b2bf1','#0915ad','#02128b','#7197ff','#142bfa','#0515b9','#1345ff','#152ed4','#5b9dff']
  ];
  function top(z){
    ctx.setTransform(1,0,0,1,0,0);
    ctx.scale(zoom,zoom);ctx.translate(W/2,H/2-z*sz);
    ctx.transform(sx,sy*tilt,-sy,sx*tilt,0,0);
  }
  function front(z){ctx.setTransform(zoom,0,0,zoom,W/2*zoom,(H/2-z*sz)*zoom);}
  const outline=[];
  for(let i=0;i<4;i++) for(let j=0;j<=24;j++){
    const q=tau*(i+j/24)/4;
    outline.push([(i===0||i===3?154:-154)+26*cos(q),(i<2?154:-154)+26*sin(q)]);
  }
  function prism(z,h,id) {
    const p=outline.map(([x,y])=>[x*sx-y*sy,(x*sy+y*sx)*tilt]);
    let l=0,r=0; p.forEach(([x],i)=>{if(x<p[l][0])l=i;if(x>p[r][0])r=i;});
    const points=[]; for(let i=r;i!==(l+1)%p.length;i=(i+1)%p.length)points.push(p[i]);
    const left=p[l][0],right=p[r][0];
    front(z);
    function edge(t,b,color) {
      ctx.fillStyle=color;ctx.beginPath();
      for(const [x,y] of points)ctx.lineTo(x,y+t);
      for(let j=points.length-1;j>=0;j--)ctx.lineTo(points[j][0],points[j][1]+b);
      ctx.closePath();ctx.fill();
    }
    const d=h*sz;
    edge(-.6,d,gradient(ctx,left,0,right,0,edges[id]));
    edge(d-2,d,id===2?'#020892':'#0a162898');
    edge(d-3.3,d-2.4,id===2?'#6fcbff':'#e2edffb0');
    edge(1,2,'#ffffff79');
    if(id===2){
      edge(3,d-5,gradient(ctx,left,0,right,0,['#ffffff93','#0814d329','#1307a649','#3467ff74','#ffffff8c','#0713cd52','#164fff08','#74dfff59']));
      edge(5,6,'#b0f0ff86');edge(d-8,d-7,'#529bff8c');
    }
    for(let k=0;k<4;k++){
      const b=a+k*tau/4, f=cos(b);
      if(f<.03)continue;
      ctx.save();ctx.transform(f,sin(b)*tilt,0,1,-sin(b)*180,f*180*tilt);
      if(id===0){
        for(let x=-141;x<95;x+=5.1){
          rect(ctx,x,4.1,2.75,d-10.5,1.3,'#222934c9','#fdfdff8c',.5);
        }
        rect(ctx,112,7,28,6,3,'#1b2535','#e0edff',1);rect(ctx,116,8.4,20,2.5,1,'#0067ff');
      } else if(id===1) {
        for(let j=-148;j<125;j+=5)rect(ctx,j,3,2.3,4,0,'#858ea5');
        for(let j=0;j<3;j++){ctx.shadowColor='#00c3ff';ctx.shadowBlur=5*zoom;circle(ctx,128+j*8,5,1.7,'#89faff');}
      } else {
        ctx.fillStyle='#ccefff';ctx.font='bold 7px monospace';
        ctx.fillText('SN  /  SYSTEMS',-140,16);
        for(let x=96;x<141;x+=4)rect(ctx,x,10,1.35,7,0,'#ccebffae');
      }
      ctx.restore();
    }
    top(z);ctx.save();
    rect(ctx,-180,-180,360,360,26,null,null);ctx.clip();
    ctx.drawImage(faces[id],-180,-180,S,S);
    if(id<2){
      const occlusion=stops(ctx.createRadialGradient(10,-30,22,0,-34,271),['#030d30d9','#03124ea0','#07165c00']);
      ctx.fillStyle=occlusion;ctx.fillRect(-180,-180,S,S);
    } else {
      const f=sin(a-.6)*100;
      const sheen=gradient(ctx,-135+f,-45,176+f,72,['#fff0','#fff2','#fff4','#fff0','#fff0']);
      ctx.fillStyle=sheen;ctx.fillRect(-180,-180,S,S);
    }
    ctx.restore();
    rect(ctx,-179.5,-179.5,359,359,25,null,id===2?'#b6eaff':'#f1f7ffba',1.45);
    if(picked===id)rect(ctx,-179,-179,358,358,25,null,'#fff',3.2);
  }
  const positions=[];
  function draw(){
    sx=cos(a);sy=sin(a);sz=sqrt(1-tilt*tilt);
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
    const gap=102*spread;
    const z=[-115,-115+14+gap,-115+14+gap+29+gap];
    const off=12+102*(1-spread);
    front(-158+off);
    ctx.scale(1,.42);
    ctx.fillStyle=stops(ctx.createRadialGradient(0,0,0,0,0,305),['#07195765','#12236e45','#1b2c6d1e','#233ac600']);
    ctx.fillRect(-310,-310,620,620);
    for(let i=0;i<3;i++){
      const zz=z[i]+off+(picked===i?6:0);
      positions[i]=zz;
      prism(zz,depths[i],i);
    }
  }
  function animate(ts){
    const dt=last?clamp((ts-last)/1000,.004,.065):.025;last=ts;
    const ease=motion.matches?1:1-Math.exp(-dt*(drag?24:9));
    a+=(targetA-a)*ease;tilt+=(targetT-tilt)*ease;spread+=(targetS-spread)*ease;
    draw();
    if(abs(a-targetA)+abs(targetT-tilt)+abs(targetS-spread)>.0004)raf=requestAnimationFrame(animate);
    else raf=last=0;
  }
  function update(){if(!raf)raf=requestAnimationFrame(animate);}
  function fit(){
    zoom=Math.min(2.5,(window.devicePixelRatio||1)*canvas.clientWidth/W+.35);
    if(!canvas.clientWidth)return;
    canvas.width=Math.round(W*zoom);canvas.height=Math.round(H*zoom);
    draw();
  }
  // Inverse projection: test the near face first, including its front lip.
  function hit(e){
    if(!targetS||spread<.78)return -1;
    const r=canvas.getBoundingClientRect();
    const x=(e.clientX-r.left)*W/r.width-W/2;
    const y=(e.clientY-r.top)*H/r.height-H/2;
    for(let i=2;i>=0;i--){
      const dy=y+positions[i]*sz;
      for(const depth of [0,depths[i]/2,depths[i]]){
        const v=(dy-depth*sz)/tilt;
        const u0=abs(x*sx+v*sy),v0=abs(v*sx-x*sy);
        if(Math.hypot(max(0,u0-154),max(0,v0-154))<=26)return i;
      }
    }
    return -1;
  }
  function light(id){
    if(id===picked)return;
    picked=id;
    canvas.classList.toggle('interactive',id>=0);
    stage.querySelectorAll('.pin').forEach(p=>p.classList.toggle('lit',+p.dataset.layer===id));
    update();
  }
  canvas.addEventListener('highlight',ev=>light(ev.detail));
  canvas.addEventListener('pointerleave',()=>light(-1));
  function turn(delta){targetA+=delta;update();}
  function assemble(){
    light(-1);targetS=1-targetS;
    document.getElementById('pins').inert=!targetS;
    document.getElementById('toggle-stack').setAttribute('aria-pressed',String(!targetS));
    update();
  }
  const stage=canvas.parentElement;
  document.getElementById('toggle-stack').onclick=assemble;
  document.getElementById('spin').onclick=()=>turn(tau/4);
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary)return;
    light(-1);
    drag={x:e.clientX,y:e.clientY,a,t:tilt};canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!e.isPrimary)return;
    if(!drag&&e.pointerType!=='touch')light(hit(e));
    if(drag){
      targetA=drag.a+(e.clientX-drag.x)*4.5/canvas.clientWidth;
      targetT=clamp(drag.t-(e.clientY-drag.y)*.0016,.28,.52);
      update();
    }
  });
  canvas.addEventListener('pointerup',e=>{
    if(drag && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5){
      const id=hit(e);
      if(id!==-1)canvas.dispatchEvent(new CustomEvent('inspect',{detail:id}));
      else if(!targetS)assemble();
    }
    drag=null;
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null;});
  canvas.addEventListener('keydown',e=>{
    if(['ArrowLeft','ArrowRight','Enter',' '].includes(e.key)){
      e.preventDefault();
      if(e.key.startsWith('Arrow'))turn(e.key==='ArrowLeft'?-.32:.32);else assemble();
    }
  });
  new ResizeObserver(fit).observe(stage);
  if(!motion.matches){spread=.26;a=.438;}
  fit();update();
})();