import * as THREE from 'three';
import { bundleTexture, NERVE_GLSL, type NerveTable } from './nervePlate';
import { OVERLAY_LAYER } from './Stage';
import { MM_PER_DEG } from '../../../lib/domain/eye/coords';
import * as E from '../../../lib/anatomy/eye';

// "Through the patient's eyes": a path-traced view in linear light is composed with the walking
// pedestrian once per frame, then one shader applies what the eye does to it: blur discs from
// pupil and defocus, straylight veil, lens yellowing, and lost sensitivity in the coordinates of
// the visual field, centred on wherever the patient is looking.
export interface WalkerMeta { cols: number; rows: number; frames: number; /** Size of one cell in picture units (0..1). */ w: number; h: number; /** Left edge of the cell relative to the walker, and its bottom edge from the bottom of the picture. */ left: number; y: number; from: number; to: number; /** Metres per walk cycle and along the whole path. */ stride: number; path: number; /** Beyond this many metres from the middle the walker is up on the pavement, and by how much. */ kerb: { x: number; rise: number } }
export interface StreetMeta { hfov: number; veil: { day: number; night: number }; walker: WalkerMeta | null; /** Places worth looking at, picture units with v downwards. */ points: Record<'menu' | 'trafficLight' | 'cup', { u: number; v: number }> }
export interface StreetSet { full: THREE.Texture; veil: THREE.Texture; walker: THREE.Texture | null; depth: THREE.Texture; night: boolean }

export const DECODE = /* glsl */`
vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 oetf(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
vec3 hdr(vec3 c){vec3 l=lin(c);l=min(l,vec3(.991));return l/(1.-l);}
/* display: a soft shoulder instead of the storage curve, so daylight keeps its contrast */
vec3 ldr(vec3 L){return oetf(1.-exp(-1.12*L));}`;
/** The stage tone-maps what it draws into its own buffers but not what goes straight to the screen; this keeps both identical. */
export const TO_STAGE = /* glsl */`uniform float uBuffer;
vec3 unNeutral(vec3 y){float pk=max(y.r,max(y.g,y.b));if(pk>.755){float d=.24,np=min(pk,.985),p=d*d/(1.-np)-d+.76;y*=p/pk;}float m=min(y.r,min(y.g,y.b)),x=m<.04?sqrt(max(m,0.)/6.25):m+.04;return y+(x-m);}
vec3 outColour(vec3 srgb){return uBuffer>.5?unNeutral(lin(srgb)):srgb;}`;
export function markBuffer(mesh: THREE.Mesh, mat: THREE.ShaderMaterial) { mesh.onBeforeRender = r => { mat.uniforms.uBuffer.value = r.getRenderTarget() ? 1 : 0; mat.uniformsNeedUpdate = true; }; }

const COMPOSE = /* glsl */`varying vec2 vUv;uniform sampler2D full,walk,depth;uniform vec4 uCell,uRect;uniform float uWalk,uNear;${DECODE}
void main(){vec3 L=hdr(texture2D(full,vUv).rgb);float v=texture2D(depth,vUv).r*2.5;vec2 q=(vUv-uRect.xy)/uRect.zw;if(uWalk>.5&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&v<uNear){vec4 w=texture2D(walk,uCell.xy+q*uCell.zw);L=mix(L,hdr(w.rgb),w.a);}gl_FragColor=vec4(min(L,vec3(110.)),v);}`;

const VIEW = /* glsl */`varying vec2 vUv;uniform sampler2D uImg,uEmpty,uVeil,uLossMap;uniform vec2 uTan,uTexel;uniform vec3 uGaze;uniform vec4 uQuad,uAmd,uCurtain,uCat;uniform float uPupil,uFocus,uVmax,uGlau,uUseMap,uMode,uOther,uTime,uGhostOn,uBlood,uDistort,uCorner,uAspect,uShade,uSide,uSoft;uniform vec3 uGhost;uniform vec2 uLag;uniform vec3 uTint;${NERVE_GLSL}${DECODE}${TO_STAGE}
const float D2R=.01745329,MM=${MM_PER_DEG.toFixed(4)};
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=h1(dot(i,vec2(1.,57.))),b=h1(dot(i+vec2(1.,0.),vec2(1.,57.))),c=h1(dot(i+vec2(0.,1.),vec2(1.,57.))),d=h1(dot(i+vec2(1.,1.),vec2(1.,57.)));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float fb(vec2 p){return n2(p)*.55+n2(p*2.03+7.)*.28+n2(p*4.1+3.)*.17;}
/* picture position -> degrees from the point of gaze: x to the patient's right, y up */
vec2 field(vec2 uv){vec3 d=normalize(vec3((uv*2.-1.)*uTan,-1.));float cy=cos(uGaze.x*D2R),sy=sin(uGaze.x*D2R),cp=cos(uGaze.y*D2R),sp=sin(uGaze.y*D2R);d=vec3(cy*d.x+sy*d.z,d.y,-sy*d.x+cy*d.z);d=vec3(d.x,cp*d.y+sp*d.z,-sp*d.y+cp*d.z);float e=acos(clamp(-d.z,-1.,1.))/D2R;vec2 q=d.xy;float l=length(q);return l>1e-6?q/l*e:vec2(0.);}
/* gather blur: radius in degrees; coarser mip levels keep wide blurs smooth */
vec4 blur(sampler2D s,vec2 uv,float rad){vec4 a=vec4(0.);float px=rad*D2R/(2.*uTan.x)/uTexel.x;if(px<.6)return textureLod(s,uv,0.);float lod=max(0.,log2(px*.42)),an=0.,w=0.;for(int i=0;i<18;i++){float f=sqrt((float(i)+.5)/18.);an+=2.39996323;vec2 o=vec2(cos(an),sin(an))*f*px*uTexel;float k=1.-.35*f;a+=textureLod(s,uv+o,lod)*k;w+=k;}return a/w;}
/* defocus: each neighbour spreads light only as far as its own blur disc */
vec3 focusBlur(vec2 uv){vec4 c=textureLod(uImg,uv,0.);float kd=uPupil*.001*.5/D2R,r0=abs(c.a-uFocus)*kd+uSoft,near=0.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?float(i)*2.-1.:0.,i<2?0.:float(i)*2.-5.)*.03;near=max(near,textureLod(uImg,uv+o,3.).a);}float R=max(r0,near>c.a+.3?abs(near-uFocus)*kd:0.),pd=D2R/(2.*uTan.x)/uTexel.x,px=R*pd;if(px<.55)return c.rgb;float lod=max(0.,log2(px*.30)),an=0.;vec3 a=c.rgb*.02;float w=.02;for(int i=0;i<32;i++){float f=sqrt((float(i)+.5)/32.);an+=2.39996323;vec4 t=textureLod(uImg,uv+vec2(cos(an),sin(an))*f*px*uTexel,lod);float rt=(abs(t.a-uFocus)*kd+uSoft)*pd,k=smoothstep(f*px-1.5,f*px+.5,t.a>c.a+.25?rt:max(rt,0.));a+=min(t.rgb,vec3(24.))*k;w+=k;}return a/w;}
float lossAt(vec2 f){float t=1.;if(uGlau>.5){vec2 g=vec2(f.x*uSide,-f.y);float k=0.,w=0.,sp=mix(1.35,.22,uMode);for(int i=0;i<7;i++){float o=float(i-3),y=g.y+o*sp,c=exp(-o*o*.16);y=abs(y)<.03?.03:y;k+=c*(1.-nerveAt(bundleOf(discPolar(vec2(g.x+(mod(float(i),2.)-.5)*1.6*sp,y)))).r);w+=c;}t*=k/w;}
  if(uUseMap>.5){vec2 mm=vec2(f.x*uSide,-f.y)*MM;t*=texture2D(uLossMap,mm/16.+.5).r;}
  float qe=mix(1.3,.35,uMode),qx=smoothstep(-qe,qe,f.x),qy=smoothstep(-qe,qe,f.y);t*=1.-mix(mix(uQuad.x,uQuad.z,qx),mix(uQuad.y,uQuad.w,qx),qy);
  if(uAmd.x>.01){float r=length(f*vec2(1.,1.12)),a=atan(f.y,f.x),ed=uAmd.x*(.82+.42*n2(vec2(cos(a),sin(a))*1.7+uAmd.w));t*=1.-uAmd.y*(1.-smoothstep(ed*.72,ed*1.12,r));}
  return t;}
void main(){
  vec2 q=vUv*2.-1.,sz=vec2(uAspect,1.),c=abs(q*sz)-sz+uCorner;float sd=length(max(c,0.))-uCorner,al=1.-smoothstep(-fwidth(sd),0.,sd);if(al<=0.)discard;
  vec2 f=field(vUv),uv=vUv;
  if(uDistort>.01){float r=length(f),e=exp(-pow(r/max(1.,uAmd.x*1.5),2.));vec2 g=vec2(fb(f*.42+3.)-.5,fb(f*.42+19.)-.5)*2.;uv+=g*e*uDistort*D2R/(2.*uTan);}
  float t=mix(lossAt(f),1.,uOther),db=min(30.,-10.*log(max(1e-3,t))/log(10.));
  vec3 L=focusBlur(uv);if(uGhostOn>.01){vec2 k=2.*uTan/D2R,o=(uv-.5)*k-uGaze.xy;float cs=cos(uGhost.z*D2R),sn=sin(uGhost.z*D2R);o-=uGhost.xy;o=vec2(cs*o.x-sn*o.y,sn*o.x+cs*o.y);vec2 gu=(o+uGaze.xy)/k+.5;vec3 G=focusBlur(clamp(gu,.001,.999));L=mix(L,G,.5*uGhostOn);}
  // reported experience: slightly lost areas look blurred, badly lost ones simply lack what was there
  float mild=smoothstep(4.,13.,db)*(1.-uMode),gone=smoothstep(12.,22.,db)*(1.-uMode);
  if(mild>.001){vec3 B=blur(uImg,uv,mix(.2,1.1,smoothstep(6.,20.,db))).rgb,E=blur(uEmpty,uv,mix(1.,2.5,gone)).rgb;L=mix(L,mix(B,E,gone),mild);}
  if(uCurtain.w>.01){float d=dot(f,uCurtain.xy)-uCurtain.z+2.2*(fb(f*.16+uTime*.03)-.5)*2.;float k=smoothstep(-2.2,2.2,d)*uCurtain.w;vec3 S=blur(uEmpty,uv,2.4).rgb*vec3(.075,.07,.085);L=mix(L,S,k);}
  // light scattered in the lens veils the whole picture; extra yellow absorption tints what is left
  L*=uTint;L+=uCat.x*uVmax*pow(texture2D(uVeil,uv).rgb,vec3(4.))*mix(vec3(1.),uTint,.5);
  if(uBlood>.01){vec2 h=f-uLag;float s=0.;for(int i=0;i<2;i++){float k=float(i);vec2 p=h*(.060+.035*k)+vec2(k*3.1,k*1.7+uTime*.005*(1.+k));float w=abs(fb(p+vec2(fb(p*1.3+k),fb(p*1.3+9.))*1.1)-.5),mk=smoothstep(.47,.66,fb(h*.045+k*7.3+vec2(0.,uTime*.004)));s+=smoothstep(.034,.004,w)*mk*(.95-.25*k);}
    float sp=smoothstep(.80,.93,n2(h*.30+vec2(5.,uTime*.01)))*smoothstep(.45,.6,fb(h*.07+2.))*.8,cl=smoothstep(.40,.74,fb(h*.040+vec2(4.,uTime*.003)));float dn=clamp(uBlood*(s+sp+cl*1.35),0.,.97);L=mix(L,L*vec3(.36,.045,.028),dn);}
  vec3 o=ldr(L);
  if(uMode>.01){float g=1.-pow(10.,-db/22.);o=mix(o,mix(o*.16+vec3(.03,.035,.04),vec3(.05,.06,.065),.55),g*uMode);}
  // white heading over the picture stays readable
  o*=1.-uShade*smoothstep(.62,1.,vUv.y)*smoothstep(.62,.0,vUv.x)*.62;
  float r=length(f),pw=fwidth(r)*1.2,ring=(1.-smoothstep(pw,2.*pw,abs(r-.55)))*uGaze.z;o=mix(o,vec3(1.),ring*.95);o=mix(o,vec3(.05),(1.-smoothstep(pw,2.4*pw,abs(r-.55-2.2*pw)))*uGaze.z*.5);
  gl_FragColor=vec4(outColour(o)*1.,al);}`;

const QUAD = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', PLANE = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
type U = Record<string, THREE.IUniform>;
export const W = 1600, H = 900;
export class Percept {
  mesh: THREE.Mesh; view: U; private comp: U; private rt: THREE.WebGLRenderTarget; private empty: THREE.WebGLRenderTarget; private scene = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private quad: THREE.Mesh; private set: StreetSet | null = null; dirty = true;
  readonly tan: THREE.Vector2;
  constructor(public meta: StreetMeta, table: NerveTable, half: [number, number]) {
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false } as const; this.rt = new THREE.WebGLRenderTarget(W, H, o); this.empty = new THREE.WebGLRenderTarget(W / 2, H / 2, o); const tx = Math.tan(meta.hfov * Math.PI / 360); this.tan = new THREE.Vector2(tx, tx * 9 / 16);
    this.comp = { full: { value: null }, walk: { value: null }, depth: { value: null }, uCell: { value: new THREE.Vector4() }, uRect: { value: new THREE.Vector4() }, uWalk: { value: 0 }, uNear: { value: .5 } }; this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.comp, vertexShader: QUAD, fragmentShader: COMPOSE, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending })); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const v = <T>(value: T): THREE.IUniform<T> => ({ value }); this.view = { uImg: v(this.rt.texture), uEmpty: v(this.empty.texture), uVeil: v(null), uLossMap: v(null), uTan: v(this.tan), uTexel: v(new THREE.Vector2(1 / W, 1 / H)), uGaze: v(new THREE.Vector3()), uQuad: v(new THREE.Vector4()), uAmd: v(new THREE.Vector4()), uCurtain: v(new THREE.Vector4()), uCat: v(new THREE.Vector4()), uPupil: v(3), uFocus: v(0), uVmax: v(0), uGlau: v(0), uUseMap: v(0), uMode: v(0), uOther: v(0), uTime: v(0), uGhostOn: v(0), uGhost: v(new THREE.Vector3()), uLag: v(new THREE.Vector2()), uBlood: v(0), uDistort: v(0), uCorner: v(.045), uAspect: v(16 / 9), uShade: v(1), uSide: v(1), uSoft: v(0), uTint: v(new THREE.Vector3(1, 1, 1)), uBundle: v(bundleTexture()), uNerve: v(table.tex), uBuffer: v(0) };
    const mat = new THREE.ShaderMaterial({ uniforms: this.view, vertexShader: PLANE, fragmentShader: VIEW, transparent: true, toneMapped: false, depthWrite: false }); this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(half[0] * 2, half[1] * 2), mat); this.mesh.userData.id = ''; this.mesh.layers.set(OVERLAY_LAYER); this.mesh.renderOrder = 5; markBuffer(this.mesh, mat);
  }
  show(s: StreetSet) { if (this.set === s) return; this.set = s; this.comp.full.value = s.full; this.comp.walk.value = s.walker; this.comp.depth.value = s.depth; this.view.uVeil.value = s.veil; this.view.uVmax.value = s.night ? this.meta.veil.night : this.meta.veil.day; this.dirty = true; this.emptyDone = false; }
  private emptyDone = false;
  /** Places the pedestrian: u = 0..1 along the crossing. */
  walk(u: number, dist: number) { const w = this.meta.walker; if (!w) return; const f = Math.floor((dist / w.stride) * w.frames) % w.frames, c = f % w.cols, r = Math.floor(f / w.cols); (this.comp.uCell.value as THREE.Vector4).set(c / w.cols, 1 - (r + 1) / w.rows, 1 / w.cols, 1 / w.rows); const rise = E.ramp(w.kerb.x - .12, w.kerb.x + .12, Math.abs(u - .5) * w.path) * w.kerb.rise; (this.comp.uRect.value as THREE.Vector4).set(w.from + (w.to - w.from) * u + w.left, w.y + rise, w.w, w.h); this.comp.uWalk.value = this.set?.walker ? 1 : 0; this.dirty = true; }
  /** Draws the scene in linear light into the buffer the eye shader reads. */
  compose(r: THREE.WebGLRenderer) {
    if (!this.set || !this.dirty) return; this.dirty = false; const t = r.getRenderTarget(), ac = r.autoClear, sc = r.getScissorTest(), vp = r.getViewport(new THREE.Vector4()); r.setScissorTest(false); r.autoClear = false;
    if (!this.emptyDone) { const w = this.comp.uWalk.value; this.comp.uWalk.value = 0; r.setRenderTarget(this.empty); r.render(this.scene, this.cam); this.comp.uWalk.value = w; this.emptyDone = true; } r.setRenderTarget(this.rt); r.render(this.scene, this.cam); r.setRenderTarget(t); r.setViewport(vp); r.setScissorTest(sc); r.autoClear = ac;
  }
  dispose() { this.rt.dispose(); this.empty.dispose(); this.quad.geometry.dispose(); (this.quad.material as THREE.Material).dispose(); }
}
