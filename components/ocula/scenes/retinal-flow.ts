import * as THREE from 'three';
import { compartmentAt, COMPARTMENT, DYE, dyeAt, dyeIn, leakAt, loadFlowNetwork, occludedNode, occlusionFromParams, phaseAt, sampleCells, solveFlow, type FlowState, type Occlusion, type Phase, type VesselTree } from '../../../lib/domain/eye/flow';
import { box, type PointerInput, type SceneFactory, type SceneInput } from '../engine/host';
import { circlePts } from '../engine/plate';
import { OVERLAY_LAYER, type LabelSpec } from '../engine/Stage';
import { PLATE, VesselPlates } from '../engine/vesselPlate';
import type { V3 } from '../engine/geometry';
import { flowClock, fromStrip, RUN, STRIP_SAMPLES, T0, T1, toStrip } from './flowClock';

// Left: the fundus as the lecturer knows it. Right: the angiogram of the same eye at
// the current second. Both draw one solved network; nothing about an occlusion is stored.
const R = PLATE.half, GAP = 8.75, SLOW = .11, PAT: Record<string, number> = { leak: 1, pool: 2, window: 3, block: 4, stain: 5 }, LESION: [number, number] = [-1.55, -1.05];
/** Second shown when nothing moves (reduced motion), per step. */
const STILL = [0, 13.6, 17, 20, 17.5, 300, 20];
type Tree = 'artery' | 'vein';
export const create: SceneFactory = async (ctx, first) => {
  const [net, bare] = await Promise.all([loadFlowNetwork(), ctx.texture('/fundus/fundus-bare.webp')]), plates = new VesselPlates(net, bare), root = new THREE.Group(), left = new THREE.Group(), right = new THREE.Group(); root.add(left, right);
  for (const [g, p] of [[left, plates.colour], [right, plates.angio]] as const) { const back = new THREE.Mesh(new THREE.CircleGeometry(R * 1.002, 96), new THREE.MeshBasicMaterial({ color: '#0b0d0e', toneMapped: false })); back.position.set(PLATE.x, PLATE.y, -.05); back.userData.id = 'plate'; back.castShadow = false; g.add(back, p); }
  const states = new Map<string, FlowState>(), solve = (o: Occlusion) => { const key = JSON.stringify([o.site, o.site === 'pick' ? o.at : 0, o.site === 'none' ? 0 : o.narrowing, o.cilio, o.dropout]); let s = states.get(key); if (!s) { s = solveFlow(net, o); if (states.size > 24) states.clear(); states.set(key, s); } return s; };
  let step = first.step, state = solve({ site: 'none' }), healthy = state, occ: Occlusion = { site: 'none' }, pending: SceneInput | null = null, held = false, probe: [number, number] = [-2.3, 2.2], tall = false; const still = ctx.reduced;
  const near = (t: VesselTree, x: number, y: number, r = 0) => { let b = -1, d = 1e9; for (let i = 0; i < t.n; i++) { if (t.drawn[i] < r) continue; const e = Math.hypot(t.x[i] - x, t.y[i] - y); if (e < d) { d = e; b = i; } } return { i: b, d }; }, trunk = near(net.vein, 3.0, 3.0, .05).i;

  /* markers: the block and the place whose curves are read */
  const ring = (r0: number, r1: number, color: string) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 48), new THREE.MeshBasicMaterial({ color, toneMapped: false, depthTest: false, transparent: true })); m.layers.set(OVERLAY_LAYER); m.renderOrder = 30; m.userData.id = ''; return m; };
  const mark = [left, right].map(g => { const m = new THREE.Group(), a = ring(.17, .25, '#ffffff'), b = ring(0, .165, '#d2331c'); m.add(a, b); g.add(m); return m; }), eye = [left, right].map(g => { const m = ring(.20, .27, '#35c9d3'); g.add(m); return m; }), hover = [left, right].map(g => { const m = ring(.13, .185, '#ffffff'); m.visible = false; g.add(m); return m; });
  /* leakage profile over distance and strip time */
  { const W = 64, H = 64, d = new Float32Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) d[j * W + i] = leakAt(i / (W - 1) * 2.4, fromStrip(j / (H - 1))); plates.setLeak(d, W, H); }

  const code = (n: { tree: Tree; node: number }) => (n.tree === 'artery' ? 1 : -1) * (n.node + 1), curveVein = () => { const v = near(net.vein, probe[0], probe[1], .02); return v.i; };
  function read() {
    const a = near(net.artery, probe[0], probe[1], .012).i, v = curveVein(), c = flowClock.curves, on = Float32Array.from(state.onset.cell, x => Math.min(200, x)), o = sampleCells(net, on, ...probe), m = sampleCells(net, Float32Array.from(state.time.cell, (x, i) => (x > 900 ? 0 : x - state.onset.cell[i])), ...probe);
    for (let k = 0; k < STRIP_SAMPLES; k++) { const t = fromStrip(k / (STRIP_SAMPLES - 1)); c.artery[k] = dyeIn(state, plates.table, 'artery', a, t); c.vein[k] = dyeIn(state, plates.table, 'vein', v, t); c.cell[k] = o < 150 ? dyeAt(plates.table, t - DYE.armRetina - o, m) : 0; }
    const names: Phase[] = [], marks: { phase: Phase; from: number }[] = []; for (let k = 0; k <= 720; k++) { const t = fromStrip(k / 720), p = phaseAt(healthy, trunk, t); if (p !== 'before' && !names.includes(p)) { names.push(p); marks.push({ phase: p, from: t }); } } flowClock.phases = marks; flowClock.flow = state.total * 60; flowClock.normal = healthy.total * 60; flowClock.ready = true; flowClock.version++;
  }
  function lesion(p: SceneInput['params']) {
    if (step !== 5) { flowClock.lesion = null; return; } const out = new Float32Array(STRIP_SAMPLES), k = String(p.pat); for (let q = 0; q < STRIP_SAMPLES; q++) { const t = fromStrip(q / (STRIP_SAMPLES - 1)), ch = dyeAt(plates.table, t - DYE.armRetina + DYE.choroidLead, 3.4); out[q] = k === 'leak' ? leakAt(0, t) * 2.9 : k === 'pool' ? compartmentAt(t, COMPARTMENT.pool.fill, COMPARTMENT.pool.empty) * 1.35 : k === 'stain' ? compartmentAt(t, COMPARTMENT.stain.fill, COMPARTMENT.stain.empty) * 1.2 : k === 'window' ? ch : 0; } flowClock.lesion = out;
  }
  const time = () => { const t = flowClock.t, les = plates.u.uLes.value as THREE.Vector4, kind = step === 5 ? PAT[String(pat)] : 0; plates.u.uTime.value = t; plates.u.uGain.value = t < 24 ? 1 : 1 + 1.5 * (1 - Math.exp(-(t - 24) / 22)) + 1.1 * Math.max(0, Math.log2(t / 150)); les.x = kind; les.y = .0078 + .9844 * toStrip(t); les.z = kind === 2 ? compartmentAt(t, COMPARTMENT.pool.fill, COMPARTMENT.pool.empty) : kind === 5 ? compartmentAt(t, COMPARTMENT.stain.fill, COMPARTMENT.stain.empty) : 0; }; let pat = 'leak';
  const show = () => { const n = occludedNode(net, occ), on = !!n && step >= 2 && step <= 4 && n.node >= 0, central = !!n && n.node < 0; if (n && on) { const t = net[n.tree]; mark.forEach(m => m.position.set(t.x[n.node], t.y[n.node], .1)); } if (central) mark.forEach(m => m.position.set(4.52, .38, .1)); mark.forEach(m => { m.visible = (on || central) && step >= 2 && step <= 4; }); eye.forEach((m, k) => { m.position.set(probe[0], probe[1], .1); m.visible = step > 0 && step !== 5 && k === 1; }); };
  const arrange = () => { const s = ctx.stage.size; tall = s.h > s.w * 1.02; const pair = step >= 2 && step !== 5, ox = pair && !tall ? GAP : 0, oy = pair && tall ? GAP : 0; left.visible = pair || step === 0; right.visible = pair || step === 1 || step === 5; left.position.set(-ox - PLATE.x, oy - PLATE.y, 0); right.position.set(ox - PLATE.x, -oy - PLATE.y, 0); };
  function apply(i: SceneInput, snap: boolean) {
    occ = occlusionFromParams({ ...i.params, ...(step === 0 || step === 1 || step === 5 ? { occ: 'none', drop: 0, cilio: false } : step === 6 ? { occ: 'none', cilio: false } : { drop: 0, ...(step === 3 ? {} : { cilio: false }) }) }); if (occ.site === 'none') occ = { ...occ, narrowing: 0 };
    healthy = solve({ site: 'none', narrowing: 0, cilio: occ.cilio, dropout: 0 }); state = solve(occ); plates.u.uCloud.value = occ.dropout ? 0 : 1; plates.set(state, healthy); if (snap) plates.step(0, true); read(); lesion(i.params); show(); ctx.relabel();
  }
  /** Vessel under the pointer: a little generous, the nearer one of artery and vein. */
  const pick = (e: PointerInput) => { const d = e.ray.direction, k = -e.ray.origin.z / d.z, x = e.ray.origin.x + d.x * k, y = e.ray.origin.y + d.y * k; for (const g of [left, right]) { if (!g.visible) continue; const u = x - g.position.x, v = y - g.position.y; if (Math.hypot(u - PLATE.x, v - PLATE.y) > R * .97) continue; const a = near(net.artery, u, v, .010), b = near(net.vein, u, v, .012), tree: Tree = a.d <= b.d ? 'artery' : 'vein', n = tree === 'artery' ? a : b; return { u, v, tree, node: n.i, d: n.d }; } return null; };
  const at = (g: THREE.Group, x: number, y: number): V3 => [g.position.x + x, g.position.y + y, .1], node = (g: THREE.Group, t: VesselTree, x: number, y: number, r: number) => { const k = near(t, x, y, r).i; return at(g, t.x[k], t.y[k]); };
  /** Middle of the area that lost most of its flow, or whose pressure rose most. */
  const centre = (f: (c: number) => number): [number, number] | null => { let s = 0, a = 0, b = 0; const c = net.cells; for (let i = 0; i < c.n; i++) { const r = Math.hypot(c.x[i] - PLATE.x, c.y[i] - PLATE.y); if (r > 6.6) continue; const w = f(i); s += w; a += w * c.x[i]; b += w * c.y[i]; } return s > 6 ? [a / s, b / s] : null; };
  /** A branch artery with no vein beside it: an unambiguous place to tap. */
  const clearArtery = (): [number, number] => { const t = net.artery; let best = 0, far = -1; for (let i = 0; i < t.n; i += 5) { if (t.radius[i] < .03 || t.x[i] > 1 || Math.hypot(t.x[i], t.y[i]) > 5) continue; const d = near(net.vein, t.x[i], t.y[i], .012).d; if (d > far) { far = d; best = i; } } return [t.x[best], t.y[best]]; };
  plates.u.uCloud.value = 1; arrange();
  return {
    overlay: true, cursor: 'crosshair',
    update(i, prev) {
      const fresh = !prev || prev.step !== i.step; step = i.step; arrange(); pat = String(i.params.pat); const p = prev?.params, same = !fresh && p && ['occ', 'at', 'deg', 'cilio', 'drop'].every(k => p[k] === i.params[k]);
      if (fresh || still || !prev) { apply(i, true); pending = null; } else if (!same) pending = i; else if (p!.pat !== i.params.pat) lesion(i.params);
      const want = Number(i.params.t), moved = !!p && p.t !== i.params.t && want > 0; if (fresh || moved) flowClock.t = want || (still ? STILL[step] || T0 : T0); else if (p && p.pat !== i.params.pat && !still) flowClock.t = T0; flowClock.version++; time(); hover.forEach(m => { m.visible = false; });
    },
    trigger(name) { if (name === 'inject') { flowClock.t = still ? STILL[step] : T0; time(); } },
    panes: () => ({ panes: [{ root }] }), bounds: () => box([-17, -17, -1], [17, 17, 1]),
    fit() { const pair = left.visible && right.visible, pts = [...(left.visible ? circlePts(R).map(p => p.clone().add(new THREE.Vector3(left.position.x + PLATE.x, left.position.y + PLATE.y, 0))) : []), ...(right.visible ? circlePts(R).map(p => p.clone().add(new THREE.Vector3(right.position.x + PLATE.x, right.position.y + PLATE.y, 0))) : [])], low = Math.min(...pts.map(p => p.y)), { w, h: H } = ctx.stage.size, strip = 128 * Math.max(1, Math.min(1.4, w / 1440, H / 860)), room = Math.max(strip * 1.8, H - (w < 760 ? 330 : 232)), h = (pair && tall ? 2 * R + 2 * GAP : 2 * R) * strip / (room - strip); if (step > 0) pts.push(new THREE.Vector3(0, low - h, 0)); return { points: pts, dir: [0, 0, 1], rotate: false, margin: .01, min: 5, key: `${step === 0}${pair}${tall}${Math.round(h * 4)}` }; },
    pointer(e, i) {
      const h = e.phase === 'leave' ? null : pick(e), block = step >= 2 && step <= 4 && i.revealed; if (e.phase === 'hover' || e.phase === 'leave') { const on = !!h && block && h.d < .42; if (on) hover.forEach(m => m.position.set(net[h!.tree].x[h!.node], net[h!.tree].y[h!.node], .1)); hover.forEach(m => { m.visible = on; }); return; }
      if (e.phase === 'down') { held = false; hover[0].userData.block = false; if (block && h && h.d < .42) { held = true; hover[0].userData.block = true; hover.forEach(m => { m.visible = false; }); return { occ: 'pick', at: code(h), ...(Number(i.params.deg) < 60 ? { deg: 100 } : {}) }; } if (step > 0 && step !== 5 && h) { held = true; probe = [h.u, h.v]; read(); show(); ctx.relabel(); return true; } return false; }
      if (step > 0 && held && h && Math.hypot(h.u - probe[0], h.v - probe[1]) > .05 && !hover[0].userData.block) { probe = [h.u, h.v]; read(); show(); ctx.relabel(); } if (e.phase === 'up') held = false; return true;
    },
    // the solve waits for the next frame, so a dragged slider never queues more than one
    tick() { if (!pending) return false; const i = pending; pending = null; apply(i, false); return false; },
    overlayTick(dt, i) {
      const moving = plates.step(dt, still); if (i.playing && !still) { plates.u.uBlood.value += dt / 1000 * SLOW; if (step > 0) { const x = toStrip(flowClock.t) + dt / 1000 / RUN; flowClock.t = x >= 1.02 ? T0 : fromStrip(Math.min(1, x)); if (x >= 1 && x < 1.02) flowClock.t = T1 + (x - 1); } } time();
      const cam = ctx.stage.camera, w = cam.position.distanceTo(ctx.stage.controls.target) * Math.tan(cam.fov * Math.PI / 360) * 2; plates.u.uPx.value = ctx.stage.size.h / w * Math.min(2, devicePixelRatio || 1); return moving || (i.playing && !still) || step > 0;
    },
    labels(i) {
      const id = i.lang === 'id', L = (k: string, a: string, b: string, p: V3, pr: number, side: 'left' | 'right', o: Partial<LabelSpec> = {}): LabelSpec => ({ id: k, text: id ? a : b, at: p, priority: pr, side, always: true, ...o }), out: LabelSpec[] = [];
      if (step === 0) out.push(L('art', 'Arteri: menjauhi diskus', 'Artery: away from the disc', node(left, net.artery, -2.4, 3.5, .03), 8, 'left', { tone: 'flow' }), L('vein', 'Vena: menuju diskus', 'Vein: towards the disc', node(left, net.vein, -2.6, -3.9, .03), 8, 'left', { tone: 'flow' }), L('fovea', 'Fovea', 'Fovea', at(left, 0, 0), 7, 'left'), L('disc', 'Diskus optik', 'Optic disc', at(left, 5.2, .5), 7, 'right'), L('cross', 'Persilangan arteri dan vena', 'Arteriovenous crossing', at(left, net.crossings[0].x, net.crossings[0].y), 6, 'right'));
      if (step === 1) { out.push(L('faz', 'Zona avaskular fovea', 'Foveal avascular zone', at(right, 0, 0), 7, 'left'), L('disc', 'Diskus optik', 'Optic disc', at(right, 5.1, .4), 6, 'right'), L('probe', 'Kurva dibaca di sini', 'Curves are read here', at(right, ...probe), 8, 'left', { tone: 'flow' })); if (i.revealed) out.push(L('lam', 'Aliran berlapis di vena', 'Layered flow in a vein', node(right, net.vein, 2.9, -2.9, .045), 8, 'right', { tone: 'flow' })); }
      if (step >= 2 && step <= 4) {
        const n = occludedNode(net, occ), rel = (k: number) => state.cellFlow[k] / Math.max(1e-12, healthy.cellFlow[k]); out.push(L('disc', 'Diskus optik', 'Optic disc', at(left, 4.4, -.3), 5, 'left'));
        if (n && i.revealed) { const t = net[n.tree], p: [number, number] = n.node < 0 ? [4.52, .38] : [t.x[n.node], t.y[n.node]]; out.push(L('block', n.tree === 'artery' ? 'Arteri tersumbat' : 'Vena tersumbat', n.tree === 'artery' ? 'Blocked artery' : 'Blocked vein', at(left, ...p), 10, 'left', { tone: 'lesion' })); }
        if (n && i.revealed && n.tree === 'artery') { const q = centre(k => (rel(k) < .3 ? 1 : 0)); if (q && step !== 3) out.push(L('pale', 'Retina memutih', 'Pale retina', at(left, ...q), 9, 'left', { tone: 'lesion' }), L('dark', 'Tidak terisi', 'No filling', at(right, ...q), 9, 'right', { tone: 'lesion' })); const spared = step === 3 && sampleCells(net, Float32Array.from(state.cellFlow, (v, k) => v / Math.max(1e-12, healthy.cellFlow[k])), 0, 0) > .3; if (step === 3 && q) out.push(spared ? L('spare', 'Fovea selamat', 'Fovea spared', at(left, 0, 0), 10, 'left', { tone: 'flow' }) : L('cherry', 'Bintik merah ceri', 'Cherry-red spot', at(left, 0, 0), 10, 'left', { tone: 'lesion' }), L('pale', 'Retina dalam memutih', 'Pale inner retina', at(left, -2.6, 1.6), 8, 'left', { tone: 'lesion' }), L('chor', 'Koroid tetap terisi', 'Choroid still fills', at(right, -3.2, 2.2), 8, 'right'), L('empty', 'Arteri tidak terisi', 'Arteries do not fill', node(right, net.artery, 6.2, -2.7, .03), 8, 'right', { tone: 'lesion' })); if (occ.cilio && q) out.push(L('cilio', 'Dipasok arteri silioretina', 'Fed by the cilioretinal artery', at(right, 1.7, .9), 10, 'right', { tone: 'flow' })); }
        if (n && i.revealed && n.tree === 'vein') { const up = (k: number) => Math.max(0, state.pressure.cell[k] - healthy.pressure.cell[k] - 2), q = centre(up); if (q) out.push(L('haem', 'Perdarahan di hulu sumbatan', 'Haemorrhages upstream', at(left, q[0] - .4, q[1] + .5), 9, 'left', { tone: 'lesion' }), L('cong', 'Vena melebar, aliran lambat', 'Vein widened, flow slow', node(right, net.vein, q[0], q[1], .03), 9, 'right', { tone: 'lesion' }), L('seep', 'Zat warna merembes', 'Dye seeps out', at(right, q[0] + .9, q[1] - .8), 7, 'right', { tone: 'lesion' })); }
        out.push(L('probe', 'Kurva dibaca di sini', 'Curves are read here', at(right, ...probe), 6, 'right', { tone: 'flow' }));
      }
      if (step === 5 && i.revealed) { const T: Record<string, [string, string]> = { leak: ['Membesar dan mengabur', 'Grows and blurs'], pool: ['Makin terang, batas tetap', 'Brighter, same border'], stain: ['Muncul lambat dan bertahan', 'Late and lasting'], window: ['Terang sejak awal, bentuk tetap', 'Bright early, same shape'], block: ['Gelap sepanjang waktu', 'Dark throughout'] }; out.push(L('les', ...T[pat], at(right, LESION[0], LESION[1]), 10, 'left', { tone: 'lesion' }), L('faz', 'Fovea', 'Fovea', at(right, 0, 0), 6, 'left'), L('disc', 'Diskus optik', 'Optic disc', at(right, 5.1, .4), 6, 'right')); }
      if (step === 6) { const q = centre(k => (state.cellFlow[k] < .3 * healthy.cellFlow[k] && net.cells.x[k] < 0 && net.cells.y[k] > 0 && net.cells.y[k] < 4 ? 1 : 0)); if (q) out.push(L('gap', 'Petak tanpa kapiler', 'Patch without capillaries', at(right, ...q), 9, 'right', { tone: 'lesion' }), L('same', 'Aliran tidak terlihat di foto', 'A photograph shows no flow', at(left, ...q), 8, 'left')); out.push(L('fovea', 'Fovea', 'Fovea', at(left, 0, 0), 6, 'left')); }
      return out;
    },
    probe: () => ({ flow: state.total / healthy.total, occluded: occ.site, artery: at(left, ...clearArtery()) }),
    dispose() { plates.dispose(); flowClock.ready = false; },
  };
};
