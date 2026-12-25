import * as THREE from 'three';
import { centreRadius, RATE, SURROUND_GAIN, SURROUND_SIZE } from '../../../lib/domain/eye/retinaCells';
import type { PointerInput, SceneCtx, SceneInput } from '../engine/host';
import type { V3 } from '../engine/geometry';
import { DECODE, markBuffer, TO_STAGE } from '../engine/percept';
import { OVERLAY_LAYER, type LabelSpec } from '../engine/Stage';

// Two flat pictures of the responding retina: a street seen by the ganglion cell mosaics,
// and a row of lanterns that appear as dark adaptation lowers the threshold.
type Mk = (k: string, a: string, b: string, at: V3, p: number, side: 'left' | 'right', o?: Partial<LabelSpec>) => LabelSpec;
const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', W = 16, H = 11, GAP = 8.35, MASK = `float round_(vec2 u,vec2 s,float r){vec2 q=abs((u-.5)*s)-s*.5+r;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-r;return 1.-smoothstep(-.03,.03,d);}`;
const layer = (m: THREE.Object3D, order: number) => { m.traverse(o => { o.layers.set(OVERLAY_LAYER); o.renderOrder = order; o.userData.id = ''; }); return m; };

/** Degrees per millimetre of macaque retina (Wool 2018: 1.25-50 degrees = 0.25-10 mm). */
const DEG_PER_MM = 5, SPAN = 52, ENLARGE = 3;
export async function imagePlates(ctx: SceneCtx) {
  const tex = await ctx.texture('/scene/street-day.webp'), group = new THREE.Group(), cu = (SPAN / 64), cv = cu * (16 / 9) * (H / W), k = centreRadius(1) / 1000 * DEG_PER_MM * ENLARGE;
  const common = { uImg: { value: tex }, uCrop: { value: new THREE.Vector4(.5 - cu / 2, .5 - cv / 2 + .03, cu, cv) }, uBuffer: { value: 0 }, uGaze: { value: new THREE.Vector2(.5, .52) }, uOut: { value: new THREE.Vector2(1, 1) } };
  const mk = (body: string) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { ...common, uBuffer: { value: 0 } }, vertexShader: VERT, fragmentShader: `varying vec2 vUv;uniform sampler2D uImg;uniform vec4 uCrop;uniform vec2 uGaze,uOut;${DECODE}${TO_STAGE}${MASK}${body}` });
  const seen = mk(`void main(){float m=round_(vUv,vec2(${W}.,${H}.),.5);if(m<=0.)discard;vec3 l=min(texture2D(uImg,uCrop.xy+vUv*uCrop.zw).rgb,vec3(.991));gl_FragColor=vec4(outColour(ldr(l/(1.-l))),m);}`);
  // Each pixel is one ON and one OFF cell. Radii follow the midget power law with distance from the gaze; the drive is contrast against the local mean.
  const sent = mk(`const float PX=2048./64.;vec3 at_(vec2 u,float s){float l=log2(max(1.,s*1.3));vec2 t=vec2(1./2048.,1./1152.)*s;vec3 c=textureLod(uImg,u,l).rgb*.28;for(int i=0;i<6;i++){float a=float(i)*1.0472+.4;c+=textureLod(uImg,u+vec2(cos(a),sin(a))*t*1.25,l).rgb*.12;}return c;}
    float lum(vec3 c){vec3 L=c/(1.-min(c,vec3(.985)));return log(.02+dot(L,vec3(.2126,.7152,.0722)));}
    void main(){float m=round_(vUv,vec2(${W}.,${H}.),.5);if(m<=0.)discard;vec2 u=uCrop.xy+vUv*uCrop.zw;float ecc=length((vUv-uGaze)*vec2(${SPAN.toFixed(1)},${(SPAN * H / W).toFixed(2)})),sc=max(.55,${k.toFixed(5)}*pow(max(ecc,.01)/${DEG_PER_MM}.,1.327)*PX);
      float c=lum(at_(u,sc)),s=lum(at_(u,sc*${SURROUND_SIZE}.)),a=lum(at_(u,120.)),d=(c-a)-${SURROUND_GAIN}*(s-a);
      // drive -> share of the highest rate; a little lift so weak answers still read on a projector
      float on=pow(clamp(d*${(RATE.perContrast / RATE.max).toFixed(3)},0.,1.),.80)*uOut.x,off=pow(clamp(-d*${(RATE.perContrast / RATE.max).toFixed(3)},0.,1.),.80)*uOut.y;
      vec3 col=vec3(.045,.055,.062);col=mix(col,vec3(1.,.80,.50),on);col=mix(col,vec3(1.,.97,.90),smoothstep(.62,1.,on)*.8);col=mix(col,vec3(.26,.62,.94),off);col=mix(col,vec3(.70,.88,1.),smoothstep(.70,1.,off)*.6);gl_FragColor=vec4(outColour(min(col,vec3(1.))),m);}`);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(W, H), seen), right = new THREE.Mesh(new THREE.PlaneGeometry(W, H), sent); for (const [x, mt] of [[left, seen], [right, sent]] as const) { markBuffer(x, mt); layer(x, 8); group.add(x); }
  const eye = () => { const g = new THREE.Group(), ring = (r0: number, r1: number, c: string) => { const x = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 48), new THREE.MeshBasicMaterial({ color: c, transparent: true, toneMapped: false, depthTest: false })); g.add(x); }; ring(.23, .31, '#ffffff'); ring(.31, .35, '#10181a'); layer(g, 20); group.add(g); return g; }, dots = [eye(), eye()];
  const g = { x: .5, y: .52, tx: .5, ty: .52, idle: 9, n: 0 }, STOPS = [[.50, .50], [.30, .56], [.66, .47], [.80, .66], [.42, .40], [.60, .60]]; let tall = false; const frame: V3[] = [];
  const place = () => { common.uGaze.value.set(g.x, g.y); dots.forEach((d, i) => { const c = i ? right : left; d.position.set(c.position.x + (g.x - .5) * W, c.position.y + (g.y - .5) * H, .1); }); };
  return {
    group, frame,
    arrange() { const { w, h } = ctx.stage.size; tall = w < h * .92; left.position.set(tall ? 0 : -GAP, tall ? H / 2 + .35 : 0, 0); right.position.set(tall ? 0 : GAP, tall ? -H / 2 - .35 : 0, 0); const X = tall ? W / 2 : GAP + W / 2, Yy = tall ? H + .35 : H / 2; frame.splice(0, 9, [-X, Yy, 0], [X, Yy, 0], [-X, -Yy, 0], [X, -Yy, 0]); place(); },
    get tall() { return tall; },
    set(out: string) { common.uOut.value.set(out === 'off' ? 0 : 1, out === 'on' ? 0 : 1); },
    locate(e: PointerInput): [number, number] | null { const { origin: o, direction: d } = e.ray, t = -o.z / d.z, x = o.x + d.x * t, y = o.y + d.y * t; for (const c of [left, right]) { const u = (x - c.position.x) / W + .5, v = (y - c.position.y) / H + .5; if (u > 0 && u < 1 && v > 0 && v < 1) return [u, v]; } return null; },
    gaze(x: number, y: number, snap = false) { g.tx = x; g.ty = y; g.idle = 0; if (snap) { g.x = x; g.y = y; place(); } },
    /** Between pointer moves the eye keeps looking around, one fixation at a time. */
    tick(dt: number) { g.idle += dt; if (g.idle > 2.4) { g.idle = .6; g.n = (g.n + 1) % STOPS.length; [g.tx, g.ty] = STOPS[g.n]; } const s = 1 - Math.exp(-dt * 26); g.x += (g.tx - g.x) * s; g.y += (g.ty - g.y) * s; place(); return true; },
    labels(i: SceneInput, l: Mk): LabelSpec[] { const L = left.position, R = right.position; return [l('seen', 'Gambar di retina', 'Image on the retina', [L.x - W / 2 + .5, L.y + H * .28, 0], 9, 'left'), l('gaze', 'Titik pandang', 'Fixation', [L.x + (g.x - .5) * W, L.y + (g.y - .5) * H, .1], 7, 'left', { tone: 'flow' }), ...(i.params.out !== 'off' ? [l('on', 'Sel ON menembak', 'ON cells firing', [R.x + W * .47, R.y + H * .25, 0], 8, 'right')] : []), ...(i.params.out !== 'on' ? [l('off', 'Sel OFF menembak', 'OFF cells firing', [R.x + W * .47, R.y - H * .12, 0], 8, 'right')] : [])].filter(q => q.id !== 'gaze'); },
    dispose() { for (const o of [seen, sent]) o.dispose(); },
  };
}

/** Ten lanterns, each four times dimmer than the one before (log cd/m2). */
const LOG = Array.from({ length: 10 }, (_, i) => 1 - .6 * i), AT = LOG.map((_, i) => { const t = i / 9, d = 1 / (1 + 2.6 * t); return [.5 + (.40 * Math.cos(t * 5.6 + 2.75)) * (d * .9 + .16) + .03 * t, .17 + .50 * (1 - d) * 1.38, .036 * d + .0035]; });
export function nightPath() {
  const group = new THREE.Group(), u = { uThr: { value: 2 }, uCone: { value: 2 }, uL: { value: AT.map((p, i) => new THREE.Vector4(p[0], p[1], p[2], LOG[i])) }, uBuffer: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: u, vertexShader: VERT, fragmentShader: `varying vec2 vUv;uniform float uThr,uCone;uniform vec4 uL[10];${DECODE}${TO_STAGE}${MASK}
    float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
    float vis(float l){return clamp((l-uThr)/2.6,0.,1.);} // how far a luminance lies above the present threshold
    float ridge(float x,float s,float a){return a*(.55*n2(vec2(x*3.1+s,1.))+.3*n2(vec2(x*8.+s,4.))+.12*n2(vec2(x*23.+s,7.)));}
    void main(){float m=round_(vUv,vec2(${W}.,${H}.),.5);if(m<=0.)discard;vec2 p=vUv;float asp=${(W / H).toFixed(4)};vec3 c=vec3(.012,.014,.018);
      float h1_=.70+ridge(p.x,2.,.20),h2_=.655+ridge(p.x,9.,.13),sky=step(h1_,p.y),far=step(h2_,p.y)*(1.-sky),land=1.-step(h2_,p.y);
      // the landscape is lit by the night sky alone: only rods can ever see it
      float ls=-3.25-.35*(p.y-.7)*3.,lf=-3.85,ll=-3.65+.5*(n2(vec2(p.x*22.,p.y*70.))-.5)-.5*smoothstep(.1,.65,p.y);float v=vis(sky*ls+far*lf+land*ll);c+=vec3(.42,.50,.60)*pow(v,1.15)*(sky*.75+far*.42+land*.50);
      vec2 q=p*vec2(60.,60./asp);float st=h2(floor(q)),sr=length(fract(q)-.5-.3*(vec2(h2(floor(q)+3.),h2(floor(q)+7.))-.5));if(sky>.5&&st>.93)c+=vec3(.75,.80,.88)*smoothstep(.16,.02,sr)*vis(-2.6-2.4*h2(floor(q)+11.));
      for(int i=0;i<10;i++){vec4 l=uL[i];float b=vis(l.w);if(b<=0.)continue;vec2 d=(p-l.xy)*vec2(asp,1.);float r=l.z,lamp=smoothstep(r,r*.72,length(d*vec2(1.12,.86))),halo=exp(-length(d)/(r*3.4))*.55+exp(-length(d)/(r*1.4))*.5,sat=smoothstep(uCone-.15,uCone+.75,l.w);
        vec2 g=(p-vec2(l.x,l.y-r*2.6))*vec2(asp,1.);float pool=exp(-dot(g*vec2(1.,3.6),g*vec2(1.,3.6))/(r*r*7.))*step(p.y,l.y-r*1.2);vec3 hue=mix(vec3(.66,.73,.80),vec3(1.,.66,.26),sat),core=mix(vec3(.84,.89,.94),vec3(1.,.93,.72),sat);
        c+=hue*(halo*b*.75+pool*b*.38);c=mix(c,core*(.30+.75*b),lamp*smoothstep(0.,.12,b));float cap=max(smoothstep(r*1.06,r*.96,abs(d.x)*1.45)*smoothstep(r*.17,r*.11,abs(d.y-r*1.10)),smoothstep(r*.98,r*.88,abs(d.x)*1.75)*smoothstep(r*.15,r*.09,abs(d.y+r*1.12)));c=mix(c,vec3(.05,.045,.04)+hue*.10*b,cap*smoothstep(0.,.2,b));}
      c*=1.-.35*smoothstep(.45,.95,length((p-.5)*vec2(1.,.9))*1.35);gl_FragColor=vec4(outColour(min(c,vec3(1.))),m);}` });
  const x = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat); markBuffer(x, mat); x.userData.id = 'night'; x.receiveShadow = false; group.add(x);
  const to = { thr: 2, cone: 2 }; const frame: V3[] = []; let CX = 0, CY = 0;
  return {
    group, frame,
    arrange(w: number, h: number) { const tall = w < h * .92; CX = tall ? 0 : -GAP; CY = tall ? H / 2 + .35 : 0; x.position.set(CX, CY, 0); const X = tall ? W / 2 : GAP + W / 2, Yy = tall ? H + .35 : H / 2, top = Yy + (tall ? 2.6 : 1.3); frame.splice(0, 9, [-X, top, 0], [X, top, 0], [-X, -Yy, 0], [X, -Yy, 0]); },
    set(thr: number, cone: number, snap: boolean) { to.thr = thr; to.cone = cone; if (snap) { u.uThr.value = thr; u.uCone.value = cone; } },
    step(dt: number) { const k = 1 - Math.exp(-dt / 160); let m = false; for (const [q, t] of [[u.uThr, to.thr], [u.uCone, to.cone]] as const) { const d = t - q.value; if (d) { m = true; q.value = Math.abs(d) < .004 ? t : q.value + d * k; } } return m; },
    labels(i: SceneInput, l: Mk): LabelSpec[] { const P = (n: number): V3 => [CX + (AT[n][0] - .5) * W, CY + (AT[n][1] - .5) * H, .05], last = LOG.reduce((a, v, n) => (v >= to.thr + .02 ? n : a), -1), colour = LOG.reduce((a, v, n) => (v >= to.cone + .3 ? n : a), -1), out: LabelSpec[] = []; if (last < 0) return [l('none', 'Belum ada yang terlihat', 'Nothing visible yet', [CX, CY, .05], 9, 'left')]; out.push(l('dim', 'Paling redup', 'Dimmest one visible', P(last), 10, 'left', { tone: 'flow' })); if (i.revealed && colour >= 0 && last > colour) out.push(l('rod', 'Batang saja: tanpa warna', 'Rods only: no colour', P(Math.min(last, colour + 1)), 8, 'left')); if (colour >= 0) out.push(l('cone', last === colour ? 'Dilihat kerucut' : 'Kerucut: masih berwarna', last === colour ? 'Seen by cones' : 'Cones: still in colour', P(0), 7, 'left')); return out; },
  };
}
