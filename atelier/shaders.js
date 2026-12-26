/*
 * GLSL ES 3.00 for the frontispiece: one arcade, drawn in graphite and painted over in oil.
 *
 *   Baked once, whenever the sheet changes size:
 *     NOISE      a 512² tile: paper tooth, fbm, bristles
 *     WORLD      raymarch the square into a G-buffer
 *                  g0 normal.xyz, distance   g1 pigment, tone   g2 painted?, stroke direction
 *     PAINT      lay four sizes of brush dab over the G-buffer (colour + height)
 *     LAYERS     full-resolution hatching, paper, lit oil and its relief, packed into four RGBA8 layers
 *     DEPTH      a small blurred nearness map, used to lean the layers with the pointer
 *   Drawn per frame, and only while something moves:
 *     TRAIL      a 320 × 200 ping-pong buffer that remembers where the brush has been
 *     COMPOSITE  eight texture reads per pixel: reveal the hatching, wet the oil, light the relief
 */

const VERSION = '#version 300 es\n';
// One triangle that covers the target. No vertex buffers.
export const VERT = VERSION + /* glsl */`
out vec2 vUv;
void main(){ vUv = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(vUv*2.-1., 0., 1.); }
`;

const HEAD = VERSION + /* glsl */`
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 vUv;
#define PI 3.14159265359
float hash1(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec4 hash4(vec2 p){ vec4 q = fract(vec4(p.xyxy)*vec4(.1031,.1030,.0973,.1099)); q += dot(q, q.wzxy+33.33); return fract((q.xxyz+q.yzzw)*q.zywx); }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
`;
// Layers are larger than the canvas by a margin, so leaning them never runs past an edge.
const SHEET_UV = /* glsl */`uniform vec4 uExt; // layer size / canvas size, margin / canvas size
vec2 sheet(vec2 v){ return v*uExt.xy-uExt.zw; }
`;

/* ------------------------------------------------------------------ noise tile */
export const NOISE = HEAD + /* glsl */`
out vec4 o;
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

/* ------------------------------------------------------------------ world: the square, with a ribbon through the arcade */
export const WORLD = HEAD + SHEET_UV + /* glsl */`
layout(location=0) out vec4 g0;
layout(location=1) out vec4 g1;
layout(location=2) out vec4 g2;
uniform vec3 uRo, uSun, uPal[10]; uniform mat3 uCam; uniform float uFov, uAspect, uTime, uFar; uniform vec2 uShift; uniform int uZero;
#define STEPS 88
float bx2(vec2 p, vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
float bx3(vec3 p, vec3 b){ vec3 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.); }
float cyl(vec3 p, float r, float h){ vec2 d=vec2(length(p.xz)-r, abs(p.y)-h); return min(max(d.x,d.y),0.)+length(max(d,0.)); }
float arch(vec2 q, float w, float h){ q.x=abs(q.x); return q.y<h ? q.x-w : length(vec2(q.x,q.y-h))-w; }
void U(inout vec2 a, float d, float m){ if(d<a.x) a=vec2(d,m); }
// map(p) returns (distance, material). Materials: 1 wall  2 second pigment  3 ground  4 ribbon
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
// Four taps in a loop the compiler can't unroll: map() is inlined once here, not four times. That matters on Direct3D.
vec3 nrm(vec3 p, float e){ vec3 n=vec3(0.); for(int i=min(uZero,0);i<4;i++){ vec3 k=.5773*(2.*vec3(((i+3)>>1)&1,(i>>1)&1,i&1)-1.); n+=k*map(p+k*e).x; } return normalize(n); }
float shadow(vec3 o, vec3 d){ float r=1., t=.05; for(int i=min(uZero,0);i<30;i++){ float h=map(o+d*t).x; r=min(r,9.*h/t); t+=clamp(h,.05,1.4); if(r<.01||t>26.) break; } return clamp(r,0.,1.); }
float occ(vec3 p, vec3 n){ float s=0., w=1.; for(int i=min(uZero,0)+1;i<=4;i++){ float h=.13*float(i)*float(i)*.6; s+=(h-map(p+n*h).x)*w; w*=.62; } return clamp(1.-1.15*s,0.,1.); }
vec2 proj(vec3 v, vec3 rd){ vec3 c=v*uCam; vec3 r=rd*uCam; vec2 d=c.xy-r.xy/r.z*c.z; return length(d)>1e-4?normalize(d):vec2(1,0); }
void main(){
  vec2 p=(sheet(vUv)*2.-1.)*vec2(uAspect,1.)+uShift;
  vec3 rd=normalize(uCam*vec3(p*uFov,1.));
  float t=.15; vec2 h=vec2(1.,0.); bool hit=false;
  for(int i=min(uZero,0);i<STEPS;i++){ h=map(uRo+rd*t); if(h.x<.0009*t){hit=true;break;} t+=h.x*.94; if(t>uFar) break; }
  if(!hit&&t<uFar&&h.x<.02*t) hit=true;
  if(!hit){
    float y=clamp(rd.y*1.5+.12,0.,1.);
    float sw=sin(p.x*2.3+p.y*4.)*.5+sin(p.x*5.1-p.y*3.1+2.)*.3;
    g0=vec4(0.,0.,0.,uFar); g1=vec4(mix(uPal[1],uPal[0],smoothstep(0.,.75,y+.05*sw)),mix(.95,.72,y));
    g2=vec4(0.,0.,normalize(vec2(1.,.35*sw))); return;
  }
  vec3 pos=uRo+rd*t; vec3 n=nrm(pos,.0012*t+.0006); float m=h.y;
  if(dot(n,rd)>0.) n=-n;
  float ndl=dot(n,uSun), sh=ndl>0.?shadow(pos+n*.02,uSun):0., ao=occ(pos,n);
  float key=max(ndl,0.)*sh, sky=.5+.5*n.y, bou=max(0.,.4-.6*n.y)*max(0.,.5+.5*dot(n,-uSun));
  float k=smoothstep(.02,.72,key);
  vec3 lit,sha; float al=.95;
  if(m<1.5){lit=uPal[2];sha=uPal[3];} else if(m<2.5){lit=uPal[8];sha=uPal[9];al=.86;}
  else if(m<3.5){lit=uPal[4];sha=uPal[5];al=.93;} else {lit=uPal[6];sha=uPal[7];al=.6; k=max(k,.35+.4*abs(dot(n,uSun)));}
  vec3 col=mix(sha*(.45+.75*ao)+sky*ao*uPal[1]*.10,lit*(.72+.34*key),k)+bou*uPal[4]*.10*ao;
  float tone=clamp((.1+.30*sky*ao+.14*ao+.62*key)*al,0.,1.);
  float fog=1.-exp(-max(t-14.,0.)*.03); tone=mix(tone,.93,fog*.75); col=mix(col,mix(uPal[1],uPal[0],.2),fog*.55);
  vec3 T=abs(n.y)>.75?vec3(1.,0.,.25):normalize(cross(n,vec3(0,1,0)));
  g0=vec4(n,t); g1=vec4(max(col,0.),tone); g2=vec4(m>3.5?1.:0.,0.,proj(T,rd));
}
`;

/* ------------------------------------------------------------------ paint: brush dabs */
export const PAINT = HEAD + /* glsl */`
layout(location=0) out vec4 o;      // colour, height
layout(location=1) out vec4 oDab;   // which dab is on top here: its centre and a number of its own
uniform sampler2D tG1, tG2, tNoise; uniform vec2 uPR; uniform float uScale; uniform vec3 uPal[10]; uniform int uZero;
const vec4 SIZE=vec4(46.,27.,15.,8.5), SEED=vec4(1.3,41.7,83.1,17.9), FINE=vec4(0.,0.,.22,.55);
void main(){
  vec2 px=vUv*uPR; vec4 acc=vec4(textureLod(tG1,vUv,0.).rgb,.2), dab=vec4(vUv,.5,1.);
  for(int pass=min(uZero,0);pass<4;pass++){
    float s=SIZE[pass]*uScale, seed=SEED[pass], fine=FINE[pass], lod=log2(563./s); // bristles are finer than a pixel, so read a filtered mip
    vec2 ci=floor(px/s); float best=-1.; vec4 bc=vec4(0.); vec3 bd=vec3(0.); float ba=0.;
    for(int j=0;j<9;j++){
      vec2 c=ci+vec2(j%3-1,j/3-1); vec4 h=hash4(c+seed), h2=hash4(c*1.7+seed+9.1);
      if(h2.x<best) continue;
      vec2 ctr=(c+.5+(h.xy-.5)*.86)*s, cu=ctr/uPR;
      vec4 a1=textureLod(tG1,cu,0.), a2=textureLod(tG2,cu,0.); vec2 d=normalize(a2.zw+1e-4);
      float ang=(h.z-.5)*.85+(h.w>.84?1.5:0.); d*=rot(ang);
      if(fine>0.){ // finer brushes only go where the picture has detail
        vec3 b1=textureLod(tG1,cu+d*s*.9/uPR,0.).rgb-a1.rgb, b2=textureLod(tG1,cu+vec2(-d.y,d.x)*s*.9/uPR,0.).rgb-a1.rgb;
        if(dot(abs(b1)+abs(b2),vec3(1.))<fine*(.6+h2.y)) continue;
      }
      vec2 q=px-ctr; q=vec2(dot(q,d),dot(q,vec2(-d.y,d.x)))/s;
      float br=textureLod(tNoise,vec2(q.x*.035+h.x*5.,q.y*.32+h.y*3.),lod-1.7).b, br2=textureLod(tNoise,vec2(q.x*.05+h.y*5.,q.y*1.1+h.x*3.),lod).r;
      float e=pow(pow(abs(q.x)/1.14,3.)+pow(abs(q.y)/.42,3.),1./3.)+(br-.5)*.55*smoothstep(-.2,1.1,q.x)+(br2-.5)*.18;
      float a=1.-smoothstep(.86,1.,e); if(a<.3) continue;
      float lip=smoothstep(.55,.86,e)*.26, hgt=(.30+.62*br+.42*br2+lip)*a;
      vec3 col=a1.rgb*(1.+(h2.z-.5)*.34); // broken colour: neighbouring pigments creep in
      vec3 other=h2.w<.33?uPal[8]:h2.w<.66?uPal[3]:uPal[1]; col=mix(col,other*(.35+a1.a*.8),.10+.12*h2.y*h2.y);
      col*=.86+.28*br2;
      best=h2.x; bd=vec3(cu,fract(h2.x*7.31+h.y)); bc=vec4(col,hgt); ba=smoothstep(.3,.62,a);
    }
    acc=mix(acc,vec4(bc.rgb,bc.a+acc.a*.22),ba); if(ba>.5) dab.xyz=bd;
  }
  o=acc; oDab=dab;
}
`;

/* ------------------------------------------------------------------ layers: everything the sheet will ever need, at full resolution */
export const LAYERS = HEAD + SHEET_UV + /* glsl */`
layout(location=0) out vec4 oInk;   // three families of hatching, then contours, joints and setting-out lines
layout(location=1) out vec4 oTone;  // paper, smudge, chalk, the order in which it is drawn
layout(location=2) out vec4 oOil;   // pigment (gamma 2), gloss
layout(location=3) out vec4 oRel;   // relief normal.xy, paint already on the sheet, how readily this spot takes paint
uniform sampler2D tG0,tG1,tG2,tPaint,tDab,tNoise;
uniform vec2 uRes,uGRes,uShift,uFocal,uVP; uniform float uDpr,uAspect,uFov,uFar,uCourse,uSpacing,uCover,uFeather,uHead;
uniform vec3 uRo; uniform mat3 uCam; uniform vec4 uClear;
float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
// One family of pencil lines. Spacing stays constant on screen while the lines converge in perspective:
// c is a world-space coordinate, and every other line fades as it halves in density.
float strokes(float c, float al, float amt, float px, float vis, float seed){
  vec2 gc=vec2(dFdx(c),dFdy(c)); float w=max(length(gc),1e-6);
  float L=log2(px*w), f=floor(L), k=L-f, s=exp2(f);
  float wob=(texture(tNoise,vec2(al*.013+seed,seed*3.1)).g-.5)*1.5;
  float x=c/s+wob*.42, id=floor(x+.5), d=abs(x-id)*s/w;
  float odd=mod(id,2.), keep=1.-odd*smoothstep(.25,.95,k);
  float rn=hash1(vec2(id,seed+floor(L)*7.));
  float br=texture(tNoise,vec2(al*.0045+rn*9.,rn*5.)).g;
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
  vec2 sUv=sheet(vUv), px=sUv*uRes, css=px/uDpr, lpx=1./(uRes*uExt.xy); // lpx: one layer pixel
  vec4 nz=texture(tNoise,css/512.), nl=texture(tNoise,css/1900.+.13), ng=texture(tNoise,css/230.+.7);
  float grain=nz.r*.6+ng.r*.4;
  vec4 G0=texture(tG0,vUv), G1=texture(tG1,vUv); vec2 ge=.62/uGRes;
  float force=.25*(texture(tG2,vUv+ge).x+texture(tG2,vUv-ge).x+texture(tG2,vUv+vec2(ge.x,-ge.y)).x+texture(tG2,vUv+vec2(-ge.x,ge.y)).x), on=smoothstep(.35,.65,force);
  vec2 pp=(sUv*2.-1.)*vec2(uAspect,1.)+uShift; vec3 rd=normalize(uCam*vec3(pp*uFov,1.));
  vec3 n=G0.xyz; float t=G0.w; bool sky=t>uFar*.96; vec3 pos=uRo+rd*t;

  /* where the sheet stays bare: around the text, under the header, along the foot */
  vec2 cc=vec2(css.x,uRes.y/uDpr-css.y); // y down, css px
  vec2 hs=.5*(uClear.zw-uClear.xy), ce=.5*(uClear.zw+uClear.xy), dd=abs(cc-ce)-hs;
  float sd=length(max(dd,0.))+min(max(dd.x,dd.y),0.);
  float rag=(nl.g-.5)*.9+(nz.b-.5)*.45;
  float draw=smoothstep(0.,1.,sd/uFeather+rag*.7-.16)*smoothstep(4.,34.,sd);
  draw*=smoothstep(0.,1.,(cc.y-uHead)/90.+rag*1.5);
  draw*=smoothstep(0.,1.,css.y/110.-.35+rag*1.1);

  float D=1.-G1.a; if(sky) D*=.7;

  /* graphite */
  vec3 an=abs(n); vec2 q; vec2 dA,dB,dC;
  if(sky){ q=css*.012; dA=normalize(vec2(.62,1.)); dB=normalize(vec2(-.75,.8)); dC=normalize(vec2(1.,.12)); }
  else if(an.y>an.x&&an.y>an.z){ q=pos.xz; dA=vec2(1.,.02); dB=normalize(vec2(.35,1.)); dC=normalize(vec2(1.,-.8)); }
  else if(an.x>an.z){ q=pos.zy; dA=normalize(vec2(.85,1.)); dB=normalize(vec2(-.9,1.)); dC=vec2(1.,.03); }
  else { q=pos.xy; dA=normalize(vec2(.85,1.)); dB=normalize(vec2(-.8,1.)); dC=vec2(1.,.03); }
  float vis=clamp(draw*1.25,0.,1.), spc=uSpacing*uDpr, tooth=smoothstep(.12,.62,grain+.28), tk=mix(.55,1.,tooth)*.94;
  float gA=strokes(dot(q,dA),css.x*.8+css.y*.5,smoothstep(.10,.50,D),spc,vis,1.);
  float gB=strokes(dot(q,dB),css.x*.5-css.y*.8,smoothstep(.40,.72,D),spc,vis,2.);
  float gC=strokes(dot(q,dC),css.x+css.y*.1,smoothstep(.62,.93,D),spc*.82,vis,3.);
  float smudge=D*D*.30*vis*(.6+.6*grain);

  /* open ground pales toward the horizon, where strokes and contours would otherwise pile up into a black band */
  float gz=(!sky&&an.y>.7)?smoothstep(.015,.10,abs(rd.y)):1., gk=mix(.16,1.,gz);

  /* masonry joints, from the reconstructed position */
  float ln=0.;
  if(!sky&&abs(force)<.4&&an.y<.7){
    float cw=q.y/uCourse, f=max(fwidth(cw),1e-5); ln=1.-smoothstep(.5,1.6,abs(cw-floor(cw+.5))/f);
    float row=floor(cw), cv=q.x/(uCourse*2.1)+.5*mod(row,2.), fv=max(fwidth(cv),1e-5); ln=max(ln,1.-smoothstep(.5,1.6,abs(cv-floor(cv+.5))/fv));
    ln*=.34*vis*smoothstep(.16,.03,f)*(.5+.8*nz.g);
  }
  /* contours: two loose passes, slightly out of register, like a searching pencil */
  vec2 e=1.05/uGRes; vec2 wb=(vec2(texture(tNoise,css/420.).g,texture(tNoise,css/390.+.4).b)-.5);
  float ed=edge(vUv+wb*2.6*uDpr*lpx,e); ed=max(ed*.95,edge(vUv-wb.yx*6.*uDpr*lpx,e)*.42);
  ln=max(ln,ed*vis*mix(.62,1.,tooth)*mix(.3,1.,gz));
  /* setting-out lines run past the drawing, toward the vanishing point */
  vec2 vp=(sUv-uVP)*vec2(uAspect,1.); float va=atan(vp.y,vp.x)*24./PI, vr=length(vp);
  float vl=(1.-smoothstep(.4,1.3,abs(va-floor(va+.5))/max(fwidth(va),1e-5)))*smoothstep(.05,.3,vr);
  vl*=smoothstep(.45,.75,texture(tNoise,vec2(floor(va+.5)*.37,vr*.35)).g);
  ln=max(ln,vl*.10*(.25+.75*draw));
  oInk=vec4(vec3(gA,gB,gC)*tk*gk,ln);

  float hi=smoothstep(.80,.97,G1.a)*(sky?.35:1.)*vis;
  float ch=strokes(dot(q,dA)+.004,css.x*.8+css.y*.5,hi,spc*.8,vis,5.);
  float paper=1.+(grain-.5)*.075+(nz.a-.5)*.05+(nl.b-.5)*.03;
  oTone=vec4((paper-.9)*5.,smudge*gk,clamp(ch*.85+hi*.32,0.,1.)*smoothstep(.2,.7,grain),clamp(vr*.52+(nl.g-.5)*.5+(nz.b-.5)*.16,0.,1.));

  /* oil */
  vec4 P=texture(tPaint,vUv); vec3 pc=mix(P.rgb,G1.rgb*(.78+.5*P.a),.55*on)*(1.+.12*(P.a-.5));
  vec2 d1=vec2(1.4*uDpr*lpx.x,0.), d2=vec2(0.,1.4*uDpr*lpx.y);
  float hx=texture(tPaint,vUv+d1).a-texture(tPaint,vUv-d1).a, hy=texture(tPaint,vUv+d2).a-texture(tPaint,vUv-d2).a;
  oOil=vec4(sqrt(clamp(pc,0.,1.)),.12+.5*lum(P.rgb));
  // Coverage is decided once per dab, at its centre, so paint stops at the end of a stroke and never at a cut line.
  vec4 B=texture(tDab,vUv); vec2 fq=(B.xy*uExt.xy-uExt.zw-uFocal)*vec2(uAspect,1.); float ph=clamp(P.a,.2,1.)-.6;
  float base=mix(clamp(uCover*1.9-length(fq*vec2(1.,1.15))*1.35+(texture(tNoise,fq+vec2(1.344,.5)).g-.5)*.80,0.,1.6),2.,on);
  float take=(B.z-.5)*.44+(nz.g-.5)*.14+ph*.50;
  take-=.4*(1.-smoothstep(.02,.34,draw))+1.*(1.-smoothstep(.10,.26,draw+ph*.12));
  oRel=vec4(vec2(hx,hy)*1.1*.5+.5,base*.5,(clamp(take,-1.2,.45)+1.2)/1.65);
}
`;

/* ------------------------------------------------------------------ depth: nearness, blurred until it can bend a drawing without tearing it */
export const DEPTH = HEAD + /* glsl */`
out vec4 o; uniform sampler2D tG0; uniform float uAspect;
void main(){ float s=0., w=0.; for(int y=-5;y<=5;y++) for(int x=-5;x<=5;x++){ vec2 d=vec2(x,y)*.016; float k=exp(-dot(d,d)*190.); float t=textureLod(tG0,vUv+d/vec2(uAspect,1.),0.).w; s+=k*(1./(1.+t*.09)); w+=k; } o=vec4(s/w,0.,0.,1.); }
`;

/* ------------------------------------------------------------------ trail: where the brush has been */
export const TRAIL = HEAD + /* glsl */`
out vec4 o; // paint, brush velocity.xy, wetness
uniform sampler2D tTrail; uniform vec4 uSeg, uWave[3]; uniform vec3 uReach; uniform vec2 uVel; uniform float uAspect, uInk, uKeep, uDry, uRad;
void main(){
  vec4 v=texture(tTrail,vUv); v.x*=uKeep; v.w*=uDry; vec2 k=vec2(uAspect,1.), p=vUv*k;
  vec2 a=uSeg.xy*k, b=uSeg.zw*k, ab=b-a; float h=clamp(dot(p-a,ab)/max(dot(ab,ab),1e-6),0.,1.), d=length(p-a-ab*h);
  float s=uInk*smoothstep(uRad,uRad*.18,d); v.x=max(v.x,s); v.yz=mix(v.yz,uVel,s*.8); v.w=max(v.w,s);
  for(int i=0;i<3;i++){ vec4 w=uWave[i]; if(w.w<=0.) continue; vec2 c=p-w.xy*k; float r=length(c), m=w.w*smoothstep(0.,.05,w.z-r)*smoothstep(uReach[i],uReach[i]*.45,r); if(m>v.x){ v.yz=mix(v.yz,c/max(r,1e-3)*.35,.5); v.w=max(v.w,m*smoothstep(.30,.0,w.z-r)); v.x=m; } }
  o=v;
}
`;

/* ------------------------------------------------------------------ composite: the only full-screen pass that runs per frame */
export const COMPOSITE = HEAD + SHEET_UV + /* glsl */`
out vec4 o;
uniform sampler2D tInk,tTone,tOil,tRel,tTrail,tDepth,tNoise;
uniform vec3 uPaper,uInkC,uChalk,uRidge,uKey; uniform vec2 uRes,uLean; uniform float uAspect,uDpr,uReveal,uGrow; uniform vec4 uRing,uLens;

// Varnish: the wave front and a fast brush refract the sheet. The lookup is clamped, so an edge can never streak.
vec2 varnish(vec2 uv, vec2 off){
  vec2 k=vec2(uAspect,1.), p=uv*k, d=vec2(0.);
  vec2 a=p-uRing.xy*k; float r=length(a); d+=a/max(r,1e-3)*exp(-pow((r-uRing.z)/.05,2.))*uRing.w*.011;
  float l=smoothstep(.16,.0,length(p-uLens.xy*k)); d-=uLens.zw*l*.012;
  return clamp((uv+off+d/k+uExt.zw)/uExt.xy,.003,.997);
}
void main(){
  vec4 tr=texture(tTrail,vUv); float z=texture(tDepth,(vUv+uExt.zw)/uExt.xy).r; vec2 lay=varnish(vUv,uLean*(z-.45));
  vec4 ink=texture(tInk,lay), tone=texture(tTone,lay), rel=texture(tRel,lay); vec2 css=vUv*uRes/uDpr; vec4 nz=texture(tNoise,css/900.);

  /* graphite arrives from the vanishing point outward: contours first, then each family of hatching */
  float rv=uReveal*1.9-tone.a*.9;
  vec3 g3=ink.rgb*vec3(smoothstep(0.,.35,rv),smoothstep(.25,.6,rv)*.92,smoothstep(.45,.85,rv)*.9);
  float g=clamp(1.-(1.-g3.x)*(1.-g3.y)*(1.-g3.z)+tone.g*smoothstep(.5,1.,rv),0.,1.); g=max(g,ink.a*smoothstep(-.05,.3,rv));
  vec3 col=mix(uPaper*(tone.r*.2+.9),uInkC,g*.90); col=mix(col,uChalk,tone.b*(1.-g)*smoothstep(.7,1.,rv));

  /* oil: a patch that blooms by itself, plus wherever the brush has been */
  float grow=(1.-uGrow)*2.4+(1.-uGrow)*tone.a*1.2, take=rel.a*1.65-1.2, cov=max(rel.b*2.-grow,tr.x*1.25);
  float pm=smoothstep(.46,.53,cov+take)*smoothstep(.27,.31,cov+take*.12);
  vec2 so=vec2(-3.4,4.2)*uDpr/(uRes*uExt.xy); vec4 rs=texture(tRel,lay+so); float cs=max(rs.b*2.-grow,tr.x*1.25), ps=smoothstep(.42,.60,cs+rs.a*1.65-1.2)*smoothstep(.25,.33,cs);
  col*=1.-.42*ps*(1.-pm);                                                   // thickness casts onto the sheet
  float ring=0.; if(uRing.w>0.){ float r=length((vUv-uRing.xy)*vec2(uAspect,1.))+(nz.g-.5)*.16+(rel.r-.5)*.03; ring=exp(-pow((uRing.z-r-.012)/.015,2.))*uRing.w*smoothstep(.1,.3,take+1.1); }
  if(pm>.002){
    vec2 drag=tr.yz*tr.w*vec2(.010,.014); vec4 oil=texture(tOil,lay-drag); vec3 pc=oil.rgb*oil.rgb;   // wet paint is pulled along by the brush
    vec3 N=normalize(vec3(-(rel.xy*2.-1.)*1.5-vec2(dFdx(pm),dFdy(pm))*1.6,1.));
    float dl=max(dot(N,uKey),0.)/uKey.z, sp=pow(max(dot(N,normalize(uKey+vec3(0.,0.,1.))),0.),46.);
    pc*=.52+.48*dl; pc=mix(pc,uRidge*(1.+.3*N.x),ring*.8); pc+=sp*(oil.a*.32+.10+.5*ring+.30*tr.w);
    col=mix(col,pc,pm);
  }
  col=clamp(col,0.,1.); o=vec4(mix(col*12.92,1.055*pow(col,vec3(1./2.4))-.055,step(.0031308,col)),1.);
}
`;
