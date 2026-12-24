import * as THREE from 'three';
import * as E from '../../../lib/anatomy/eye';
import { buildIris, FULL, Part } from '../engine/parts';
import { merge, revolve } from '../engine/geometry';
import { C, tissue } from '../engine/materials';
import { lashes, lidMaterial } from '../engine/orbitParts';

// Eyes seen from in front, as the examiner sees the patient: the patient's
// right eye is on the image left. Local axes: +x image right, +y up, +z to viewer.
export interface FaceEye { root: THREE.Group; ball: THREE.Group; iris: Part; setPupil(r: number, q?: number): void; upper?: THREE.Mesh; ptosis?: THREE.Mesh }
let shared: { ball: THREE.BufferGeometry; cornea: THREE.BufferGeometry; back: THREE.BufferGeometry } | null = null;
function ballGeo() { if (shared?.ball.attributes.position) return shared; const s = E.sclera(24), c = E.cornea(); shared = { ball: revolve(s.a, { ...FULL, seg: 96 }, -1), cornea: revolve(c.a, { ...FULL, seg: 72 }, -1), back: revolve([[8.2, 0], [8.2, 2.2], [8, 6]], { ...FULL, seg: 40 }, 1) }; return shared; }
export function faceEye(side: 'R' | 'L', o: { lids?: Record<string, THREE.BufferGeometry>; hair?: boolean; irisSeg?: number; mats?: Map<string, THREE.Material> } = {}): FaceEye {
  const g = ballGeo(), root = new THREE.Group(), turn = new THREE.Group(), ball = new THREE.Group(), M = (k: string, f: () => THREE.Material) => { if (!o.mats) return f(); let m = o.mats.get(k); if (!m) o.mats.set(k, m = f()); return m; }; root.add(turn); turn.rotation.y = -Math.PI / 2; if (side === 'L') root.scale.x = -1; // +x anterior → +z viewer; model is a right eye, mirrored for the left
  const pivot = new THREE.Group(); pivot.position.x = E.EYE.globeC; turn.add(pivot); pivot.add(ball); const inner = new THREE.Group(); inner.position.x = -E.EYE.globeC; ball.add(inner);
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, soft = false, order = 0) => { const x = new THREE.Mesh(geo, m); x.userData.id = 'eye'; x.userData.soft = soft; x.castShadow = x.receiveShadow = !soft; x.renderOrder = order; return x; };
  inner.add(add(g.ball.clone(), M('sclera', () => tissue(C.sclera))), add(g.back.clone(), M('black', () => tissue({ color: '#0b0706', bump: 0, rough: .9, sss: 0, env: 0, double: true }))), add(g.cornea.clone(), M('cornea', () => tissue({ ...C.cornea, glass: .30 })), true, 5)); const iris = new Part('iris'); inner.add(iris); let last = -1;
  const setPupil = (r: number, q = .6) => { const v = Math.round(r * 40) / 40; if (v === last) return; last = v; buildIris(iris, { ...E.ANTERIOR, pupilR: v }, { ...FULL, seg: o.irisSeg ?? 96 }, false, undefined, q); }; setPupil(2);
  const out: FaceEye = { root, ball, iris, setPupil }; if (o.lids) { const skin = M('skin', () => lidMaterial(true)); out.upper = add(o.lids.upper.clone(), skin); out.ptosis = add(o.lids.ptosis.clone(), skin); const low = add(o.lids.lower.clone(), skin); out.ptosis.visible = false; turn.add(out.upper, out.ptosis, low); if (o.hair !== false) { const h = M('hair', () => tissue({ color: '#2a1d18', bump: 0 })); const up = add(lashes(true), h); out.upper.add(up); turn.add(add(lashes(false), h)); } } return out;
}
/** Rotates the globe: `h` + = towards the patient's right, `v` + = up (degrees). */
export function look(e: FaceEye, side: 'R' | 'L', h: number, v: number, twist = 0) { const k = Math.PI / 180, s = side === 'R' ? 1 : -1; e.ball.rotation.set(twist * k * s, -h * s * k, v * k, 'YZX'); }
void merge;
