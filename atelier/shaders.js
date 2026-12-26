/*
 * GLSL for the atelier stage (GLSL ES 3.00). Nothing here knows about a project, and nothing marches while you scroll.
 *
 *   baked once, then cached                          run only when something changed
 *   ─────────────────────────────────────           ─────────────────────────────────────────────────
 *   NOISE  one 512² tile                             INK    paper + graphite, when the view or picture changes
 *   HERO   the one raymarched scene, in tiles        TRAIL  where the brush has been, while the brush moves
 *   BAKE   any picture → relief, flow, pigment       SHEET  graphite + impasto, the only full-screen pass a brush stroke needs
 *   PAINT  two scales of oil dabs over either        VARNISH  refraction, dispersion, display transform
 *
 * A scene is a small G-buffer. HERO and BAKE write the same three textures, so every later pass is shared:
 *   g0  hero: world normal, distance     plate: relief normal.xy, detail, height
 *   g1  √pigment, tone                   g2  stroke direction, always-in-oil, keep-it-legible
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
const vec3 LW = vec3(.299,.587,.114);
float hash1(float n){ return fract(sin(n*127.1)*43758.5453); }
float hash1(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec4 hash4(vec2 p){ vec4 q = fract(vec4(p.xyxy)*vec4(.1031,.1030,.0973,.1099)); q += dot(q, q.wzxy+33.33); return fract((q.xxyz+q.yzzw)*q.zywx); }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
vec3 lin(vec3 c){ return mix(c/12.92, pow((c+.055)/1.055,vec3(2.4)), step(.04045,c)); }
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

/* ------------------------------------------------------------------ hero: a drafting arcade, marched once
 * One sunlit wall of tall windows, open sky on the other side, bowed timber frames, sailcloth to soften the light,
 * drafting tables, and an optical bench whose lens rings line up on one axis. Big plain planes, so that paint can hold them.
 * Every map() call sits in a loop that starts at uZero, so FXC cannot unroll and inline the scene a dozen times. */
export const HERO = HEAD + /* glsl */`
layout(location=0) out vec4 g0;
layout(location=1) out vec4 g1;
layout(location=2) out vec4 g2;
uniform vec3 uRo; uniform mat3 uCam; uniform float uFov, uAspect, uFar; uniform vec2 uShift, uView; uniform vec4 uRect;
uniform vec3 uSun; uniform vec3 uPal[10]; uniform int uZero;
const float P=4.4, XW=4.5, XL=-3.5, XO=.95, YO=1.98;
float bx2(vec2 p, vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
float bx3(vec3 p, vec3 b){ vec3 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.); }
float cyl(vec3 p, float r, float h){ vec2 d=vec2(length(p.xz)-r, abs(p.y)-h); return min(max(d.x,d.y),0.)+length(max(d,0.)); }
void U(inout vec2 a, float d, float m){ if(d<a.x) a=vec2(d,m); }
float rep(float v, float s){ return v-s*floor(v/s+.5); }

// Materials: 1 wall  2 bronze  3 floor  4 ribbon  5 paper and sailcloth  6 timber
vec2 map(vec3 p){
  vec2 r=vec2(p.y,3.);
  float zi=clamp(floor(p.z/P+.5),-7.,2.), z=p.z-P*zi, zj=clamp(floor(p.z/P)+.5,-6.5,1.5), h=p.z-P*zj, end=max(p.z-10.6,-32.6-p.z);

  // the wall: one tall arched window to a bay, a pier between, a string course and a cornice
  float wx=p.x-XW, yo=p.y-3.35, op=yo>0.?length(vec2(h,yo))-1.32:abs(h)-1.32; op=max(op,1.12-p.y);
  float wall=max(max(bx2(vec2(wx-.40,p.y-3.4),vec2(.40,3.4)),end),-op*.95);
  wall=min(wall,max(max(abs(op-.22)-.08,abs(wx)-.08),1.12-p.y));
  wall=min(wall,max(bx2(vec2(wx-.02,z),vec2(.17,.25)),p.y-5.25));
  wall=min(wall,max(bx2(vec2(wx,p.y-5.4),vec2(.24,.14)),end)); wall=min(wall,max(bx2(vec2(wx-.05,p.y-6.75),vec2(.42,.16)),end)); wall=min(wall,max(bx2(vec2(wx,p.y-1.04),vec2(.16,.08)),end)); wall=min(wall,max(bx2(vec2(wx,p.y-.10),vec2(.10,.22)),end));
  U(r,wall,1.);
  float mu=max(max(min(min(abs(abs(h)-.45)-.03,abs(p.y-3.35)-.04),abs(p.y-2.2)-.026),op),abs(wx-.52)-.04); U(r,mu,2.);

  // one bowed frame to a bay: slim post, curved rafter, brace, and a beam tying them along the open side
  float u=clamp((p.x-.5)/4.,-1.08,1.), yr=5.05+1.25*(1.-u*u);
  float po=max(bx2(vec2(p.x-XL,z),vec2(.10)),p.y-5.); po=min(po,bx3(vec3(p.x-XL,p.y-.12,z),vec3(.20,.16,.20))); po=min(po,max(bx2(vec2(p.x-XL,p.y-4.92),vec2(.10,.15)),end));
  po=min(po,max(max(abs(p.y-yr)-.17,abs(z)-.085),max(XL-.3-p.x,wx))*.82); po=min(po,max(length(vec2(z,p.y-4.98))-.028,max(XL-p.x,wx)));
  U(r,po,6.);
  U(r,max(bx2(vec2(p.x-XL+.95,p.y-.36),vec2(.17,.36)),end),1.);
  // sailcloth over one bay in three, sagging between its frames
  U(r,max(max(abs(p.y-yr-.10+.34*(1.-pow(h/(P*.5),2.)))-.012,mod(zj+.5,3.)<.5?abs(h)-P*.5+.06:1e2),max(XL+.25-p.x,wx+.05))*.66,5.);

  // drafting tables under the windows
  vec3 t=vec3(p.x-3.08,p.y-1.12,h), q=t; q.xy*=rot(-.50);
  float tb=bx3(q,vec3(.76,.034,1.22)); tb=min(tb,bx3(q-vec3(-.76,.03,0.),vec3(.024,.07,1.22)));
  vec2 lg=vec2(abs(t.x)-mix(.46,.16,clamp(p.y,0.,1.)),abs(t.z)-.90); tb=min(tb,max(bx2(lg,vec2(.034)),p.y-1.0)*.93);
  tb=min(tb,bx3(vec3(t.x,p.y-.36,t.z),vec3(.026,.034,.90)));
  vec3 s2=vec3(p.x-1.98,p.y,h-.50); tb=min(tb,min(cyl(s2-vec3(0.,.70,0.),.22,.036),min(cyl(s2-vec3(0.,.36,0.),.032,.34),cyl(s2-vec3(0.,.02,0.),.18,.028))));
  U(r,tb,6.);
  U(r,bx3(q-vec3(-.02,.042,.02),vec3(.62,.008,.98)),5.);
  U(r,min(bx3(q-vec3(.12,.07,0.),vec3(.034,.02,1.16)),length(vec2(length(q.xz-vec2(-.3,.3))-.19,q.y-.06))-.017),2.);

  // optical bench: a rail on feet, and a graduated lens ring in every bay
  float be=max(bx2(vec2(abs(p.x-XO)-.17,p.y-.56),vec2(.034)),end); be=min(be,bx3(vec3(p.x-XO,p.y-.27,z),vec3(.25,.27,.07)));
  U(r,be,2.);
  float hz=p.z-P*min(zj,.5), rr=1.02+.10*sin(min(zj,.5)*2.3); vec3 c=vec3(p.x-XO,p.y-YO,hz); float C=length(c.xy), g=PI/18., ga=atan(c.y,c.x); ga=(ga-g*floor(ga/g+.5))*C;
  float ln=max(abs(C-rr)-.085,abs(c.z)-.20); ln=min(ln,max(abs(C-rr-.12)-.07,abs(c.z)-.055)); ln=min(ln,max(max(abs(ga)-.03,abs(C-rr-.21)-.04),abs(c.z)-.055));
  ln=min(ln,max(bx2(vec2(c.x,hz),vec2(.055,.045)),max(p.y-YO+rr,.5-p.y))); ln=min(ln,bx3(vec3(c.x,p.y-.66,hz),vec3(.28,.08,.18)));
  ln=min(ln,length(vec3(abs(c.x)-rr-.24,c.y,c.z))-.085);
  U(r,ln,2.);

  // the red line threads every lens
  float rx=XO+.26*sin(p.z*.52+.5), ry=YO+.20*sin(p.z*.42+1.)+.06*sin(p.z*1.05);
  vec2 rq=vec2(p.x-rx,p.y-ry)*rot(.95*sin(p.z*.36)+.45);
  U(r,max(bx2(rq,vec2(.02,.30)),end)*.45,4.);

  // the end of the hall: a gabled wall and one round window
  float fr=length(vec2(p.x-.5,p.y-2.95)), fw=max(max(abs(p.z+32.8)-.3,2.05-fr),max(p.y-6.2,abs(p.x-.5)-4.4)); fw=min(fw,max(abs(fr-2.12)-.13,abs(p.z+32.5)-.16));
  U(r,fw,1.); float fa=atan(p.x-.5,p.y-2.95), fs=PI/4.; fa=(fa-fs*floor(fa/fs+.5))*fr; U(r,max(max(abs(fa)-.06,abs(p.z+32.6)-.06),fr-2.1),2.);
  return r;
}
vec3 nrm(vec3 p, float e){ vec3 n=vec3(0.); for(int i=uZero;i<4;i++){ vec3 d=.5773*(2.*vec3((((i+3)>>1)&1),((i>>1)&1),(i&1))-1.); n+=d*map(p+d*e).x; } return normalize(n); }
float shadow(vec3 o, vec3 d){ float r=1., t=.05; for(int i=uZero;i<44;i++){ float h=map(o+d*t).x; r=min(r,11.*h/t); t+=clamp(h,.035,1.1); if(r<.01||t>15.) break; } return clamp(r,0.,1.); }
float occ(vec3 p, vec3 n){ float s=0., w=1.; for(int i=uZero+1;i<=4;i++){ float h=.11*float(i)*float(i)*.6; s+=(h-map(p+n*h).x)*w; w*=.62; } return clamp(1.-1.2*s,0.,1.); }
vec2 proj(vec3 v, vec3 rd){ vec3 c=v*uCam; vec3 r=rd*uCam; vec2 d=c.xy-r.xy/r.z*c.z; return length(d)>1e-4?normalize(d):vec2(1,0); }
void main(){
  vec2 css=vec2(uRect.x+vUv.x*uRect.z,uRect.y+(1.-vUv.y)*uRect.w);
  vec2 p=vec2(css.x/uView.x*2.-1.,1.-css.y/uView.y*2.)*vec2(uAspect,1.)+uShift;
  vec3 rd=normalize(uCam*vec3(p*uFov,1.));
  float t=.15; vec2 h=vec2(1.,0.); bool hit=false;
  for(int i=uZero;i<150;i++){ h=map(uRo+rd*t); if(h.x<.0008*t){hit=true;break;} t+=h.x*.92; if(t>uFar) break; }
  if(!hit&&t<uFar&&h.x<.02*t) hit=true;
  if(!hit){ // sky through the glass
    float y=clamp(rd.y*1.3+.1,0.,1.), sw=sin(p.x*2.3+p.y*4.)*.5+sin(p.x*5.1-p.y*3.1+2.)*.3;
    g0=vec4(0.,0.,0.,uFar); g1=vec4(sqrt(mix(uPal[1],uPal[0],smoothstep(.0,.8,y+.08*sw))),mix(.97,.80,y));
    g2=vec4(normalize(vec2(1.,.35*sw))*.5+.5,0.,0.); return;
  }
  vec3 pos=uRo+rd*t; vec3 n=nrm(pos,.0011*t+.0006); float m=h.y;
  if(dot(n,rd)>0.) n=-n;
  float ndl=dot(n,uSun), sh=ndl>0.?shadow(pos+n*.02,uSun):0., ao=occ(pos,n);
  float key=max(ndl,0.)*sh, sky=.5+.5*n.y, bou=max(0.,.4-.6*n.y)*max(0.,.5+.5*dot(n,-uSun));
  float k=smoothstep(.02,.72,key);
  vec3 lit,sha; float al=.95;
  if(m<1.5){lit=uPal[2];sha=uPal[3];} else if(m<2.5){lit=uPal[8];sha=uPal[9];al=.86; if(pos.x<XO+1.6) k=max(k,.42*ao);}
  else if(m<3.5){lit=uPal[4];sha=uPal[5];al=.98;} else if(m<4.5){lit=uPal[6];sha=uPal[7];al=.6; k=max(k,.35+.4*abs(dot(n,uSun)));}
  else if(m<5.5){lit=vec3(.95,.91,.82);sha=mix(uPal[1],vec3(.55,.62,.66),.55);al=1.15; if(pos.y>4.){ k=max(k,.72); key=max(key,.7); }} // cloth glows with the light behind it
  else {lit=mix(uPal[2],uPal[7],.42);sha=uPal[3];al=.80;}
  vec3 col=mix(sha*(.45+.75*ao)+sky*ao*uPal[1]*.10,lit*(.72+.34*key),k)+bou*uPal[4]*.10*ao;
  float tone=clamp((.16+.32*sky*ao+.16*ao+.60*key)*al,0.,1.);
  float fog=1.-exp(-max(t-15.,0.)*.030); tone=mix(tone,.93,fog*.72); col=mix(col,mix(uPal[1],uPal[0],.2),fog*.55);
  vec3 T=abs(n.y)>.75?vec3(1.,0.,.25):normalize(cross(n,vec3(0,1,0))); if(m>1.5&&m<2.5&&abs(pos.x-XO)<1.4&&pos.y>.75) T=normalize(vec3(pos.y-YO,-(pos.x-XO),0.));
  g0=vec4(n,t); g1=vec4(sqrt(max(col,0.)),tone);
  g2=vec4(proj(T,rd)*.5+.5,(m>3.5&&m<4.5)?1.:0.,0.);
}
`;

/* ------------------------------------------------------------------ bake: any picture → a paintable plate
 * tPlate  the picture (premultiplied, sRGB, mipmapped; transparent means bare paper)
 * tAux    optional hand-drawn hints: r depth, g always-in-oil, b keep-legible, a hints present */
export const BAKE = HEAD + /* glsl */`
layout(location=0) out vec4 g0;
layout(location=1) out vec4 g1;
layout(location=2) out vec4 g2;
uniform sampler2D tPlate, tAux, tNoise; uniform vec2 uTexel, uLevels; uniform vec4 uRect; uniform vec3 uPal[10]; uniform float uNight, uSnap;
float L(vec4 c){ return dot(c.rgb,LW)+(1.-c.a)*(1.-uNight); }
float Y(vec2 u, float l){ return L(textureLod(tPlate,u,l)); }
float soft(vec2 u, float l){ vec2 e=uTexel*exp2(l)*.5; return .25*(Y(u+e,l)+Y(u-e,l)+Y(u+vec2(e.x,-e.y),l)+Y(u+vec2(-e.x,e.y),l)); }
void main(){
  vec2 u=vUv, e=uTexel*2.; vec4 hint=texture(tAux,u);
  // relief: broad light and dark carry the form, fine light and dark the surface
  float lo=soft(u,6.), mid=soft(u,4.), hi=soft(u,2.), height=clamp(lo*.5+mid*.32+hi*.18,0.,1.); height=mix(height,hint.r,hint.a);
  // structure tensor of the Sobel gradient: brushes run along edges, not across them
  vec3 J=vec3(0.); vec2 G=vec2(0.);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 c=u+vec2(x,y)*e*1.7; float tl=Y(c+vec2(-e.x,e.y),1.), tr=Y(c+e,1.), bl=Y(c-e,1.), br=Y(c+vec2(e.x,-e.y),1.);
    vec2 g=vec2(tr+br-tl-bl,tl+tr-bl-br); J+=vec3(g.x*g.x,g.y*g.y,g.x*g.y); if(x==0&&y==0) G=g;
  }
  float ang=.5*atan(2.*J.z,J.x-J.y), coh=sqrt((J.x-J.y)*(J.x-J.y)+4.*J.z*J.z)/(J.x+J.y+1e-5), en=smoothstep(.004,.05,J.x+J.y);
  vec2 along=vec2(-sin(ang),cos(ang)); vec2 q=u*uRect.zw/520.; float sw=texture(tNoise,q*.35).g*5.2+q.x*.7; vec2 drift=vec2(cos(sw),sin(sw)*.62);
  if(dot(along,drift)<0.) along=-along; vec2 flow=normalize(mix(drift,along,en*clamp(coh*1.4,0.,1.))+1e-4);
  // detail: where a letter or a hairline lives, paint must stay readable
  float d=0.; for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1)*2.-1.; d+=abs(Y(u+o*e,0.)-Y(u+o*e,2.4)); } d=smoothstep(.03,.16,d*.25);
  // pigment: the picture's own colour, pulled a little toward the tubes on the palette
  vec4 c=textureLod(tPlate,u,1.6); vec3 src=lin(clamp(c.rgb/max(c.a,1e-3),0.,1.)); vec3 near=src; float bd=1e3;
  for(int i=0;i<10;i++){ vec3 w=uPal[i]-src; float dd=dot(w,w); if(dd<bd){bd=dd;near=uPal[i];} }
  src=mix(src,near,uSnap);
  float n1=texture(tNoise,q*.9+.2).g, n2=texture(tNoise,q*.55+.6).b; vec3 pale=mix(uPal[1],vec3(1.,.985,.95),.52), wash=mix(pale,mix(uPal[2],vec3(1.),.45),smoothstep(.40,.75,n1)*.55); wash=mix(wash,mix(uPal[0],vec3(1.),.55),smoothstep(.55,.82,n2)*.42);
  float thrown=smoothstep(.10,.75,textureLod(tPlate,u+vec2(-14.,16.)/uRect.zw,5.).a)*(1.-c.a); wash=mix(wash,mix(uPal[3],uPal[1],.28),thrown*.72); // what the subject throws onto it
  if(uNight>.5) wash=mix(uPal[5],uPal[0],smoothstep(.25,.75,n1));
  vec3 col=mix(wash,src,smoothstep(.12,.7,c.a));
  float tone=smoothstep(uLevels.x,uLevels.y,mix(Y(u,1.),mid,.18));
  g0=vec4(normalize(vec3(-G*2.4-vec2(dFdx(height),dFdy(height))*9.,1.)).xy*.5+.5,d,height);
  g1=vec4(sqrt(col),tone); g2=vec4(flow*.5+.5,hint.g,max(d*.85,hint.b));
}
`;

/* ------------------------------------------------------------------ paint: two scales of oil dabs, cached with the plate */
export const PAINT = HEAD + /* glsl */`
layout(location=0) out vec4 o;
uniform sampler2D tG1, tG2, tNoise; uniform vec2 uRes; uniform float uScale, uBroken; uniform vec3 uPal[10];
void dabs(inout vec4 acc, vec2 px, float s, float seed, float fine){
  vec2 ci=floor(px/s); float best=-1.; vec4 bc=vec4(0.); float ba=0.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 c=ci+vec2(x,y); vec4 h2=hash4(c*1.7+seed+9.1); if(h2.x<best) continue;
    vec4 h=hash4(c+seed); vec2 ctr=(c+.5+(h.xy-.5)*.86)*s, q=px-ctr; if(dot(q,q)>s*s*1.9) continue;
    vec2 cu=ctr/uRes; vec4 a2=texture(tG2,cu); vec2 d=normalize(a2.xy*2.-1.+1e-4); d*=rot((h.z-.5)*.75+(h.w>.88&&fine<=0.?1.5:0.));
    q=vec2(dot(q,d),dot(q,vec2(-d.y,d.x)))/s; if(abs(q.x)>1.32||abs(q.y)>.56) continue;
    vec2 ax=d*s*.42/uRes; vec4 a1=texture(tG1,cu), am=.5*a1+.25*(texture(tG1,cu+ax)+texture(tG1,cu-ax)); a1=mix(a1,am,.7); vec3 pig=a1.rgb*a1.rgb;
    if(fine>0.){ // the small brush only goes where the picture has something to say
      vec3 b1=texture(tG1,cu+d*s*.9/uRes).rgb-a1.rgb, b2=texture(tG1,cu+vec2(-d.y,d.x)*s*.7/uRes).rgb-a1.rgb;
      if(dot(abs(b1)+abs(b2),vec3(1.))<fine*(.5+h2.y)) continue;
    }
    float br=texture(tNoise,vec2(q.x*.035+h.x*5.,q.y*.32+h.y*3.)).b, br2=texture(tNoise,vec2(q.x*.05+h.y*5.,q.y*1.1+h.x*3.)).r;
    float e=pow(pow(abs(q.x)/1.14,3.)+pow(abs(q.y)/.44,3.),1./3.)+(br-.5)*.55*smoothstep(-.2,1.1,q.x)+(br2-.5)*.18;
    float a=1.-smoothstep(.86,1.,e); if(a<.3) continue;
    float lip=smoothstep(.55,.86,e)*.26, hgt=(.30+.62*br+.42*br2+lip)*a;
    vec3 col=pig*(1.+(h2.z-.5)*.34);
    vec3 other=h2.w<.33?uPal[8]:h2.w<.66?uPal[3]:uPal[1]; col=mix(col,other*(.35+a1.a*.8),(.10+.12*h2.y*h2.y)*uBroken); // broken colour: neighbours creep in
    col*=.86+.28*br2;
    best=h2.x; bc=vec4(col,hgt); ba=smoothstep(.3,.62,a);
  }
  acc=mix(acc,vec4(bc.rgb,bc.a+acc.a*.22),ba);
}
void main(){
  vec2 px=vUv*uRes; vec3 g=texture(tG1,vUv).rgb; vec4 a=vec4(g*g,.2);
  dabs(a,px,34.*uScale,1.3,0.); dabs(a,px,13.*uScale,83.1,.20);
  o=a;
}
`;

/* ------------------------------------------------------------------ trail: r what the brush laid down, g how far it has bloomed */
export const TRAIL = HEAD + /* glsl */`
layout(location=0) out vec4 o;
uniform sampler2D tTrail; uniform vec4 uSegs[8]; uniform vec2 uSegK[8]; uniform int uSegN; uniform float uAspect, uDecay, uBloomK; uniform vec2 uTrailPx;
void main(){
  vec4 c=texture(tTrail,vUv); float v=max(0.,c.r*uDecay);
  vec2 k=vec2(uAspect,1.), p=vUv*k;
  for(int i=0;i<8;i++){ if(i>=uSegN) break;
    vec2 a=uSegs[i].xy*k, b=uSegs[i].zw*k, ab=b-a; float h=clamp(dot(p-a,ab)/max(dot(ab,ab),1e-7),0.,1.), d=length(p-a-ab*h), R=uSegK[i].y;
    v=max(v,uSegK[i].x*(1.-smoothstep(R*.25,R,d)));
  }
  float s=0.; for(int i=0;i<8;i++){ float a=float(i)*PI*.25; s+=texture(tTrail,vUv+vec2(cos(a),sin(a))*uTrailPx*4.5).r; }
  float want=max(v,min(1.,s*.125*1.35)); o=vec4(v,mix(c.g*uDecay,want,uBloomK),0.,1.);
}
`;

// Live pictures set into a plate. uScr: lower-left corner and size in plate space. uCrop: the part of the video each one shows.
const SCREENS = /* glsl */`
uniform vec4 uScr[4], uCrop[4]; uniform int uScrN;
float screens(vec2 s, out vec2 v, out float rim){
  v=vec2(0.); rim=0.; float hit=0.;
  for(int i=0;i<4;i++){ if(i>=uScrN) break;
    vec4 r=uScr[i]; vec2 d=(s-r.xy)/r.zw, h=.5*r.zw*uRect.zw, b=abs(d-.5)*r.zw*uRect.zw-h; float e=max(b.x,b.y);
    if(e<0.){ hit=1.; v=uCrop[i].xy+d*uCrop[i].zw; } rim=max(rim,1.-smoothstep(.7,1.7,abs(e)));
  }
  return hit;
}
`;

// Screen pixel → plate space (0..1, y up). uRect is in CSS pixels, y down.
const PLACE = /* glsl */`
uniform vec4 uRect; uniform vec2 uView; uniform float uDpr;
vec2 place(vec2 cc){ return vec2((cc.x-uRect.x)/uRect.z,1.-(cc.y-uRect.y)/uRect.w); }
`;

/* ------------------------------------------------------------------ ink: paper, graphite and chalk
 * o0  the finished pencil sheet (linear), depth     o1  plate-space offset, drawing mask, height */
export const INK = HEAD + PLACE + SCREENS + /* glsl */`
layout(location=0) out vec4 o0;
layout(location=1) out vec4 o1;
uniform sampler2D tG0,tG1,tNoise,tPlate,tVideo;
uniform vec2 uRes,uGRes,uShift,uVP,uSeed,uPar,uDrift; uniform float uAspect,uFov,uFlat,uFar,uNight,uReveal,uSpacing,uFeather,uHead;
uniform vec3 uRo,uMove,uPaper,uInkC,uChalk,uGround; uniform mat3 uCam; uniform vec4 uClear; uniform vec2 uLevels;

// One family of pencil lines. Spacing stays constant on screen while the lines converge in perspective:
// c is a surface coordinate, and every other line fades as it halves in density.
float strokes(float c, float al, float amt, float px, float vis, float seed){
  vec2 gc=vec2(dFdx(c),dFdy(c)); float w=max(length(gc),1e-6);
  float l2=log2(px*w), f=floor(l2), k=l2-f, s=exp2(f);
  float wob=(texture(tNoise,vec2(al*.013+seed,seed*3.1)).g-.5)*1.5;
  float x=c/s+wob*.42, id=floor(x+.5), d=abs(x-id)*s/w;
  float odd=mod(id,2.), keep=1.-odd*smoothstep(.25,.95,k);
  float rn=hash1(vec2(id,seed+floor(l2)*7.));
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
float L(vec4 c){ return dot(c.rgb,LW)+(1.-c.a)*(1.-uNight); }
vec2 ndc(vec2 s){ return vec2((uRect.x+s.x*uRect.z)/uView.x*2.-1.,1.-(uRect.y+(1.-s.y)*uRect.w)/uView.y*2.)*vec2(uAspect,1.)+uShift; }
void main(){
  vec2 px=vUv*uRes, css=px/uDpr, cc=vec2(css.x,uView.y-css.y); // cc: y down
  vec4 nz=texture(tNoise,css/512.), nl=texture(tNoise,css/1900.+.13+uSeed), ng=texture(tNoise,css/230.+.7);
  float grain=nz.r*.6+ng.r*.4;

  /* find this pixel on the plate */
  vec2 s0=place(cc), s=s0; vec3 pos=vec3(0.), rd=vec3(0.,0.,1.), n=vec3(0.,0.,1.); float t=0., depth=.5; bool sky=false;
  if(uFlat>.5){ // 2.5D: slide each point by its height
    s+=uDrift; vec2 b=s; float z=texture(tG0,s).a; s=b-uPar*(z-.5); z=texture(tG0,s).a; s=b-uPar*(z-.5); depth=1.-z; n=vec3(texture(tG0,s).xy*2.-1.,1.);
  } else { // the marched room: walk the baked distance field to where the camera has moved
    vec2 p0=ndc(s0), sc=vec2(uView.x/uRect.z,uView.y/uRect.w)*vec2(.5/uAspect,.5); vec4 G=texture(tG0,s);
    for(int i=0;i<3;i++){ vec3 X=normalize(uCam*vec3(ndc(s)*uFov,1.))*G.w-uMove, v=X*uCam; s+=clamp((p0-v.xy/max(v.z,.05)/uFov)*sc,-.03,.03); G=texture(tG0,s); }
    rd=normalize(uCam*vec3(ndc(s)*uFov,1.)); n=G.xyz; t=G.w; sky=t>uFar*.96; pos=uRo+rd*t; depth=clamp(t/uFar,0.,1.);
  }
  vec4 G1=texture(tG1,clamp(s,.001,.999)); vec2 gd=abs(s-.5); float inside=uFlat>.5?step(max(gd.x,gd.y),.4995):1.;
  vec2 vv; float rim; float scr=uFlat>.5?screens(s,vv,rim):0.; if(uFlat<.5) rim=0.;

  /* where the sheet stays bare: around the text, under the header, along the margins */
  vec2 hs=.5*(uClear.zw-uClear.xy), ce=.5*(uClear.zw+uClear.xy), dd=abs(cc-ce)-hs;
  float sd=length(max(dd,0.))+min(max(dd.x,dd.y),0.);
  float rag=(nl.g-.5)*.9+(nz.b-.5)*.45;
  float fe=uFeather*(uFlat>.5?.5:1.), bare=smoothstep(0.,1.,sd/fe+rag*.7-.16)*smoothstep(4.,uFlat>.5?22.:34.,sd);
  bare*=smoothstep(0.,1.,(cc.y-uHead)/(uFlat>.5?46.:90.)+rag*1.5);
  float draw=bare;

  /* paper, and the hand-brushed emulsion of a blueprint when the plate asks for one */
  vec3 col=uPaper*(1.+(grain-.5)*.075+(nz.a-.5)*.05+(nl.b-.5)*.03);
  if(uNight>.5){
    float st=texture(tNoise,vec2(css.x/2600.,css.y/64.)).g-.5, st2=texture(tNoise,vec2(css.x/900.+.4,css.y/17.)).b-.5;
    float em=smoothstep(.44,.52,(sd-6.)/uFeather*1.7+st*.62+st2*.26)*smoothstep(.40,.56,(cc.y-uHead+12.)/70.+st*.9+st2*.35);
    col=mix(col,uGround*(1.+st*.30+st2*.22+(grain-.5)*.28),em); draw*=em;
  }

  /* tone and line */
  float D,line=0.,ghost=0.,lod=1.7+log2(max(uDpr,1.));
  if(uFlat<.5){ D=(1.-G1.a)*(sky?.7:.84); }
  else {
    float l0=L(texture(tPlate,s)), l1=L(texture(tPlate,s,lod)); vec2 wb=(vec2(texture(tNoise,css/420.).g,texture(tNoise,css/390.+.4).b)-.5)*7./uRect.zw;
    float g0=L(texture(tPlate,s+wb)), k=uNight>.5?-1.:1.; line=smoothstep(.02,.24,(l1-l0)*k); ghost=smoothstep(.05,.30,(l1-g0)*k)*(1.-texture(tG0,s).b)*.42;
    D=uNight>.5?smoothstep(.03,.95,G1.a)*.86:(1.-G1.a)*.97;
    if(scr>.5){ float a0=dot(texture(tVideo,vv).rgb,LW), a1=dot(texture(tVideo,vv,lod+.4).rgb,LW), a2=dot(texture(tVideo,vv,1.).rgb,LW); if(uNight>.5){ D=a2*.86; line=smoothstep(.03,.25,a0-a1); } else { D=min((1.-a2)*1.04,.90); line=smoothstep(.02,.22,a1-a0); } ghost=0.; }
    D*=inside; line*=inside; ghost*=inside;
  }

  /* graphite */
  vec3 an=abs(n); vec2 q; vec2 dA,dB,dC;
  if(uFlat>.5){ q=vec2(s.x*uRect.z,s.y*uRect.w)*.012; dA=normalize(vec2(.62,1.)); dB=normalize(vec2(-.75,.8)); dC=normalize(vec2(1.,.12)); }
  else if(sky){ q=css*.012; dA=normalize(vec2(.62,1.)); dB=normalize(vec2(-.75,.8)); dC=normalize(vec2(1.,.12)); }
  else if(an.y>an.x&&an.y>an.z){ q=pos.xz; dA=vec2(1.,.02); dB=normalize(vec2(.35,1.)); dC=normalize(vec2(1.,-.8)); }
  else if(an.x>an.z){ q=pos.zy; dA=normalize(vec2(.85,1.)); dB=normalize(vec2(-.9,1.)); dC=vec2(1.,.03); }
  else { q=pos.xy; dA=normalize(vec2(.85,1.)); dB=normalize(vec2(-.8,1.)); dC=vec2(1.,.03); }
  float rv=uReveal*1.35-.35*nl.g; float vis=clamp(draw*1.25,0.,1.);
  float g=0., spc=uSpacing*uDpr*(uFlat>.5?.82:1.);
  g=max(g,strokes(dot(q,dA),css.x*.8+css.y*.5,smoothstep(.10,.50,D)*smoothstep(.0,.35,rv),spc,vis,1.));
  g=1.-(1.-g)*(1.-.92*strokes(dot(q,dB),css.x*.5-css.y*.8,smoothstep(.40,.72,D)*smoothstep(.25,.6,rv),spc,vis,2.));
  g=1.-(1.-g)*(1.-.9*strokes(dot(q,dC),css.x+css.y*.1,smoothstep(.62,.93,D)*smoothstep(.45,.85,rv),spc*.82,vis,3.));
  float tooth=smoothstep(.12,.62,grain+.28);
  float smudge=D*D*.30*vis*smoothstep(.5,1.,rv);
  g=clamp(g*mix(.55,1.,tooth)*.94+smudge*(.6+.6*grain),0.,1.);

  if(uFlat<.5){
    /* open ground pales toward the horizon, where strokes would otherwise pile up into a black band */
    float gz=(!sky&&an.y>.7)?smoothstep(.015,.10,abs(rd.y)):1.; g*=mix(.16,1.,gz);
    /* floorboards, at full resolution from the reconstructed position */
    if(!sky&&n.y>.9&&pos.y<.05){ float cw=pos.x/.44, f=max(fwidth(cw),1e-5), ln=1.-smoothstep(.5,1.6,abs(cw-floor(cw+.5))/f); float cv=pos.z/2.9+.37*mod(floor(cw),3.), fv=max(fwidth(cv),1e-5); ln=max(ln,(1.-smoothstep(.5,1.6,abs(cv-floor(cv+.5))/fv))*.8); g=max(g,ln*.42*vis*smoothstep(.20,.05,f)*smoothstep(.3,.8,rv)*(.5+.8*nz.g)); }
    /* contours: two loose passes, slightly out of register, like a searching pencil */
    vec2 e=1.05/uGRes, wb=(vec2(texture(tNoise,css/420.).g,texture(tNoise,css/390.+.4).b)-.5);
    float ed=edge(s+wb*2.6*uDpr/uRes,e); ed=max(ed*.95,edge(s-wb.yx*6.*uDpr/uRes,e)*.42);
    g=max(g,ed*vis*smoothstep(.05,.4,rv)*mix(.62,1.,tooth)*mix(.3,1.,gz));
    /* setting-out: lines to the vanishing point, and compass arcs about the optical axis */
    vec2 vp=(vUv-uVP)*vec2(uAspect,1.); float va=atan(vp.y,vp.x)*24./PI, vr=length(vp);
    float vl=(1.-smoothstep(.4,1.3,abs(va-floor(va+.5))/max(fwidth(va),1e-5)))*smoothstep(.05,.3,vr);
    vl*=smoothstep(.45,.75,texture(tNoise,vec2(floor(va+.5)*.37,vr*.35)).g);
    float cr=vr*7.5, ca=(1.-smoothstep(.5,1.5,abs(cr-floor(cr+.5))/max(fwidth(cr),1e-5)))*smoothstep(.42,.70,texture(tNoise,vec2(floor(cr+.5)*.31,va*.021)).g)*step(.6,cr);
    g=max(g,max(vl*.13,ca*.26)*smoothstep(0.,.5,rv)*(1.-.8*(1.-bare)));
  } else {
    g=max(g,max(line*.96,ghost)*vis*mix(.72,1.,tooth)*smoothstep(.05,.4,rv));
    g=max(g,rim*.95*vis);
  }
  col=mix(col,uInkC,g*.92);

  /* chalk heightening on toned paper */
  float hi=(uNight>.5||scr>.5)?0.:smoothstep(.80,.97,G1.a)*(sky?.35:1.)*vis*smoothstep(.7,1.,rv)*(uFlat>.5?texture(tPlate,s,1.).a*.8:1.);
  float ch=strokes(dot(q,dA)+.004,css.x*.8+css.y*.5,hi,spc*.8,vis,5.);
  col=mix(col,uChalk,clamp(ch*.85+hi*.32,0.,1.)*smoothstep(.2,.7,grain)*(1.-g));
  o0=vec4(col,depth); o1=vec4(s-s0,draw,depth);
}
`;

/* ------------------------------------------------------------------ sheet: lay the oil over the drawing */
export const SHEET = HEAD + PLACE + SCREENS + /* glsl */`
layout(location=0) out vec4 o;
uniform sampler2D tInk,tAux,tG1,tG2,tPaint,tTrail,tNoise,tPrev,tPlate,tVideo;
uniform vec2 uRes,uFocal,uSeed; uniform float uAspect,uFlat,uReveal,uCover,uWet; uniform vec3 uPal[10];
uniform vec4 uWave[3],uMark; uniform float uMix; uniform vec3 uMixO;
void main(){
  vec2 px=vUv*uRes, css=px/uDpr, cc=vec2(css.x,uView.y-css.y); vec4 A=texture(tInk,vUv), B=texture(tAux,vUv);
  vec3 col=A.rgb; float draw=B.z; vec2 s=clamp(place(cc)+B.xy,.0015,.9985);
  vec4 nz=texture(tNoise,css/512.), nl=texture(tNoise,css/1900.+.13+uSeed), P=texture(tPaint,s), g2=texture(tG2,s);
  float fb=texture(tNoise,css/900.+uSeed).g, fb2=nl.b, on=smoothstep(.35,.65,g2.b), leg=g2.a;
  vec2 au=vUv*vec2(uAspect,1.), vv; float rim; float scr=uFlat>.5?screens(s,vv,rim):0.;

  /* how much of the sheet has been painted */
  float cov=uCover*1.9-length((vUv-uFocal)*vec2(uAspect,1.15))*1.35+(fb-.5)*.80;
  vec4 T=texture(tTrail,vUv); cov=max(cov,max(T.g*1.25,T.r*.95));
  float front=0.;
  for(int i=0;i<3;i++){ vec4 w=uWave[i]; if(w.w<=0.) continue;
    float r=length(au-w.xy*vec2(uAspect,1.))+(fb-.5)*.22+(nz.b-.5)*.05+(P.a-.5)*.03, R=w.z*1.05, age=max(w.z-r,0.);
    cov=max(cov,w.w*smoothstep(0.,.03,R-r)*(1.55-age*.72)); front=max(front,exp(-pow((R-r-.012)/.016,2.))*w.w);
  }
  float rv=uReveal*1.35-.35*nl.g; cov=max(cov,on*1.2*smoothstep(.2,.9,rv)); // whatever a plate has claimed is always in colour
  cov*=smoothstep(.02,.34,draw);
  float ph=clamp(P.a,.2,1.)-.6, pm=smoothstep(.46,.53,cov+(fb2-.5)*.34+(nz.g-.5)*.22+ph*.34)*smoothstep(.26,.40,cov)*smoothstep(.14,.24,draw+ph*.12);
  pm=max(pm,on*smoothstep(.2,.9,rv)*smoothstep(.12,.4,draw));

  if(pm>.002){
    vec3 pc=P.rgb; vec4 cr=texture(tPlate,s); cr.rgb=lin(clamp(cr.rgb/max(cr.a,1e-3),0.,1.));
    pc=mix(pc,cr.rgb*(.80+.42*P.a),(1.-pow(1.-cr.a,1.+leg*1.6))*mix(.24,.97,leg)*uFlat); // detail survives the brush
    if(scr>.5) pc=mix(pc,lin(texture(tVideo,vv).rgb)*(.90+.18*P.a),1.);           // and live pictures stay pictures
    float rel=mix(1.,.30,max(scr,leg*.80*uFlat))*mix(1.,.62+.38*cr.a,uFlat);          // thick on the subject, thin on the ground
    vec2 d1=vec2(1.4/uRect.z,0.), d2=vec2(0.,1.4/uRect.w);
    float hx=texture(tPaint,s+d1).a-texture(tPaint,s-d1).a, hy=texture(tPaint,s+d2).a-texture(tPaint,s-d2).a;
    vec3 N=normalize(vec3(-(hx*1.5*rel+dFdx(pm)*1.6),-(hy*1.5*rel+dFdy(pm)*1.6),1.)), Ld=normalize(vec3(-.55,.62,.62));
    float sp=pow(max(dot(N,normalize(Ld+vec3(0,0,1))),0.),46.);
    pc*=.52+.48*max(dot(N,Ld),0.)/Ld.z+.12*(P.a-.5)*rel;
    pc=mix(pc,uPal[6]*(1.+.3*N.x),front*.8*(1.-scr*.7));
    pc+=sp*uWet*rel*(.12+.5*front+.12*dot(P.rgb,LW));
    col*=1.-.90*pm*(1.-pm);                                                       // thickness casts onto the sheet
    col=mix(col,pc,pm);
  }
  /* a grease-pencil playhead, for plates that keep time */
  if(uMark.w>0.){ float d=abs(s.x-uMark.x)*uRect.z, k=step(uMark.y,s.y)*step(s.y,uMark.z); col=mix(col,uPal[6]*.92,(1.-smoothstep(.8,1.9,d+(nz.r-.5)*.9))*k*uMark.w*smoothstep(.2,.5,draw)); }

  /* change of scene: the new sheet arrives behind the wave, the old one is only a photograph of itself */
  if(uMix<1.){
    float r=length(au-uMixO.xy*vec2(uAspect,1.))+(fb-.5)*.26+(P.a-.5)*.05, R=uMix*(uAspect+.75), a=smoothstep(-.004,.006,R-r);
    float b=exp(-pow((R-r-.015)/.022,2.)); col=mix(texture(tPrev,vUv).rgb,col,a);
    vec3 rc=mix(uPal[6],uPal[8],smoothstep(.3,.7,fb2))*(.72+.6*P.a); col=mix(col,rc,b*smoothstep(.02,.3,draw)*(1.-smoothstep(.8,1.,uMix))*.95);
  }
  o=vec4(col,A.a);
}
`;

/* ------------------------------------------------------------------ varnish: refraction, dispersion, display transform
 * Samples stay inside the sheet: a wave that crosses the edge of a narrow phone must not smear the last column of texels. */
export const VARNISH = HEAD + /* glsl */`
layout(location=0) out vec4 o;
uniform sampler2D tDiffuse; uniform float uAspect,uDisperse,uLens; uniform vec4 uPointer,uRing;
vec3 tap(vec2 uv){ return texture(tDiffuse,clamp(uv,0.003,0.997)).rgb; }
void main(){
  vec2 k=vec2(uAspect,1.), p=vUv*k, off=vec2(0.);
  vec2 a=p-uRing.xy*k; float r=length(a), b=exp(-pow((r-uRing.z)/.05,2.))*uRing.w; off+=a/max(r,1e-3)*b*.011;
  vec2 c=p-uPointer.xy*k; float d=length(c), l=smoothstep(.13,.0,d); off+=(-c*.10*l*uLens)-uPointer.zw*l*.05;
  off/=k; vec2 rim=smoothstep(vec2(0.),vec2(.04),min(vUv,1.-vUv)); off*=rim.x*rim.y;   // and the pull itself fades out at the border
  vec2 fr=(vUv-.5)*uDisperse*.0016;
  vec3 col=dot(off,off)<1e-9&&uDisperse<=0.?texture(tDiffuse,vUv).rgb:vec3(tap(vUv+off*1.35+fr).r,tap(vUv+off).g,tap(vUv+off*.65-fr).b);
  col=clamp(col,0.,1.); col=mix(col*12.92,1.055*pow(max(col,1e-5),vec3(1./2.4))-.055,step(.0031308,col));
  o=vec4(col+(hash1(gl_FragCoord.xy)-.5)/255.,1.);
}
`;

export const COPY = HEAD + /* glsl */`
layout(location=0) out vec4 o; uniform sampler2D tDiffuse; void main(){ o=vec4(texture(tDiffuse,vUv).rgb,1.); }
`;
