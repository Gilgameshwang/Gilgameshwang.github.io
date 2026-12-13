/* A set of print-style, resolution-independent project covers. */
function renderCover(canvas, art) {
  const c=canvas.getContext('2d');
  if (!c) return;
  const w=canvas.width=960,h=canvas.height=658, pi=Math.PI;
  let seed=882;
  const rng=()=> (seed=seed*48271%2147483647)/2147483647;
  function grad(x,y,u,v,...colors){
    const g=c.createLinearGradient(x,y,u,v);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g;
  }
  function box(fill,x=0,y=0,width=w,height=h,r=0){
    c.fillStyle=fill;c.beginPath();if(r && c.roundRect)c.roundRect(x,y,width,height,r);else c.rect(x,y,width,height);c.fill();
  }
  function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*pi);c.fill();}
  function label(s,font,x,y,col='#fff',align='left'){
    c.textAlign=align;c.font=font;c.fillStyle=col;c.fillText(s,x,y);
  }
  const mono='500 19px Plex, monospace';
  if(art==='field'){
    box(grad(0,0,820,h,'#030c27','#061548','#030a21'));
    for(let layer=0;layer<2;layer++){
      const blue=layer===0;
      c.globalCompositeOperation='lighter';
      for(let row=0;row<58;row++){
        c.beginPath();
        for(let i=0;i<=160;i++){
          const x=i*6;
          const y=(blue?240:420)+(row-24)*3.6+
            (blue?119:84)*Math.cos(x*.006+row*.032+(blue?-.5:2.2))+
            45*Math.sin(x*.011+(blue?2.3:1.6)+row*.019);
          c.lineTo(x,y);
        }
        c.strokeStyle=blue?'#1843ff91':'#2a68a771';c.lineWidth=blue?1.6:.96;c.stroke();
      }
      for(let i=0;i<3200;i++){
        const x=rng()*w,r=rng()*46;const t=blue?1:-1;
        const y=(blue?240:420)+(r-24)*3.6+(blue?119:84)*Math.cos(x*.006+r*.032+(blue?-.5:2.2))+45*Math.sin(x*.011+(blue?2.3:1.6)+r*.019);
        dot(x,y+Math.pow(rng(),5)*(rng()-.5)*285,rng()*1.8+.4,blue?'#609dffb9':'#a1dfff96');
      }
    }
    c.globalCompositeOperation='source-over';
    for(let i=0;i<9;i++){
      const x=76+i*104,y=90+rng()*480;
      c.strokeStyle='#d8e6ff52';c.lineWidth=1.5;c.beginPath();c.moveTo(x,y-98);c.lineTo(x,y+98);c.stroke();dot(x,y,5,'white');
    }
    label('VECTOR   /   02',mono,920,56,'#b4c7ff','right');
    label('STYLE    +    FACT',mono,42,610,'#dbe7ff');
  }else if(art==='type'){
    box('#ff5322');
    c.save();c.translate(528,303);c.rotate(-.20);c.transform(1,0,-.16,1,0,0);
    c.font='700 232px Instrument,Arial';c.letterSpacing='-16px';
    const str='Motion.';
    const factor=790/c.measureText(str).width;
    c.scale(factor,factor);
    for(let i=0;i<100;i++){
      const t=i/100;
      c.fillStyle='rgba(60,8,0,'+(.018+t*.085)+')';c.fillText(str,-485-100*(1-t),65+142*(1-t));
    }
    c.fillStyle='#121216';c.fillText(str,-465,55);
    c.restore();
    label('60 FPS  ●',mono,914,56,'#211511','right');
    for(let i=0;i<71;i++)box('#401b15',48+i*12.2,582,2,i%10?10:28);
    box('#fafaf9',418,572,6,44);
  }else if(art==='phone'){
    box(grad(0,0,w,h,'#ebedeb','#e1e2dd','#c1c6c5'));
    c.translate(492,504);c.rotate(-.23);
    c.shadowColor='#1c251b68';c.shadowOffsetX=38;c.shadowOffsetY=42;c.shadowBlur=60;
    box('#181a1c',-249,-415,498,933,78);c.shadowColor='transparent';
    box(grad(-250,0,247,0,'#151619','#eff0f1','#848a8a','#fff','#4f5353'),-247,-414,494,932,78);
    box('#101215',-242,-409,484,922,74);
    box('#fdf9f4',-226,-393,452,891,59);box('#101114',-59,-375,118,34,22);
    label('9:41','bold 18px Arial',-174,-354,'#191817');
    for(let i=0;i<4;i++)box('#111',124+i*7,-360-i*2,5,6+i*2,1);
    box('#111',161,-367,23,12,2);
    label('今日练习','bold 36px "Microsoft YaHei",sans-serif',-184,-260,'#1b1919');
    dot(160,-272,23,'#ff632e');
    for(let i=-2;i<=2;i++)box('white',158+i*5,-284+Math.abs(i)*3,3,24-Math.abs(i)*6,1);
    box('white',-196,-211,392,356,32);
    label('01    /    VOICE PRACTICE',mono,-163,-147,'#cc4d23');
    label('呼吸意识唤醒训练','bold 29px "Microsoft YaHei",sans-serif',-163,-94,'#171719');
    for(let i=0;i<58;i++){
      const v=8+(1+Math.cos(i*.31-2))*(rng()*31+10);
      box(i<36?'#ff6022':'#e2e0dc',-160+i*5.55,0-v/2,3.8,v,2);
    }
    box('#ff6022',-189,185,378,66,36);
    label('提交练习','bold 23px "Microsoft YaHei",sans-serif',0,227,'white','center');
  }else if(art==='blocks'){
    box(grad(0,0,900,658,'#e6ecfd','#afc4f4'));
    for(let y=0;y<6;y++)for(let x=0;x<6;x++){
      const v=(6-x)*8+36+rng()*106,px=480+(x-y)*65,py=219+(x+y)*35;
      const edge=(pts,fill)=>{c.beginPath();pts.forEach(([x,y])=>c.lineTo(x+px,y+py));c.closePath();c.fillStyle=fill;c.fill();};
      const on=(x===2&&y===3)||(x===3&&y===2);
      edge([[-62,-v],[0,34-v],[0,34],[-62,0]],on?'#153adb':'#677aa3');
      edge([[62,-v],[0,34-v],[0,34],[62,0]],on?'#06188b':'#94a6c5');
      edge([[-62,-v],[0,34-v],[62,-v],[0,-34-v]],on?'#3859ff':'#f9fafc');
    }
  }else if(art==='meal'){
    box('#dbf2ac');
    c.translate(485,340);c.rotate(.13);
    c.shadowColor='#0e1d1673';c.shadowOffsetY=26;c.shadowBlur=35;
    box('#fdfef9',-214,-300,428,624,5);c.shadowColor='transparent';
    label('CAMPUS  /  07',mono,-166,-236,'#1c221e');
    box('#1c221e',-164,-207,328,3);
    label('Lunch?','bold 92px Instrument,Arial',0,-92,'#161915','center');
    dot(0,53,113,'#ff932f');dot(-35,36,11,'#171815');dot(35,36,11,'#171815');
    c.beginPath();c.arc(0,48,61,.17*pi,.83*pi);c.lineWidth=9;c.strokeStyle='#191a15';c.stroke();
    for(let j=-160;j<160;j+=7)box('#131913',j,215,1+rng()*5,48);
  }else{
    box('#190e2a');c.translate(480,330);c.rotate(-.22);
    for(let i=-75;i<=75;i++){
      const v=absWave(i)*Math.exp(-i*i/2450)*500+7;
      box(grad(0,-175,0,190,'#fbabfc','#d395fe','#8756fa'),i*8,-v/2,5,v,3);
    }
  }
  function absWave(i){return Math.abs(.57*Math.cos(i*.148)+.29*Math.sin(i*.31)+.12*Math.cos(i*.72));}
}