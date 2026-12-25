import * as THREE from 'three';
import { bundleTable } from '../../../lib/domain/eye/nerveFibre';
import { axonLoss, cupRadius, normalRnfl, type NerveDamage } from '../../../lib/domain/eye/glaucoma';
import { MM_PER_DEG } from '../../../lib/domain/eye/coords';
import { DISC_AT } from '../../../lib/anatomy/retina';
import { OVERLAY_LAYER } from './Stage';

// Fundus, nerve-fibre and visual-field pictures that all read the same two tables:
//  uBundle  (distance, angle around the disc) -> bundle, from the trajectory model
//  uNerve   bundle -> axon loss, cup edge, normal thickness, from the damage model
// so a pixel of retina, a pixel of field and a fibre can never disagree.
let shared: THREE.DataTexture | null = null;
export function bundleTexture(): THREE.DataTexture {
  if (shared) return shared; const t = bundleTable(), h = new Uint16Array(t.data.length); for (let i = 0; i < h.length; i++) h[i] = THREE.DataUtils.toHalfFloat(t.data[i]);
  shared = new THREE.DataTexture(h, t.na, t.nr, THREE.RedFormat, THREE.HalfFloatType); shared.minFilter = shared.magFilter = THREE.LinearFilter; shared.needsUpdate = true; return shared;
}
/** Per-bundle state on the GPU; eases towards each new damage so a change can be followed by eye. */
export class NerveTable {
  static readonly N = 512; tex: THREE.DataTexture; private now = new Float32Array(NerveTable.N * 2); private to = new Float32Array(NerveTable.N * 2); private px = new Uint16Array(NerveTable.N * 4);
  constructor() { this.tex = new THREE.DataTexture(this.px, NerveTable.N, 1, THREE.RGBAFormat, THREE.HalfFloatType); this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; this.tex.wrapS = THREE.RepeatWrapping; for (let i = 0; i < NerveTable.N; i++) this.px[i * 4 + 2] = THREE.DataUtils.toHalfFloat(normalRnfl(NerveTable.angle(i)) / 165); }
  static angle(i: number) { return ((i + .5) / NerveTable.N) * 360 - 180; }
  set(d: NerveDamage, snap = false) { for (let i = 0; i < NerveTable.N; i++) { const a = NerveTable.angle(i); this.to[i * 2] = axonLoss(d, a); this.to[i * 2 + 1] = cupRadius(d, a); } if (snap) this.now.set(this.to); this.upload(); }
  step(dt: number, rate = 5) { const k = 1 - Math.exp(-dt / 1000 * rate); let m = 0; for (let i = 0; i < this.now.length; i++) { const q = this.to[i] - this.now[i]; if (q === 0) continue; m = Math.max(m, Math.abs(q)); this.now[i] = Math.abs(q) < .002 ? this.to[i] : this.now[i] + q * k; } if (m) this.upload(); return m > 0; }
  /** Eased values at a disc angle, for geometry that must follow the same animation. */
  at(a: number): { loss: number; cup: number } { const f = ((((a + 180) % 360) + 360) % 360) / 360 * NerveTable.N - .5, i = Math.floor(f), t = f - i, p = ((i + NerveTable.N) % NerveTable.N) * 2, q = ((i + 1) % NerveTable.N) * 2; return { loss: this.now[p] * (1 - t) + this.now[q] * t, cup: this.now[p + 1] * (1 - t) + this.now[q + 1] * t }; }
  private upload() { for (let i = 0; i < NerveTable.N; i++) { this.px[i * 4] = THREE.DataUtils.toHalfFloat(this.now[i * 2]); this.px[i * 4 + 1] = THREE.DataUtils.toHalfFloat(this.now[i * 2 + 1]); } this.tex.needsUpdate = true; }
  dispose() { this.tex.dispose(); }
}

export const NERVE_GLSL = /* glsl */`
uniform sampler2D uBundle,uNerve;const float RMAX=42.,PI=3.14159265;
vec2 discPolar(vec2 d){vec2 q=vec2(d.x-15.,d.y-(d.x>0.?2.*(d.x/15.)*(d.x/15.):0.));return vec2(length(q),atan(q.y,q.x));}
float bundleOf(vec2 p){return texture2D(uBundle,vec2(p.y/(2.*PI)+.5,(p.x/RMAX*127.+.5)/128.)).r;}
vec4 nerveAt(float b){return texture2D(uNerve,vec2(b*.5+.5,.5));}
float h1(float n){return fract(sin(n*127.1+3.1)*43758.5453);}float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
float inkTo(float w,float px){return 1.-smoothstep(px,px+1.2,w);}
`;
const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
export interface NerveUniforms { uRed: THREE.IUniform<number>; uFib: THREE.IUniform<number>; uHover: THREE.IUniform<THREE.Vector4>; uTime: THREE.IUniform<number>; uEdit: THREE.IUniform<number>; uRing: THREE.IUniform<number>; uPulse: THREE.IUniform<number>; uDark: THREE.IUniform<number>; uHide: THREE.IUniform<number> }

/** Circular fundus photograph whose nerve-fibre sheen, disc cup and fibre defects follow the model. */
export function fundusPlate(base: THREE.Texture, table: NerveTable, half: number, centre: [number, number]): { mesh: THREE.Mesh; over: THREE.Mesh; u: NerveUniforms } {
  const u: NerveUniforms = { uRed: { value: 0 }, uFib: { value: 1 }, uHover: { value: new THREE.Vector4(0, 0, 0, 0) }, uTime: { value: 0 }, uEdit: { value: 0 }, uRing: { value: 0 }, uPulse: { value: 1 }, uDark: { value: 0 }, uHide: { value: 0 } }, own = { uBundle: { value: bundleTexture() }, uNerve: { value: table.tex }, base: { value: base }, uC: { value: new THREE.Vector3(centre[0], centre[1], half) } };
  const head = `varying vec2 vUv;uniform sampler2D base;uniform vec3 uC;uniform float uRed,uFib,uTime,uEdit,uRing,uPulse;uniform vec4 uHover;${NERVE_GLSL}const vec2 DISC=vec2(${DISC_AT.x.toFixed(3)},${DISC_AT.y.toFixed(3)}),DR=vec2(${DISC_AT.rx.toFixed(3)},${DISC_AT.ry.toFixed(3)});`;
  const mat = new THREE.ShaderMaterial({ transparent: true, toneMapped: false, uniforms: { ...own, ...u } as unknown as Record<string, THREE.IUniform>, vertexShader: VERT, fragmentShader: `${head}
    void main(){vec2 q=vUv*2.-1.;float rr=length(q),al=1.-smoothstep(.973,.985,rr);if(al<=0.)discard;vec2 mm=uC.xy+q*uC.z,d=mm/${MM_PER_DEG.toFixed(4)};vec2 p=discPolar(d);float b=bundleOf(p);vec4 nv=nerveAt(b);
      vec3 c=texture2D(base,vUv).rgb;vec2 e=(mm-DISC)/DR;float el=length(e),out_=smoothstep(1.02,1.2,el);
      // fibre sheen: fine streaks laid along the computed bundles; finer ones appear only where they can be resolved
      float a=b*180.,w=fwidth(a),far=smoothstep(26.,9.,p.x),f=length(d);float st=.5*n1(a*1.3+4.)+.35*n1(a*3.1+p.x*.05)*smoothstep(.9,.3,w*3.1)+.25*n1(a*7.3)*smoothstep(.9,.3,w*7.3);
      float th=nv.b*(.35+.65*smoothstep(30.,5.,p.x))*smoothstep(1.4,6.,f),keep=1.-nv.r,sheen=th*out_*(.35+.9*st);
      vec3 col=c*(1.-.20*nv.r*out_*th)+uFib*sheen*keep*vec3(.105,.125,.095);
      float g=c.g*1.55+c.b*.12;vec3 rf=vec3(.80,1.,.84)*(g*.72*(1.-.30*nv.r*out_*th)+.03+sheen*keep*.44);
      // the cup widens with the axons that are gone; vessels stay visible across it
      vec2 dm=mm-DISC;float ang=atan(dm.y,dm.x),cup=texture2D(uNerve,vec2(ang/(2.*PI)+.5,.5)).g,rd=length(dm),cm=(1.-smoothstep(cup-.07,cup+.05,rd))*(1.-smoothstep(.97,1.02,el)),ves=smoothstep(.30,.60,c.g),lossD=texture2D(uNerve,vec2(ang/(2.*PI)+.5,.5)).r;
      vec3 cupC=vec3(1.,.90,.74)*(.93+.07*n1(rd*30.+ang*9.));col=mix(col,mix(c*.96,cupC,ves),cm*.92);rf=mix(rf,vec3(.80,1.,.84)*mix(.30,.92,ves),cm*.85);col=mix(col,col*vec3(1.02,.94,.86),(1.-cm)*(1.-smoothstep(.95,1.02,el))*lossD*.5);
      col=mix(col,rf,uRed);col*=1.10-.30*smoothstep(.45,1.,rr);gl_FragColor=vec4(col,al);}` });
  const g = new THREE.PlaneGeometry(half * 2, half * 2), mesh = new THREE.Mesh(g, mat); mesh.userData.id = 'fundus'; const ring = new THREE.Mesh(new THREE.CircleGeometry(half * 1.008, 96), new THREE.MeshBasicMaterial({ color: '#0b0d0e', toneMapped: false })); ring.position.z = -.05; ring.userData.id = ''; mesh.add(ring);
  const omat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: mat.uniforms, vertexShader: VERT, fragmentShader: `${head}
    void main(){vec2 q=vUv*2.-1.;float rr=length(q);if(rr>.975)discard;vec2 mm=uC.xy+q*uC.z,d=mm/${MM_PER_DEG.toFixed(4)},p=discPolar(d);float b=bundleOf(p),a=b*180.,w=fwidth(a);vec4 o=vec4(0.);float lz=nerveAt(b).r;float el=length((mm-DISC)/DR),on=smoothstep(1.03,1.10,el);o=vec4(.62,.05,.02,.30*lz*on*smoothstep(30.,12.,p.x)*uEdit);
      // one lane = a small group of axons; a lane falls silent when its own threshold is below the loss of its bundle
      for(int k=0;k<2;k++){float K=k==0?.22:.46,x=a*K+float(k)*.37,id=floor(x),u=abs(fract(x)-.5)/(w*K+1e-6),h=h1(id+float(k)*57.),alive=step(nerveAt(b).r,.02+.96*h1(id*1.7+9.)),r0=k==0?14.+18.*h:7.+9.*h;if(p.x>r0)continue;float fine=smoothstep(.62,.26,w*K);
        float line=inkTo(u,.25)*fine*alive*on*mix(.45,1.,smoothstep(45.,65.,abs(a))),f=fract(p.x*.085+uTime*.42+h*7.),dash=smoothstep(0.,.03,f)*exp(-f*13.);{float la=line*(.16*uFib+.95*dash*uPulse);o=mix(o,vec4(1.,.95,.72,max(o.a,la)),la);}}
      if(uHover.w>.5){float dh=abs(a-uHover.x)/w,z=inkTo(dh,1.3)*step(p.x,uHover.y)*on*step(w,6.);o=mix(o,vec4(.42,.95,.96,1.),z);}
      float ang=atan(mm.y-DISC.y,mm.x-DISC.x),ls=texture2D(uNerve,vec2(ang/(2.*PI)+.5,.5)).r;float hd=smoothstep(1.16,1.19,el)*(1.-smoothstep(1.27,1.30,el));o=mix(o,mix(vec4(1.,1.,1.,.32),vec4(.95,.25,.13,1.),smoothstep(.04,.45,ls)),hd*uEdit);
      float rs=length(mm-DISC),px=fwidth(rs),sc=1.-smoothstep(px*.9,px*2.1,abs(rs-1.73));vec3 sk=mix(vec3(.42,.95,.96),vec3(1.,.36,.2),smoothstep(.08,.5,ls));o=mix(o,vec4(sk,1.),sc*uRing);
      if(o.a<.004)discard;gl_FragColor=vec4(pow(o.rgb,vec3(2.2)),o.a);\n#include <colorspace_fragment>\n}` });
  const over = new THREE.Mesh(g, omat); over.position.z = .04; over.layers.set(OVERLAY_LAYER); over.renderOrder = 12; over.userData.id = ''; over.userData.soft = true; mesh.add(over); return { mesh, over, u };
}

/** Visual field of the same eye as the patient sees it: 30 degrees around fixation, grey = sensitivity lost. */
export function fieldPlate(table: NerveTable, half: number, u: NerveUniforms): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({ transparent: true, toneMapped: false, uniforms: { uBundle: { value: bundleTexture() }, uNerve: { value: table.tex }, uDark: u.uDark, uHide: u.uHide } as unknown as Record<string, THREE.IUniform>, vertexShader: VERT, fragmentShader: `varying vec2 vUv;uniform float uDark,uHide;${NERVE_GLSL}
    float keepAt(vec2 f){return 1.-nerveAt(bundleOf(discPolar(vec2(f.x,-f.y)))).r;}
    void main(){vec2 q=vUv*2.-1.;float rr=length(q),al=1.-smoothstep(.988,.998,rr);if(al<=0.)discard;vec2 f=q*30.6;float s=f.y>=0.?1.:-1.,y=abs(f.y);
      float t=0.;for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.):i==1?vec2(1.2,0.):i==2?vec2(-1.2,0.):i==3?vec2(0.,1.2):vec2(0.,-1.2);t+=keepAt(vec2(f.x+o.x,s*max(.02,y+o.y)));}t/=5.;
      float db=max(-30.,10.*log(max(1e-4,t))/log(10.)),v=1.-pow(10.,db/22.);vec2 mm=vec2(f.x,-f.y)*${MM_PER_DEG.toFixed(4)},e=(mm-vec2(${DISC_AT.x.toFixed(3)},${DISC_AT.y.toFixed(3)}))/vec2(${DISC_AT.rx.toFixed(3)},${DISC_AT.ry.toFixed(3)});float bs=1.-smoothstep(.93,1.05,length(e));v=mix(v,0.,uHide);
      vec3 paper=mix(vec3(1.10,1.105,1.10),vec3(.92,.95,.945),uDark),ink=vec3(.085,.10,.105);vec3 c=mix(paper,ink,max(v*.97,bs*.95));
      float r=length(f),pw=fwidth(r),ln=0.;for(int i=1;i<4;i++)ln=max(ln,1.-smoothstep(.4*pw,1.5*pw,abs(r-10.*float(i))));ln=max(ln,1.-smoothstep(.4*pw,1.4*pw,min(abs(f.x),abs(f.y))));float lum=dot(c,vec3(.333));c=mix(c,lum>.5?c*.66:c+.24,ln*.5);
      float fx=1.-smoothstep(.55,.55+1.5*pw,r);c=mix(c,vec3(.80,.18,.10),fx);gl_FragColor=vec4(c,al);}` });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, half * 2), mat); m.userData.id = 'field'; const ring = new THREE.Mesh(new THREE.CircleGeometry(half * 1.012, 96), new THREE.MeshBasicMaterial({ color: '#7f8d8a', toneMapped: false })); ring.position.z = -.05; ring.userData.id = ''; m.add(ring); return m;
}
