/* GLSL ES 3.00 for the shader window. Adapted from the atelier engine (feat/atelier-c2-focused-stage).

     Baked once per drawing and size, in bands:
       NOISE      a 512² tile: chalk tooth, fbm, bristles
       WORLD      ray trace a list of parts (boxes, drums, extruded type) into a G-buffer
                    g0 normal.xyz, depth from the focal plane   g1 pigment, tone
                    g2 decal uv, stroke direction, part id
       PAINT      lay four sizes of brush dab over the G-buffer (colour + height)
       LAYERS     chalk hatching, contours, lit oil, its relief and sharp depth, packed into four RGBA8 layers
       NEAR       a small blurred nearness map, used to lean the layers with the pointer
     Drawn per frame, and only while something moves:
       TRAIL      a 320 × 180 ping-pong buffer that remembers where the brush has been
       COMPOSITE  one pass: reveal the chalk, wet the oil, light the relief, mix the channels

   The parts come from data (scene.js), so no drawing needs a shader of its own and nothing compiles after boot. */

export const MAX_PARTS = 208;
const VERSION = "#version 300 es\n";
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
// A drawing camera: parallel projection by default, with an optional touch of perspective.
const CAMERA = /* glsl */`uniform vec3 uTa; uniform mat3 uCam; uniform float uSpan, uDist, uPersp, uAspect;
void ray(vec2 s, out vec3 ro, out vec3 rd){
  vec2 p=(s*2.-1.)*vec2(uAspect,1.)*uSpan; vec3 side=uCam*vec3(p,0.);
  rd=normalize(uCam[2]+side*uPersp/uDist+1e-5); ro=uTa+side*(1.-uPersp)-uCam[2]*uDist;
}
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
  o = vec4(smoothstep(.22,.78,tooth), smoothstep(.2,.8,fbm(u,6.,6)), smoothstep(.2,.8,fbm(u+.37,10.,5)), fbm(u,48.,3));
}
`;

/* ------------------------------------------------------------------ world: parts on a drafting board */
export const WORLD = HEAD + SHEET_UV + CAMERA + /* glsl */`
layout(location=0) out vec4 g0;
layout(location=1) out vec4 g1;
layout(location=2) out vec4 g2;
/* part i:  P[4i]   centre.xyz, kind   0 box  1 extruded shape  2 drum (y axis)  3 mark lying on the board
            P[4i+1] half.xyz, face     0 front (+z)  1 top (+y)  2 side (-x): where its decal or outline sits
            P[4i+2] pigment, part id, decal (0 none, 1 lettering, 2 picture, 3 solid cap), outline range in world units
            P[4i+3] atlas rectangle, u0 v0 u1 v1 */
layout(std140) uniform Parts { vec4 P[${MAX_PARTS * 4}]; };
uniform int uN, uZero; uniform vec3 uSun, uPal[24]; uniform sampler2D tShape, tAtlas;
float shape(int i, vec2 q){ vec4 r=P[4*i+3]; vec2 u=clamp(q,-1.,1.)*.5+.5; return (textureLod(tShape,mix(r.xy,r.zw,u),0.).r-.5)*P[4*i+2].w; }
vec2 face(int ax, vec3 p, vec3 h){ return ax==0?vec2(p.x/h.x,-p.y/h.y):ax==1?vec2(p.x/h.x,p.z/h.z):vec2(p.z/h.z,-p.y/h.y); }
// Nearest part along a ray. any > 0 stops at the first hit, for shadows.
int trace(vec3 ro, vec3 rd, float tmax, int any, out float t, out vec3 n){
  int id=-1; t=tmax; n=vec3(0.,1.,0.); if(rd.y<0.&&any==0){ float g=-ro.y/rd.y; if(g>0.&&g<t){ t=g; id=1000; } }
  vec3 m=1./rd;
  for(int i=min(uZero,0);i<uN;i++){
    vec4 A=P[4*i], B=P[4*i+1]; if(A.w>2.5) continue; vec3 o=ro-A.xyz, k=abs(m)*B.xyz, a=-m*o-k, b=-m*o+k;
    float tn=max(max(a.x,a.y),a.z), tf=min(min(b.x,b.y),b.z); if(tn>tf||tf<.001||tn>t) continue;
    vec3 nn=-sign(rd)*step(a.yzx,a.xyz)*step(a.zxy,a.xyz); float th=max(tn,0.);
    if(A.w>1.5){                                                        // drum
      float qa=dot(rd.xz,rd.xz), qb=dot(o.xz,rd.xz), qc=dot(o.xz,o.xz)-B.x*B.x, qd=qb*qb-qa*qc; if(qd<0.) continue; qd=sqrt(qd);
      float c0=(-qb-qd)/qa, c1=(-qb+qd)/qa; if(c0>a.y){ th=c0; nn=vec3((o.xz+rd.xz*c0)/B.x,0.).xzy; } else { th=a.y; nn=vec3(0.,-sign(rd.y),0.); }
      if(th>min(c1,b.y)||th<.001) continue;
    } else if(A.w>.5){                                                  // extruded outline: sphere trace the 2D distance field inside its box
      int ax=int(B.w); vec2 d2=ax==0?rd.xy:ax==1?rd.xz:rd.zy; float sl=max(length(d2),1e-3); bool in2=false;
      for(int s=0;s<34;s++){ vec3 p=o+rd*th; vec2 q=face(ax,p,B.xyz); float d=shape(i,q);
        if(d<.004){ in2=true; if(s>0){ vec2 e=vec2(.012,0.); vec2 g=vec2(shape(i,q+e.xy)-shape(i,q-e.xy),shape(i,q+e.yx)-shape(i,q-e.yx)); g/=ax==0?B.xy:ax==1?B.xz:B.zy; g=normalize(g+1e-5); nn=ax==0?vec3(g.x,-g.y,0.):ax==1?vec3(g.x,0.,g.y):vec3(0.,-g.y,g.x); } break; }
        th+=max(d,.006)/sl; if(th>tf) break; }
      if(!in2) continue;
    }
    if(th>.001&&th<t){ t=th; n=nn; id=i; if(any>0) return id; }
  }
  return id;
}
float map(vec3 p){
  float d=p.y; for(int i=min(uZero,0);i<uN;i++){ vec4 A=P[4*i], B=P[4*i+1]; if(A.w>2.5) continue; vec3 o=p-A.xyz, q=abs(o)-B.xyz; float b=length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.); if(A.w>.5&&A.w<1.5&&b<d) b=max(b,shape(i,face(int(B.w),o,B.xyz))); d=min(d,b); } return d;
}
vec3 lin(vec3 c){ return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); }
void main(){
  vec3 ro,rd; ray(sheet(vUv),ro,rd); float t; vec3 n; int id=trace(ro,rd,1e3,0,t,n); vec3 pos=ro+rd*t;
  int pig=0; float part=0.; vec2 uv=vec2(-1.); vec3 pic=vec3(-1.);
  if(id==1000){ for(int i=min(uZero,0);i<uN;i++){ if(P[4*i].w<2.5) continue; vec3 o=pos-P[4*i].xyz, h=P[4*i+1].xyz; if(abs(o.x)<h.x&&abs(o.z)<h.z){ vec4 r=P[4*i+3]; uv=mix(r.xy,r.zw,face(1,o,h)*.5+.5); } } }
  else if(id>=0){ vec4 A=P[4*id], B=P[4*id+1], C=P[4*id+2], r=P[4*id+3]; pig=int(C.x); part=C.y; int ax=int(B.w);
    if(C.z>.5&&(ax==0?n.z:ax==1?n.y:-n.x)>.5){ vec2 q=mix(r.xy,r.zw,face(ax,pos-A.xyz,B.xyz)*.5+.5); if(C.z>2.5) part+=.5; else if(C.z>1.5){ pic=lin(textureLod(tAtlas,q,0.).rgb); part+=.25; } else uv=q; } }
  float ndl=dot(n,uSun), sh=0.; vec3 on=pos+n*.012; if(ndl>0.){ float ts; vec3 ns; sh=trace(on,uSun,60.,1,ts,ns)<0?1.:0.; }
  float ao=0., w=1.; for(int i=min(uZero,0)+1;i<=3;i++){ float h=.16*float(i)*float(i); ao+=(h-map(pos+n*h))*w; w*=.55; } ao=clamp(1.-.62*ao,0.,1.);
  float key=max(ndl,0.)*sh, sky=.5+.5*n.y, bou=max(0.,.6-.6*n.y)*ao, k=smoothstep(.02,.62,key);
  vec3 lit=uPal[2*pig], sha=uPal[2*pig+1];
  if(id==1000){ float a=sin(pos.x*.31+1.3)+sin(pos.z*.43-.6)+sin((pos.x+pos.z)*.17+2.), b=smoothstep(.5,1.7,a), c=smoothstep(.6,2.,-a); lit=mix(mix(lit,uPal[20],b*.75),uPal[6]*.8,c*.55); sha=mix(sha,uPal[15],b*.4); } // the board drifts between three pigments
  if(pic.x>=0.){ lit=pic; sha=pic*vec3(.40,.44,.62)+uPal[1]*.06; }
  vec3 col=mix(sha*(.42+.72*ao)+sky*ao*vec3(.05,.08,.14)*.5,lit*(.70+.36*key),k)+bou*uPal[0]*sha*.35;
  float al=pic.x>=0.?.18+.95*sqrt(dot(pic,vec3(.3,.59,.11))):id==1000?.44:.98, tone=clamp((.05+.17*sky*ao+.15*ao+.72*key)*al,0.,1.);
  vec3 T=abs(n.y)>.75?vec3(1.,0.,.3):normalize(cross(n,vec3(0,1,0))); vec2 d=(T*uCam).xy; d=length(d)>1e-3?normalize(d):vec2(1.,0.);
  g0=vec4(n,t-uDist); g1=vec4(max(col,0.),tone); g2=vec4(uv,atan(d.y,d.x),part);
}
`;

/* ------------------------------------------------------------------ paint: brush dabs */
export const PAINT = HEAD + /* glsl */`
layout(location=0) out vec4 o;      // colour, height
layout(location=1) out vec4 oDab;   // which dab is on top here: its centre and a number of its own
uniform sampler2D tG1, tG2, tNoise; uniform vec2 uPR; uniform float uScale; uniform vec3 uPal[24]; uniform int uZero;
const vec4 SIZE=vec4(46.,27.,15.,8.), SEED=vec4(1.3,41.7,83.1,17.9), FINE=vec4(0.,0.,.16,.40);
void main(){
  vec2 px=vUv*uPR; vec4 acc=vec4(textureLod(tG1,vUv,0.).rgb,.2), dab=vec4(vUv,.5,1.);
  for(int pass=min(uZero,0);pass<4;pass++){
    float s=SIZE[pass]*uScale, seed=SEED[pass], fine=FINE[pass], lod=log2(563./s); // bristles are finer than a pixel, so read a filtered mip
    vec2 ci=floor(px/s); float best=-1.; vec4 bc=vec4(0.); vec3 bd=vec3(0.); float ba=0.;
    for(int j=0;j<9;j++){
      vec2 c=ci+vec2(j%3-1,j/3-1); vec4 h=hash4(c+seed), h2=hash4(c*1.7+seed+9.1);
      if(h2.x<best) continue;
      vec2 ctr=(c+.5+(h.xy-.5)*.86)*s, cu=clamp(ctr/uPR,.001,.999);
      vec4 a1=textureLod(tG1,cu,0.); float dir=textureLod(tG2,cu,0.).z;
      float ang=dir+(h.z-.5)*.7+(h.w>.86?1.5:0.); vec2 d=vec2(cos(ang),sin(ang));
      if(fine>0.){ // finer brushes only go where the picture has detail
        vec3 b1=textureLod(tG1,cu+d*s*.9/uPR,0.).rgb-a1.rgb, b2=textureLod(tG1,cu+vec2(-d.y,d.x)*s*.9/uPR,0.).rgb-a1.rgb;
        if(dot(abs(b1)+abs(b2),vec3(1.))<fine*(.6+h2.y)) continue;
      }
      vec2 q=px-ctr; q=vec2(dot(q,d),dot(q,vec2(-d.y,d.x)))/s;
      float br=textureLod(tNoise,vec2(q.x*.035+h.x*5.,q.y*.32+h.y*3.),lod-1.7).b, br2=textureLod(tNoise,vec2(q.x*.05+h.y*5.,q.y*1.1+h.x*3.),lod).r;
      float e=pow(pow(abs(q.x)/1.14,3.)+pow(abs(q.y)/.42,3.),1./3.)+(br-.5)*.55*smoothstep(-.2,1.1,q.x)+(br2-.5)*.18;
      float a=1.-smoothstep(.86,1.,e); if(a<.3) continue;
      float lip=smoothstep(.55,.86,e)*.26, hgt=(.30+.62*br+.42*br2+lip)*a;
      vec3 col=a1.rgb*(1.+(h2.z-.5)*.30); // broken colour: neighbouring pigments creep in
      vec3 other=h2.w<.33?uPal[2]:h2.w<.66?uPal[7]:uPal[1]; col=mix(col,other*(.25+a1.a*.9),.06+.13*h2.y*h2.y);
      col*=.86+.28*br2;
      best=h2.x; bd=vec3(cu,fract(h2.x*7.31+h.y)); bc=vec4(col,hgt); ba=smoothstep(.3,.62,a);
    }
    acc=mix(acc,vec4(bc.rgb,bc.a+acc.a*.22),ba); if(ba>.5) dab.xyz=bd;
  }
  o=acc; oDab=dab;
}
`;

/* ------------------------------------------------------------------ layers: everything the window will ever need, at full resolution */
export const LAYERS = HEAD + SHEET_UV + CAMERA + /* glsl */`
layout(location=0) out vec4 oInk;   // three families of chalk hatching, then contours, lettering, grid
layout(location=1) out vec4 oTone;  // grain of the ground, chalk dust, depth contours, the order in which it is drawn
layout(location=2) out vec4 oOil;   // pigment (gamma 2), gloss
layout(location=3) out vec4 oRel;   // relief normal.xy, sharp depth, how readily this spot takes paint
uniform sampler2D tG0,tG1,tG2,tPaint,tDab,tNoise,tAtlas;
uniform vec2 uRes,uGRes,uFocal,uDepth; uniform float uDpr,uSpacing;
const vec3 LETTER=vec3(.93,.94,.90);
float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
// One family of lines. Spacing stays constant on screen: c is a coordinate on the surface, and every other line
// fades as it halves in density, so a face can turn away without its hatching closing up.
float strokes(float c, float al, float amt, float px, float seed){
  vec2 gc=vec2(dFdx(c),dFdy(c)); float w=max(length(gc),1e-6), L=log2(px*w), f=floor(L), k=L-f, s=exp2(f);
  float wob=(texture(tNoise,vec2(al*.006+seed,seed*3.1)).g-.5)*.55, x=c/s+wob*.42, id=floor(x+.5), d=abs(x-id)*s/w;
  float odd=mod(id,2.), keep=1.-odd*smoothstep(.25,.95,k), rn=hash1(vec2(id,seed+floor(L)*7.)), br=texture(tNoise,vec2(al*.0045+rn*9.,rn*5.)).g;
  float a=amt*keep*smoothstep(.0,.42,amt*1.25-br*.40+.10), lw=(.20+.62*a+.22*(br-.5))*uDpr;
  return a*(1.-smoothstep(lw-.5*uDpr,lw+.7*uDpr,d));
}
float edge(vec2 u, vec2 e){
  vec4 m=texture(tG0,u), a=texture(tG0,u+e), b=texture(tG0,u-e), c=texture(tG0,u+vec2(e.x,-e.y)), d=texture(tG0,u+vec2(-e.x,e.y));
  float dz=abs(a.w+b.w-2.*m.w)+abs(c.w+d.w-2.*m.w), dn=length(a.xyz-b.xyz)+length(c.xyz-d.xyz);
  float ia=floor(texture(tG2,u+e).w), ib=floor(texture(tG2,u-e).w), ic=floor(texture(tG2,u+vec2(e.x,-e.y)).w), id=floor(texture(tG2,u+vec2(-e.x,e.y)).w);
  return clamp(smoothstep(.10,.45,dz)+smoothstep(.35,1.1,dn)*.9+smoothstep(.4,1.2,abs(ia-ib)+abs(ic-id))*.8,0.,1.);
}
void main(){
  vec2 sUv=sheet(vUv), px=sUv*uRes, css=px/uDpr, lpx=1./(uRes*uExt.xy); // lpx: one layer pixel
  vec4 nz=texture(tNoise,css/512.), nl=texture(tNoise,css/1900.+.13), ng=texture(tNoise,css/230.+.7);
  float grain=nz.r*.55+ng.r*.45;
  vec4 G0=texture(tG0,vUv), G1=texture(tG1,vUv), G2=textureLod(tG2,(floor(vUv*uGRes)+.5)/uGRes,0.); vec2 ge=.52/uGRes*max(1.,uGRes.x/(uRes.x*uExt.x));
  vec3 ro,rd; ray(sUv,ro,rd); vec3 n=normalize(G0.xyz+1e-5), pos=ro+rd*(G0.w+uDist); float part=G2.w; bool board=part<.5, picture=fract(part)>.1&&fract(part)<.4, solid=fract(part)>.4; float D=G1.a;

  /* chalk hatching: lit faces carry the lines, shadow is where the ground is left alone */
  vec3 an=abs(n); vec2 q; vec2 dA,dB,dC;
  if(an.y>an.x&&an.y>an.z){ q=pos.xz; dA=normalize(vec2(1.,.55)); dB=normalize(vec2(.55,-1.)); dC=vec2(0.,1.); }
  else if(an.x>an.z){ q=pos.zy; dA=vec2(0.,1.); dB=normalize(vec2(1.,.9)); dC=normalize(vec2(1.,-.9)); }
  else { q=pos.xy; dA=normalize(vec2(.9,1.)); dB=vec2(0.,1.); dC=normalize(vec2(-.9,1.)); }
  float spc=uSpacing*uDpr, tooth=smoothstep(.08,.58,grain+.26), tk=mix(.5,1.,tooth);
  float gA=strokes(dot(q,dA),css.x*.8+css.y*.5,smoothstep(.16,.66,D)*(board?.55:1.),spc,1.);
  float gB=strokes(dot(q,dB),css.x*.5-css.y*.8,smoothstep(.60,.95,D)*.8,spc*1.3,2.);
  float gC=strokes(dot(q,dC),css.x+css.y*.1,smoothstep(.84,1.,D)*.6,spc*1.3,3.);

  /* the drafting grid on the board */
  float ln=0.;
  if(board){ vec2 g=pos.xz, f=max(fwidth(g),1e-5), a=1.-smoothstep(.35*uDpr,1.15*uDpr,abs(g-floor(g+.5))/f), h=g/5., b=1.-smoothstep(.5*uDpr,1.3*uDpr,abs(h-floor(h+.5))*5./f); ln=max(max(a.x,a.y)*.13,max(b.x,b.y)*.34)*(.55+.7*nz.g); }
  /* contours: one firm line, one searching pass slightly out of register */
  vec2 wb=vec2(texture(tNoise,css/420.).g,texture(tNoise,css/390.+.4).b)-.5;
  float ed=edge(vUv+wb*.5*uDpr*lpx,ge); ed=max(ed,edge(vUv-wb.yx*3.4*uDpr*lpx,ge)*.22); ln=max(ln,ed*mix(.68,1.,tooth));
  /* a picture is drawn from its own brightness */
  if(picture){ vec2 e=1.1*uDpr*lpx; float l0=sqrt(lum(texture(tG1,vUv+vec2(e.x,0.)).rgb))-sqrt(lum(texture(tG1,vUv-vec2(e.x,0.)).rgb)), l1=sqrt(lum(texture(tG1,vUv+vec2(0.,e.y)).rgb))-sqrt(lum(texture(tG1,vUv-vec2(0.,e.y)).rgb)); ln=max(ln,smoothstep(.05,.30,length(vec2(l0,l1)))*mix(.7,1.,tooth)); }
  /* lettering */
  float text=0.; if(G2.x>=0.){ text=texture(tAtlas,G2.xy).a; ln=max(ln*(1.-text),text*mix(.74,1.,tooth)); gA*=1.-text; gB*=1.-text; }
  if(solid){ ln=max(ln,mix(.62,.95,tooth)); gA=gB=gC=0.; }                 // small raised type reads as chalk lettering
  float dc=(G0.w-uDepth.x)/(uDepth.y-uDepth.x)*18., iso=(1.-smoothstep(.5*uDpr,1.5*uDpr,abs(dc-floor(dc+.5))/max(fwidth(dc),1e-4)))*(1.-smoothstep(.12,.4,fwidth(dc)/uDpr));
  float vr=length((sUv-uFocal)*vec2(uAspect,1.));
  oInk=vec4(vec3(gA,gB,gC)*tk,ln);
  oTone=vec4((grain-.5)*.5+.5,D*D*(board?.10:.34)*(.55+.7*grain),iso,clamp(vr*.52+(nl.g-.5)*.4+(nz.b-.5)*.14,0.,1.));

  /* oil */
  vec4 P=texture(tPaint,vUv); vec3 pc=mix(P.rgb,G1.rgb*(.82+.4*P.a),picture?.55:.18)*(1.+.12*(P.a-.5)); pc=mix(pc,LETTER*(.8+.4*P.a),text*.92);
  vec2 d1=vec2(1.4*uDpr*lpx.x,0.), d2=vec2(0.,1.4*uDpr*lpx.y);
  float hx=texture(tPaint,vUv+d1).a-texture(tPaint,vUv-d1).a, hy=texture(tPaint,vUv+d2).a-texture(tPaint,vUv-d2).a;
  oOil=vec4(sqrt(clamp(pc,0.,1.)),.12+.5*lum(P.rgb));
  // Coverage is decided once per dab, at its centre, so paint stops at the end of a stroke and never at a cut line.
  vec4 B=texture(tDab,vUv); float ph=clamp(P.a,.2,1.)-.6, take=(B.z-.5)*.44+(nz.g-.5)*.14+ph*.50;
  oRel=vec4(vec2(hx,hy)*1.1*.5+.5,clamp((G0.w-uDepth.x)/(uDepth.y-uDepth.x),0.,1.),(clamp(take,-1.2,.45)+1.2)/1.65);
}
`;

/* ------------------------------------------------------------------ nearness, blurred until it can bend a drawing without tearing it */
export const NEAR = HEAD + /* glsl */`
out vec4 o; uniform sampler2D tG0; uniform float uAspect; uniform vec2 uDepth;
void main(){ float s=0., w=0.; for(int y=-5;y<=5;y++) for(int x=-5;x<=5;x++){ vec2 d=vec2(x,y)*.014; float k=exp(-dot(d,d)*230.); float t=textureLod(tG0,clamp(vUv+d/vec2(uAspect,1.),.002,.998),0.).w; s+=k*(1.-clamp((t-uDepth.x)/(uDepth.y-uDepth.x),0.,1.)); w+=k; } o=vec4(s/w,0.,0.,1.); }
`;

/* ------------------------------------------------------------------ trail: where the brush has been */
export const TRAIL = HEAD + /* glsl */`
out vec4 o; // paint, brush velocity.xy, wetness
uniform sampler2D tTrail; uniform vec4 uSeg, uWave[3]; uniform vec3 uReach; uniform vec2 uVel; uniform float uAspect, uInk, uKeep, uDry, uRad;
void main(){
  vec4 v=texture(tTrail,vUv); v.x*=uKeep; v.w*=uDry; vec2 k=vec2(uAspect,1.), p=vUv*k;
  vec2 a=uSeg.xy*k, b=uSeg.zw*k, ab=b-a; float h=clamp(dot(p-a,ab)/max(dot(ab,ab),1e-6),0.,1.), d=length(p-a-ab*h);
  float s=uInk*smoothstep(uRad,uRad*.18,d); v.x=max(v.x,s); v.yz=mix(v.yz,uVel,s*.8); v.w=max(v.w,s);
  for(int i=0;i<3;i++){ vec4 w=uWave[i]; if(w.w<=0.) continue; vec2 c=p-w.xy*k; float r=length(c), m=min(1.,w.w)*smoothstep(0.,.05,w.z-r)*smoothstep(uReach[i],uReach[i]*.45,r); if(m>v.x){ v.yz=mix(v.yz,c/max(r,1e-3)*.35,.5); v.w=max(v.w,m*smoothstep(.30,.0,w.z-r)); v.x=m; } }
  o=v;
}
`;

/* ------------------------------------------------------------------ composite: the only full-window pass that runs per frame */
export const COMPOSITE = HEAD + SHEET_UV + /* glsl */`
out vec4 o;
uniform sampler2D tInk,tTone,tOil,tRel,tTrail,tNear,tNoise;
uniform vec3 uGround,uDeep,uChalk,uRidge,uKey,uMark,uOn; uniform vec2 uRes,uLean; uniform float uAspect,uDpr,uReveal; uniform vec4 uRing,uLens; uniform vec3 uPtr;

// Varnish: a wave front and a fast brush refract the sheet. Every lookup is clamped, so an edge can never streak.
vec2 varnish(vec2 uv, vec2 off){
  vec2 k=vec2(uAspect,1.), p=uv*k, d=vec2(0.);
  vec2 a=p-uRing.xy*k; float r=length(a); d+=a/max(r,1e-3)*exp(-pow((r-uRing.z)/.05,2.))*uRing.w*.011;
  float l=smoothstep(.16,.0,length(p-uLens.xy*k)); d-=uLens.zw*l*.012;
  return clamp((uv+off+d/k+uExt.zw)/uExt.xy,.003,.997);
}
float tick(float c, float every){ return abs(c-floor(c/every+.5)*every); }
void main(){
  vec4 tr=texture(tTrail,vUv); float z=texture(tNear,clamp((vUv+uExt.zw)/uExt.xy,.003,.997)).r; vec2 lay=varnish(vUv,uLean*(z-.45));
  vec4 ink=texture(tInk,lay), tone=texture(tTone,lay), rel=texture(tRel,lay); vec2 css=vUv*uRes/uDpr; vec4 nz=texture(tNoise,css/900.);
  float vig=smoothstep(1.25,.35,length((vUv-.5)*vec2(1.5,1.4)));

  /* the ground, and the depth channel laid on it: near is bright, with contours at equal steps */
  vec3 col=mix(uDeep,uGround,vig)*(.86+.28*tone.r); float dep=rel.b;
  if(uOn.y>0.){ vec3 map=mix(mix(mix(vec3(.62,.90,.92),vec3(.20,.50,.62),uOn.x),vec3(.04,.22,.42),smoothstep(0.,.55,dep)),vec3(.006,.020,.055),smoothstep(.45,1.,dep)); col=mix(col,map*(.9+.2*tone.r)+tone.b*.22,uOn.y*mix(1.,.72,uOn.x)); }

  /* chalk arrives from the focal point outward: contours first, then each family of hatching */
  float rv=uReveal*1.9-tone.a*.9;
  vec3 g3=ink.rgb*vec3(smoothstep(0.,.35,rv),smoothstep(.25,.6,rv)*.9,smoothstep(.45,.85,rv)*.85);
  float g=clamp(1.-(1.-g3.x)*(1.-g3.y)*(1.-g3.z),0.,1.)*.62+tone.g*smoothstep(.5,1.,rv)*.5; g=max(g,ink.a*smoothstep(-.05,.3,rv));
  col=mix(col,uChalk,clamp(g,0.,1.)*.86*uOn.x*(.82+.18*vig));
  float front=exp(-pow((rv-.12)/.10,2.))*(1.-smoothstep(.8,1.,uReveal))*uOn.x; col+=uMark*front*ink.a*.8;         // the drawing head, where a line is being laid down

  /* oil: only where the brush has been */
  float take=rel.a*1.65-1.2, cov=tr.x*1.25*uOn.z, pm=smoothstep(.46,.53,cov+take)*smoothstep(.27,.31,cov+take*.12);
  vec2 so=vec2(-3.2,4.)*uDpr/(uRes*uExt.xy); vec4 rs=texture(tRel,clamp(lay+so,.003,.997)); float ps=smoothstep(.42,.60,cov+rs.a*1.65-1.2)*smoothstep(.25,.33,cov);
  col*=1.-.55*ps*(1.-pm);                                                   // thickness casts onto the ground
  float ring=0.; if(uRing.w>0.){ float r=length((vUv-uRing.xy)*vec2(uAspect,1.))+(nz.g-.5)*.16+(rel.r-.5)*.03; ring=exp(-pow((uRing.z-r-.012)/.015,2.))*uRing.w*smoothstep(.1,.3,take+1.1)*uOn.z; }
  if(pm>.002){
    vec2 drag=tr.yz*tr.w*vec2(.010,.014); vec4 oil=texture(tOil,clamp(lay-drag,.003,.997)); vec3 pc=oil.rgb*oil.rgb;   // wet paint is pulled along by the brush
    vec3 N=normalize(vec3(-(rel.xy*2.-1.)*1.5-vec2(dFdx(pm),dFdy(pm))*1.6,1.));
    float dl=max(dot(N,uKey),0.)/uKey.z, sp=pow(max(dot(N,normalize(uKey+vec3(0.,0.,1.))),0.),46.);
    pc*=.50+.50*dl; pc=mix(pc,uRidge*(1.+.3*N.x),ring*.7); pc+=sp*(oil.a*.30+.07+.5*ring+.28*tr.w);
    col=mix(col,pc,pm);
  }

  /* the instrument: rulers along the left and bottom edges, hairlines and an index that follow the pointer */
  vec2 e=css; float inX=step(e.y,tick(e.x,50.)<.5?9.:tick(e.x,10.)<.5?4.:0.), inY=step(e.x,tick(e.y,50.)<.5?9.:tick(e.y,10.)<.5?4.:0.);
  col=mix(col,uChalk,max(inX,inY)*.5);
  if(uPtr.z>0.){ vec2 c=uPtr.xy*uRes/uDpr, a=abs(css-c); float gap=smoothstep(10.,16.,max(a.x,a.y)), hair=max(step(a.x,.5),step(a.y,.5))*gap; col=mix(col,uChalk,hair*.26*uPtr.z);
    float idx=max(step(a.x,1.)*step(css.y,13.),step(a.y,1.)*step(css.x,13.)); col=mix(col,uMark,idx*uPtr.z); }
  col=clamp(col,0.,1.); o=vec4(mix(col*12.92,1.055*pow(col,vec3(1./2.4))-.055,step(.0031308,col))+(hash1(gl_FragCoord.xy)-.5)/255.,1.);
}
`;
