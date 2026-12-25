import * as THREE from 'three';
import { coneThreshold, Cones, DARK, midget, mosaic, SlowAdaptation, Spiker, spikeRate, steady, threshold, weights, type Adapter } from '../../../lib/domain/eye/retinaCells';
import { STEPS } from '../../../content/scenes/live-retina';
import { box, type PointerInput, type SceneFactory, type SceneInput } from '../engine/host';
import { bipolar, cellMat, field, ganglion } from '../engine/cells';
import { ellipsoid, type V3 } from '../engine/geometry';
import { signal, signals } from '../engine/signals';
import { OVERLAY_LAYER, type LabelSpec } from '../engine/Stage';
import { imagePlates, nightPath } from './live-retina-plates';

// A patch of retina 3 mm from the fovea. Light falls from above (vitreous side) on the cone mosaic below.
// 1720 cones are integrated, the middle 520 are drawn; activity is a glow on the overlay layer, so the
// finished still underneath never has to be redrawn while cells respond.
const Y = { elm: -8, soma: 14, opl: 17, inl: 30, ipl: 50, gcl: 65, nfl: 73 }, BG = 3000, CONTRAST = .6, DT = .002, HOT = '#ff8a12', COLD = '#1f78d1';
const F = midget(), COLS = 43, ROWS = 40, SHOW = { c: 26, r: 20 }, M = mosaic(COLS, ROWS), U = 7 / M.pitch, GX = 26, unit = (um: number) => um * U;
/** Resting cells are pale so that colour always means activity. */
const PALE = { cone: '#f1e6d8', on: '#a9cfc9', off: '#dccfa6', gOn: '#a8c6e0', gOff: '#bdb6e4' };
/** One light-weight cone: outer segment, inner segment, fibre, soma and foot in a single turned profile. Cones inside the block show only their upper half. */
function coneShape(whole: boolean): THREE.BufferGeometry {
  const s = Y.soma - Y.elm, f = Y.opl - Y.elm, p: [number, number][] = [[0, -24], [.8, -23.4], [1.5, -19], [2.0, -14], [1.3, -12.8], [2.2, -11.4], [2.95, -7.5], [2.6, -3], [1.6, .5], [.75, 3], [.62, s - 6], [1.0, s - 3.6], [2.3, s - 2.2], [2.75, s], [2.45, s + 1.6], [1.5, s + 2.7], [1.35, f - .4], [2.2, f + .3], [2.1, f + 1.2], [1.2, f + 1.75], [0, f + 1.85]];
  return new THREE.LatheGeometry((whole ? p : p.slice(8)).map(q => new THREE.Vector2(...q)), 11);
}
interface Shell { mesh: THREE.InstancedMesh; set(i: number, v: number): void; push(): void }

/** Translucent shells around cells: orange = more positive or firing, blue = more negative. */
function shell(g: THREE.BufferGeometry, at: V3[], grow: number, turn = false): Shell {
  const v = new THREE.InstancedBufferAttribute(new Float32Array(at.length), 1); v.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aV', v);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { hot: { value: new THREE.Color(HOT) }, cold: { value: new THREE.Color(COLD) }, grow: { value: grow } }, vertexShader: 'attribute float aV;varying float vV;varying vec3 vN,vE;uniform float grow;void main(){vV=aV;vec4 p=modelViewMatrix*instanceMatrix*vec4(position+normal*grow,1.);vN=normalMatrix*mat3(instanceMatrix)*normal;vE=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: `varying float vV;varying vec3 vN,vE;uniform vec3 hot,cold;void main(){float a=min(1.,abs(vV));if(a<.02)discard;float n=abs(dot(normalize(vN),normalize(vE)));vec3 c=vV>0.?hot:cold;gl_FragColor=vec4(mix(c*.80,mix(c,vec3(1.),.22),n),pow(a,.8)*.88*smoothstep(.02,.42,n));\n#include <colorspace_fragment>\n}` });
  const x = new THREE.InstancedMesh(g, m, at.length), o = new THREE.Object3D(); at.forEach((p, i) => { o.position.set(...p); o.rotation.y = turn ? i * 2.4 : 0; o.updateMatrix(); x.setMatrixAt(i, o.matrix); }); x.frustumCulled = false; x.layers.set(OVERLAY_LAYER); x.renderOrder = 14; x.userData.id = '';
  return { mesh: x, set: (i, a) => { v.array[i] = Math.max(-1, Math.min(1, a)); }, push: () => { v.needsUpdate = true; } };
}
const flat = (g: THREE.BufferGeometry, color: string, opacity: number, order: number) => { const x = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, toneMapped: false, depthWrite: false, side: THREE.DoubleSide })); x.rotation.x = -Math.PI / 2; x.layers.set(OVERLAY_LAYER); x.renderOrder = order; x.userData.id = ''; return x; };

export const create: SceneFactory = async ctx => {
  const root = new THREE.Group(), patch = new THREE.Group(); root.add(patch);
  /* anatomy */
  const drawn: number[] = []; for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) if (Math.abs(i - (COLS - 1) / 2) <= SHOW.c / 2 && Math.abs(j - (ROWS - 1) / 2) <= SHOW.r / 2) drawn.push(j * COLS + i);
  const pos = drawn.map(k => [unit(M.x[k]), Y.elm, unit(M.z[k])] as V3), coneMat = cellMat(PALE.cone); { const rim = (p: V3) => Math.abs(p[0]) > unit(M.pitch) * (SHOW.c / 2 - 2) || p[2] > unit(M.pitch) * Math.sqrt(3) / 2 * (SHOW.r / 2 - 5) || p[2] < -unit(M.pitch) * Math.sqrt(3) / 2 * (SHOW.r / 2 - 2); patch.add(field(coneShape(true), coneMat, pos.filter(rim), 'cone'), field(coneShape(false), coneMat, pos.filter(p => !rim(p)), 'cone')); }
  const nearest = (x: number, n: number) => drawn.slice().sort((a, b) => Math.hypot(M.x[a] - x, M.z[a]) - Math.hypot(M.x[b] - x, M.z[b])).slice(0, n), gx = { on: -GX / U, off: GX / U }, inputs = { on: nearest(gx.on, 5), off: nearest(gx.off, 5) };
  const solid = (g: THREE.BufferGeometry, color: string, id: string) => { const m = new THREE.Mesh(g, cellMat(color)); m.userData.id = id; m.castShadow = m.receiveShadow = true; patch.add(m); return m; };
  const bip = (['on', 'off'] as const).flatMap(k => inputs[k].map((c, n) => { const x = unit(M.x[c]), z = unit(M.z[c]), soma = Y.inl + (n % 3) * 3.2, axon = k === 'on' ? Y.ipl + 6 : Y.ipl - 2; solid(bipolar(x, z, { dend: Y.opl, soma, axon }, 11 + n * 7, 3), k === 'on' ? PALE.on : PALE.off, `bipolar-${k}`); return { k, c, at: [x, soma, z] as V3 }; }));
  solid(ganglion(-GX, 0, { soma: Y.gcl, dend: Y.ipl + 6, axon: Y.nfl }, 116, 51, unit(F.sc) * 1.25), PALE.gOn, 'ganglion-on'); solid(ganglion(GX, 0, { soma: Y.gcl, dend: Y.ipl - 1, axon: Y.nfl + 9 }, 116, 57, unit(F.sc) * 1.25), PALE.gOff, 'ganglion-off');
  /* activity */
  const cap = ellipsoid([0, 0, 0], [3.0, 4.3, 3.0], 10, 7), foot = shell(cap, pos.map(p => [p[0], Y.soma + 1.5, p[2]] as V3), .35), bs = shell(ellipsoid([0, 0, 0], [2.6, 3.2, 2.6], 14, 10), bip.map(b => b.at), .5), gs = shell(ellipsoid([0, 0, 0], [4.1, 3.6, 4.1], 18, 12), [[-GX, Y.gcl, 0], [GX, Y.gcl, 0]], .7); patch.add(foot.mesh, bs.mesh, gs.mesh);
  const NP = 40, spikes = new THREE.InstancedMesh(new THREE.SphereGeometry(2.1, 16, 12), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { c: { value: new THREE.Color(HOT) } }, vertexShader: 'varying vec3 vN,vE;void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);vN=normalMatrix*normal;vE=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 vN,vE;uniform vec3 c;void main(){float n=abs(dot(normalize(vN),normalize(vE)));gl_FragColor=vec4(mix(c,vec3(1.,.93,.78),smoothstep(.72,1.,n)),smoothstep(.0,.55,n));\n#include <colorspace_fragment>\n}' }), NP); spikes.layers.set(OVERLAY_LAYER); spikes.frustumCulled = false; spikes.renderOrder = 16; patch.add(spikes); const flying: { u: number; k: 0 | 1 }[] = [], axon = [[-GX, Y.nfl], [GX, Y.nfl + 9]].map(([x, y]) => new THREE.CatmullRomCurve3([[x, Y.gcl, 0], [x + 1.5, Y.gcl + 3.2, 0], [x + 9, y, 0], [116, y, 0]].map(p => new THREE.Vector3(...(p as V3))), false, 'centripetal'));
  /* light footprint, beam, field rings, painted map */
  const spot = flat(new THREE.CircleGeometry(1, 72), '#ffd64d', .5, 10), edge = flat(new THREE.RingGeometry(.95, 1, 96), '#ffb000', 1, 15); let ringR = 0; const beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 64, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color('#ffd24a') }, a: { value: .20 } }, vertexShader: 'varying float v;varying vec3 vN,vE;void main(){v=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vE=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float v;varying vec3 vN,vE;uniform vec3 c;uniform float a;void main(){float n=abs(dot(normalize(vN),normalize(vE)));gl_FragColor=vec4(c,a*(1.-v)*(1.-v)*smoothstep(0.,.75,n));\n#include <colorspace_fragment>\n}' })); beam.layers.set(OVERLAY_LAYER); beam.renderOrder = 13; beam.userData.id = ''; patch.add(spot, edge, beam);
  const rings = (['on', 'off'] as const).map((k, n) => { const g = new THREE.Group(), rc = unit(F.sc) * 1.7, rs = unit(F.ss) * 1.0, a = flat(new THREE.RingGeometry(rc - .7, rc, 72), '#0b7680', .95, 12), b = flat(new THREE.RingGeometry(rs - .8, rs, 120), '#c23b25', .85, 12); g.add(a, b); g.position.set(n ? GX : -GX, Y.opl + 4.4, 0); patch.add(g); return g; });
  const MW = 64, MH = 48, paint = new Uint8Array(MW * MH * 4), ptex = new THREE.DataTexture(paint, MW, MH); ptex.magFilter = ptex.minFilter = THREE.LinearFilter; ptex.colorSpace = THREE.SRGBColorSpace; const W = SHOW.c * 7, D = SHOW.r * 7 * Math.sqrt(3) / 2, sheet = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ map: ptex, transparent: true, toneMapped: false, depthWrite: false })); sheet.rotation.x = -Math.PI / 2; sheet.position.y = Y.opl + 3.6; sheet.layers.set(OVERLAY_LAYER); sheet.renderOrder = 9; patch.add(sheet); const sum = new Float32Array(MW * MH), cnt = new Float32Array(MW * MH);
  /* the other two pictures */
  const plates = await imagePlates(ctx), night = nightPath(); root.add(plates.group, night.group);

  /* simulation */
  const cones = new Cones(M.n, BG), light = new Float64Array(M.n).fill(BG), rest = steady(BG).current, unitDrive = rest - steady(BG * 2).current, w = { on: weights(M, F, gx.on, 0), off: weights(M, F, gx.off, 0) }, wb = bip.map(b => weights(M, { ...F, sc: M.pitch * .35 }, M.x[b.c], M.z[b.c])), sp = [new Spiker(1), new Spiker(4)], slow = [new SlowAdaptation(), new SlowAdaptation()];
  const T = { t: 0, x: 0, z: 0, tx: 0, tz: 0, held: false, idle: 9e3, flash: 0, acc: 0, rate: [18, 18], sweep: 0, glow: 0, one: null as Cones | null }; let step = 0, input: SceneInput | null = null, size = 70, pol: 'light' | 'dark' = 'light';
  const ON = { id: 'Sel ON', en: 'ON cell' }, OFF = { id: 'Sel OFF', en: 'OFF cell' }, RATE_TITLE = { id: 'Impuls per detik', en: 'Spikes per second' }, SPIKES = { id: 'Impuls satu per satu', en: 'Single spikes' }, tick4 = [0, 50, 100, 150];
  signal('lr-cone', { title: { id: 'Arus kerucut', en: 'Cone current' }, unit: 'pA', seconds: 1, min: -90, max: 5, ticks: [-80, -40, 0], channels: [{ label: ON, tone: 'accent' }] }, 500);
  signal('lr-bip', { title: { id: 'Sel bipolar', en: 'Bipolar cells' }, unit: '', seconds: 1, min: -1.1, max: 1.1, ticks: [0], channels: [{ label: { id: 'ON', en: 'ON' }, tone: 'accent' }, { label: { id: 'OFF', en: 'OFF' }, tone: 'lesion' }] }, 500);
  signal('lr-both', { title: RATE_TITLE, unit: '', seconds: 6, min: 0, max: 165, ticks: tick4, channels: [{ label: ON, tone: 'accent' }, { label: OFF, tone: 'lesion' }] }, 70);
  signal('lr-both-spikes', { title: SPIKES, unit: '', seconds: .7, min: 0, max: 2, ticks: [], channels: [{ label: ON, tone: 'accent' }, { label: OFF, tone: 'lesion' }] }, 1200);
  signal('lr-one', { title: RATE_TITLE, unit: '', seconds: 6, min: 0, max: 165, ticks: tick4, channels: [{ label: ON, tone: 'accent' }] }, 70);
  signal('lr-one-spikes', { title: SPIKES, unit: '', seconds: .7, min: 0, max: 2, ticks: [], channels: [{ label: ON, tone: 'accent' }] }, 1200);
  signal('lr-slow', { title: RATE_TITLE, unit: '', seconds: 45, min: 0, max: 120, ticks: [0, 50, 100], channels: [{ label: ON, tone: 'accent' }, { label: { id: 'Cahaya', en: 'Light' }, tone: 'muted', dash: true }] }, 30);
  const setup = () => { for (const [n, q] of signals) if (n.startsWith('lr-')) q.clear(); T.t = 0; T.acc = 0; cones.rest(BG); light.fill(BG); slow.forEach(q => { q.a = 0; }); flying.length = 0; T.flash = 0; T.one = new Cones(1, 0); };
  const ticks = () => (step === STEPS.onoff ? signals.get('lr-both-spikes') : step === STEPS.fatigue ? undefined : signals.get('lr-one-spikes'));
  const reactive = () => (step === STEPS.map && String(input?.params.cell) === 'off' ? 1 : 0);
  function setLight() { const r2 = (size / 2) ** 2, sx = T.x / U, sz = T.z / U, on = step !== STEPS.fatigue || Boolean(input?.params.lit), v = on ? BG * (1 + (pol === 'light' ? CONTRAST : -CONTRAST)) : BG; for (let i = 0; i < M.n; i++) light[i] = (M.x[i] - sx) ** 2 + (M.z[i] - sz) ** 2 <= r2 ? v : BG; }
  const mix = (q: { centre: Float64Array; surround: Float64Array }) => { let a = 0, b = 0; for (let i = 0; i < M.n; i++) { if (cones.quiet[i]) continue; const c = (rest - cones.current[i]) / unitDrive; a += q.centre[i] * c; b += q.surround[i] * c; } return a - F.k * b; };
  /** Advances the retina by dt seconds of simulated time. */
  function advance(dt: number) {
    T.acc += dt; if (step === STEPS.cone) {
      const c = T.one!, L = [0]; while (T.acc >= DT / 2) { T.acc -= DT / 2; T.t += DT / 2; if (T.flash > 0) T.flash -= DT / 2; L[0] = (T.flash > 0 ? 4e4 : 0) + (input?.params.lit ? 3e4 : 0); c.step(DT / 2, L); const i = -c.current[0], h = 1 - c.current[0] / 80; if (Math.round(T.t / (DT / 2)) % 4 === 0) { signals.get('lr-cone')?.push(T.t, [i]); signals.get('lr-bip')?.push(T.t, [h * 1.05, -h * 1.05]); } } return;
    }
    setLight(); while (T.acc >= DT) { T.acc -= DT; T.t += DT; cones.step(DT, light);
      if (Math.round(T.t / DT) % 4 === 0) { const d = [mix(w.on), -mix(w.off)]; for (const k of [0, 1] as const) { const v = step === STEPS.fatigue ? slow[k].step(d[k], DT * 4) : d[k]; T.rate[k] = spikeRate(v); if (sp[k].step(T.rate[k], DT * 4)) { if (flying.length < NP) flying.push({ u: 0, k }); const q = ticks(); if (q && (step === STEPS.onoff || k === reactive())) { const two = step === STEPS.onoff, lo = two ? (k ? .1 : 1.1) : .3, hi = two ? lo + .8 : 1.7, row = (y: number) => (two ? (k ? [NaN, y] : [y, NaN]) : [y]); q.push(T.t, row(lo)); q.push(T.t + 1e-5, row(hi)); q.push(T.t + 2e-5, two ? [NaN, NaN] : [NaN]); } } }
        const every = step === STEPS.fatigue ? 20 : 8; if (Math.round(T.t / DT) % every === 0) { if (step === STEPS.fatigue) signals.get('lr-slow')?.push(T.t, [T.rate[0], input?.params.lit ? 112 : 4]); else if (step === STEPS.onoff) signals.get('lr-both')?.push(T.t, T.rate.slice()); else signals.get('lr-one')?.push(T.t, [T.rate[reactive()]]); const q = ticks(); q?.push(T.t + 3e-5, q.spec.channels.map(() => NaN)); }
        if (step === STEPS.map) { const i = Math.floor((T.x / W + .5) * MW), j = Math.floor((.5 - T.z / D) * MH); if (i >= 0 && j >= 0 && i < MW && j < MH) { const d2 = T.rate[reactive()] - 18, R = 2; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= MW || y >= MH) continue; const g = Math.exp(-(a * a + b * b) / (2 * R * R)) * .2, k = y * MW + x; sum[k] += d2 * g; cnt[k] += g; } } } }
    }
  }
  function show() {
    /* cells */
    if (step === STEPS.cone) { const h = 1 - T.one!.current[0] / 80; pos.forEach((p, i) => foot.set(i, Math.hypot(p[0], p[2]) < unit(60) + 2 ? -h * 1.5 : 0)); bip.forEach((b, i) => bs.set(i, (b.k === 'on' ? 1 : -1) * h * 1.6)); gs.set(0, h * 1.5); gs.set(1, -h * 1.3); }
    else { drawn.forEach((k, i) => foot.set(i, -(rest - cones.current[k]) / unitDrive * 1.25)); bip.forEach((b, i) => { const v = mix(wb[i]); bs.set(i, (b.k === 'on' ? 1 : -1) * v * 1.4); }); T.rate.forEach((r, k) => gs.set(k, (r - 18) / (r > 18 ? 70 : 24))); }
    foot.push(); bs.push(); gs.push();
    /* light */
    const lit = step === STEPS.cone ? Boolean(input?.params.lit) || T.glow > 0 : step === STEPS.fatigue ? Boolean(input?.params.lit) : true, r = unit(step === STEPS.cone ? 120 : size) / 2, dark = pol === 'dark' && step !== STEPS.cone, x = step === STEPS.cone ? 0 : T.x, z = step === STEPS.cone ? 0 : T.z; for (const m of [spot, edge, beam]) m.visible = lit; spot.scale.set(r, r, 1); if (Math.abs(r - ringR) > .01) { ringR = r; edge.geometry.dispose(); edge.geometry = new THREE.RingGeometry(Math.max(.1, r - .75), r + .15, 96); } spot.position.set(x, Y.opl + 4, z); edge.position.set(x, Y.opl + 4.1, z); (spot.material as THREE.MeshBasicMaterial).color.set(dark ? '#14181a' : '#ffd64d'); (spot.material as THREE.MeshBasicMaterial).opacity = dark ? .55 : step === STEPS.map ? .7 : .42; (edge.material as THREE.MeshBasicMaterial).color.set(dark ? '#14181a' : '#ffb400'); beam.scale.set(r, 70, r); beam.position.set(x, Y.opl + 39, z); beam.visible = lit && !dark;
    /* travelling spikes */
    const o = new THREE.Object3D(); for (let i = 0; i < NP; i++) { const f = flying[i]; if (f) { axon[f.k].getPointAt(Math.min(1, f.u), o.position); o.scale.setScalar(1); } else o.scale.setScalar(0); o.updateMatrix(); spikes.setMatrixAt(i, o.matrix); } spikes.instanceMatrix.needsUpdate = true;
    if (step === STEPS.map) { const hot = [255, 138, 18], cold = [31, 120, 209]; for (let k = 0; k < MW * MH; k++) { const v = cnt[k] > .05 ? sum[k] / cnt[k] : 0, s = Math.sign(v) * Math.sqrt(Math.min(1, Math.abs(v) / (v > 0 ? 70 : 9))), c = s > 0 ? hot : cold; paint[k * 4] = c[0]; paint[k * 4 + 1] = c[1]; paint[k * 4 + 2] = c[2]; const i = k % MW, j = (k / MW) | 0; paint[k * 4 + 3] = i < 2 || i > MW - 3 || j < 3 || j > MH - 5 ? 0 : 235 * Math.abs(s) * Math.min(1, cnt[k] * 2); } ptex.needsUpdate = true; }
  }
  const goal = () => { if (step === STEPS.onoff) return [Math.sin(T.sweep * .55) * GX * 1.7, Math.sin(T.sweep * .9) * 6]; if (step === STEPS.map) { const q = T.sweep % 20, c = reactive() ? GX : -GX, a = Math.sqrt(q) * 27, rr = Math.sqrt(q) * 17.5; return [Math.max(-W / 2, Math.min(W / 2, c + rr * 1.5 * Math.cos(a))), Math.max(-D / 2, Math.min(D / 2, rr * Math.sin(a)))]; } return [-GX, 0]; };
  const hit = (e: PointerInput): [number, number] | null => { const o = e.ray.origin, d = e.ray.direction, t = (Y.opl + 4 - o.y) / d.y; if (t <= 0) return null; const x = o.x + d.x * t, z = o.z + d.z * t; return Math.abs(x) < W / 2 + 14 && Math.abs(z) < D / 2 + 12 ? [x, z] : null; };
  const L = (i: SceneInput) => (k: string, a: string, b: string, at: V3, p: number, side: 'left' | 'right', o: Partial<LabelSpec> = {}): LabelSpec => ({ id: k, text: i.lang === 'id' ? a : b, at, priority: p, side, always: true, ...o });
  return {
    overlay: true, responsive: true,
    update(i, prev) {
      const was = step; input = i; step = i.step; plates.arrange(); night.arrange(ctx.stage.size.w, ctx.stage.size.h); size = Number(i.params.size); pol = String(i.params.pol) as typeof pol; const three = step <= STEPS.size || step === STEPS.fatigue; patch.visible = three; plates.group.visible = step === STEPS.image; night.group.visible = step === STEPS.dark;
      if (!prev || was !== step ) { setup(); T.idle = step === STEPS.cone ? 5800 : 9e3; T.sweep = 0; const [x, z] = goal(); T.x = T.tx = x; T.z = T.tz = z; } if (!prev || was !== step || prev.params.cell !== i.params.cell) { sum.fill(0); cnt.fill(0); T.sweep = 0; }
      sheet.visible = step === STEPS.map; rings.forEach((g, n) => { g.visible = i.revealed && (step === STEPS.size && n === 0 || step === STEPS.onoff || step === STEPS.map && n === reactive() && false); }); spikes.visible = step !== STEPS.cone;
      if (step === STEPS.image) plates.set(String(i.params.out)); if (step === STEPS.dark) { const who = String(i.params.who) as Adapter, t = Number(i.params.t); night.set(threshold(who, t).log, coneThreshold(DARK[who], t), !prev || was !== step || ctx.reduced); }
      if (step === STEPS.map && (ctx.reduced || !i.playing) && (!prev || was !== step || prev.params.cell !== i.params.cell)) for (let k = 0; k < 2000; k++) { T.sweep += .01; const [x, z] = goal(); T.x = x; T.z = z; setLight(); advance(.008); }
      else if (three && (ctx.reduced || !i.playing)) { if (step === STEPS.cone && i.params.lit) advance(.6); else advance(step === STEPS.fatigue ? .02 : .5); } show();
    },
    trigger(name) { if (name === 'flash') { T.flash = .01; T.glow = .16; T.idle = 0; if (!input?.playing) { advance(.05); show(); } } if (name === 'clear') { sum.fill(0); cnt.fill(0); T.sweep = 0; } },
    pointer(e) {
      if (step === STEPS.image) { const q = plates.locate(e); if (q && e.phase !== 'leave') { plates.gaze(q[0], q[1], !input?.playing); if (input?.playing) ctx.stage.wake(); else ctx.stage.touch(); return e.phase === 'down' || e.phase === 'move'; } return false; }
      if (step === STEPS.cone || step === STEPS.fatigue || step === STEPS.dark || step === STEPS.size) return false; const p = hit(e);
      if (e.phase === 'hover' && p) { T.tx = p[0]; T.tz = p[1]; T.idle = 0; return; } if (e.phase === 'down') { T.held = !!p && Math.hypot(p[0] - T.x, p[1] - T.z) < unit(size) / 2 + 12; if (T.held && p) { T.tx = p[0]; T.tz = p[1]; T.idle = 0; } return T.held; } if (e.phase === 'move' && T.held && p) { T.tx = p[0]; T.tz = p[1]; T.idle = 0; return true; } if (e.phase === 'up') T.held = false; return T.held;
    },
    panes: () => ({ panes: [{ root }] }), bounds: () => box([-105, -42, -75], [120, 82, 75]),
    fit(i) { const s = i.step, P = (a: number[][]) => a.map(p => new THREE.Vector3(...(p as V3))); if (s === STEPS.image) return { points: P(plates.frame), dir: [0, 0, 1], rotate: false, margin: .01, key: `image${plates.tall}` }; if (s === STEPS.dark) return { points: P(night.frame), dir: [0, 0, 1], rotate: false, margin: .01, key: `dark${plates.tall}` }; const tall = ctx.stage.size.w < ctx.stage.size.h * .92, body = [[-96, -34, 55], [-94, 20, -62], [94, 20, -62], [100, 84, 0], [96, -34, 55]]; return { points: P([...body, ...(tall ? [[0, -205, 60]] : [[214, 10, 0]])]), dir: [.09, .84, 1], margin: .01, key: `patch${tall}` }; },
    tick(dt) { return step === STEPS.dark ? night.step(dt) : false; },
    overlayTick(ms, i) {
      const dt = Math.min(.05, ms / 1000); if (step === STEPS.dark) return false; if (step === STEPS.image) return plates.tick(dt);
      T.glow = Math.max(0, T.glow - dt); T.idle += ms; if (T.idle > 2600 && !T.held) { T.sweep += dt; const [x, z] = goal(); T.tx = x; T.tz = z; } const k = 1 - Math.exp(-dt * 11); T.x += (T.tx - T.x) * k; T.z += (T.tz - T.z) * k; if (step === STEPS.cone && T.flash <= 0 && !i.params.lit && T.idle > 7e3 && !ctx.reduced) { T.flash = .01; T.glow = .16; T.idle = 1800; }
      for (const f of flying) f.u += dt * 1.15; for (let n = flying.length - 1; n >= 0; n--) if (flying[n].u >= 1) flying.splice(n, 1); advance(step === STEPS.cone ? dt / 5 : dt); show(); return true;
    },
    labels(i) {
      const l = L(i), out: LabelSpec[] = []; if (i.step === STEPS.image) return plates.labels(i, l); if (i.step === STEPS.dark) return night.labels(i, l); const first = bip.findIndex(b => b.k === 'on'), of = bip.findIndex(b => b.k === 'off');
      out.push(l('light', i.step === STEPS.cone ? 'Cahaya' : pol === 'dark' ? 'Bintik gelap' : 'Bintik cahaya', i.step === STEPS.cone ? 'Light' : pol === 'dark' ? 'Dark spot' : 'Spot of light', [-60, Y.opl + 3, -40], 4, 'left', { tone: 'flow' }), l('ganglion-on', 'Sel ganglion ON', 'ON ganglion cell', [-GX - 3, Y.gcl, 3], 9, 'left'), l('ganglion-off', 'Sel ganglion OFF', 'OFF ganglion cell', [GX, Y.gcl - 3, 3], i.step === STEPS.size || i.step === STEPS.fatigue ? 4 : 9, 'left'), l('bipolar-on', 'Bipolar ON', 'ON bipolar', [bip[first].at[0] - 2, bip[first].at[1], bip[first].at[2] + 2], 7, 'left'), l('bipolar-off', 'Bipolar OFF', 'OFF bipolar', [bip[of].at[0], bip[of].at[1] - 2, bip[of].at[2] + 2], i.step === STEPS.cone || i.step === STEPS.onoff ? 7 : 4, 'left'), l('cone', 'Sel kerucut', 'Cones', [-88, 2, 58], 8, 'left')); return out.filter(q => q.id !== 'light');
    },
    probe: () => ({ on: Math.round(T.rate[0]), off: Math.round(T.rate[1]), x: Math.round(T.x), z: Math.round(T.z), current: step === STEPS.cone ? Math.round(T.one!.current[0]) : Math.round(cones.current[inputs.on[0]]), adapted: Number(slow[0].a.toFixed(2)) }),
    dispose() { ptex.dispose(); plates.dispose(); for (const n of [...signals.keys()]) if (n.startsWith('lr-')) signals.delete(n); },
  };
};
