import * as THREE from 'three';
import { dyeTable, LANES, NO_FLOW, type DyeTable, type FlowNetwork, type FlowState, type VesselTree } from '../../../lib/domain/eye/flow';
import { layerThickness } from '../../../lib/anatomy/retina';
import { OVERLAY_LAYER } from './Stage';

// Draws the solved circulation on two fundus plates, in colour and as an
// angiogram. Every pixel looks up when blood reaches it and how much dye that
// blood carries at the current second; moving time forward changes one uniform.
export const PLATE = { half: 7.9, x: 1.55, y: .1 } as const;
const MAP = 136, SPAN = 8.2, CAP = 90;

const HEAD = /* glsl */`
uniform sampler2D uDye,uTile,uBase,uCells,uInner;uniform float uTime,uBlood,uArm,uLead,uPx;uniform vec4 uDyeMax;varying vec2 vP;
const vec2 C=vec2(${PLATE.x},${PLATE.y});
float dye(float u,float m){if(u<=0.)return 0.;return texture2D(uDye,vec2((log(1.+u*.5)/uDyeMax.x*(uDyeMax.z-1.)+.5)/uDyeMax.z,(sqrt(clamp(m/uDyeMax.y,0.,1.))*(uDyeMax.w-1.)+.5)/uDyeMax.w)).r;}
vec4 cells(vec2 p){return texture2D(uCells,(p-C)/${(2 * SPAN).toFixed(1)}+.5);}
vec4 tile(vec2 p){return texture2D(uTile,p);}
float edge(vec2 p){return length(p-C)/${PLATE.half.toFixed(2)};}
/* colour fundus: painted background, clouded where inner retina has lost its supply */
uniform float uCloud;
vec3 fundus(vec2 p){vec3 c=texture2D(uBase,(p-C)/${(2 * PLATE.half).toFixed(1)}+.5).rgb;vec4 q=cells(p+.16*(tile(p*.09).gb-.5));float lost=(1.-smoothstep(.06,.72,q.b))*(1.-smoothstep(0.,.30,q.a))*uCloud;float inner=texture2D(uInner,(p-C)/${(2 * SPAN).toFixed(1)}+.5).r;
 float w=lost*smoothstep(.14,.66,inner)*(.90+.20*tile(p*.16).g);vec3 pale=vec3(.79,.645,.475)*(.93+.14*tile(p*.07).g);c=mix(c,mix(pale,c*1.25,.22),clamp(w*.82,0.,1.));c=mix(c,c*vec3(1.12,.62,.55),lost*(1.-smoothstep(.10,.45,inner))*step(length(p),1.2)*.55);return c;}
vec3 shade(vec3 c,vec2 p){c*=1.12-.34*smoothstep(.4,1.,edge(p));return c+min(vec3(.04),c*.5);}
`;
/** Colour is encoded before it is weighted by coverage, so soft edges stay the right brightness on the canvas and in linear buffers. */
const TAIL = `\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor.rgb*=gl_FragColor.a;\n`;

/** Repeating texture: R capillary mesh, G soft noise, B ridged noise, A streaks. */
function bakeTile(): THREE.DataTexture {
  const S = 512, G = 30, d = new Uint8Array(S * S * 4); let seed = 11; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, px = new Float32Array(G * G), py = new Float32Array(G * G), w = new Float32Array(G * G); for (let i = 0; i < G * G; i++) { px[i] = .14 + .72 * R(); py[i] = .14 + .72 * R(); w[i] = R(); }
  const lat = [8, 16, 32, 64].map(n => ({ n, v: Float32Array.from({ length: n * n }, R) })), noise = (u: number, v: number, o: number) => { let s = 0, a = .5; for (const { n, v: q } of lat.slice(o)) { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, sx = f * f * (3 - 2 * f), sy = g * g * (3 - 2 * g), at = (k: number, l: number) => q[((l + n) % n) * n + ((k + n) % n)]; s += a * ((at(i, j) * (1 - sx) + at(i + 1, j) * sx) * (1 - sy) + (at(i, j + 1) * (1 - sx) + at(i + 1, j + 1) * sx) * sy); a *= .55; } return s; };
  const streak = Float32Array.from({ length: 128 }, R);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, U = u * G, V = v * G, i0 = Math.floor(U), j0 = Math.floor(V); let a = 9, b = 9, ka = 0, kb = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = ((j0 + j + G) % G) * G + ((i0 + i + G) % G), e = Math.hypot(i0 + i + px[k] - U, j0 + j + py[k] - V); if (e < a) { b = a; kb = ka; a = e; ka = k; } else if (e < b) { b = e; kb = k; } }
    const wall = Math.max(0, 1 - (b - a) / .20) ** 1.3 * (.45 + .55 * (w[ka] * w[kb]) ** .4), n1 = noise(u, v, 0), n2 = noise(v, u, 1), ridge = Math.max(0, 1 - Math.abs(n2 - .47) * 7), q = v * 128, k = Math.floor(q), f = q - k, st = streak[k] * (1 - f) + streak[(k + 1) % 128] * f, o = (y * S + x) * 4; d[o] = 255 * wall; d[o + 1] = 255 * Math.min(1, Math.max(0, (n1 - .5) * 1.9 + .5)); d[o + 2] = 255 * ridge; d[o + 3] = 255 * st;
  }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const half = (a: ArrayLike<number>) => { const h = new Uint16Array(a.length); for (let i = 0; i < a.length; i++) h[i] = THREE.DataUtils.toHalfFloat(Math.max(-65000, Math.min(65000, a[i]))); return h; };
const field = (data: Uint16Array<ArrayBuffer>, w: number, h: number, f: THREE.PixelFormat) => { const t = new THREE.DataTexture(data, w, h, f, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };

/** Ribbon along every branch of a tree: position, across (−1 … 1), radius, and what the solver knows at that node. */
class Ribbon {
  geo = new THREE.BufferGeometry(); private node: Int32Array; private cur: Float32Array; private to: Float32Array; private k = 1;
  /** Layout per node: phase, width factor, speed mm/s, spare, then onset ×8 and extra delay ×8. */
  static F = 20;
  constructor(public tree: VesselTree, public vein: boolean) {
    const t = tree, pos: number[] = [], info: number[] = [], id: number[] = [], ix: number[] = [], far = (i: number) => Math.hypot(t.x[i] - PLATE.x, t.y[i] - PLATE.y) > PLATE.half + .6;
    for (let b = 0; b < t.start.length; b++) {
      const s = t.start[b], root = t.parent[s] < 0, pts: number[] = [root ? s : t.parent[s]]; for (let i = 0; i < t.count[b]; i++) pts.push(s + i); if (pts.every(far)) continue; let arc = root ? 1 : -t.drawn[t.parent[s]] * .9; const X = (q: number) => (root && !q ? 4.47 : t.x[pts[q]]), Y = (q: number) => (root && !q ? .375 : t.y[pts[q]]); const r0 = t.drawn[pts[1]];
      pts.forEach((i, q) => { const p = Math.max(0, q - 1), n = Math.min(pts.length - 1, q + 1), dx = X(n) - X(p), dy = Y(n) - Y(p), l = Math.hypot(dx, dy) || 1, o = pos.length / 4; if (q) arc += Math.hypot(X(q) - X(q - 1), Y(q) - Y(q - 1)); const r = q === 0 ? r0 : t.drawn[i] * (q === pts.length - 1 ? .55 : 1);
        for (const side of [-1, 1]) { pos.push(X(q), Y(q), side * -dy / l, side * dx / l); info.push(side, r, arc, b * .137 % 1); id.push(i); } if (q) ix.push(o - 2, o - 1, o, o, o - 1, o + 1); });
    }
    this.node = Int32Array.from(id); const n = id.length; this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); this.geo.setAttribute('aAt', new THREE.Float32BufferAttribute(pos, 4)); this.geo.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 4)); this.geo.setIndex(ix);
    for (const a of vein ? ['aS', 'aO1', 'aO2', 'aM1', 'aM2'] : ['aS', 'aO1']) { const x = new THREE.BufferAttribute(new Float32Array(n * 4), 4); x.setUsage(THREE.DynamicDrawUsage); this.geo.setAttribute(a, x); }
    this.cur = new Float32Array(t.n * Ribbon.F); this.to = new Float32Array(t.n * Ribbon.F);
  }
  set(s: FlowState, healthy: FlowState, kind: 'artery' | 'vein' | 'cilio') {
    const t = this.tree, F = Ribbon.F, q = s.flow[kind], p = s.pressure[kind], p0 = healthy.pressure[kind], o = this.to; const cap = (v: number) => Math.min(CAP, v);
    for (let i = 0; i < t.n; i++) {
      const a = t.parent[i], v = q[i] / (Math.PI * t.radius[i] ** 2), slow = Math.sign(v || 1) * Math.max(.06, Math.abs(v)), j = i * F; o[j] = (a < 0 ? 0 : o[a * F]) + (this.vein ? -1 : 1) * t.length[i] / slow; o[j + 2] = v;
      // calibre follows pressure: congested veins widen, arteries without pressure behind them narrow (size of the change is illustrative)
      o[j + 1] = this.vein ? 1 + .55 * THREE.MathUtils.clamp((p[i] - p0[i]) / 12, 0, 1) - .22 * THREE.MathUtils.clamp((p0[i] - p[i]) / 8, 0, 1) : kind === 'cilio' ? 1 : 1 - .42 * THREE.MathUtils.clamp((p0[i] - p[i] - 1.5) / 14, 0, 1); o[j + 3] = p[i] - (p0[i] || p[i]);
      if (this.vein) for (let l = 0; l < LANES; l++) { const on = s.laneOnset[i * LANES + l], m = s.laneTime[i * LANES + l]; o[j + 4 + l] = cap(on); o[j + 12 + l] = on < NO_FLOW ? Math.min(24, m - on) : 0; } else { const on = kind === 'cilio' ? s.onset.cilio[i] : s.onset.artery[i], m = kind === 'cilio' ? s.time.cilio[i] : s.time.artery[i]; o[j + 4] = cap(on); o[j + 5] = on < NO_FLOW ? Math.min(24, m - on) : 0; }
    }
    this.k = 0;
  }
  /** Moves what is drawn towards the solved state; true while it is still changing. */
  step(dt: number, snap = false) { if (this.k >= 1) return false; this.k = snap ? 1 : Math.min(1, this.k + dt / 700); const e = snap || this.k >= 1 ? 1 : 1 - Math.exp(-dt / 130), c = this.cur, o = this.to; for (let i = 0; i < c.length; i++) c[i] += (o[i] - c[i]) * e; this.write(); return this.k < 1; }
  private write() { const F = Ribbon.F, c = this.cur, put = (name: string, off: number) => { const a = this.geo.getAttribute(name) as THREE.BufferAttribute, d = a.array as Float32Array; for (let v = 0; v < this.node.length; v++) { const j = this.node[v] * F + off; d[v * 4] = c[j]; d[v * 4 + 1] = c[j + 1]; d[v * 4 + 2] = c[j + 2]; d[v * 4 + 3] = c[j + 3]; } a.needsUpdate = true; }; put('aS', 0); put('aO1', 4); if (this.vein) { put('aO2', 8); put('aM1', 12); put('aM2', 16); } }
}

export interface Lesion { kind: number; level: number; choroid: number }
export class VesselPlates {
  colour = new THREE.Group(); angio = new THREE.Group(); table: DyeTable = dyeTable(); private rib: { artery: Ribbon; vein: Ribbon; cilio: Ribbon }; private cellTex: THREE.DataTexture; private cur = new Float32Array(MAP * MAP * 4); private to = new Float32Array(MAP * MAP * 4); private k = 1; private from = new Int32Array(MAP * MAP * 4); private share = new Float32Array(MAP * MAP * 4); private owned: { dispose(): void }[] = []; private bleed: THREE.InstancedBufferGeometry; private bleedAt: { x: number; y: number; th: number }[] = []; private cilio: THREE.Mesh[] = [];
  u: Record<string, THREE.IUniform>;
  constructor(private net: FlowNetwork, base: THREE.Texture) {
    const T = this.table, inner = new Uint8Array(MAP * MAP * 4); for (let j = 0; j < MAP; j++) for (let i = 0; i < MAP; i++) { const x = PLATE.x + ((i + .5) / MAP - .5) * 2 * SPAN, y = PLATE.y + ((j + .5) / MAP - .5) * 2 * SPAN, l = layerThickness(x, y), v = (l.nfl + l.gcl + l.ipl + l.inl) / 150; inner[(j * MAP + i) * 4] = 255 * Math.min(1, v); inner[(j * MAP + i) * 4 + 3] = 255; this.weigh((j * MAP + i) * 4, x, y); }
    const it = new THREE.DataTexture(inner, MAP, MAP, THREE.RGBAFormat); it.minFilter = it.magFilter = THREE.LinearFilter; it.needsUpdate = true; this.cellTex = field(new Uint16Array(MAP * MAP * 4), MAP, MAP, THREE.RGBAFormat); const dt = field(half(T.data), T.nu, T.nm, THREE.RedFormat), tile = bakeTile(); this.owned.push(it, this.cellTex, dt, tile);
    this.u = { uDye: { value: dt }, uDyeMax: { value: new THREE.Vector4(Math.log1p(T.uMax / 2), T.mMax, T.nu, T.nm) }, uTile: { value: tile }, uBase: { value: base }, uCells: { value: this.cellTex }, uInner: { value: it }, uTime: { value: 0 }, uBlood: { value: 0 }, uArm: { value: 11.2 }, uLead: { value: 1.5 }, uPx: { value: 60 }, uCloud: { value: 1 }, uLes: { value: new THREE.Vector4(0, 0, 0, 0) }, uLeak: { value: null }, uHover: { value: new THREE.Vector3(0, 0, 0) }, uFlow: { value: 1 }, uMesh: { value: 1 }, uGain: { value: 1 } };
    this.rib = { artery: new Ribbon(net.artery, false), vein: new Ribbon(net.vein, true), cilio: new Ribbon(net.cilio, false) }; this.bleed = this.seedBleeds(); this.build();
  }
  private mesh(g: THREE.BufferGeometry, vs: string, fs: string, order: number, to: THREE.Group, defines: Record<string, string> = {}, stain = false) {
    const m = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: vs, fragmentShader: HEAD + fs, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, defines, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, ...(stain ? { blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } : { blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true }) }), x = new THREE.Mesh(g, m); x.renderOrder = order; x.frustumCulled = false; x.layers.set(OVERLAY_LAYER); x.userData.id = ''; to.add(x); this.owned.push(m, g); return x;
  }
  private build() {
    const quad = () => { const g = new THREE.PlaneGeometry(PLATE.half * 2, PLATE.half * 2); g.translate(PLATE.x, PLATE.y, 0); return g; }, pv = 'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', rim = 'float r=edge(vP);float a=1.-smoothstep(.973,.985,r);if(a<=0.)discard;';
    this.mesh(quad(), pv, `void main(){${rim}vec3 c=shade(fundus(vP),vP);gl_FragColor=vec4(c,a);${TAIL}}`, 10, this.colour); this.mesh(quad(), pv, `uniform vec4 uLes;uniform sampler2D uLeak;uniform float uMesh;${ANGIO}void main(){${rim}float v=angio(vP);v=tone(v)*(1.06-.30*smoothstep(.45,1.,r));vec3 c=pow(vec3(.955,1.,.985)*v,vec3(2.2));gl_FragColor=vec4(c,a);${TAIL}}`, 10, this.angio);
    for (const [k, order] of [['vein', 12], ['cilio', 13], ['artery', 14]] as const) { const R = this.rib[k], def: Record<string, string> = k === 'vein' ? { VEIN: '' } : {}, a = this.mesh(R.geo, RIBBON, COLOUR, order, this.colour, def, true), b = this.mesh(R.geo, RIBBON, DYED, order, this.angio, def); if (k === 'cilio') this.cilio.push(a, b); }
    this.mesh(this.bleed, BLEED, `varying vec4 vB;varying vec2 vQ;${SPOT}void main(){float a=spot()*(1.-smoothstep(.96,.985,edge(vP)));if(a<.01)discard;vec3 m=mix(vec3(1.),mix(vec3(.50,.13,.13),vec3(.62,.20,.17),tile(vP*.9).g),a);gl_FragColor=vec4(pow(m,vec3(2.2)),1.);\n#include <colorspace_fragment>\n}`, 16, this.colour, {}, true); this.mesh(this.bleed, BLEED, `varying vec4 vB;varying vec2 vQ;${SPOT}void main(){float a=spot()*(1.-smoothstep(.96,.985,edge(vP)));if(a<.01)discard;gl_FragColor=vec4(vec3(pow(1.-.93*a,2.2)),1.);\n#include <colorspace_fragment>\n}`, 16, this.angio, {}, true);
  }
  /** Haemorrhage sites: superficial ones lie along the nerve fibres (near the big vessels), deep ones are round. They appear where the solved capillary pressure has risen. */
  private seedBleeds(): THREE.InstancedBufferGeometry {
    let seed = 77; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, t = this.net.vein, a = this.net.artery, trunks: [number, number, number][] = []; for (const q of [t, a]) for (let i = 0; i < q.n; i++) if (q.drawn[i] > .024 && q.parent[i] >= 0) trunks.push([q.x[i], q.y[i], Math.atan2(q.y[i] - q.y[q.parent[i]], q.x[i] - q.x[q.parent[i]])]);
    const at: number[] = [], b: number[] = []; for (let n = 0; n < 420; n++) { const r = 7.6 * Math.sqrt(R()), th = R() * 6.2832, x = PLATE.x + r * Math.cos(th), y = PLATE.y + r * Math.sin(th); if (Math.hypot(x, y) < .5 || Math.hypot((x - 4.5) / .88, (y - .35) / .96) < 1.15) { R(); R(); continue; } let d = 9, ang = 0; for (const [u, v, w] of trunks) { const e = Math.hypot(u - x, v - y); if (e < d) { d = e; ang = w; } } const flame = R() < .30 + .62 * Math.exp(-d / .8), len = flame ? .26 + .46 * R() : .07 + .11 * R(); at.push(x, y, ang + (R() - .5) * .22, len); b.push(flame ? 1 : 0, R(), .12 + .82 * R(), 0); this.bleedAt.push({ x, y, th: b[b.length - 2] }); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(b), 4)); g.instanceCount = at.length / 4; return g;
  }
  /** The capillary cells around a raster point and how much each counts, worked out once. */
  private weigh(o: number, x: number, y: number) {
    const g = this.net.cells, u = (x - g.x0) / g.step - .5, w = (y - g.y0) / g.step - .5, i0 = Math.floor(u), j0 = Math.floor(w), near: [number, number][] = []; for (let R = 0; R < 5 && !near.length; R++) for (let j = j0 - R; j <= j0 + 1 + R; j++) for (let i = i0 - R; i <= i0 + 1 + R; i++) { if (i < 0 || j < 0 || i >= g.nx || j >= g.ny) continue; const c = g.at[j * g.nx + i]; if (c >= 0) near.push([R ? 1 / (.2 + (i - u) ** 2 + (j - w) ** 2) : Math.max(1e-4, (1 - Math.abs(i - u)) * (1 - Math.abs(j - w))), c]); }
    near.sort((a, b) => b[0] - a[0]); const top = near.slice(0, 4), sum = top.reduce((s, a) => s + a[0], 0) || 1; top.forEach(([v, c], k) => { this.from[o + k] = c; this.share[o + k] = v / sum; });
  }
  set(s: FlowState, healthy: FlowState) {
    this.rib.artery.set(s, healthy, 'artery'); this.rib.vein.set(s, healthy, 'vein'); const c = !!s.occlusion.cilio; if (c) this.rib.cilio.set(s, healthy, 'cilio'); this.cilio.forEach(m => { m.visible = c; });
    const n = this.net.cells.n, on = Float32Array.from(s.onset.cell, v => Math.min(CAP, v)), ex = Float32Array.from(s.time.cell, (v, i) => (v < NO_FLOW ? Math.min(24, v - s.onset.cell[i]) : 0)), rel = new Float32Array(n), up = new Float32Array(n); for (let i = 0; i < n; i++) { rel[i] = Math.min(1.3, s.cellFlow[i] / Math.max(1e-12, healthy.cellFlow[i])); up[i] = THREE.MathUtils.clamp((s.pressure.cell[i] - healthy.pressure.cell[i] - 1) / 9, 0, 1); }
    // sample on a finer raster with a small tent so the 0.42 mm cells do not show
    const raw = new Float32Array(MAP * MAP * 4); for (let o = 0; o < raw.length; o += 4) for (let q = 0; q < 4; q++) { const c = this.from[o + q], w = this.share[o + q]; raw[o] += w * on[c]; raw[o + 1] += w * ex[c]; raw[o + 2] += w * rel[c]; raw[o + 3] += w * up[c]; }
    const pass = (src: Float32Array, dst: Float32Array, dx: number, dy: number) => { const W = [.25, .5, .25]; for (let j = 0; j < MAP; j++) for (let i = 0; i < MAP; i++) for (let c2 = 0; c2 < 4; c2++) { let v = 0; for (let q = -1; q <= 1; q++) { const a = Math.min(MAP - 1, Math.max(0, i + q * dx)), b = Math.min(MAP - 1, Math.max(0, j + q * dy)); v += W[q + 1] * src[(b * MAP + a) * 4 + c2]; } dst[(j * MAP + i) * 4 + c2] = v; } }, tmp = new Float32Array(raw.length); pass(raw, tmp, 2, 0); pass(tmp, raw, 0, 2); pass(raw, tmp, 1, 0); pass(tmp, this.to, 0, 1); this.k = 0;
  }
  step(dt: number, snap = false): boolean {
    let m = false; for (const r of [this.rib.artery, this.rib.vein, this.rib.cilio]) m = r.step(dt, snap) || m; if (this.k < 1) { this.k = snap ? 1 : Math.min(1, this.k + dt / 700); const e = snap || this.k >= 1 ? 1 : 1 - Math.exp(-dt / 130), c = this.cur, o = this.to, d = this.cellTex.image.data as unknown as Uint16Array; for (let i = 0; i < c.length; i++) { c[i] += (o[i] - c[i]) * e; d[i] = THREE.DataUtils.toHalfFloat(c[i]); } this.cellTex.needsUpdate = true; m = m || this.k < 1; } return m;
  }
  /** Leakage profile: columns = distance from the source, rows = strip time. */
  setLeak(data: Float32Array, w: number, h: number) { const t = field(half(data), w, h, THREE.RedFormat); this.owned.push(t); this.u.uLeak.value = t; }
  dispose() { for (const o of this.owned) o.dispose(); }
}

const RIBBON = /* glsl */`
attribute vec4 aAt,aInfo,aS,aO1;varying vec2 vP;varying vec4 vI,vS,vO1;uniform float uPx;
#ifdef VEIN
attribute vec4 aO2,aM1,aM2;varying vec4 vO2,vM1,vM2;
#endif
void main(){float r=aInfo.y*aS.y,w=max(r,.98/uPx);vI=vec4(aInfo.x*1.45,r/w,aInfo.z,aInfo.w);vS=vec4(aS.x,r,aS.z,aS.w);vO1=aO1;
#ifdef VEIN
vO2=aO2;vM1=aM1;vM2=aM2;
#endif
vP=aAt.xy+aAt.zw*w*1.45;gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,0.,1.);}`;
const LANESUM = /* glsl */`
#ifdef VEIN
varying vec4 vO2,vM1,vM2;
float lane(int i){vec4 m=i<4?vec4(equal(ivec4(i),ivec4(0,1,2,3))):vec4(equal(ivec4(i-4),ivec4(0,1,2,3)));float o=dot(i<4?vO1:vO2,m),d=dot(i<4?vM1:vM2,m);return dye(uTime-uArm-o,d);}
/* streams of equal flow are narrow where the blood is fast: invert the parabolic profile */
float blood(float s){s=clamp(s,-1.,1.);float f=.5+.75*(s-s*s*s/3.),x=clamp(f*8.-.5,0.,7.);int i=int(floor(x));float v=mix(lane(i),lane(min(i+1,7)),smoothstep(.15,.85,fract(x)));
/* streams narrower than a pixel would break into dashes: show their average instead */
float w=vS.y*uPx;if(w<2.9)v=mix((lane(0)+lane(2)+lane(5)+lane(7))*.25,v,smoothstep(1.5,2.9,w));return v;}
#else
float blood(float s){return dye(uTime-uArm-vO1.x,vO1.y);}
#endif
`;
const COLOUR = /* glsl */`
varying vec4 vI,vS,vO1;uniform float uFlow;
/* a vessel stains the fundus behind it, so the plate below is multiplied, never covered */
void main(){float s=abs(vI.x),e=edge(vP);if(e>.985)discard;float h=pow(max(0.,1.-s*s),.62)*1.1,fade=min(1.,.20+.80*pow(vS.y/.030,.8))*vI.y;
#ifdef VEIN
vec3 tint=mix(vec3(.60,.245,.275),vec3(.47,.15,.19),clamp(vS.w/11.,0.,1.));float k=1.,ref=.16*exp(-s*s*26.)*smoothstep(.030,.044,vS.y);
#else
vec3 tint=vec3(.80,.385,.33);float k=.92,ref=.42*exp(-s*s*11.)*smoothstep(.016,.034,vS.y);
#endif
float sp=abs(vS.z),live=smoothstep(.10,.8,sp);
/* passing blood: a fixed pattern in transit time moves at the solved speed and direction */
float ph=(vS.x-uBlood)*9.5,q=mix(tile(vec2(vI.w,(ph+vI.x*vI.x*.55)/128.)).a,tile(vec2(vI.w,ph/128.*2.7+.31)).a,.38),f=(q-.5)*uFlow*live*smoothstep(.006,.022,vS.y);
/* blood that stands still without pressure behind it breaks up into segments */
float seg=1.-(1.-smoothstep(.02,.22,sp))*(1.-clamp(vS.w,0.,1.))*smoothstep(.50,.62,tile(vec2(vI.w,vI.z*.021+.0006*uBlood)).a)*.85*uFlow;
float a=clamp(h*1.25*fade,0.,1.)*k*seg*(1.-ref)*clamp(1.-.72*f,.0,1.3)*(1.-smoothstep(.973,.985,e))*smoothstep(-.012,.012,vI.z);float sh=1.-.055*exp(-s*s*2.2)*fade;
vec3 m=mix(vec3(1.),tint*(.86+.14*(1.-h)),clamp(a,0.,1.))*sh;gl_FragColor=vec4(pow(m,vec3(2.2)),1.);\n#include <colorspace_fragment>\n}`;
/* the camera's gain rises while the dye fades, as an operator would set it */
const TONE = 'uniform float uGain;float tone(float v){return 1.-exp(-1.75*uGain*v);}';
const DYED = /* glsl */`
varying vec4 vI,vS,vO1;${LANESUM}${TONE}
void main(){float s=vI.x,z=abs(s),e=edge(vP);if(e>.985)discard;float big=smoothstep(.012,.05,vS.y),p=sqrt(max(0.,1.-z*z)),c=blood(s),v=tone(c*(.62+.85*big)*(.30+.80*p))*.98;v=v*(1.06-.30*smoothstep(.45,1.,e));
float a=(1.-smoothstep(.80,1.04,z))*vI.y*(1.-smoothstep(.973,.985,e))*smoothstep(-.012,.012,vI.z),cover=a*mix(.30,1.,big);a*=mix(.66,1.,big);float halo=c*.055*big*exp(-max(0.,z-.9)*4.)*(1.-smoothstep(1.2,1.45,z));vec3 g=pow(vec3(.955,1.,.985)*max(v,.012),vec3(2.2));gl_FragColor=vec4(g,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor=vec4(gl_FragColor.rgb*a+vec3(halo),cover);\n}`;
const ANGIO = /* glsl */`
${TONE}
float mask(vec2 p,vec2 c,float r,float rough){vec2 d=p-c;float w=1.+rough*(tile(d*.10+.3).g-.5);return length(d)*w/r;}
float angio(vec2 p){
 float r=length(p),u=uTime-uArm;vec4 n=tile(p*.043+.17),n2=tile(p*.135);vec4 q=cells(p+.16*(tile(p*.19).gb-.5));
 /* choroid: fills in patches before the retina, then the dye stays in its tissue */
 float cu=u+uLead-1.3*n.g,ch=dye(cu,3.4)*.9+.34*(1.-exp(-max(cu,0.)/40.))*exp(-max(cu,0.)/420.);float lut=1.-.66*exp(-pow(r/1.0,2.))-.10*exp(-pow(r/2.6,2.)),grain=.74+.34*n2.g+.16*tile(p*.62).g+.10*n.b;
 float les=uLes.x,lm=0.,wd=0.;vec2 L=vec2(-1.55,-1.05);if(les>2.5&&les<3.5)wd=1.-smoothstep(.92,1.02,mask(p,L,.92,.75));
 float cho=ch*(.27*lut*grain*(1.-wd)+wd*(.80+.16*n2.b));
 /* capillary bed */
 vec2 bend=.55*(tile(p*.071).gb-.5)+.14*(tile(p*.31+.6).gb-.5);vec2 m=(p+bend)*.235;float mesh=tile(m).r*.60+tile(m.yx*1.71+.4).r*.52+.55*(tile(p*.83).g-.35);float ang=atan(p.y,p.x),faz=smoothstep(.80,1.42,r/(.265*(1.+.08*sin(ang*3.+.6)+.05*sin(ang*5.+2.))));float dens=mix(1.06,.60,smoothstep(2.4,8.5,r))*(1.+.34*exp(-pow((r-.42)/.30,2.)));
 float perf=clamp(q.b,0.,1.),fine=smoothstep(.04,.40,perf);float c=dye(u-q.r,q.g)*fine;vec2 dd=(p-vec2(4.5,.35))/vec2(.88,.96);float disc=1.-smoothstep(.93,1.04,length(dd));
 float cap=c*dens*faz*(.17+.24*mesh*uMesh)*(1.-disc);
 /* disc: its own capillaries, and a rim that keeps dye late */
 float td=dye(u-.35,1.2),dl=length(dd);cap+=disc*(td*(.24+.18*n2.g)*mix(.34,1.,smoothstep(.16,.62,dl))+.05*td+.028*(1.-exp(-max(u-20.,0.)/120.))+.12*(1.-exp(-max(u-25.,0.)/130.))*exp(-pow((dl-.86)/.22,2.)));cho*=1.-disc*.85;
 /* raised capillary pressure lets dye seep out */
 float seep=q.a*fine*.62*(1.-exp(-max(u-8.,0.)/110.))*exp(-max(u,0.)/900.)*(.55+.7*n2.g)*(1.-disc);
 float cloudy=(1.-smoothstep(.12,.55,perf))*(1.-smoothstep(0.,.30,q.a))*uCloud;cho*=1.-.42*cloudy;
 float v=(.020+cho*uGain+cap*uGain+seep)/uGain;
 if(les>.5&&les<1.5){float s=0.;for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.,0.):i==1?vec2(.62,.30):i==2?vec2(-.50,.44):i==3?vec2(.24,-.58):vec2(-.62,-.36);float k=i==0?1.:i==1?.62:i==2?.72:i==3?.55:.5,d=length(p-L-o);s+=k*(texture2D(uLeak,vec2(clamp(d/2.4,0.,1.)*.9844+.0078,uLes.y)).r*1.9+dye(u-1.6,2.)*.8*exp(-pow(d/.05,2.)));}v+=s*(.88+.24*n2.g)/mix(1.,uGain,.72);}
 if(les>1.5&&les<2.5){float d=mask(p,L,.95,.10);float dome=1.-smoothstep(.95,1.,d);v=mix(v,v*.55+uLes.z*1.15*(.80+.34*sqrt(max(0.,1.-d*d)))*(.94+.12*n2.g)/mix(1.,uGain,.55),dome);}
 if(les>4.5){float d=mask(p,L,.88,.55);v+=uLes.z*.78*(1.-smoothstep(.55,1.14,d))*(.74+.52*n2.g)/mix(1.,uGain,.5);}
 if(les>3.5&&les<4.5){float d=mask(p,L,.98,.85);v*=1.-.95*(1.-smoothstep(.88,1.02,d));}
 return v;}
`;
const BLEED = /* glsl */`
attribute vec4 aI,aB;varying vec2 vP,vQ;varying vec4 vB;uniform sampler2D uCells;
void main(){float up=texture2D(uCells,(aI.xy-vec2(${PLATE.x},${PLATE.y}))/${(2 * SPAN).toFixed(1)}+.5).a,k=smoothstep(aB.z,aB.z+.14,up);vB=vec4(aB.xy,k,aI.w);vQ=position.xy;float c=cos(aI.z),s=sin(aI.z);vec2 h=aB.x>.5?vec2(aI.w,aI.w*.30):vec2(aI.w)*1.3;vec2 p=position.xy*h*(.55+.45*k);vP=aI.xy+vec2(p.x*c-p.y*s,p.x*s+p.y*c);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,0.,1.);if(k<=0.)gl_Position=vec4(2.,2.,2.,1.);}`;
/* flame: parallel streaks with frayed ends; blot: soft-edged disc */
const SPOT = /* glsl */`float spot(){float k=vB.z;if(vB.x>.5){float y=vQ.y,lane=y*.052+vB.y,t=tile(vec2(vB.y*1.7,lane)).a,e=tile(vec2(vB.y*2.9+.31,lane*1.13+.4)).a,shift=(tile(vec2(vB.y*5.1,lane*.9)).a-.5)*.5;float len=(.38+.62*e)*sqrt(max(0.,1.-y*y)),b=1.-smoothstep(len*.45,len,abs(vQ.x-shift));return k*b*(1.-smoothstep(.62,1.,abs(y)))*(.46+.62*smoothstep(.10,.62,t));}
 float a=atan(vQ.y,vQ.x),r=length(vQ)*(1.10+.07*sin(a*2.+vB.y*20.)+.06*sin(a*3.+vB.y*37.)+.04*sin(a*5.+vB.y*50.));return k*.92*(1.-smoothstep(.50,1.,r));}`;
