import * as THREE from 'three';
import { MUSCLES, type Muscle, type Strength } from '../../../lib/domain/eye/muscles';
import { CENTRE, muscles, TROCHLEA, wrapPath, type Muscle as Strap, type V3 } from '../../../lib/anatomy/orbit';
import * as E from '../../../lib/anatomy/eye';
import { buildIris, FULL, part, type Parts } from '../engine/parts';
import { revolve } from '../engine/geometry';
import { C, tissue, type Tissue } from '../engine/materials';
import { strap } from '../engine/orbitParts';

// The right orbit with its six muscles attached to a globe that really turns. Each strap is
// re-wrapped for five gaze positions once; in between the graphics card blends the shapes.
const ID: Record<Muscle, string> = { lr: 'rectus-lateral', mr: 'rectus-medial', sr: 'rectus-superior', ir: 'rectus-inferior', so: 'oblique-superior', io: 'oblique-inferior' }, HEIGHT: Record<Muscle, number> = { lr: .28, mr: .28, sr: .28, ir: .28, so: .12, io: 2.7 };
export const POSE_H = 30, POSE_V = 25; const POSES: [number, number][] = [[POSE_H, 0], [-POSE_H, 0], [0, POSE_V], [0, -POSE_V]];
const RAD = Math.PI / 180, ramp = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Globe rotation for gaze h (temporal) and v (up) in the orbit's own frame: +x forward, +y up, +z temporal. */
const turned = (h: number, v: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -h * RAD, v * RAD, 'YZX'));
const PALE = new THREE.Color('#c79a90'), WORK = new THREE.Color('#c4241b'), SLACK = new THREE.Color('#d9c6bd');

/** Command to a muscle relative to rest; the innervation scale starts at −9.7 (Robinson 1975). */
export const drive = (now: number, rest: number) => (now + 9.7) / (rest + 9.7);

export interface OrbitRig { group: THREE.Group; parts: Parts; /** Turns the globe and drags the straps along. */ turn(h: number, v: number, t: number): void; /** Colours each muscle by its command relative to straight-ahead gaze. */ load(now: Strength, rest: Strength): void; belly(m: Muscle): V3 }
export function orbitRig(): OrbitRig {
  const group = new THREE.Group(), parts: Parts = {}, globe = new THREE.Group(), meshes = {} as Record<Muscle, THREE.Mesh>, base = Object.fromEntries(muscles().map(m => [m.id, m])) as Record<string, Strap>, bellies = {} as Record<Muscle, V3>;
  globe.position.set(...CENTRE); const inner = new THREE.Group(); inner.position.set(-CENTRE[0], 0, 0); globe.add(inner); group.add(globe);
  const s = E.sclera(24), co = E.cornea(), eye = part(parts, inner, 'sclera'); eye.mesh(revolve(s.a, { ...FULL, seg: 96 }, -1), tissue(C.sclera)); eye.mesh(revolve([[8.2, 0], [8.2, 2.2], [8, 6]], { ...FULL, seg: 40 }, 1), tissue({ color: '#0b0706', bump: 0, rough: .9, sss: 0, env: 0, double: true })); part(parts, inner, 'cornea').mesh(revolve(co.a, { ...FULL, seg: 72 }, -1), tissue({ ...C.cornea, glass: .3 }), { soft: true, order: 5 }); buildIris(part(parts, inner, 'iris'), { ...E.ANTERIOR, pupilR: 1.8 }, { ...FULL, seg: 96 });
  for (const m of MUSCLES) {
    const b = base[ID[m]], n = b.path.length - 1, from = b.path[0].p, end = b.path[n].p, via: V3[] | undefined = m === 'so' ? [[-16, 11.3, -17.4], [-1, 13.5, -16.1], TROCHLEA] : undefined;
    const shape = (h: number, v: number) => {
      const p = new THREE.Vector3(...end).sub(new THREE.Vector3(...CENTRE)).applyQuaternion(turned(h, v)).add(new THREE.Vector3(...CENTRE)); let path = wrapPath(from, p.toArray() as V3, HEIGHT[m], n, via);
      if (m === 'io') path = path.map((q, k) => { const d = 2.55 * ramp(.62, 1, k / n); return { ...q, p: [q.p[0] - q.n[0] * d, q.p[1] - q.n[1] * d, q.p[2] - q.n[2] * d] as V3 }; });
      return strap({ ...b, path }, 60, 22);
    };
    const g = strap({ ...b }, 60, 22), poses = POSES.map(([h, v]) => shape(h, v)); g.morphAttributes.position = poses.map(q => q.attributes.position as THREE.BufferAttribute); g.morphAttributes.normal = poses.map(q => q.attributes.normal as THREE.BufferAttribute);
    const mat = tissue({ ...C.muscle, len: 40 }); mat.u.uTend.value.set(...b.tendon); const mesh = part(parts, group, ID[m]).mesh(g, mat); mesh.updateMorphTargets(); meshes[m] = mesh; const c = b.path[Math.round(n * (m === 'so' ? .30 : m === 'io' ? .45 : .5))]; bellies[m] = [c.p[0] + c.n[0] * 1.4, c.p[1] + c.n[1] * 1.4, c.p[2] + c.n[2] * 1.4];
  }
  const ring = new THREE.TorusGeometry(1.35, .5, 10, 24); ring.rotateY(1.2); ring.rotateZ(.5); ring.translate(...TROCHLEA); part(parts, group, 'trochlea').mesh(ring, tissue({ color: '#dfe3da', color2: '#c3cbc4', rough: .35, sss: .3 }));
  return {
    group, parts,
    turn(h, v, t) { globe.quaternion.copy(turned(h, v)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), t * RAD)); const w = [Math.max(0, h) / POSE_H, Math.max(0, -h) / POSE_H, Math.max(0, v) / POSE_V, Math.max(0, -v) / POSE_V]; for (const m of MUSCLES) w.forEach((x, k) => { meshes[m].morphTargetInfluences![k] = x; }); },
    load(now, rest) { for (const m of MUSCLES) { const k = Math.log2(drive(now[m], rest[m])), u = (meshes[m].material as Tissue).u; u.uCol.value.copy(PALE).lerp(k > 0 ? WORK : SLACK, Math.min(1, Math.abs(k) / 1.5)); u.uCol2.value.copy(u.uCol.value).multiplyScalar(.82); } },
    belly: m => bellies[m],
  };
}
