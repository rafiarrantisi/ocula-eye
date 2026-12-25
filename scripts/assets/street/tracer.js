// Compact physically based path tracer in WebGL2: one BVH (three-mesh-bvh), GGX + diffuse
// materials with procedural surfaces, a sun with angular size, a procedural sky and many small
// lights chosen by resampled importance sampling. Radiance is in cd/m2 per colour channel.
import * as THREE from 'three';
import { MeshBVH, SAH } from 'three-mesh-bvh';

const GLSL = /* glsl */`#version 300 es
precision highp float;precision highp int;precision highp usampler2D;precision highp sampler2DArray;
uniform sampler2D tTri,tNor,tUv,tBnd,tMat,tLit;uniform usampler2D tIdx;uniform sampler2DArray tTex;
uniform vec4 uCam;uniform vec4 uView;uniform vec2 uRes;uniform int uSeed,uNight,uLights,uBounce,uMode;uniform vec3 uSun,uSunCol;uniform vec4 uCrop;
layout(location=0) out vec4 oCol;layout(location=1) out vec4 oAlb;layout(location=2) out vec4 oNor;
#define PI 3.14159265
uint st;uint rnd(){st=st*747796405u+2891336453u;uint w=((st>>((st>>28)+4u))^st)*277803737u;return (w>>22)^w;}float R(){return float(rnd())/4294967296.;}vec2 R2(){return vec2(R(),R());}
vec4 T1(sampler2D t,uint i){uint w=uint(textureSize(t,0).x);return texelFetch(t,ivec2(i%w,i/w),0);}uvec4 U1(usampler2D t,uint i){uint w=uint(textureSize(t,0).x);return texelFetch(t,ivec2(i%w,i/w),0);}
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return .5*vn(p)+.25*vn(p*2.03+7.1)+.125*vn(p*4.1+3.7)+.0625*vn(p*8.3+1.9)+.031;}
struct Hit{float t;uvec3 f;vec3 b,g;};
// node = 4 texels: both children's boxes with their references in w (>= 0 inner node, < 0 leaf: first triangle, count in the second w);
// triangles are stored in leaf order as corner and two edges, so a ray touches consecutive texels only
bool trace(vec3 o,vec3 d,float tm,bool any,out Hit h){
  h.t=tm;vec3 iv=1./(d+vec3(1e-9)*(vec3(1.)-abs(sign(d))));int sp=0,hit=-1;int S[40];int n=0;int nw=textureSize(tBnd,0).x,tw=textureSize(tTri,0).x;
  for(int it=0;it<4000;it++){
    if(n<0){int q=-n,k=q&31,i=q>>5;for(int j=0;j<k;j++){int a=(i+j)*3;ivec2 c=ivec2(a%tw,a/tw);vec3 A=texelFetch(tTri,c,0).xyz,e1=texelFetch(tTri,c+ivec2(1,0),0).xyz,e2=texelFetch(tTri,c+ivec2(2,0),0).xyz,P=cross(d,e2);float det=dot(e1,P),id=1./det;vec3 s=o-A;float u=dot(s,P)*id;vec3 Q=cross(s,e1);float v=dot(d,Q)*id,t=dot(e2,Q)*id;if(abs(det)>1e-13&&u>=-1e-6&&v>=-1e-6&&u+v<=1.000001&&t>1e-4&&t<h.t){h.t=t;hit=i+j;h.b=vec3(1.-u-v,u,v);h.g=cross(e1,e2);if(any)return true;}}
      if(sp==0)break;n=S[--sp];continue;}
    ivec2 c=ivec2((n*4)%nw,(n*4)/nw);vec4 a0=texelFetch(tBnd,c,0),a1=texelFetch(tBnd,c+ivec2(1,0),0),b0=texelFetch(tBnd,c+ivec2(2,0),0),b1=texelFetch(tBnd,c+ivec2(3,0),0);
    vec3 p=(a0.xyz-o)*iv,q=(a1.xyz-o)*iv,l=min(p,q),u=max(p,q);float t0=max(max(l.x,l.y),max(l.z,0.)),t1=min(min(u.x,u.y),min(u.z,h.t));p=(b0.xyz-o)*iv;q=(b1.xyz-o)*iv;l=min(p,q);u=max(p,q);float s0=max(max(l.x,l.y),max(l.z,0.)),s1=min(min(u.x,u.y),min(u.z,h.t));bool A=t0<=t1,B=s0<=s1;int ra=int(a0.w),rb=int(b0.w);if(ra<0)ra=-((-ra-1)*32+int(a1.w));if(rb<0)rb=-((-rb-1)*32+int(b1.w));
    if(A&&B){if(t0<=s0){S[sp++]=rb;n=ra;}else{S[sp++]=ra;n=rb;}}else if(A)n=ra;else if(B)n=rb;else{if(sp==0)break;n=S[--sp];}}
  if(hit<0)return false;h.f=U1(tIdx,uint(hit)).xyz;return true;}
// ── sky ──
// x cover, y how sunlit: soft cumulus on a plane, shaded by the density towards the light
float puff(vec2 p){vec2 w=vec2(vn(vec3(p*1.7,2.)),vn(vec3(p*1.7,8.)))-.5;p+=w*.55;return fbm(vec3(p*vec2(.95,1.5),3.3))*.66+fbm(vec3(p*vec2(3.1,4.6),6.1))*.34;}
vec2 cloud(vec3 d){vec2 p=d.xz/(d.y+.14)*.62+vec2(6.4,8.0);float a=puff(p),b=puff(p+normalize(vec2(uSun.x,uSun.z)+1e-3)*.16);return vec2(smoothstep(.44,.60,a)*smoothstep(.015,.11,d.y)*.93,clamp(.58+(a-b)*4.2-(a-.60)*1.1,0.,1.));}
vec3 sky(vec3 d){float y=max(d.y,0.);
  if(uNight==0){vec3 z=vec3(2300.,3900.,7000.),h=vec3(9800.,10600.,11200.);vec3 c=mix(h,z,1.-exp(-y*4.2));float m=max(dot(d,uSun),0.);c+=vec3(5200.,3300.,1700.)*pow(m,6.)+vec3(9000.,6500.,3600.)*pow(m,60.);
    if(d.y>.005){vec2 k=cloud(d);c=mix(c,mix(vec3(7800.,8300.,9400.),vec3(18500.,17200.,15800.),k.y),k.x);}
    if(d.y<0.)c=mix(c,vec3(3800.,3500.,3100.),smoothstep(0.,-.12,d.y));return c;}
  vec3 c=mix(vec3(2.05,2.20,3.0),vec3(.30,.62,1.75),1.-exp(-y*3.4));c+=vec3(2.6,1.15,.45)*exp(-y*11.);if(d.y>.005){vec2 k=cloud(d);c=mix(c,mix(vec3(.42,.52,.95),vec3(.95,.98,1.5),k.y)+vec3(1.5,.62,.32)*exp(-d.y*7.)*k.y,k.x*.75);}if(d.y<0.)c=vec3(.5,.45,.5);return c;}
// ── materials ──
struct Mat{vec3 a;float k,ro,f0,lay,me;vec3 e;float tr;vec4 r;};
Mat mat(int i){uint q=uint(i)*4u;vec4 a=T1(tMat,q),b=T1(tMat,q+1u),c=T1(tMat,q+2u),d=T1(tMat,q+3u);Mat m;m.a=a.rgb;m.k=a.w;m.ro=b.x;m.f0=b.y;m.lay=b.z;m.me=b.w;m.e=c.rgb;m.tr=c.w;m.r=d;return m;}
void surf(inout Mat m,vec3 p,inout vec3 n,vec2 uv,vec3 g){int k=int(m.k+.5);float b=0.,bs=0.;vec3 bp=p;
  if(m.lay>=0.){vec2 q=clamp(uv,vec2(0.),vec2(1.));vec4 t=textureLod(tTex,vec3(m.r.xy+q*m.r.zw,m.lay),0.);vec3 c=pow(t.rgb,vec3(2.2));if(m.tr>1.5){m.e*=c;}else{m.a*=c;m.e*=c;}}
  if(k==1){float s=vn(p*170.),l=vn(p*46.),w=fbm(vec3(p.x*.35,2.,p.z*.35)),tk=smoothstep(.55,.0,abs(abs(p.x-1.75*sign(p.x))-.78))*step(p.z,-8.);m.a*=.72+.40*s+.22*l;m.a*=.80+.42*w;m.a*=1.-.13*tk;float cr=smoothstep(.0045,.0,abs(fbm(vec3(p.xz*.95+.35*vec2(vn(p*3.1),vn(p*3.1+5.)),9.))-.5))*smoothstep(.52,.66,vn(vec3(p.xz*.22,3.)));m.a*=1.-.13*cr;{vec2 pc=floor((p.xz+vec2(3.,1.7))/vec2(5.3,4.1)),pf=fract((p.xz+vec2(3.,1.7))/vec2(5.3,4.1));float ph=h3(vec3(pc,7.));vec2 e=abs(pf-vec2(.35+.3*h3(vec3(pc,8.)),.5))-vec2(.10+.12*ph,.16+.14*h3(vec3(pc,9.)));float inn=step(.62,ph)*smoothstep(.012,.0,max(e.x,e.y)),sm=step(.62,ph)*smoothstep(.010,.0,abs(max(e.x,e.y)-.004));m.a*=mix(1.,.78,inn);m.a*=1.-.35*sm;}m.ro=mix(.92,.62,w*w);b=.0016;bs=150.;}
  else if(k==2){vec2 q=p.xz/.4;q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5),c=floor(q);float j=smoothstep(.488,.476,max(f.x,f.y)),v=h3(vec3(c,3.));m.a*=mix(.40,.86+.26*v,j);m.a*=.80+.40*fbm(vec3(p.xz*.9,1.));m.a*=.92+.16*vn(p*90.);b=.0010;bs=95.;}
  else if(k==3){float w=fbm(p*vec3(.55,.35,.55)),d=fbm(vec3(p.x*3.,p.y*.22,p.z*3.)+5.);m.a*=.86+.26*w;m.a*=1.-.20*smoothstep(.52,.80,d);m.a*=mix(.72,1.,smoothstep(-.1,1.1,p.y+.5*w-.25));float rn=vn(vec3(p.x*7.,p.y*.35,p.z*7.)),lv=fract((p.y-3.58)/3.12);m.a*=1.-.16*smoothstep(.55,.9,rn)*smoothstep(.05,.27,lv)*step(3.6,p.y);float ck=smoothstep(.010,.0,abs(fbm(vec3(p.x*.9,p.y*.7,p.z*.9)+11.)-.5))*smoothstep(.56,.70,vn(p*.33+4.));m.a*=1.-.07*ck;b=.0012;bs=42.;}
  else if(k==4){vec2 q=vec2(abs(g.x)>.5?p.z:p.x,p.y)/vec2(.215,.070);float r=floor(q.y);q.x+=.5*mod(r,2.);vec2 f=abs(fract(q)-.5),c=vec2(floor(q.x),r);float j=smoothstep(.478,.452,f.x)*smoothstep(.45,.38,f.y),v=h3(vec3(c,1.));m.a=mix(vec3(.46,.42,.37),m.a*(.62+.62*v),j);m.a*=.85+.3*fbm(p*.8);b=.0016;bs=60.;}
  else if(k==5){float v=vn(p*5.3),w=vn(p*1.1+9.);m.a*=mix(vec3(.72,.86,.70),vec3(1.32,1.18,.78),v)*(.70+.55*w);}
  else if(k==8){float s=vn(vec3(p.x*1.7,p.y*30.,p.z*34.)+vec3(vn(p*3.)*1.6)),l=vn(vec3(p.x*7.,p.y*150.,p.z*210.)),pl=floor(p.z/.105),e=smoothstep(.0,.03,abs(fract(p.z/.105)-.5)*-1.+.497);m.a*=(.66+.50*s)*(.88+.22*l)*(.88+.24*h3(vec3(pl,1.,2.)))*mix(.35,1.,e);m.ro=mix(m.ro,m.ro+.16,s);b=.0002;bs=210.;}
  else if(k==10){float w=fbm(vec3(p.xz*3.1,4.)),s=vn(p*120.);m.a*=mix(.62,1.,smoothstep(.30,.52,w))*(.88+.2*s);b=.0008;bs=140.;}
  else if(k==11){float s=.5+.5*sin(uv.x*m.r.x);m.a*=.62+.38*s;}
  else if(k==12){vec2 q=vec2(abs(g.x)>.5?p.z:p.x,length(p.xy))/vec2(.23,.30);float c=abs(fract(q.x)-.5)*2.;m.a*=(.70+.5*h3(vec3(floor(q),2.)))*(.55+.55*sqrt(max(0.,1.-c*c)));}
  else if(k==13){m.a*=.93+.14*vn(p*260.);}
  else if(k==14){float s=step(.5,fract(uv.x*m.r.x));m.a=mix(m.a,vec3(.80,.78,.73),s);}
  if(b>0.){vec3 e=vec3(.6/bs,0.,0.);vec3 q=bp*bs;vec3 gr=vec3(vn(q+vec3(.6,0.,0.))-vn(q-vec3(.6,0.,0.)),vn(q+vec3(0.,.6,0.))-vn(q-vec3(0.,.6,0.)),vn(q+vec3(0.,0.,.6))-vn(q-vec3(0.,0.,.6)));n=normalize(n-gr*b*bs*1.4);}
}
// ── lights: position+radius, colour (cd per steradian towards you), direction+type, size ──
vec3 lint(int i,vec3 toP){uint q=uint(i)*4u;vec4 c=T1(tLit,q+1u),d=T1(tLit,q+2u);int ty=int(d.w+.5);if(ty==0)return c.rgb;vec3 D=toP;
  if(ty==1)return c.rgb*max(dot(D,d.xyz),0.); // lambertian panel
  float el=asin(clamp(D.y,-1.,1.))*57.2958,az=degrees(acos(clamp(dot(normalize(D.xz),normalize(d.xz)),-1.,1.)));if(dot(D,d.xyz)<0.)return vec3(0.); // low beam: weak glare part, strong hot spot below the horizon
  return c.rgb*(700.+2300.*exp(-pow((el+2.4)/2.0,2.)-pow(az/15.,2.))+165.*exp(-pow((el+8.)/6.,2.)-pow(az/30.,2.)))*smoothstep(75.,40.,az)*smoothstep(28.,4.,el);}
void lpos(int i,vec2 r,out vec3 p){uint q=uint(i)*4u;vec4 a=T1(tLit,q),d=T1(tLit,q+2u),s=T1(tLit,q+3u);if(int(d.w+.5)==1){vec3 x=normalize(abs(d.y)>.9?cross(d.xyz,vec3(1,0,0)):cross(vec3(0,1,0),d.xyz)),y=cross(d.xyz,x);p=a.xyz+x*(r.x-.5)*s.x+y*(r.y-.5)*s.y;}else{float z=1.-2.*r.x,f=6.2831853*r.y;p=a.xyz+a.w*vec3(sqrt(1.-z*z)*vec2(cos(f),sin(f)),z).xzy;}}
vec3 basis(vec3 n,vec3 l){vec3 t=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0)));return t*l.x+cross(n,t)*l.y+n*l.z;}
float D_(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(PI*d*d);}float G1(float x,float a){float a2=a*a;return 2.*x/(x+sqrt(a2+(1.-a2)*x*x));}
vec3 F_(vec3 f0,float x){return f0+(1.-f0)*pow(clamp(1.-x,0.,1.),5.);}
vec3 brdf(Mat m,vec3 n,vec3 v,vec3 l){float nl=dot(n,l),nv=max(dot(n,v),1e-4);vec3 kd=m.a*(1.-m.me);if(nl<=0.)return m.tr>0.&&m.tr<1.5?kd*m.tr/PI*-nl:vec3(0.);vec3 h=normalize(v+l);float a=max(m.ro*m.ro,.0025);vec3 f0=mix(vec3(m.f0),m.a,m.me),F=F_(f0,dot(v,h));vec3 s=F*D_(dot(n,h),a)*G1(nl,a)*G1(nv,a)/(4.*nl*nv);float tk=m.tr<1.5?1.-m.tr:1.;return (kd*tk*(1.-F)/PI+min(s,vec3(400.)))*nl;}
bool vis(vec3 o,vec3 d,float t,out vec3 at){at=vec3(1.);Hit h;for(int i=0;i<4;i++){if(!trace(o,d,t,false,h))return true;vec4 a=T1(tNor,h.f.x);Mat m=mat(int(a.w+.5));if(int(m.k+.5)!=6)return false;at*=m.a*.90;o+=d*(h.t+1e-3);t-=h.t+1e-3;if(t<=0.)return true;}return false;}
vec3 direct(Mat m,vec3 p,vec3 n,vec3 g,vec3 v){vec3 L=vec3(0.),at;
  if(uNight==0){vec2 r=R2();float z=1.-r.x*(1.-cos(.0055)),f=6.2831853*r.y;vec3 l=basis(uSun,vec3(sqrt(1.-z*z)*vec2(cos(f),sin(f)),z));vec3 w=brdf(m,n,v,l);if(dot(w,w)>0.&&vis(p+g*sign(dot(g,l))*1e-3,l,300.,at))L+=w*uSunCol*at;return L;}
  float ws=0.,best=0.;vec3 bl=vec3(0.),bc=vec3(0.);float bt=0.;const int M=20;for(int i=0;i<M;i++){int k=min(int(R()*float(uLights)),uLights-1);vec3 q;lpos(k,R2(),q);vec3 e=q-p;float d2=dot(e,e),d=sqrt(d2);e/=d;vec3 c=lint(k,-e)/max(d2,.0025)*brdf(m,n,v,e);float w=dot(c,vec3(.333));if(w<=0.)continue;ws+=w;if(R()*ws<w){best=w;bl=e;bc=c;bt=d;}}
  if(best>0.){float rad=.03;if(vis(p+g*sign(dot(g,bl))*1e-3,bl,max(bt-rad-.16,.01),at))L+=bc*at*(ws/best)*float(uLights)/float(M);}
  return L;}
// what a window mirrors: one ray, direct light and a constant for the rest, so glazing stays free of coin-toss noise
vec3 glint(vec3 o,vec3 d){Hit h;if(!trace(o,d,1e4,false,h))return sky(d);vec4 A=T1(tNor,h.f.x);vec3 n=normalize(A.xyz*h.b.x+T1(tNor,h.f.y).xyz*h.b.y+T1(tNor,h.f.z).xyz*h.b.z),g=normalize(h.g);vec2 uv=T1(tUv,h.f.x).xy*h.b.x+T1(tUv,h.f.y).xy*h.b.y+T1(tUv,h.f.z).xy*h.b.z;Mat m=mat(int(A.w+.5));vec3 p=o+d*h.t;if(int(m.k+.5)==6)return sky(d)*.3;if(dot(g,d)>0.)g=-g;if(dot(n,d)>0.)n=-n;surf(m,p,n,uv,g);vec3 e=m.e;if(m.lay<0.&&m.r.w>.5){vec4 dd=T1(tLit,uint(int(m.r.w)-1)*4u+2u);if(int(dd.w+.5)==2){vec4 a4=T1(tLit,uint(int(m.r.w)-1)*4u);e=lint(int(m.r.w)-1,-d)/(PI*a4.w*a4.w);}}if(m.tr>2.5)return e;return e+direct(m,p,n,g,-d)+m.a*(uNight==0?mix(vec3(900.,950.,1000.),vec3(2300.,2900.,3700.),.5+.5*n.y):vec3(.7,.62,.55));}
void main(){
  ivec2 px=ivec2(gl_FragCoord.xy);st=uint(px.x)*1973u+uint(px.y)*9277u+uint(uSeed)*26699u+1u;rnd();rnd();
  vec2 j=vec2(R()+R()-1.,R()+R()-1.)*.75;vec2 q=((gl_FragCoord.xy+j+uCrop.xy)/uRes*2.-1.)*uView.xy;float cp=cos(uCam.w),sp=sin(uCam.w);vec3 d=normalize(vec3(q.x,q.y*cp+sp,q.y*sp-cp)),o=uCam.xyz;
  vec3 L=vec3(0.),W=vec3(1.);bool spec=true;vec3 alb=vec3(1.),nor=vec3(0.);float dep=1e4,mk=0.;bool first=true;int bn=0,gl=0;
  for(int b=0;b<uBounce;b++){Hit h;bool f=trace(o,d,1e4,false,h);
    if(!f){vec3 s=sky(d);if(b==0||first){alb=vec3(1.);}L+=W*s;break;}
    vec4 A=T1(tNor,h.f.x),B=T1(tNor,h.f.y),C=T1(tNor,h.f.z);vec3 n=normalize(A.xyz*h.b.x+B.xyz*h.b.y+C.xyz*h.b.z),g=normalize(h.g);vec2 uv=T1(tUv,h.f.x).xy*h.b.x+T1(tUv,h.f.y).xy*h.b.y+T1(tUv,h.f.z).xy*h.b.z;vec3 p=o+d*h.t;Mat m=mat(int(A.w+.5));int k=int(m.k+.5);
    if(first&&b==0||first&&dep>9e3)dep=length(p-uCam.xyz);
    bool back=dot(g,d)>0.;if(dot(g,d)>0.)g=-g;if(dot(n,d)>0.){n=n-1.02*dot(n,d)*d;n=normalize(dot(n,g)<0.?g:n);}if(dot(n,g)<.02)n=normalize(n+g*.05);
    if(k==6){float F=.045+.955*pow(1.-abs(dot(n,d)),5.);F=min(1.,F*1.7);vec3 nn=normalize(n+(vec3(vn(p*1.3),vn(p*1.3+4.),vn(p*1.3+8.))-.5)*.014);if(first&&gl<2){vec3 q0=glint(p+g*1e-3,reflect(d,nn));L+=W*F*min(q0,vec3(uNight==0?26000.:400.));W*=(1.-F)*m.a*.94;o=p+d*2e-3;gl++;}else if(R()<F){d=reflect(d,nn);o=p+g*1e-3;spec=true;}else{W*=m.a*.94;o=p+d*2e-3;}continue;}
    surf(m,p,n,uv,g);if(float(int(A.w+.5))>=uCrop.w)mk=first&&b==0?1.:mk;
    if(dot(m.e,m.e)>0.){int li=int(m.r.w)-1;vec3 e=m.e;if(m.lay<0.&&m.r.w>.5){uint qq=uint(li)*4u;vec4 dd=T1(tLit,qq+2u);if(int(dd.w+.5)==2){vec4 a4=T1(tLit,qq);e=lint(li,-d)/(PI*a4.w*a4.w);}if(!spec)e=vec3(0.);}if(!(back&&m.tr>1.5)){vec3 q0=W*e;if(bn>0)q0=min(q0,vec3(uNight==0?26000.:60.));L+=q0;}if(m.tr>2.5){if(first){alb=vec3(1.);nor=n;first=false;}break;}}
    if(first){alb=mix(m.a,vec3(1.),0.);nor=n;first=false;}
    vec3 v=-d;{vec3 q0=W*direct(m,p,n,g,v);if(b>0&&bn>0)q0=min(q0,vec3(uNight==0?26000.:60.));L+=q0;}bn++;
    // continue: specular lobe with probability from Fresnel, else diffuse (or through a leaf)
    vec3 f0=mix(vec3(m.f0),m.a,m.me);float a=max(m.ro*m.ro,.0025),Fv=dot(F_(f0,max(dot(n,v),0.)),vec3(.333)),ps=clamp(mix(Fv,1.,m.me),.06,1.);
    if(R()<ps){vec2 r=R2();float ct=sqrt((1.-r.x)/(1.+(a*a-1.)*r.x)),sn=sqrt(1.-ct*ct),ph=6.2831853*r.y;vec3 hh=basis(n,vec3(sn*cos(ph),sn*sin(ph),ct)),l=reflect(-v,hh);float nl=dot(n,l),nh=dot(n,hh),vh=max(dot(v,hh),1e-4),nv=max(dot(n,v),1e-4);if(nl<=0.||dot(l,g)<=0.)break;W*=F_(f0,vh)*G1(nl,a)*G1(nv,a)*vh/(nv*nh)/ps;d=l;spec=m.ro<.12;if(m.ro<.3&&uNight==1)spec=false;}
    else{vec2 r=R2();float ph=6.2831853*r.y,s=sqrt(r.x);vec3 l=basis(n,vec3(s*cos(ph),s*sin(ph),sqrt(1.-r.x)));if(m.tr>0.&&m.tr<1.5&&R()<m.tr)l=-l;d=l;W*=m.a*(1.-m.me)*(1.-Fv)/(1.-ps);spec=false;}
    o=p+g*sign(dot(g,d))*1e-3;
    if(b>1){float q2=clamp(max(W.x,max(W.y,W.z)),.05,.95);if(R()>q2)break;W/=q2;}
  }
  float mx=max(L.x,max(L.y,L.z));if(!(mx<1e9))L=vec3(0.);
  // aerial perspective on what the eye sees
  if(dep<9e3){float hz=1.-exp(-max(0.,dep-14.)/(uNight==0?430.:900.));L=mix(L,uNight==0?vec3(8800.,9000.,9200.):vec3(1.3,1.05,1.15),hz);}
  oCol=vec4(L,1.);oAlb=vec4(alb,mk);oNor=vec4(nor,1./max(dep,.05));
}`;

export class Tracer {
  constructor(canvas) { const gl = this.gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }); if (!gl.getExtension('EXT_color_buffer_float') || !gl.getExtension('EXT_float_blend')) throw new Error('float blending unavailable'); gl.getExtension('OES_texture_float_linear'); const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }; const p = this.prog = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0.,1.);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, GLSL)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); gl.useProgram(p); this.U = n => gl.getUniformLocation(p, n); this.unit = 0; this.tex = {}; gl.bindVertexArray(gl.createVertexArray()); }
  tex2(name, data, w, h, i, f, t) { const gl = this.gl, k = this.tex[name] ?? (this.tex[name] = { u: this.unit++, t: gl.createTexture() }); gl.activeTexture(gl.TEXTURE0 + k.u); gl.bindTexture(gl.TEXTURE_2D, k.t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, data); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.uniform1i(this.U(name), k.u); }
floats(name, a, c = 4) { const gl = this.gl, n = a.length / c, w = Math.max(1, Math.ceil(Math.sqrt(n))), h = Math.ceil(n / w), F = { 2: [gl.RG32F, gl.RG], 3: [gl.RGB32F, gl.RGB], 4: [gl.RGBA32F, gl.RGBA] }[c]; let d = a; if (w * h * c !== a.length) { d = new Float32Array(w * h * c); d.set(a); } this.tex2(name, d, w, h, F[0], F[1], gl.FLOAT); }
  /** mesh: lib.Mesh; mats: array of 16 floats; lights: array of 16 floats; layers: canvases of equal size. */
  scene(mesh, mats, lights, layers) {
    const gl = this.gl, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(mesh.p.out, 3)); const bvh = new MeshBVH(g, { strategy: SAH, targetLeafSize: 4, maxDepth: 38 }), ix = g.index.array, n = ix.length / 3, P = mesh.p.out;
    { const u32 = new Uint32Array(bvh._roots[0]), u16 = new Uint16Array(bvh._roots[0]), f32 = new Float32Array(bvh._roots[0]), leaf = q => u16[q * 16 + 15] === 0xffff, inner = new Int32Array(u32.length / 8).fill(-1); let cnt = 0; for (let q = 0; q < inner.length; q++) if (!leaf(q)) inner[q] = cnt++; const ref = q => (leaf(q) ? -u32[q * 8 + 6] - 1 : inner[q]), num = q => (leaf(q) ? u16[q * 16 + 14] : 0), wn = 4 * Math.ceil(Math.sqrt(cnt / 4)), hn = Math.ceil(cnt * 4 / wn), D = new Float32Array(wn * hn * 4); for (let q = 0; q < inner.length; q++) { if (inner[q] < 0) continue; const l = q + 1, r = q + u32[q * 8 + 6]; let o = inner[q] * 16; for (const c of [l, r]) { D.set([f32[c * 8], f32[c * 8 + 1], f32[c * 8 + 2], ref(c), f32[c * 8 + 3], f32[c * 8 + 4], f32[c * 8 + 5], num(c)], o); o += 8; } } this.tex2('tBnd', D, wn, hn, gl.RGBA32F, gl.RGBA, gl.FLOAT); }
    { const wt = 3 * Math.ceil(Math.sqrt(n / 3)), ht = Math.ceil(n * 3 / wt), D = new Float32Array(wt * ht * 3); for (let i = 0; i < n; i++) { const a = ix[i * 3] * 3, b = ix[i * 3 + 1] * 3, c = ix[i * 3 + 2] * 3; for (let j = 0; j < 3; j++) { D[i * 9 + j] = P[a + j]; D[i * 9 + 3 + j] = P[b + j] - P[a + j]; D[i * 9 + 6 + j] = P[c + j] - P[a + j]; } } this.tex2('tTri', D, wt, ht, gl.RGB32F, gl.RGB, gl.FLOAT); }
    { const w = Math.ceil(Math.sqrt(n)), h = Math.ceil(n / w), id = new Uint32Array(w * h * 3); id.set(ix); this.tex2('tIdx', id, w, h, gl.RGB32UI, gl.RGB_INTEGER, gl.UNSIGNED_INT); }
    this.floats('tNor', mesh.q.out, 4); this.floats('tUv', mesh.u.out, 2); this.floats('tMat', new Float32Array(mats.flat())); this.floats('tLit', new Float32Array(lights.length ? lights.flat() : new Array(16).fill(0))); gl.uniform1i(this.U('uLights'), lights.length);
    const k = this.tex.tTex ?? (this.tex.tTex = { u: this.unit++, t: gl.createTexture() }), S = layers[0].width; gl.activeTexture(gl.TEXTURE0 + k.u); gl.bindTexture(gl.TEXTURE_2D_ARRAY, k.t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, S, S, layers.length); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); layers.forEach((l, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, S, S, 1, gl.RGBA, gl.UNSIGNED_BYTE, l)); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, a, v); gl.uniform1i(this.U('tTex'), k.u);
  }
  target(w, h) { const gl = this.gl; if (this.fb) { gl.deleteFramebuffer(this.fb); this.rt.forEach(t => gl.deleteTexture(t)); } this.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.activeTexture(gl.TEXTURE15); this.rt = [0, 1, 2].map(i => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, w, h); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0); return t; }); gl.drawBuffers([0, 1, 2].map(i => gl.COLOR_ATTACHMENT0 + i)); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('framebuffer'); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
  /** o: {w,h full image; crop:[x,y,cw,ch]; tanX, tanY, eye, pitch, night, sun, sunCol, spp, bounce, mask} */
  async render(o, progress) {
    const gl = this.gl, [cx, cy, W, H] = o.crop ?? [0, 0, o.w, o.h], u = this.U.bind(this); this.target(W, H); gl.viewport(0, 0, W, H); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.uniform4f(u('uCam'), ...o.eye, o.pitch); gl.uniform4f(u('uView'), o.tanX, o.tanY, 0, 0); gl.uniform2f(u('uRes'), o.w, o.h); gl.uniform1i(u('uNight'), o.night ? 1 : 0); gl.uniform1i(u('uBounce'), o.bounce ?? 6); gl.uniform3f(u('uSun'), ...o.sun); gl.uniform3f(u('uSunCol'), ...o.sunCol); gl.uniform4f(u('uCrop'), cx, cy, 0, o.mask ?? 1e9);
    gl.enable(gl.SCISSOR_TEST); const px = new Float32Array(4); let tile = o.tile ?? 192, t0 = performance.now(), ema = 40; const dead = o.seconds ? performance.now() + o.seconds * 1000 : Infinity; let s = 0; gl.uniform1i(u('uSeed'), 0); gl.scissor(0, 0, 1, 1); gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px); t0 = performance.now(); gl.scissor(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND);
    for (; s < o.spp && performance.now() < dead; s++) { gl.uniform1i(u('uSeed'), s + (o.seed ?? 0)); for (let y = 0; y < H; y += tile) for (let x = 0; x < W; x += tile) { const a = performance.now(); gl.scissor(x, y, Math.min(tile, W - x), Math.min(tile, H - y)); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(x, y, 1, 1, gl.RGBA, gl.FLOAT, px); ema = ema * .9 + (performance.now() - a) * .1; } if (ema > 160 && tile > 64) tile = Math.round(tile * .7); if (ema < 30 && tile < 512) tile = Math.round(tile * 1.3); progress?.(s + 1, (performance.now() - t0) / 1000, tile, ema); await new Promise(r => setTimeout(r, 4)); }
    gl.disable(gl.SCISSOR_TEST); const n = s, rd = i => () => { const a = new Float32Array(W * H * 4); gl.readBuffer(gl.COLOR_ATTACHMENT0 + i); gl.readPixels(0, 0, W, H, gl.RGBA, gl.FLOAT, a); for (let k = 0; k < a.length; k++) a[k] /= n; return a; }; return { W, H, spp: s, seconds: (performance.now() - t0) / 1000, color: rd(0), albedo: rd(1), normal: rd(2) };
  }
}
