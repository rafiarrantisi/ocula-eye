import * as THREE from 'three';
import { PupilSim, type PupilPatient, type Side } from '../../../lib/domain/eye/pupil';
import { AMBIENT, patientOf, SWING_S, torchLux } from '../../../content/scenes/pupil-dynamics';
import { box, type SceneFactory, type SceneInput } from '../engine/host';
import type { V3 } from '../engine/geometry';
import { tissue } from '../engine/materials';
import { OVERLAY_LAYER, type LabelSpec } from '../engine/Stage';
import { signal } from '../engine/signals';
import { livingFace } from './livingFace';

// Two real eyes as the examiner sees them (patient's right eye on the image left) driven by
// the pupil simulator. Light on an eye is part of the state, so every reaction is computed.
const SEP = 20, X: Record<Side, number> = { R: -SEP, L: SEP }, SIDES = ['R', 'L'] as const;

/** A penlight that slides in from below towards the eye it lights. */
function penlight() {
  const g = new THREE.Group(), prof = [[0, 0], [2.0, 0], [2.15, -1.2], [1.7, -3], [1.5, -4.2], [1.5, -17.5], [1.25, -18.4], [0, -18.6]].reverse().map(p => new THREE.Vector2(...(p as [number, number]))), body = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), tissue({ color: '#39464a', rough: .28, sss: 0, bump: 0, env: 1.5 })), lens = new THREE.Mesh(new THREE.CircleGeometry(1.7, 40), new THREE.MeshBasicMaterial({ color: '#fff4cf', toneMapped: false }));
  body.userData.id = 'torch'; body.castShadow = true; lens.rotation.x = -Math.PI / 2; lens.position.y = .03; const cone = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 1.7, 14, 56, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, uniforms: { k: { value: 1 } }, vertexShader: 'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float h;uniform float k;void main(){gl_FragColor=vec4(1.,.86,.48,(.42-.34*h)*k);}' }));
  cone.position.y = 7; cone.layers.set(OVERLAY_LAYER); cone.renderOrder = 22; g.add(body, lens, cone); return { g, cone };
}

export const create: SceneFactory = async (ctx, first) => {
  const root = new THREE.Group(), lids = await ctx.mesh('lids'), mats = new Map<string, THREE.Material>(), eyes = livingFace(lids, SEP, mats); root.add(eyes.R.root, eyes.L.root);
  const lamp = penlight(), aim = new THREE.Vector3(), rest = new THREE.Vector3(0, -34, 26), at = new THREE.Vector3(0, -34, 26); lamp.g.visible = false; root.add(lamp.g);
  const trace = signal('pupil', { title: { id: 'Diameter pupil', en: 'Pupil diameter' }, unit: 'mm', seconds: 8, min: 1.5, max: 8, ticks: [2, 4, 6, 8], channels: [{ label: { id: 'Mata kanan', en: 'Right eye' }, tone: 'accent' }, { label: { id: 'Mata kiri', en: 'Left eye' }, tone: 'lesion', dash: true }, { label: { id: 'Senter menyala', en: 'Torch on' }, tone: 'muted' }] }, 70);
  let input = first, patient: PupilPatient = patientOf(first.params), held: Side | 'none' = 'none', timed: { side?: Side; dark?: boolean; near?: boolean; from: number; until: number } | null = null, sim = new PupilSim(patient, { lux: { R: 100, L: 100 }, near: false }), stamp = -1, swing = 0, quiet = 0, started = false;
  const running = () => (timed && sim.t >= timed.from ? timed : null), lit = (): Side | 'none' => (held !== 'none' ? held : running()?.side ? running()!.side! : input.params.swing && input.revealed ? (Math.floor(swing / SWING_S) % 2 ? 'L' : 'R') : (String(input.params.light) as Side | 'none'));
  const apply = () => { const on = lit(), amb = running()?.dark ? 0 : AMBIENT(Number(input.params.amb)); sim.set({ lux: { R: amb + (on === 'R' ? torchLux : 0), L: amb + (on === 'L' ? torchLux : 0) }, near: Boolean(input.params.near) || !!running()?.near }); quiet = 0; };
  const show = () => { for (const s of SIDES) eyes[s].iris.set(sim.d[s] / 2); }, record = () => { const on = lit(); trace.push(sim.t, [sim.d.R, sim.d.L, on === 'none' ? NaN : on === 'R' ? 1.72 : 1.58]); };
  const place = (dt: number) => { const on = lit(); if (on !== 'none') { lamp.g.visible = true; aim.set(X[on] + (on === 'R' ? -5 : 5), -13.5, 24); } else aim.copy(rest); const k = 1 - Math.exp(-dt / 70), d = at.distanceTo(aim); at.lerp(aim, d < .05 ? 1 : k); lamp.g.position.copy(at); const s = on === 'none' ? (at.x < 0 ? 'R' : 'L') : on; lamp.g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(X[s], 0, 9).sub(at).normalize()); const near = on !== 'none' && Math.abs(at.x - aim.x) < 5; lamp.cone.visible = near; if (on === 'none' && d < 1) lamp.g.visible = false; return d > .05; };
  const eyeAt = (e: { ray: THREE.Ray }): Side | null => { const p = new THREE.Vector3(); if (!e.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -8), p)) return null; for (const s of SIDES) if (((p.x - X[s]) / 15) ** 2 + (p.y / 11) ** 2 < 1) return s; return null; };
  const ptosis = (i: SceneInput) => { const les = String(i.params.lesion), side = String(i.params.side) as Side; for (const s of SIDES) eyes[s].droop(les === 'horner' && s === side && i.revealed ? 1.5 * Number(i.params.sev) : 0); };
  return {
    overlay: true, cursor: 'pointer',
    update(i, prev) {
      input = i; const p = patientOf(i.params), key = JSON.stringify(p), stepped = !prev || prev.step !== i.step; if (stepped) { swing = 0; timed = null; held = 'none'; sim = new PupilSim(p, { lux: { R: 100, L: 100 }, near: false }); const amb = AMBIENT(Number(i.params.amb)); sim.set({ lux: { R: amb, L: amb }, near: false }); sim.settle(); trace.clear(); patient = p; for (let k = 480; k >= 0; k--) trace.push(-k / 60, [sim.d.R, sim.d.L, NaN]); }
      else if (key !== JSON.stringify(patient)) { sim.patient = p; patient = p; }
      // the answer to a prediction is the experiment itself
      if (prev && !stepped && !prev.revealed && i.revealed && !ctx.reduced) timed = { from: sim.t + .5, ...(i.step === 4 ? { dark: true, until: sim.t + 10 } : i.step === 5 ? { near: true, until: sim.t + 4 } : i.step === 2 ? { until: sim.t } : { side: 'R' as const, until: sim.t + 1.7 }) };
      ptosis(i); apply(); if (ctx.reduced) { sim.settle(); record(); at.copy(aim); } show(); place(ctx.reduced ? 1e4 : 0); stamp = -1;
    },
    trigger(name) { if (name === 'flash-R' || name === 'flash-L') { timed = { side: name === 'flash-R' ? 'R' : 'L', from: sim.t, until: sim.t + 1 }; apply(); } },
    pointer(e) {
      if (e.phase === 'down') { const s = eyeAt(e); if (!s) return false; held = s; timed = null; apply(); ctx.stage.touch(); return true; }
      if (held === 'none') return false; if (e.phase === 'move') { const s = eyeAt(e); if (s && s !== held) { held = s; apply(); ctx.stage.touch(); } return true; }
      held = 'none'; apply(); ctx.stage.touch(); return true;
    },
    panes: () => ({ panes: [{ root }] }), bounds: () => box([-36, -20, -14], [36, 18, 26]), fit: () => ({ points: [[-36, 12.5, 0], [36, 12.5, 0], [-36, -26, 0], [36, -26, 0]].map(p => new THREE.Vector3(...(p as V3))), dir: [0, .02, 1], margin: .02, key: 'pupils', rotate: true }),
    tick(dt, i) {
      const moved = place(dt); if (!i.playing || ctx.reduced) return moved; const swinging = Boolean(input.params.swing) && input.revealed, a = lit(), b = running(); if (swinging) swing += dt / 1000; if (timed && sim.t >= timed.until) timed = null; if (lit() !== a || running() !== b || started !== !!running()) { started = !!running(); apply(); }
      if (sim.idle && !timed && !swinging && held === 'none') { quiet += dt; if (quiet > 2500) return moved; } else quiet = 0;
      sim.advance(dt); if (sim.t - stamp > 1 / 65) { stamp = sim.t; record(); } show(); return true;
    },
    labels(i) {
      const id = i.lang === 'id', L = (k: string, a: string, b: string, at: V3, side: 'left' | 'right', p = 8, o: Partial<LabelSpec> = {}): LabelSpec => ({ id: k, text: id ? a : b, at, priority: p, side, always: true, ...o }), les = String(i.params.lesion), s = String(i.params.side) as Side, out = [L('eye-R', 'Mata kanan pasien', 'Patient’s right eye', [X.R - 7.5, 3.4, 9], 'left', 9, { sub: 'OD' }), L('eye-L', 'Mata kiri pasien', 'Patient’s left eye', [X.L + 7.5, 3.4, 9], 'right', 9, { sub: 'OS' })]; if (les === 'none' || !i.revealed) return out;
      const T: Record<string, [string, string]> = { afferent: ['Aferen lemah', 'Weak afferent'], cn3: ['Pupil lebar, tidak bereaksi', 'Large, unreactive pupil'], horner: ['Pupil kecil, kelopak turun', 'Small pupil, drooping lid'], adie: ['Pupil tonik', 'Tonic pupil'] }; if (T[les]) out.push(L('lesion', ...T[les], [X[s] + (s === 'R' ? -2 : 2), -1.2, 11.5], s === 'R' ? 'left' : 'right', 10, { tone: 'lesion' })); return out;
    },
    probe: () => ({ R: sim.d.R, L: sim.d.L, lit: lit() }),
    dispose() { mats.forEach(m => m.dispose()); },
  };
};
