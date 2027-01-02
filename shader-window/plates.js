/* Turns any picture into the two plates the folded sheet needs: a graphite drawing and an oil painting of it.
   Runs offline, in scripts/bake-plates.mjs, so a visitor never compiles any of this. The brush is the easel's own
   (PAINT in glsl.js), steered here by the picture's edges instead of by a 3D scene.

     TENSOR   which way things run at each spot, from the picture's own gradients, smoothed
     LINE     contours along that flow, graphite shading and white chalk, on bare toned paper. One grey channel:
              .5 is bare paper, darker is graphite, lighter is chalk
     OIL      four sizes of dab laid along the flow, coarse to fine, then lit from the upper left */
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
in vec2 vUv; out vec4 o;
uniform sampler2D tSrc, tDir, tNoise, tOil; uniform vec2 uRes, uTone; uniform int uZero; uniform float uGrain;
float hash1(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec4 hash4(vec2 p){ vec4 q = fract(vec4(p.xyxy)*vec4(.1031,.1030,.0973,.1099)); q += dot(q, q.wzxy+33.33); return fract((q.xxyz+q.yzzw)*q.zywx); }
float lum(vec3 c){ return dot(c, vec3(.3,.59,.11)); }
float tone(vec2 u){ return clamp((lum(textureLod(tSrc,u,0.).rgb)-uTone.x)/(uTone.y-uTone.x),0.,1.); }
float toneB(vec2 u, float lod){ return clamp((lum(textureLod(tSrc,u,lod).rgb)-uTone.x)/(uTone.y-uTone.x),0.,1.); }
vec2 flow(vec2 u){ vec3 t=textureLod(tDir,u,0.).xyz; float a=.5*atan(2.*t.y,t.x-t.z)+1.5708; return vec2(cos(a),sin(a)); }
float aniso(vec2 u){ vec3 t=textureLod(tDir,u,0.).xyz; float d=length(vec2(t.x-t.z,2.*t.y)); return d/(t.x+t.z+1e-4); }
`;
export const PLATE_VERT = `#version 300 es
out vec2 vUv; void main(){ vUv=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(vUv*2.-1.,0.,1.); }`;
export const TENSOR = HEAD + `
void main(){ vec3 s=vec3(0.); float w=0.; vec2 e=1./uRes;
  for(int y=-6;y<=6;y++) for(int x=-6;x<=6;x++){ vec2 d=vec2(x,y)*1.5, u=vUv+d*e; float k=exp(-dot(d,d)/50.);
    float gx=toneB(u+vec2(1.5*e.x,0.),1.)-toneB(u-vec2(1.5*e.x,0.),1.), gy=toneB(u+vec2(0.,1.5*e.y),1.)-toneB(u-vec2(0.,1.5*e.y),1.);
    s+=k*vec3(gx*gx,gx*gy,gy*gy); w+=k; }
  o=vec4(s/w*40.,1.); }`;
export const LINE = HEAD + `
float dog(vec2 u, vec2 g){ vec2 e=1./uRes; float a=0.,b=0.,wa=0.,wb=0.; for(int i=-4;i<=4;i++){ float x=float(i)*.8, t=tone(u+g*x*e), ka=exp(-x*x/1.5), kb=exp(-x*x/5.2); a+=ka*t; wa+=ka; b+=kb*t; wb+=kb; } return a/wa-b/wb*.985; }
// graphite follows form: noise smeared along the flow, so the shading bends round whatever it describes
float smear(vec2 px, float len, float scale, float turn){ vec2 p=px, q=px; float s=0., w=0.; mat2 R=mat2(cos(turn),-sin(turn),sin(turn),cos(turn)); vec2 d0=R*flow(px/uRes), d1=-d0;
  for(int i=0;i<18;i++){ float k=1.-float(i)/18.; s+=k*(textureLod(tNoise,p*scale/512.,0.).r+textureLod(tNoise,q*scale/512.,0.).r); w+=2.*k;
    vec2 a=R*flow(p/uRes), b=R*flow(q/uRes); d0=dot(a,d0)<0.?-a:a; d1=dot(b,d1)<0.?-b:b; p+=d0*len/18.; q+=d1*len/18.; } return s/w; }
void main(){
  vec2 px=vUv*uRes, e=1./uRes, f=flow(vUv), g=vec2(-f.y,f.x);
  float s=0.,w=0.; vec2 p=vUv,q=vUv,dp=f,dq=-f;
  for(int i=0;i<7;i++){ float k=exp(-float(i*i)/14.); vec2 a=flow(p), b=flow(q); s+=k*(dog(p,vec2(-a.y,a.x))+dog(q,vec2(-b.y,b.x))); w+=2.*k; dp=dot(a,dp)<0.?-a:a; dq=dot(b,dq)<0.?-b:b; p+=dp*e; q+=dq*e; }
  s/=w; float line=1.-smoothstep(-.028,.004,s), lite=smoothstep(.030,.075,s);
  float tooth=textureLod(tNoise,px/512.*1.0,0.).r, tooth2=textureLod(tNoise,px/512.*2.3+.37,0.).r, grain=mix(tooth,tooth2,.5);
  float T=mix(toneB(vUv,1.),toneB(vUv,2.5),.5), D=1.-T;
  float h1=clamp((smear(px,40.,1.9,0.)-.5)*3.4+.5,0.,1.), h2=clamp((smear(px+91.,30.,2.1,.95)-.5)*3.4+.5,0.,1.), h3=clamp((smear(px+37.,40.,1.7,0.)-.5)*3.4+.5,0.,1.);
  float a1=smoothstep(.34,.92,D), a2=smoothstep(.64,1.,D);
  float shade=(1.-smoothstep(a1*.80-.14,a1*.80+.08,h1))*step(.01,a1)*(.50+.22*a1); shade=max(shade,(1.-smoothstep(a2*.56-.14,a2*.56+.08,h2))*step(.01,a2)*.74);
  shade*=mix(.62,1.,smoothstep(.2,.65,grain+.3*D)); shade=max(shade,a1*a1*.24*mix(.6,1.,grain));
  float c1=smoothstep(.60,1.,T), chalk=(1.-smoothstep(c1*.72-.14,c1*.72+.08,h3))*step(.01,c1)*(.45+.4*c1)*mix(.5,1.,smoothstep(.3,.65,grain)); chalk=max(chalk,max(lite*.6,c1*.16));
  float ink=max(line*mix(.66,1.,grain)*.92,shade); ink=clamp(ink*(1.-chalk*.3),0.,1.); chalk*=1.-line;
  o=vec4(vec3(.5-.47*ink+.45*chalk*(1.-ink)),1.); }`;
export const OIL = HEAD + `
const vec4 SIZE=vec4(44.,24.,13.,7.), SEED=vec4(1.3,41.7,83.1,17.9), FINE=vec4(0.,.05,.10,.17);
vec3 lin(vec3 c){ return pow(c,vec3(2.2)); }
void main(){
  vec2 px=vUv*uRes; vec4 acc=vec4(lin(textureLod(tSrc,vUv,3.).rgb),.2);
  for(int pass=min(uZero,0);pass<4;pass++){
    float s=SIZE[pass]*uRes.y/720., seed=SEED[pass], fine=FINE[pass], lod=log2(563./s), pl=max(0.,log2(s*.35)-1.); vec2 ci=floor(px/s); float best=-1.; vec4 bc=vec4(0.); float ba=0.;
    for(int j=0;j<25;j++){
      vec2 c=ci+vec2(j%5-2,j/5-2); vec4 h=hash4(c+seed), h2=hash4(c*1.7+seed+9.1); if(h2.x<best) continue;
      vec2 ctr=(c+.5+(h.xy-.5)*.86)*s, cu=clamp(ctr/uRes,.001,.999); vec3 a1=lin(textureLod(tSrc,cu,pl).rgb); vec2 fl=flow(cu);
      float ang=atan(fl.y,fl.x)+(h.z-.5)*mix(1.5,.35,clamp(aniso(cu),0.,1.)); vec2 d=vec2(cos(ang),sin(ang));
      if(fine>0.){ vec3 b1=textureLod(tSrc,cu+d*s*.9/uRes,pl).rgb-textureLod(tSrc,cu,pl).rgb, b2=textureLod(tSrc,cu+vec2(-d.y,d.x)*s*.7/uRes,pl).rgb-textureLod(tSrc,cu,pl).rgb; if(dot(abs(b1)+abs(b2),vec3(1.))<fine*(.5+h2.y)) continue; }
      vec2 q=px-ctr; q=vec2(dot(q,d),dot(q,vec2(-d.y,d.x)))/s;
      float br=textureLod(tNoise,vec2(q.x*.035+h.x*5.,q.y*.32+h.y*3.),max(0.,lod-1.7)).b, br2=textureLod(tNoise,vec2(q.x*.05+h.y*5.,q.y*1.1+h.x*3.),max(0.,lod)).r;
      float e=pow(pow(abs(q.x)/1.5,3.)+pow(abs(q.y)/.46,3.),1./3.)+(br-.5)*.55*smoothstep(-.2,1.1,q.x)+(br2-.5)*.18, a=1.-smoothstep(.86,1.,e); if(a<.3) continue;
      float lip=smoothstep(.55,.86,e)*.26, hgt=(.30+.62*br+.42*br2+lip)*a; vec3 col=a1*(1.+(h2.z-.5)*.34); col*=.84+.32*br2;
      best=h2.x; bc=vec4(col,hgt); ba=smoothstep(.3,.62,a); }
    acc=mix(acc,vec4(bc.rgb,bc.a+acc.a*.22),ba); }
  o=acc; }`;
export const LIT = HEAD + `
void main(){ vec2 e=1.2/uRes; vec4 P=texture(tOil,vUv); float hx=texture(tOil,vUv+vec2(e.x,0.)).a-texture(tOil,vUv-vec2(e.x,0.)).a, hy=texture(tOil,vUv+vec2(0.,e.y)).a-texture(tOil,vUv-vec2(0.,e.y)).a;
  vec3 N=normalize(vec3(-vec2(hx,hy)*1.5,1.)), K=normalize(vec3(-.55,.62,.72)); float dl=max(dot(N,K),0.)/K.z, sp=pow(max(dot(N,normalize(K+vec3(0.,0.,1.))),0.),42.);
  vec3 c=mix(P.rgb,pow(textureLod(tSrc,vUv,1.).rgb,vec3(2.2)),.22); c*=.42+.58*dl; c+=sp*.16*(.25+lum(c)); float l=lum(c); c=mix(vec3(l),c,1.14); o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.); }`;
