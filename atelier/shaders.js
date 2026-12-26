/*
 * GLSL for the atelier stage. Everything is GLSL ES 3.00 and runs in five steps:
 *
 *   noise   one 512² tile, baked once (paper tooth, fbm, bristles)
 *   world   raymarch one "monument" at low resolution into a G-buffer
 *             g0 normal.xyz, distance   g1 paint colour, tone   g2 depth, material, stroke direction
 *   paint   lay brush dabs over the G-buffer (colour + height)
 *   trail   a tiny ping-pong buffer that remembers where the pointer has painted
 *   sheet   full-resolution composite: paper, cross-hatching, chalk, contours, impasto
 *
 * The world pass is the expensive one, so stage.js only re-runs it when something moved.
 */

export const VERT = /* glsl */`
in vec3 position;
in vec2 uv;
out vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const HEAD = /* glsl */`
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 vUv;
#define PI 3.14159265359
float hash1(float n){ return fract(sin(n*127.1)*43758.5453); }
float hash1(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec4 hash4(vec2 p){ vec4 q = fract(vec4(p.xyxy)*vec4(.1031,.1030,.0973,.1099)); q += dot(q, q.wzxy+33.33); return fract((q.xxyz+q.yzzw)*q.zywx); }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
`;

/* ------------------------------------------------------------------ noise tile */
export const NOISE = HEAD + /* glsl */`
layout(location=0) out vec4 o;
float vn(vec2 p, float per){
  vec2 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  #define H(v) hash1(mod(i+v,per)+per*3.7)
  return mix(mix(H(vec2(0,0)),H(vec2(1,0)),f.x), mix(H(vec2(0,1)),H(vec2(1,1)),f.x), f.y);
}
float fbm(vec2 u, float per, int oct){ float a=.5,s=0.,n=0.; for(int i=0;i<oct;i++){ s+=a*vn(u*per,per); n+=a; a*=.5; per*=2.; } return s/n; }
void main(){
  vec2 u = vUv;
  float tooth = fbm(u, 128., 3)*.65 + vn(u*256.,256.)*.35;
  float fibre = fbm(vec2(u.x, u.y), 48., 3);
  o = vec4(smoothstep(.22,.78,tooth), smoothstep(.2,.8,fbm(u,6.,6)), smoothstep(.2,.8,fbm(u+.37,10.,5)), fibre);
}
`;

/* ------------------------------------------------------------------ world */
const WORLD_HEAD = HEAD + /* glsl */`
layout(location=0) out vec4 g0;
layout(location=1) out vec4 g1;
layout(location=2) out vec4 g2;
uniform vec3 uRo; uniform mat3 uCam; uniform float uFov, uAspect, uTime; uniform vec2 uShift;
uniform vec3 uSun; uniform vec3 uPal[10];
uniform vec4 uA, uB;            // live values from the project widgets
uniform vec4 uCols[12];         // voice-lab colonnade: x, height, radius, stress
uniform sampler2D uVideo, uPlate, uPlateZ;
uniform float uFar,uExp;
float bx2(vec2 p, vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
float bx3(vec3 p, vec3 b){ vec3 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.); }
float cyl(vec3 p, float r, float h){ vec2 d=vec2(length(p.xz)-r, abs(p.y)-h); return min(max(d.x,d.y),0.)+length(max(d,0.)); }
float arch(vec2 q, float w, float h){ q.x=abs(q.x); return q.y<h ? q.x-w : length(vec2(q.x,q.y-h))-w; }
void U(inout vec2 a, float d, float m){ if(d<a.x) a=vec2(d,m); }
`;

// Every monument supplies map(p) → (distance, material) and hook(...) for live colour.
// Materials: 1 wall  2 second pigment  3 ground  4 ribbon  5/6/7 screens  8 glow
const MAPS = {
plaza: /* glsl */`
#define STEPS 88
const float P=3.4, XF=3.1;
float ribbon(vec3 p){
  float s=PI/P, A=1.55;
  float x=XF+.45+A*sin(p.z*s), y=2.02+.42*sin(p.z*.52+uTime*.42)+.16*sin(p.z*1.3-uTime*.6);
  vec2 q=vec2(p.x-x,p.y-y); q*=rot(.55*sin(p.z*.46-uTime*.3)+.12);
  return max(bx2(q,vec2(.02,.4)), p.z-10.)*.42;
}
vec2 map(vec3 p){
  vec2 r=vec2(p.y,3.);
  float zc=clamp(round(p.z/P),-9.,2.), z=p.z-P*zc; vec3 q=vec3(p.x-XF,p.y,z);
  float len=max(p.z-2.5*P,-9.5*P-p.z);
  float op=arch(vec2(z,q.y),1.16,2.5);
  float w=max(max(-q.x,q.x-.9),q.y-4.9); w=max(w,-op);
  w=min(w,max(max(abs(op-.15)-.1,abs(q.x)-.08),q.y-4.8));
  w=min(w,max(max(abs(q.y-2.5)-.09,abs(q.x-.1)-.24),-op));
  w=min(w,max(max(abs(q.y-.16)-.2,abs(q.x-.3)-.45),-op));
  float up=max(max(-q.x,q.x-5.),max(4.9-q.y,q.y-8.1));
  float wy=q.y-5.75, win=max(max(arch(vec2(z,wy),.44,.86),-wy),q.x-.75);
  up=max(up,-win);
  up=min(up,max(max(abs(arch(vec2(z,wy),.44,.86)-.1)-.06,abs(q.x)-.06),abs(wy-.6)-.8));
  w=min(w,up);
  w=min(w,max(abs(q.y-4.98)-.13,abs(q.x-.1)-.34));
  w=min(w,max(abs(q.y-8.12)-.12,abs(q.x-.1)-.62));
  w=min(w,max(abs(q.y-7.84)-.17,abs(q.x-.1)-.36));
  float dz=p.z-.42*round(p.z/.42); w=min(w,bx3(vec3(q.x+.3,q.y-7.9,dz),vec3(.17,.1,.11)));
  w=min(w,max(3.5-q.x,q.y-4.9));
  w=max(w,len);
  U(r,w,1.);
  // round tower closing the square
  vec3 c=p-vec3(-1.9,0.,-31.); float rr=length(c.xz);
  if(rr<7.){
    float n=12., a=atan(c.x,c.z), st=2.*PI/n; a-=st*round(a/st);
    float t1=max(max(rr-4.,c.y-6.2),-max(arch(vec2(a*4.,c.y),.72,3.6),2.9-rr));
    float t2=max(max(rr-3.2,c.y-11.),-max(max(arch(vec2(a*3.2,c.y-7.3),.52,2.1),7.3-c.y),2.3-rr));
    float t3=max(max(rr-2.4,c.y-14.6),-max(max(arch(vec2(a*2.4,c.y-11.9),.36,1.3),11.9-c.y),1.7-rr));
    float t=min(t1,min(t2,t3));
    t=min(t,cyl(c-vec3(0,6.25,0),4.3,.2)); t=min(t,cyl(c-vec3(0,11.05,0),3.5,.18)); t=min(t,cyl(c-vec3(0,14.7,0),2.7,.16));
    t=min(t,max((rr-2.4+(c.y-14.8)*.9)*.74,14.8-c.y));
    U(r,t*.9,2.);
  } else U(r,rr-6.,2.);
  U(r,ribbon(p),4.);
  return r;
}
void hook(vec3 p, vec3 n, float m, inout vec3 col, inout float tone, inout float force){}
`,

portals: /* glsl */`
#define STEPS 80
vec3 fpos(int i){ return i==0?vec3(.15,1.42,1.1):i==1?vec3(2.35,2.0,-1.35):vec3(-1.65,2.3,-1.25); }
vec2 fsz(int i){ return i==0?vec2(1.62,.911):i==1?vec2(1.08):vec2(.80,1.422); }
float fyaw(int i){ return i==0?-.07:i==1?-.34:.30; }
vec3 local(int i, vec3 p){
  float s=i==0?uA.x:i==1?uA.y:uA.z;
  vec3 q=p-fpos(i); q.y-=(s-1.)*.55; q.xz*=rot(fyaw(i)+(s-1.)*.9); return q;
}
vec2 map(vec3 p){
  vec2 r=vec2(p.y,3.);
  // apse: concave wall, pilasters, cornice, half dome
  vec3 c=p-vec3(.2,0,.4); float rr=length(c.xz), a=atan(c.x,-c.z), st=PI/9., al=a-st*round(a/st);
  float wall=6.4-rr;
  float ni=max(arch(vec2(al*6.4,c.y-.7),.62,2.7),.7-c.y);
  wall=max(wall,-max(ni,rr-7.1));
  wall=min(wall,max(abs(ni-.11)-.07,6.3-rr));
  float ph=al-st*.5*sign(al); wall=min(wall,max(max(abs(ph*6.2)-.2,6.18-rr),c.y-4.75));
  wall=max(wall,c.y-5.);
  wall=min(wall,max(5.95-rr,abs(c.y-4.95)-.13)); wall=min(wall,max(6.12-rr,abs(c.y-4.7)-.13));
  wall=min(wall,max(6.15-rr,c.y-.42));
  float dome=6.4-length(c-vec3(0,5.05,0));
  float el=atan(c.y-5.05,rr), ce=el-.24*round(el/.24); float cof=max(abs(al*rr)-.16*rr/2.2*1.0,abs(ce*6.)-.5);
  dome=max(dome,5.05-c.y); dome=max(dome,-max(cof,length(c-vec3(0,5.05,0))-6.62));
  wall=min(wall,dome);
  wall=max(wall,c.z-2.4);
  U(r,wall*.8,1.);
  // plinths
  U(r,min(cyl(p-vec3(.3,.09,-.1),4.0,.09),cyl(p-vec3(.3,.22,-.2),3.5,.09)),1.);
  for(int i=0;i<3;i++){
    vec3 q=local(i,p); vec2 s=fsz(i);
    float d=bx2(q.xy,s);
    U(r,max(d,abs(q.z)-.05),5.+float(i));
    float fr=max(abs(d-.03)-.065,abs(q.z)-.11); fr=min(fr,max(abs(d-.12)-.035,abs(q.z)-.06));
    U(r,fr*.95,2.);
    vec3 b=p-vec3(fpos(i).x,0.,fpos(i).z); float ph2=fpos(i).y-s.y-.16;
    U(r,cyl(b-vec3(0,ph2*.5,0),i==0?.9:.55,ph2*.5),1.);
  }
  // the timeline weaves between the three frames
  float x=p.x, z=-.35+1.55*sin(x*1.45+.5), y=1.55+.55*sin(x*.8+uTime*.45)+.12*sin(x*2.1-uTime*.7);
  vec2 q=vec2(p.z-z,p.y-y)*rot(.7*sin(x*.9-uTime*.35));
  U(r,bx2(q,vec2(.02,.27))*.4,4.);
  return r;
}
void hook(vec3 p, vec3 n, float m, inout vec3 col, inout float tone, inout float force){
  if(m>4.5&&m<7.5){
    int i=int(m-4.5); vec3 q=local(i,p); vec2 s=fsz(i);
    vec2 u=q.xy/s; u.x*=(s.x/s.y)/(16./9.); u=u*.5+.5;
    vec3 v=texture(uVideo,u).rgb; v=pow(v,vec3(2.2));
    if(q.z<.03) v*=.25; else force=-1.;
    col=v*.86; tone=dot(v,vec3(.3,.6,.1))*.95;
  }
}
`,

loop: /* glsl */`
#define STEPS 78
const vec3 RC=vec3(0.,2.05,0.); const vec2 RR=vec2(2.35,2.05);
float gate(vec3 p, float w, float h, float H){
  float op=arch(p.xy,w,h);
  float d=max(max(abs(p.x)-w-.62,abs(p.z)-.42),p.y-H); d=max(d,-op);
  d=min(d,max(max(abs(op-.14)-.08,abs(p.z)-.5),p.y-H));
  d=min(d,max(max(max(abs(p.y-h)-.08,abs(p.z)-.54),abs(p.x)-w-.72),-op));
  d=min(d,bx3(p-vec3(0,H,0),vec3(w+.86,.1,.62))); d=min(d,bx3(p-vec3(0,H-.24,0),vec3(w+.72,.1,.52)));
  float dx=p.x-.26*clamp(round(p.x/.26),-floor((w+.6)/.26),floor((w+.6)/.26)); d=min(d,bx3(vec3(dx,p.y-H+.12,p.z),vec3(.07,.06,.57)));
  // attic and pediment
  d=min(d,max(max(abs(p.z)-.36,(p.y-H-.1)*.86+abs(p.x)*.5-(w+.7)*.5),H-p.y));
  d=min(d,max(max(max(abs(p.x)-w-.74,abs(p.z)-.55),p.y-.24),-op));
  return d;
}
vec2 map(vec3 p){
  vec2 r=vec2(p.y+.55,3.);
  float rr=length(p.xz*vec2(.8,1.)); 
  float st=1e3; for(int i=0;i<3;i++){ float f=float(i); st=min(st,max(rr-4.9+f*.42,p.y+.36-f*.18)); }
  U(r,st*.85,1.);
  U(r,gate(p-vec3(-2.35,0,0),.86,1.85,3.55),1.);
  U(r,gate(p-vec3(2.35,0,0),.98,2.35,4.35),2.);
  // one closed band through both arches: feedback returns to the take it came from
  vec3 q=p-RC; vec2 e=q.xz/RR; float a=atan(e.y,e.x), k=length(e);
  float rad=(k-1.)*length(vec2(cos(a),sin(a))*RR), y=q.y-.28*sin(a+.6)-.1*sin(a*3.+uTime*.6);
  vec2 b=vec2(rad,y)*rot(a*1.5+.9+uTime*.10);
  U(r,bx2(b,vec2(.34,.022))*.45,4.);
  // round exedra behind
  vec3 c=p-vec3(0,0,-1.); float R=length(c.xz), an=atan(c.x,-c.z), s2=PI/14., al=an-s2*round(an/s2);
  float ex=max(abs(R-7.6)-.35,p.y-3.1); ex=max(ex,-max(arch(vec2(al*7.3,p.y),.5,1.7),7.7-R-.3));
  ex=min(ex,max(abs(R-7.6)-.5,abs(p.y-3.1)-.12)); ex=max(ex,c.z+1.2);
  U(r,ex*.9,1.);
  return r;
}
void hook(vec3 p, vec3 n, float m, inout vec3 col, inout float tone, inout float force){
  if(m==4.){
    vec2 e=(p-RC).xz/RR; float a=atan(e.y,e.x);
    float d=abs(mod(a-uA.x*2.*PI+PI,2.*PI)-PI);
    float k=exp(-d*d*9.)*uA.y; col=mix(col,uPal[8]*1.25,k); 
    float d2=abs(mod(a-uA.z*2.*PI+PI,2.*PI)-PI); col=mix(col,uPal[1]*1.1,exp(-d2*d2*9.)*uA.w);
  }
}
`,

columns: /* glsl */`
#define STEPS 84
vec2 map(vec3 p){
  vec2 r=vec2(p.y,3.);
  float best=1e3; int bi=0; float lx=-1e3, lh=1., rx=1e3, rh=1.;
  for(int i=0;i<12;i++){
    vec4 c=uCols[i]; float d=max(length(vec2(p.x-c.x,p.z))-c.z*1.6,p.y-c.y-.1);
    if(d<best){best=d;bi=i;}
    if(c.x<=p.x&&c.x>lx){lx=c.x;lh=c.y;} if(c.x>p.x&&c.x<rx){rx=c.x;rh=c.y;}
  }
  vec4 c=uCols[bi]; vec3 q=vec3(p.x-c.x,p.y,p.z); float R=length(q.xz), a=atan(q.x,q.z), h=c.y, w=c.z;
  float sh=w*(1.-.16*q.y/h)-.014*(.5+.5*cos(a*16.))*smoothstep(.32,.4,q.y)*smoothstep(h-.12,h-.2,q.y);
  float d=max(R-sh,q.y-h);
  d=min(d,length(vec2(R-w*1.12,q.y-.24))-.055); d=min(d,length(vec2(R-w*1.2,q.y-.12))-.07);
  d=min(d,bx3(q-vec3(0,.03,0),vec3(w*1.42,.05,w*1.42)));
  d=min(d,max(R-w*(.8+.55*smoothstep(h-.2,h,q.y)),abs(q.y-h+.1)-.1));
  d=min(d,bx3(q-vec3(0,h+.045,0),vec3(w*1.38,.045,w*1.38)));
  U(r,d*.85,c.w>.5?2.:1.);
  // stylobate and rear wall with a blind arcade
  U(r,min(bx3(p-vec3(0,-.02,0),vec3(6.4,.1,.8)),bx3(p-vec3(0,-.1,0),vec3(6.8,.1,1.15))),1.);
  float bz=p.z+3.6, X=p.x-1.9*clamp(round(p.x/1.9),-4.,4.); float op=arch(vec2(X,p.y),.66,2.2);
  float wl=max(max(abs(bz)-.4,p.y-4.3),-max(op,-bz-.12)); wl=min(wl,max(max(abs(op-.12)-.07,abs(bz)-.47),p.y-4.2));
  wl=min(wl,max(abs(p.y-4.35)-.12,abs(bz)-.62)); wl=max(wl,abs(p.x)-9.);
  U(r,wl,1.);
  // the ribbon rests on every column top and sags where the voice pauses
  if(lx<-900.){lx=uCols[0].x-2.4;lh=uCols[0].y+.9;} if(rx>900.){rx=uCols[11].x+2.4;rh=uCols[11].y-.9;}
  float sp=rx-lx, u=clamp((p.x-lx)/sp,0.,1.), hh=mix(lh,rh,u*u*(3.-2.*u))+.13-min(sp*sp*.42,2.2)*u*(1.-u)*4.*.36;
  hh+=.02*sin(p.x*3.-uTime*1.4);
  U(r,bx2(vec2(p.y-hh,p.z-.03*sin(p.x*2.+uTime*.5)),vec2(.018,.3))*.42,4.);
  return r;
}
void hook(vec3 p, vec3 n, float m, inout vec3 col, inout float tone, inout float force){
  if(uB.y>.001){ // the playhead warms every syllable it has already spoken
    float past=smoothstep(uB.x+.12,uB.x-.12,p.x)*uB.y;
    if(m<2.5&&abs(p.z)<.6&&p.y>.1) { col=mix(col,(m>1.5?uPal[6]:uPal[8])*(.35+tone),past*.85); force=max(force,past); }
  }
}
`,

gate: /* glsl */`
#define STEPS 84
const vec3 GC=vec3(0.,2.55,0.);
vec2 map(vec3 p){
  vec2 r=vec2(p.y,3.);
  vec3 q=p-GC; float R=length(q.xy), a=atan(q.y,q.x);
  float wl=max(abs(q.z+.55)-.55,-(R-2.02)); wl=max(wl,p.y-6.4);
  // buttresses and cornice frame the vault
  float bxx=abs(p.x)-3.7; wl=min(wl,max(max(abs(bxx)-.42,abs(q.z)-.5),p.y-6.1)); wl=min(wl,max(max(abs(bxx)-.52,abs(q.z)-.62),p.y-.5));
  wl=min(wl,max(abs(p.y-6.2)-.2,abs(q.z)-.7)); wl=min(wl,max(abs(p.y-5.86)-.09,abs(q.z)-.45));
  U(r,wl,1.);
  // stepped collar with teeth and studs
  float n=36., s=2.*PI/n, al=a-s*round(a/s);
  float co=max(max(R-2.62,1.98-R),abs(q.z)-.16); co=min(co,max(max(R-2.34,1.9-R),abs(q.z)-.3));
  co=min(co,max(max(R-2.8,2.5-R),max(abs(al*2.7)-.12,abs(q.z)-.2)));
  float s2=2.*PI/18., a2=a-s2*round(a/s2); vec3 bt=vec3(R*sin(a2),R*cos(a2)-2.48,q.z-.16); co=min(co,length(bt)-.055);
  U(r,co,2.);
  // eight-blade iris: uA.x is the aperture
  float ap=uA.x, d=-1e3, sw=(1.95-ap)*.55; vec2 iq=q.xy*rot(sw+uTime*.0);
  float bi=0.; for(int i=0;i<8;i++){ float t=float(i)*PI*.25; float e=dot(iq,vec2(cos(t),sin(t))); if(e>d){d=e;bi=float(i);} }
  float side=atan(iq.y,iq.x)-bi*PI*.25; 
  float ir=max(ap-d,R-2.05); float lift=.035*sin(side)*1.4;
  ir=max(ir,abs(q.z+.18+lift)-.045);
  U(r,ir*.75,2.);
  // the spend line runs through the gate until the breaker cuts it
  float amp=1.-uA.y*.75, y=q.y-.2*amp*sin(p.z*1.1-uTime*1.4*amp)+uA.y*.10*max(p.z-.4,0.)*max(p.z-.4,0.)*.6, x=q.x-.34*amp*sin(p.z*.75-uTime*.8*amp);
  vec2 b=vec2(x,y)*rot(p.z*.5+uTime*.2*amp);
  float rb=bx2(b,vec2(.3,.02))*.5; rb=max(rb,mix(-20.-p.z,.42-p.z,smoothstep(.3,.7,uA.y)));
  U(r,rb,4.);
  // light beyond the gate
  U(r,max(6.+p.z,R-7.),8.);
  return r;
}
void hook(vec3 p, vec3 n, float m, inout vec3 col, inout float tone, inout float force){
  float glow=uA.x/1.75;
  if(m==8.){ col=mix(uPal[8],uPal[1],smoothstep(.2,3.,length(p.xy-GC.xy)))*1.35; tone=1.; force=smoothstep(.02,.3,glow); }
  else { // light spilling forward across the floor and the collar
    float g=exp(-length(vec3(p.x,(p.y-1.8)*.7,(p.z-1.)*.55))*.62)*glow; col+=uPal[8]*g*.75; tone=min(1.,tone*.8+g*.9);
  }
  if(m==4.) col=mix(col,uPal[6]*1.2,.35);
}
`,

library: /* glsl */`
#define STEPS 88
vec2 map(vec3 p){
  float sx=sign(p.x), X=abs(p.x)-2.02; const float W=1.62, H=2.35, Q=2.15;
  // two barrel vaults, one wall between them
  float zc=clamp(round((p.z+Q*.5)/Q),-6.,0.), z=p.z+Q*.5-Q*zc;
  float v=arch(vec2(X,p.y),W,H);
  float hall=max(max(v,p.z-1.),-14.5-p.z);
  float solid=max(max(p.z,p.y-5.3),abs(p.x)-4.9);
  // recessed bookcases on both sides of each bay
  float sh=abs(X)-W, rec=max(max(max(sh-.5,-.05-sh),abs(z)-.82),max(p.y-2.2,.3-p.y)); 
  if(abs(p.x)<2.02) rec=max(rec,sh-.16);
  float d=max(solid,-min(hall,max(rec,p.z+.05)));
  // porous wall: only when both corpora share one index
  if(uA.w>.01){ float po=max(max(arch(vec2(z,p.y),.78*uA.w,1.5*uA.w),abs(p.x)-.8),p.z+.1); d=max(d,-po); }
  // ribs
  float rib=max(max(v,-.13-v),abs(abs(z)-Q*.5)-.13); rib=max(rib,p.z-.0); d=min(d,max(rib,-14.5-p.z));
  // shelves
  float shy=p.y-.3-.47*clamp(round((p.y-.3)/.47),0.,4.); float shelf=max(max(abs(shy)-.025,abs(z)-.82),max(sh-.5,-.03-sh)); d=min(d,max(shelf,p.z+.05));
  // facade
  float fz=abs(p.z+.02); d=min(d,max(max(abs(v-.17)-.1,fz-.14),p.y-5.));
  d=min(d,max(max(abs(p.y-H)-.09,fz-.17),max(-v,abs(p.x)-4.9))); d=min(d,max(max(abs(p.y-5.3)-.14,p.z-.34),max(-.6-p.z,abs(p.x)-5.1)));
  d=min(d,max(max(p.y-.24,p.z-.12),max(-v,abs(p.x)-4.9)));
  float op=length(p.xy-vec2(0.,3.9))-.42; d=max(d,-max(op,-.25-p.z)); d=min(d,max(abs(op-.05)-.06,fz-.12));
  vec2 r=vec2(p.y,3.); U(r,d*.92,p.x<0.?1.:2.);
  // style: a cursive line. facts: a taut, ticked rule.
  float fz2=clamp(p.z,-14.,3.);
  vec2 c1=vec2(-2.02+.62*sin(p.z*1.05+uTime*.5)+uA.w*2.3*(.5+.5*sin(p.z*1.1)),1.5+.5*sin(p.z*1.7+uTime*.4)*cos(p.z*.6));
  vec2 b1=(p.xy-c1)*rot(1.1*sin(p.z*.8+uTime*.3)); U(r,max(bx2(b1,vec2(.02,.26)),max(p.z-2.4,-14.-p.z))*.36,4.);
  vec2 c2=vec2(2.02-uA.w*2.3*(.5+.5*sin(p.z*1.1)),1.35); vec2 b2=p.xy-c2;
  float rl=bx2(b2,vec2(.17,.02)); float tz=p.z-.5*round(p.z/.5); rl=min(rl,bx3(vec3(b2,tz),vec3(.24,.055,.035)));
  U(r,max(rl,max(p.z-2.4,-14.-p.z))*mix(1.,.4,uA.w),9.);
  U(r,max(p.z+14.4,max(abs(p.x)-4.7,p.y-4.8)),8.);   // light at the far end, no wider than the building
  return r;
}
void hook(vec3 p, vec3 n, float m, inout vec3 col, inout float tone, inout float force){
  if(m==8.){ col=p.x<0.?uPal[1]:uPal[0]; tone=.98; force=1.; }
  float side=p.x<0.?uA.x:uA.y; float k=smoothstep(.3,-.6,p.z);
  col=mix(col,col*(.7+.9*side),k); tone=clamp(tone+(side-.4)*.16*k,0.,1.);
  if(m!=4.&&m!=9.&&m!=8.) col=mix(col,vec3(.16,.11,.07)*(.4+tone*1.4),uA.w*.62*k);
}
`,

tempietto: /* glsl */`
#define STEPS 84
vec2 map(vec3 p){
  vec2 r=vec2(p.y+.02,3.);
  float R=length(p.xz), a=atan(p.x,p.z), st=1e3;
  // seven rings of steps: one for each deploy
  for(int i=0;i<7;i++){ float f=float(i); st=min(st,max(R-5.6+f*.42,p.y-.2-f*.2)); }
  U(r,st*.9,1.);
  float y=p.y-1.4;
  const float n=10.; float s=2.*PI/n, al=a-s*(floor(a/s)+.5); vec2 c=vec2(R*sin(al),R*cos(al)-2.12);
  float cr=length(c), w=.19*(1.-.05*y);
  float co=max(cr-w-.0+.01*cos(atan(c.x,c.y)*14.),y-2.5); co=min(co,length(vec2(cr-.21,y-.08))-.06); co=min(co,max(cr-.29,y-.05));
  co=min(co,max(cr-.19-.12*smoothstep(2.3,2.5,y),abs(y-2.42)-.1)); co=min(co,max(max(abs(c.x),abs(c.y))-.3,abs(y-2.54)-.05));
  float en=max(max(R-2.46,1.72-R),abs(y-2.78)-.2); en=min(en,max(R-2.62,abs(y-3.03)-.07));
  float a3=a-(2.*PI/48.)*round(a/(2.*PI/48.)); en=min(en,max(max(abs(a3*2.5)-.06,abs(R-2.5)-.07),abs(y-2.92)-.05));
  // drum with one door, then a ribbed dome
  float dr=max(R-1.42,y-3.9), door=max(max(arch(vec2(p.x,y),.56,1.45),-p.z),y-3.); dr=max(dr,-max(door,.5-R)); dr=min(dr,max(max(abs(door-.1)-.06,abs(R-1.42)-.09),max(-p.z,y-2.6)));
  float an=a-s*round(a/s); dr=max(dr,-max(max(arch(vec2(an*1.42,y-3.2),.17,.3),3.2-y),1.25-R));
  dr=min(dr,max(R-1.58,abs(y-3.95)-.07));
  vec3 q=vec3(p.x,y-3.95,p.z); float dm=max(length(q*vec3(1,.92,1))-1.46-.035*smoothstep(.86,1.,cos(a*n)),-q.y);
  dm=min(dm,cyl(q-vec3(0,1.75,0),.2,.24)); dm=min(dm,max((length(q.xz)-.27+(q.y-1.98)*.75)*.8,1.98-q.y));
  float d=min(min(co,en),min(dr,dm));
  U(r,d*.85,2.);
  U(r,max(max(st-.035,abs(p.x)-.52),-p.z)*.9,4.);           // the runner climbs straight to the door
  U(r,max(max(abs(p.x)-.5,abs(p.z-.55)-.03),max(-y,y-2.)),8.);
  float bk=length(p.xz-vec2(0,-2.)); float s3=PI/16., a4=atan(p.x,-p.z-2.); a4-=s3*round(a4/s3);
  float ex=max(abs(bk-11.)-.4,p.y-4.); ex=max(ex,-max(arch(vec2(a4*10.6,p.y),.72,2.1),10.9-bk)); ex=min(ex,max(abs(bk-11.)-.6,abs(p.y-4.)-.14)); ex=max(ex,p.z+3.);
  U(r,ex*.9,1.);
  return r;
}
void hook(vec3 p, vec3 n, float m, inout vec3 col, inout float tone, inout float force){
  if(m==8.){ col=uPal[8]*(1.1+.5*uA.y); tone=1.; force=uA.y; }
  float R=length(p.xz); float i=clamp(floor((5.6-R)/.42),0.,6.);
  if(m==1.&&R<5.62&&p.y<1.5){ float on=smoothstep(i,i+1.,uA.x); vec3 k=mix(uPal[8],uPal[9],i/6.); col=mix(col,k*(.35+tone*.9),on*.95); force=max(force,on); }
}
`,
};

// Shared tail: march, normal, soft shadow, ambient occlusion, G-buffer.
const WORLD_TAIL = /* glsl */`
vec3 nrm(vec3 p, float e){ vec2 k=vec2(1,-1)*e; return normalize(k.xyy*map(p+k.xyy).x+k.yyx*map(p+k.yyx).x+k.yxy*map(p+k.yxy).x+k.xxx*map(p+k.xxx).x); }
float shadow(vec3 o, vec3 d){ float r=1., t=.05; for(int i=0;i<30;i++){ float h=map(o+d*t).x; r=min(r,9.*h/t); t+=clamp(h,.05,1.4); if(r<.01||t>26.) break; } return clamp(r,0.,1.); }
float occ(vec3 p, vec3 n){ float s=0., w=1.; for(int i=1;i<=4;i++){ float h=.13*float(i)*float(i)*.6; s+=(h-map(p+n*h).x)*w; w*=.62; } return clamp(1.-1.15*s,0.,1.); }
vec2 proj(vec3 v, vec3 rd){ vec3 c=v*uCam; vec3 r=rd*uCam; vec2 d=c.xy-r.xy/r.z*c.z; return length(d)>1e-4?normalize(d):vec2(1,0); }
void main(){
  vec2 p=(vUv*2.-1.)*vec2(uAspect,1.)+uShift;
  vec3 rd=normalize(uCam*vec3(p*uFov,1.));
  float t=.15; vec2 h=vec2(1.,0.); bool hit=false;
  for(int i=0;i<STEPS;i++){ h=map(uRo+rd*t); if(h.x<.0009*t){hit=true;break;} t+=h.x*.94; if(t>uFar) break; }
  if(!hit&&t<uFar&&h.x<.02*t) hit=true;
  if(!hit){
    float y=clamp(rd.y*1.5+.12,0.,1.);
    float sw=sin(p.x*2.3+p.y*4.)*.5+sin(p.x*5.1-p.y*3.1+2.)*.3;
    g0=vec4(0.,0.,0.,uFar); g1=vec4(mix(uPal[1],uPal[0],smoothstep(0.,.75,y+.05*sw)),mix(.95,.72,y));
    g2=vec4(1.,0.,normalize(vec2(1.,.35*sw))); return;
  }
  vec3 pos=uRo+rd*t; vec3 n=nrm(pos,.0012*t+.0006); float m=h.y;
  if(dot(n,rd)>0.) n=-n;
  float ndl=dot(n,uSun), sh=ndl>0.?shadow(pos+n*.02,uSun):0., ao=occ(pos,n);
  float key=max(ndl,0.)*sh, sky=.5+.5*n.y, bou=max(0.,.4-.6*n.y)*max(0.,.5+.5*dot(n,-uSun));
  float k=smoothstep(.02,.72,key);
  vec3 lit,sha; float al=.95*uExp;
  if(m<1.5){lit=uPal[2];sha=uPal[3];} else if(m<2.5){lit=uPal[8];sha=uPal[9];al=.86*uExp;}
  else if(m<3.5){lit=uPal[4];sha=uPal[5];al=.93*uExp;} else if(m<4.5){lit=uPal[6];sha=uPal[7];al=.6; k=max(k,.35+.4*abs(dot(n,uSun)));}
  else {lit=uPal[8];sha=uPal[7];al=.75; k=max(k,.4);}
  vec3 col=mix(sha*(.45+.75*ao)+sky*ao*uPal[1]*.10,lit*(.72+.34*key),k)+bou*uPal[4]*.10*ao;
  float tone=clamp((.1+.30*sky*ao+.14*ao+.62*key)*al,0.,1.);
  float force=(m>3.5&&m<4.5)||m>8.5?1.:0.; hook(pos,n,m,col,tone,force);
  float fog=1.-exp(-max(t-14.,0.)*.03); tone=mix(tone,.93,fog*.75); col=mix(col,mix(uPal[1],uPal[0],.2),fog*.55);
  vec3 T=abs(n.y)>.75?vec3(1.,0.,.25):normalize(cross(n,vec3(0,1,0)));
  g0=vec4(n,t); g1=vec4(max(col,0.),tone);
  g2=vec4(clamp(t*dot(rd,uCam[2])/uFar,0.,1.),force,proj(T,rd));
}
`;

// The last room is not raymarched: it is the Cycles 85 mm plate, relit in 2.5D from its depth map.
const PLATE = WORLD_HEAD + /* glsl */`
void main(){
  vec2 p=(vUv*2.-1.)*vec2(uAspect,1.)+uShift; vec2 u=p*uFov; u.x/=16./9.; u=u*.5+.5;
  vec2 par=uRo.xy*.02; float z=0.; vec2 v=u;
  for(int i=0;i<5;i++){ z=texture(uPlateZ,clamp(v,.002,.998)).r; v=u-par*(z-.55); }
  v=clamp(v,.002,.998);
  vec3 c=pow(texture(uPlate,v).rgb,vec3(2.2)); vec2 e=vec2(.0022,0.);
  #define LU(o) dot(texture(uPlate,v+o).rgb,vec3(.3,.59,.11))
  float l=LU(vec2(0)), gx=LU(e.xy)-LU(-e.xy), gy=LU(e.yx)-LU(-e.yx);
  vec2 g=vec2(gx,gy); vec2 dir=length(g)>.03?normalize(vec2(-g.y,g.x)):normalize(vec2(1.,.3*sin(v.x*9.+v.y*5.)));
  g0=vec4(normalize(vec3(-g*2.6,1.)),6.-3.*z); g1=vec4(min(c*.98+.008,.88),pow(smoothstep(.0,.80,l),.62));
  g2=vec4(clamp((1.-z)*.55+.12,0.,1.),0.,dir);
}
`;

export const worldShader = (name) => name === 'plate' ? PLATE : WORLD_HEAD + MAPS[name] + WORLD_TAIL;
export const WORLDS = Object.keys(MAPS).concat('plate');

/* ------------------------------------------------------------------ paint: brush dabs */
export const PAINT = HEAD + /* glsl */`
layout(location=0) out vec4 o;
uniform sampler2D tG1, tG2, tNoise; uniform vec2 uRes; uniform float uScale; uniform vec3 uPal[10];
void dabs(inout vec4 acc, vec2 px, float s, float seed, float fine){
  vec2 ci=floor(px/s); float best=-1.; vec4 bc=vec4(0.); float ba=0.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 c=ci+vec2(x,y); vec4 h=hash4(c+seed), h2=hash4(c*1.7+seed+9.1);
    if(h2.x<best) continue;
    vec2 ctr=(c+.5+(h.xy-.5)*.86)*s, cu=ctr/uRes;
    vec4 a1=texture(tG1,cu), a2=texture(tG2,cu); vec2 d=normalize(a2.zw+1e-4);
    float ang=(h.z-.5)*.85+(h.w>.84?1.5:0.); d*=rot(ang);
    if(fine>0.){ // finer brushes only go where the picture has detail
      vec3 b1=texture(tG1,cu+d*s*.9/uRes).rgb-a1.rgb, b2=texture(tG1,cu+vec2(-d.y,d.x)*s*.9/uRes).rgb-a1.rgb;
      if(dot(abs(b1)+abs(b2),vec3(1.))<fine*(.6+h2.y)) continue;
    }
    vec2 q=px-ctr; q=vec2(dot(q,d),dot(q,vec2(-d.y,d.x)))/s;
    float br=texture(tNoise,vec2(q.x*.035+h.x*5.,q.y*.32+h.y*3.)).b, br2=texture(tNoise,vec2(q.x*.05+h.y*5.,q.y*1.1+h.x*3.)).r;
    float e=pow(pow(abs(q.x)/1.14,3.)+pow(abs(q.y)/.42,3.),1./3.)+(br-.5)*.55*smoothstep(-.2,1.1,q.x)+(br2-.5)*.18;
    float a=1.-smoothstep(.86,1.,e); if(a<.3) continue;
    float lip=smoothstep(.55,.86,e)*.26, hgt=(.30+.62*br+.42*br2+lip)*a;
    vec3 col=a1.rgb*(1.+(h2.z-.5)*.34); // broken colour: neighbouring pigments creep in
    vec3 other=h2.w<.33?uPal[8]:h2.w<.66?uPal[3]:uPal[1]; col=mix(col,other*(.35+a1.a*.8),.10+.12*h2.y*h2.y);
    col*=.86+.28*br2;
    best=h2.x; bc=vec4(col,hgt); ba=smoothstep(.3,.62,a);
  }
  acc=mix(acc,vec4(bc.rgb,bc.a+acc.a*.22),ba);
}
void main(){
  vec2 px=vUv*uRes; vec4 a=vec4(texture(tG1,vUv).rgb,.2);
  dabs(a,px,46.*uScale,1.3,0.); dabs(a,px,27.*uScale,41.7,0.); dabs(a,px,15.*uScale,83.1,.22); dabs(a,px,8.5*uScale,17.9,.55);
  o=a;
}
`;

/* ------------------------------------------------------------------ trail: where the brush has been */
export const TRAIL = HEAD + /* glsl */`
layout(location=0) out vec4 o;
uniform sampler2D tTrail; uniform vec4 uSeg; uniform float uAspect, uInk, uDecay, uRad;
void main(){
  float v=texture(tTrail,vUv).r; v=max(0.,v*uDecay-.0012);
  vec2 k=vec2(uAspect,1.), p=vUv*k, a=uSeg.xy*k, b=uSeg.zw*k, ab=b-a;
  float h=clamp(dot(p-a,ab)/max(dot(ab,ab),1e-6),0.,1.), d=length(p-a-ab*h);
  v=max(v,uInk*smoothstep(uRad,uRad*.15,d)); o=vec4(v,0.,0.,1.);
}
`;

/* ------------------------------------------------------------------ sheet: paper + graphite + chalk + impasto */
export const SHEET = HEAD + /* glsl */`
layout(location=0) out vec4 o;
uniform sampler2D tG0,tG1,tG2,tPaint,tTrail,tNoise,tPrev,uVideo;
uniform vec2 uRes,uGRes,uShift; uniform float uDpr,uTime,uBoil,uAspect,uFov,uFlat,uFar;
uniform vec3 uRo; uniform mat3 uCam; uniform vec3 uPal[10];
uniform vec3 uPaper,uInkC,uChalk; uniform float uNight,uReveal,uCover,uCourse,uSpacing,uWet;
uniform vec4 uClear; uniform float uFeather,uHead; uniform vec2 uFocal,uVP,uSeed;
uniform vec4 uWave[3]; uniform float uMix; uniform vec3 uMixO;
float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }

// One family of pencil lines. Spacing stays constant on screen while the lines converge in perspective:
// c is a world-space coordinate, and every other line fades as it halves in density.
float strokes(float c, float al, float amt, float px, float vis, float seed){
  vec2 gc=vec2(dFdx(c),dFdy(c)); float w=max(length(gc),1e-6);
  float L=log2(px*w), f=floor(L), k=L-f, s=exp2(f);
  float wob=(texture(tNoise,vec2(al*.013+seed,seed*3.1+uBoil*.17)).g-.5)*1.5;
  float x=c/s+wob*.42, id=floor(x+.5), d=abs(x-id)*s/w;
  float odd=mod(id,2.), keep=1.-odd*smoothstep(.25,.95,k);
  float rn=hash1(vec2(id,seed+floor(L)*7.));
  float br=texture(tNoise,vec2(al*.0045+rn*9.,rn*5.+uBoil*.07)).g;
  float a=amt*keep*smoothstep(rn*.75,rn*.75+.3,vis)*smoothstep(.0,.42,amt*1.25-br*.55+.12);
  float lw=(.32+.95*a+.35*(br-.5))*uDpr;
  return a*(1.-smoothstep(lw-.55*uDpr,lw+.75*uDpr,d));
}
float edge(vec2 u, vec2 e){
  vec4 a=texture(tG0,u+e), b=texture(tG0,u-e), c=texture(tG0,u+vec2(e.x,-e.y)), d=texture(tG0,u+vec2(-e.x,e.y));
  float t=min(min(a.w,b.w),min(c.w,d.w)), dz=(abs(a.w-b.w)+abs(c.w-d.w))/(t*.10+.06);
  float dn=length(a.xyz-b.xyz)+length(c.xyz-d.xyz);
  return clamp(smoothstep(.5,1.6,dz)+smoothstep(.55,1.35,dn)*.85,0.,1.);
}
void main(){
  vec2 px=vUv*uRes; vec2 css=px/uDpr;
  vec4 nz=texture(tNoise,css/512.), nl=texture(tNoise,css/1900.+.13+uSeed), ng=texture(tNoise,css/230.+.7);
  float grain=nz.r*.6+ng.r*.4;
  vec4 G0=texture(tG0,vUv), G1=texture(tG1,vUv); vec2 ge=.62/uGRes; float force=.25*(texture(tG2,vUv+ge).y+texture(tG2,vUv-ge).y+texture(tG2,vUv+vec2(ge.x,-ge.y)).y+texture(tG2,vUv+vec2(-ge.x,ge.y)).y), on=smoothstep(.35,.65,force), scr=smoothstep(.35,.65,-force);
  vec2 pp=(vUv*2.-1.)*vec2(uAspect,1.)+uShift; vec3 rd=normalize(uCam*vec3(pp*uFov,1.));
  vec3 n=G0.xyz; float t=G0.w; bool sky=t>uFar*.96; vec3 pos=uFlat>.5?vec3(css*.012,0.):uRo+rd*t;

  /* where the sheet stays bare: around the text, under the header, along the margins */
  vec2 cc=vec2(css.x,uRes.y/uDpr-css.y); // y down, css px
  vec2 hs=.5*(uClear.zw-uClear.xy), ce=.5*(uClear.zw+uClear.xy), dd=abs(cc-ce)-hs;
  float sd=length(max(dd,0.))+min(max(dd.x,dd.y),0.);
  float rag=(nl.g-.5)*.9+(nz.b-.5)*.45;
  float bare=smoothstep(0.,1.,sd/uFeather+rag*.7-.16)*smoothstep(4.,34.,sd);
  bare*=smoothstep(0.,1.,(cc.y-uHead)/90.+rag*1.5);
  float draw=bare;

  /* paper */
  vec3 col=uPaper*(1.+(grain-.5)*.075+(nz.a-.5)*.05+(nl.b-.5)*.03);
  float D=1.-G1.a; if(uNight>.5) D=smoothstep(.04,.95,G1.a);
  if(sky&&uFlat<.5) D*=uNight>.5?.25:.7;

  /* graphite */
  vec3 an=abs(n); vec2 q; vec2 dA,dB,dC;
  if(uFlat>.5||sky){ q=css*.012; dA=normalize(vec2(.62,1.)); dB=normalize(vec2(-.75,.8)); dC=normalize(vec2(1.,.12)); }
  else if(an.y>an.x&&an.y>an.z){ q=pos.xz; dA=vec2(1.,.02); dB=normalize(vec2(.35,1.)); dC=normalize(vec2(1.,-.8)); }
  else if(an.x>an.z){ q=pos.zy; dA=normalize(vec2(.85,1.)); dB=normalize(vec2(-.9,1.)); dC=vec2(1.,.03); }
  else { q=pos.xy; dA=normalize(vec2(.85,1.)); dB=normalize(vec2(-.8,1.)); dC=vec2(1.,.03); }
  float rv=uReveal*1.35-.35*nl.g; float vis=clamp(draw*1.25,0.,1.);
  #define AL(d) (dot(q,vec2(-d.y,d.x))/max(length(vec2(dFdx(dot(q,vec2(-d.y,d.x))),dFdy(dot(q,vec2(-d.y,d.x))))),1e-6))
  float g=0., spc=uSpacing*uDpr;
  g=max(g,strokes(dot(q,dA),css.x*.8+css.y*.5,smoothstep(.10,.50,D)*smoothstep(.0,.35,rv),spc,vis,1.));
  g=1.-(1.-g)*(1.-.92*strokes(dot(q,dB),css.x*.5-css.y*.8,smoothstep(.40,.72,D)*smoothstep(.25,.6,rv),spc,vis,2.));
  g=1.-(1.-g)*(1.-.9*strokes(dot(q,dC),css.x+css.y*.1,smoothstep(.62,.93,D)*smoothstep(.45,.85,rv),spc*.82,vis,3.));
  float tooth=smoothstep(.12,.62,grain+.28);
  float smudge=D*D*.30*vis*smoothstep(.5,1.,rv);
  g=clamp(g*mix(.55,1.,tooth)*.94+smudge*(.6+.6*grain),0.,1.);

  /* open ground pales toward the horizon, where strokes and contours would otherwise pile up into a black band */
  float gz=(!sky&&uFlat<.5&&an.y>.7)?smoothstep(.015,.10,abs(rd.y)):1.; g*=mix(.16,1.,gz);

  /* masonry joints, computed at full resolution from the reconstructed position */
  if(uFlat<.5&&!sky&&abs(force)<.4&&an.y<.7){
    float cw=q.y/uCourse, f=max(fwidth(cw),1e-5); float ln=1.-smoothstep(.5,1.6,abs(cw-floor(cw+.5))/f);
    float row=floor(cw), cv=q.x/(uCourse*2.1)+.5*mod(row,2.), fv=max(fwidth(cv),1e-5); ln=max(ln,1.-smoothstep(.5,1.6,abs(cv-floor(cv+.5))/fv));
    g=max(g,ln*.34*vis*smoothstep(.16,.03,f)*smoothstep(.3,.8,rv)*(.5+.8*nz.g));
  }
  /* contours: two loose passes, slightly out of register, like a searching pencil */
  vec2 e=1.05/uGRes; vec2 wb=(vec2(texture(tNoise,css/420.+uBoil*.031).g,texture(tNoise,css/390.-uBoil*.027+.4).b)-.5);
  float ed=edge(vUv+wb*2.6*uDpr/uRes,e); ed=max(ed*.95,edge(vUv-wb.yx*6.*uDpr/uRes,e)*.42);
  g=max(g,ed*vis*smoothstep(.05,.4,rv)*mix(.62,1.,tooth)*mix(.3,1.,gz));

  /* setting-out lines run past the drawing, toward the vanishing point */
  vec2 vp=(vUv-uVP)*vec2(uAspect,1.); float va=atan(vp.y,vp.x)*24./PI, vr=length(vp);
  float vl=(1.-smoothstep(.4,1.3,abs(va-floor(va+.5))/max(fwidth(va),1e-5)))*smoothstep(.05,.3,vr);
  vl*=smoothstep(.45,.75,texture(tNoise,vec2(floor(va+.5)*.37,vr*.35)).g); if(uFlat>.5) vl=0.;
  g=max(g,vl*.10*smoothstep(0.,.5,rv)*(1.-.75*(1.-bare)));

  col=mix(col,uInkC,g*.90);
  /* chalk heightening on toned paper */
  float hi=uNight>.5?0.:smoothstep(.80,.97,G1.a)*(sky?.35:1.)*vis*smoothstep(.7,1.,rv);
  float ch=strokes(dot(q,dA)+.004,css.x*.8+css.y*.5,hi,spc*.8,vis,5.);
  col=mix(col,uChalk,clamp(ch*.85+hi*.32,0.,1.)*smoothstep(.2,.7,grain)*(1.-g));

  /* how much of the sheet has been painted */
  vec4 P=texture(tPaint,vUv); vec2 au=vUv*vec2(uAspect,1.);
  float fb=texture(tNoise,css/900.+uSeed+vec2(uTime*.0025,-uTime*.0018)).g, fb2=nl.b;
  float dist=length((vUv-uFocal)*vec2(uAspect,1.15));
  float cov=uCover*1.9-dist*1.35+(fb-.5)*.80;
  cov=max(cov,texture(tTrail,vUv).r*1.25);
  float ridge=0., front=0.;
  for(int i=0;i<3;i++){ vec4 w=uWave[i]; if(w.w<=0.) continue;
    float r=length(au-w.xy*vec2(uAspect,1.))+(fb-.5)*.22+(nz.b-.5)*.05+(P.a-.5)*.03, R=w.z*1.05;
    float age=max(w.z-r,0.); cov=max(cov,w.w*smoothstep(0.,.03,R-r)*(1.55-age*.62)-.0);
    float b=exp(-pow((R-r-.012)/.016,2.))*w.w; ridge=max(ridge,b); front=max(front,b);
  }
  cov=max(cov,on*1.2*smoothstep(.2,.9,rv));          // the ribbon, and whatever a widget has claimed, is always in colour
  cov*=smoothstep(.02,.34,draw);
  cov=min(cov,mix(1.3,cov,step(1.,uReveal))*1.);
  float ph=clamp(P.a,.2,1.)-.6; float pm=smoothstep(.46,.53,cov+(fb2-.5)*.34+(nz.g-.5)*.22+ph*.34)*smoothstep(.26,.40,cov)*smoothstep(.14,.24,draw+ph*.12);
  pm=max(pm,on*smoothstep(.2,.9,rv)*smoothstep(.12,.4,draw));

  if(pm>.002){
    vec3 pc=P.rgb;
    pc=mix(pc,G1.rgb*(.78+.5*P.a),.55*on); pc=mix(pc,G1.rgb,.78*scr); if(uFlat>.5) pc=mix(pc,G1.rgb*(.72+.5*P.a),.66);                      // screens keep their picture readable
    vec2 d1=vec2(1.4/uRes.x*uDpr,0.), d2=vec2(0.,1.4/uRes.y*uDpr);
    float hx=texture(tPaint,vUv+d1).a-texture(tPaint,vUv-d1).a, hy=texture(tPaint,vUv+d2).a-texture(tPaint,vUv-d2).a;
    float mx=dFdx(pm),my=dFdy(pm);
    vec3 N=normalize(vec3(-(hx*1.5+mx*1.6),-(hy*1.5+my*1.6),1.)); vec3 Ld=normalize(vec3(-.55,.62,.62));
    float dl=max(dot(N,Ld),0.), base=Ld.z, sp=pow(max(dot(N,normalize(Ld+vec3(0,0,1))),0.),46.);
    pc*=.52+.48*dl/base+.12*(P.a-.5);
    pc=mix(pc,uPal[6]*(1.+.3*N.x),front*.8);
    pc+=sp*uWet*(.12+.5*front+.12*lum(P.rgb));
    vec2 so=vec2(2.4,-2.8)*uDpr/uRes; col*=1.-.30*pm*(1.-pm)*3.;       // thickness casts onto the sheet
    col=mix(col,pc,pm);
  }

  /* change of scene: the new sheet arrives behind the wave, the old one is only a photograph of itself */
  if(uMix<1.){
    float r=length(au-uMixO.xy*vec2(uAspect,1.))+(fb-.5)*.26+(P.a-.5)*.05, R=uMix*(uAspect+.75), a=smoothstep(-.004,.006,R-r);
    float b=exp(-pow((R-r-.015)/.022,2.));
    vec3 pv=texture(tPrev,vUv).rgb; col=mix(pv,col,a); 
    vec3 rc=mix(uPal[6],uPal[8],smoothstep(.3,.7,fb2))*(.72+.6*P.a); float keep=b*smoothstep(.02,.3,draw)*(1.-smoothstep(.8,1.,uMix));
    col=mix(col,rc,keep*.95);
  }
  o=vec4(col,1.);
}
`;

/* ------------------------------------------------------------------ varnish: refractive dispersion */
export const VARNISH = {
  uniforms: { tDiffuse: { value: null }, uAspect: { value: 1 }, uPointer: { value: [0, 0, 0, 0] }, uRing: { value: [0, 0, 0, 0] }, uDisperse: { value: 0 }, uLens: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: /* glsl */`
uniform sampler2D tDiffuse; uniform float uAspect,uDisperse,uLens; uniform vec4 uPointer,uRing; varying vec2 vUv;
void main(){
  vec2 k=vec2(uAspect,1.), p=vUv*k, off=vec2(0.);
  vec2 a=p-uRing.xy*k; float r=length(a), b=exp(-pow((r-uRing.z)/.05,2.))*uRing.w; off+=a/max(r,1e-3)*b*.011;
  vec2 c=p-uPointer.xy*k; float d=length(c), l=smoothstep(.13,.0,d); off+=(-c*.10*l*uLens)-uPointer.zw*l*.05;
  vec2 fr=(vUv-.5)*uDisperse*.0016; off/=k;
  vec3 col; col.r=texture2D(tDiffuse,vUv+off*1.35+fr).r; col.g=texture2D(tDiffuse,vUv+off).g; col.b=texture2D(tDiffuse,vUv+off*.65-fr).b;
  gl_FragColor=vec4(col,1.);
}`
};
