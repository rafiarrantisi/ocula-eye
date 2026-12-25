import * as THREE from 'three';
import { commandFor, innervation, MUSCLES, type Muscle } from '../../../lib/domain/eye/muscles';
import { Oculomotor, type OculoState, type Side } from '../../../lib/domain/eye/oculomotor';
import { modeOf, oculoStateOf, SHAKE, trackSpeed, type Mode } from '../../../content/scenes/eye-movement';
import type { ParamValues } from '../../../lib/domain/teach/sceneState';
import { box, type SceneFactory } from '../engine/host';
import type { V3 } from '../engine/geometry';
import { OVERLAY_LAYER, type LabelSpec } from '../engine/Stage';
import { signal, type Signal } from '../engine/signals';
import { measured } from '../extras/measured';
import { look } from './faceEyes';
import { livingFace } from './livingFace';
import { drive, orbitRig, type OrbitRig } from './orbitRig';

// Eyes driven step by step by the oculomotor simulator. The camera is the examiner: the
// patient's right is the image left, so head x (patient's right) becomes scene −x.
const SEP = 20, D = 60, PLANE = 34, RAD = Math.PI / 180, NAMES: Record<Muscle, [string, string]> = { lr: ['Rektus lateral', 'Lateral rectus'], mr: ['Rektus medial', 'Medial rectus'], sr: ['Rektus superior', 'Superior rectus'], ir: ['Rektus inferior', 'Inferior rectus'], so: ['Oblik superior', 'Superior oblique'], io: ['Oblik inferior', 'Inferior oblique'] };
const clamp = (x: number, a: number) => Math.max(-a, Math.min(a, x));

function targetMark() {
  const g = new THREE.Group(), m = (color: string, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, toneMapped: false, depthTest: false, depthWrite: false }), dot = new THREE.Mesh(new THREE.CircleGeometry(.45, 32), m('#0b8a92')), ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.45, 48), m('#0b8a92')), halo = new THREE.Mesh(new THREE.CircleGeometry(1.75, 48), m('#ffffff', .6));
  [halo, ring, dot].forEach((x, i) => { x.renderOrder = 40 + i; x.layers.set(OVERLAY_LAYER); g.add(x); }); return g;
}

export const create: SceneFactory = async (ctx, first) => {
  const lids = await ctx.mesh('lids'), mats = new Map<string, THREE.Material>(), face = new THREE.Group(), head = new THREE.Group(), eyes = livingFace(lids, SEP, mats), mark = targetMark(), orbit = new THREE.Group(); let rig: OrbitRig | null = null;
  head.position.z = -40; const inner = new THREE.Group(); inner.position.z = 40; head.add(inner); inner.add(eyes.R.root, eyes.L.root); face.add(head, mark); for (const s of ['R', 'L'] as const) eyes[s].iris.set(1.9);
  const paddle = new THREE.Mesh(new THREE.CircleGeometry(12.5, 72), new THREE.MeshBasicMaterial({ color: '#1f2a2c', transparent: true, opacity: .86, toneMapped: false })); paddle.position.z = 24; paddle.renderOrder = 30; paddle.visible = false; paddle.userData.id = 'paddle'; paddle.userData.soft = true; face.add(paddle);
  let input = first, mode: Mode = modeOf(first.step), sim = new Oculomotor(oculoStateOf(first.params, first.step)), pos: Signal, vel: Signal | null = null, stamp = 0, quiet = 0, seen = 0, phase = 0, drag = false, impulse: { t: number; dir: number } | null = null, axis: 'x' | 'y' = 'x', centre = 0;
  const L = (id: string, en: string) => ({ id, en });
  function charts() {
    const p = input.params; axis = mode === 'drift' && p.beat === 'down' ? 'y' : 'x'; const fine = mode === 'leak' || mode === 'drift' || mode === 'infantile'; centre = fine ? Number(axis === 'x' ? p.gx : p.gy) : 0;
    const span = fine ? (mode === 'infantile' ? 4 : 7) : mode === 'head' ? 20 : 35;
    pos = signal('eye-position', { title: fine ? L('Posisi mata terhadap sasaran', 'Eye position from target') : L('Posisi mata', 'Eye position'), unit: axis === 'y' ? '° ↑' : L('°, ke kanan pasien', '°, to patient’s right')[input.lang], seconds: mode === 'saccade' ? 2.5 : 5, min: -span, max: span, ticks: fine ? [-span + 1, 0, span - 1] : mode === 'head' ? [-15, 0, 15] : [-30, 0, 30], channels: mode === 'palsy' ? [{ label: L('Mata kanan', 'Right eye'), tone: 'accent' }, { label: L('Mata kiri', 'Left eye'), tone: 'lesion' }, { label: L('Sasaran', 'Target'), tone: 'muted', dash: true }] : mode === 'head' ? [{ label: L('Mata di orbita', 'Eye in orbit'), tone: 'accent' }, { label: L('Kepala', 'Head'), tone: 'muted' }] : [{ label: L('Mata', 'Eye'), tone: 'accent' }, { label: L('Sasaran', 'Target'), tone: 'muted', dash: true }] }, 130);
    const top = mode === 'saccade' ? 600 : mode === 'track' ? 60 : mode === 'palsy' ? 500 : 0; vel = top ? signal('eye-velocity', { title: L('Kecepatan', 'Speed'), unit: L('°/detik', '°/s')[input.lang], seconds: mode === 'saccade' ? 2.5 : 5, min: 0, max: top, ticks: [0, top / 2, top], channels: mode === 'palsy' ? [{ label: L('Mata kanan', 'Right eye'), tone: 'accent' }, { label: L('Mata kiri', 'Left eye'), tone: 'lesion' }] : [{ label: L('Mata', 'Eye'), tone: 'accent' }] }, 260) : null; stamp = sim.t;
  }
  const see = (): Side => sim.s.viewing, record = () => {
    const R = sim.eyes.R, l = sim.eyes.L, v = sim.eyes[see()], T = axis === 'x' ? sim.target.x : sim.target.y, now = axis === 'x' ? v.x : v.y; pos.push(sim.t, mode === 'palsy' ? [R.x, l.x, sim.target.x] : mode === 'head' ? [v.x, sim.head.x] : [now - centre, T - centre]); vel?.push(sim.t, mode === 'palsy' ? [Math.hypot(R.vx, R.vy), Math.hypot(l.vx, l.vy)] : [Math.hypot(v.vx, v.vy)]);
    if (sim.last && sim.saccades !== seen) { seen = sim.saccades; Object.assign(measured, sim.last); measured.version++; } const q = sim.slow; measured.slow = axis === 'x' ? q.x : q.y;
  };
  const pose = () => {
    if (mode === 'muscles') { if (!rig) return; const e = sim.eyes.R; rig.turn(e.x, e.y, 0); rig.load(innervation(commandFor(e.x, e.y)), REST); return; }
    head.rotation.set(-sim.head.y * RAD, -sim.head.x * RAD, 0); for (const s of ['R', 'L'] as const) { const e = sim.eyes[s]; look(eyes[s].face, s, e.x, e.y, s === 'R' ? e.t : -e.t); const cn3 = input.params.lesion === 'cn3' && input.params.side === s && mode === 'palsy' && input.revealed ? Number(input.params.sev) : 0; eyes[s].droop(clamp(-e.y * .07, 1.8) * (e.y > 0 ? .4 : 1) + 2.6 * cn3); }
    mark.position.set(-Math.tan(sim.target.x * RAD) * D, Math.tan(sim.target.y * RAD) * D, PLANE); mark.visible = sim.s.light && mode !== 'infantile';
  };
  const REST = innervation(commandFor(0, 0));
  /** Straight ahead in the plane of the target, from a pointer ray. */
  const gazeFrom = (ray: THREE.Ray) => { const p = new THREE.Vector3(); if (!ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -PLANE), p)) return null; return { x: clamp(Math.atan(-p.x / D) / RAD, 32), y: clamp(Math.atan(p.y / D) / RAD, 24) }; };
  const onFace = () => mode !== 'muscles' && mode !== 'head' && mode !== 'track' && mode !== 'infantile';
  const motion = (dt: number) => {
    const s = dt / 1000; phase += s; if (mode === 'track' && input.params.move) { const w = 20, v = trackSpeed(input.params), T = 4 * w / v, u = (phase % T) / T, x = u < .25 ? u * 4 : u < .75 ? 2 - u * 4 : u * 4 - 4, dir = u < .25 || u >= .75 ? 1 : -1; sim.target = { x: x * w, y: 0 }; sim.targetV = { x: dir * v, y: 0 }; } else if (mode === 'track') sim.targetV = { x: 0, y: 0 };
    if (mode === 'head') { if (impulse) { impulse.t += s; const u = impulse.t / .17, back = (impulse.t - 1.5) / 1.2; sim.headV = { x: u < 1 ? impulse.dir * 15 * 30 * u * u * (1 - u) ** 2 / .17 : back > 0 && back < 1 ? -impulse.dir * 15 * 30 * back * back * (1 - back) ** 2 / 1.2 : 0, y: 0 }; if (back >= 1) { impulse = null; sim.head = { x: 0, y: 0 }; } } else if (input.params.shake) sim.headV = { x: SHAKE.amplitude * 2 * Math.PI * SHAKE.hz * Math.cos(phase * 2 * Math.PI * SHAKE.hz), y: 0 }; else sim.headV = Math.abs(sim.head.x) > .05 ? { x: -sim.head.x * 4, y: 0 } : { x: 0, y: 0 }; }
  };
  const always = () => mode === 'leak' || mode === 'drift' || mode === 'infantile' || (mode === 'track' && Boolean(input.params.move)) || (mode === 'head' && (Boolean(input.params.shake) || !!impulse));
  const orbitReady = () => { if (rig) return; rig = orbitRig(); orbit.add(rig.group); };
  /** A quiet stretch before the first movement, so the chart never starts empty. */
  const past = () => { const t1 = sim.t, back = mode === 'saccade' ? 2.5 : 5; for (let k = 0; k <= 80; k++) { sim.t = t1 - back * (1 - k / 80); record(); } sim.t = stamp = t1; };
  charts();
  return {
    overlay: true, get cursor() { return onFace() || mode === 'muscles' ? 'crosshair' : undefined; },
    update(i, prev) {
      const stepped = !prev || prev.step !== i.step; input = i; if (stepped) mode = modeOf(i.step); if (mode === 'muscles') orbitReady(); const st: OculoState = oculoStateOf(i.params, i.step, i.revealed), want = { x: Number(i.params.gx), y: Number(i.params.gy) };
      if (stepped) { sim = new Oculomotor(st); sim.settleNow(mode === 'track' || mode === 'head' ? { x: 0, y: 0 } : want); phase = 0; impulse = null; seen = 0; charts(); past(); measured.amplitude = 0; measured.version++; if (st.infantile) { sim.configure({ ...st, infantile: false }); sim.configure(st); } }
      else { sim.configure(st); if (!drag && mode !== 'track' && mode !== 'head') sim.target = { ...want, }; if (prev && (prev.params.beat !== i.params.beat || prev.lang !== i.lang || (always() && (prev.params.gx !== i.params.gx || prev.params.gy !== i.params.gy)))) charts(); }
      const cov = String(i.params.cover); paddle.visible = mode === 'palsy' && cov !== 'none'; paddle.position.x = cov === 'R' ? -SEP : SEP; if (ctx.reduced && !always()) { sim.settleNow(sim.s.palsy === 'none' ? sim.target : undefined); if (sim.s.palsy !== 'none') sim.advance(2500); } quiet = 0; pose();
    },
    trigger(name) { if (name === 'impulse-R' || name === 'impulse-L') { sim.head = { x: 0, y: 0 }; impulse = { t: 0, dir: name === 'impulse-R' ? 1 : -1 }; quiet = 0; } },
    pointer(e): boolean | ParamValues | void {
      if (mode === 'muscles') { if (e.phase !== 'down' || !rig) return false; return false; }
      if (!onFace()) return false; if (e.phase === 'down') drag = true; if (!drag || e.phase === 'hover' || e.phase === 'leave') return false; const g = gazeFrom(e.ray); if (!g) { drag = false; return false; } sim.target = g; quiet = 0; ctx.stage.wake(); if (e.phase === 'up') { drag = false; return { gx: Math.round(g.x * 2) / 2, gy: Math.round(g.y * 2) / 2 }; } return true;
    },
    panes: () => ({ panes: [{ root: mode === 'muscles' ? orbit : face }] }), bounds: () => (mode === 'muscles' ? box([-39, -17, -20], [14, 19, 16]) : box([-46, -26, -24], [46, 26, 32])),
    fit: () => (mode === 'muscles' ? { points: [[-37, 6, -15], [-37, -8, -14], [13, 0, 0], [0, 17, -14], [2, -16, -10], [-2, 0, 14], [-2, 13, 0]].map(p => new THREE.Vector3(...(p as V3))), dir: [.42, .62, .95], margin: .05, key: 'orbit' } : { points: [[-37, 12.5, 0], [37, 12.5, 0], [-37, -27, 0], [37, -27, 0]].map(p => new THREE.Vector3(...(p as V3))), dir: [0, .02, 1], margin: .02, key: 'face' }),
    tick(dt, i) {
      if (!i.playing || (ctx.reduced && !always())) return false; const run = always(); if (!run && !sim.busy && !drag && Math.abs(sim.head.x) < .05) { quiet += dt; if (quiet > 900) return false; } else quiet = 0;
      let left = Math.min(50, dt) * (i.params.slow ? .1 : 1); while (left > 0) { const h = Math.min(4, left); motion(h); sim.advance(h); left -= h; if (sim.t - stamp > .0038) { stamp = sim.t; record(); } } pose(); return true;
    },
    labels(i) {
      const id = i.lang === 'id', mk = (k: string, a: string, b: string, at: V3, side: 'left' | 'right', p = 8, o: Partial<LabelSpec> = {}): LabelSpec => ({ id: k, text: id ? a : b, at, priority: p, side, always: true, ...o });
      if (mode === 'muscles') { if (!rig) return []; const g = { x: Number(i.params.gx), y: Number(i.params.gy) }, T = innervation(commandFor(g.x, g.y)), side: Record<Muscle, 'left' | 'right'> = { lr: 'right', mr: 'left', sr: 'left', ir: 'right', so: 'left', io: 'right' }; return MUSCLES.map(m => { const k = drive(T[m], REST[m]); return mk(m, NAMES[m][0], NAMES[m][1], rig!.belly(m), side[m], 9, { sub: k > 1.2 ? (id ? 'berkontraksi' : 'contracting') : k < .83 ? (id ? 'mengendur' : 'relaxing') : undefined, tone: k > 1.2 ? 'lesion' : undefined }); }); }
      const out = [mk('eye-R', 'Mata kanan pasien', 'Patient’s right eye', [-SEP - 9, 4.6, 8], 'left', 8, { sub: 'OD' }), mk('eye-L', 'Mata kiri pasien', 'Patient’s left eye', [SEP + 9, 4.6, 8], 'right', 8, { sub: 'OS' })]; return out;
    },
    probe: () => ({ R: { ...sim.eyes.R }, L: { ...sim.eyes.L }, peak: measured.peak }),
    dispose() { mats.forEach(m => m.dispose()); },
  };
};
