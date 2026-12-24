import * as THREE from 'three';
import { tissue, setFade, C, type Tissue, type TissueOptions } from './materials';
import { capsOf, revolve, rim, merge, surface, tube, cap, at, rng, FULL, HALF, type Arc, type V3, surfaceFast } from './geometry';
import * as E from '../../../lib/anatomy/eye';
import type { Strip, AnteriorState } from '../../../lib/anatomy/eye';

/** A named, selectable structure. */
export class Part extends THREE.Group {
  constructor(public pid: string) { super(); this.userData.id = pid; }
  mesh(g: THREE.BufferGeometry, m: THREE.Material, o: { soft?: boolean; shadow?: boolean; order?: number } = {}) { const x = new THREE.Mesh(g, m); x.userData.soft = !!o.soft; x.castShadow = x.receiveShadow = o.shadow ?? !o.soft; if (o.order) x.renderOrder = o.order; this.add(x); return x; }
  mats() { const s = new Set<Tissue>(); this.traverse(o => { const m = (o as THREE.Mesh).material as Tissue; if (m?.u) s.add(m); }); return [...s]; }
  fade(f: number) { this.visible = f > .01; this.mats().forEach(m => setFade(m, f)); }
  select(v: number) { this.mats().forEach(m => { m.u.uSel.value = v; }); }
  grey(v: number) { this.mats().forEach(m => { m.u.uGrey.value = v; }); }
  clearMeshes() { for (const c of [...this.children]) { this.remove(c); (c as THREE.Mesh).geometry?.dispose(); } }
}
export type Parts = Record<string, Part>;
export const part = (ps: Parts, root: THREE.Object3D, id: string) => { const p = ps[id] ?? (ps[id] = new Part(id)); if (!p.parent) root.add(p); return p; };

/** Adds the two revolved skins, end rims and cut faces of a strip. `out` = side a faces away from the axis. */
export function addStrip(p: Part, s: Strip, arc: Arc, skin: TissueOptions, cut: TissueOptions, o: { skipB?: boolean; skipA?: boolean; soft?: boolean; ends?: boolean } = {}) {
  const m = tissue(skin), gs: THREE.BufferGeometry[] = []; if (!o.skipA) gs.push(revolve(s.a, arc, -1)); if (!o.skipB) gs.push(revolve(s.b, arc, 1)); if (o.ends !== false) gs.push(rim(s, 0, arc, 1), rim(s, 1, arc, -1));
  p.mesh(merge(gs), m, { soft: o.soft }); const caps = capsOf(s, arc); if (caps.length) p.mesh(merge(caps), tissue(cut));
}

/* ── anterior segment ── */
export interface AnteriorOptions { arc: Arc; state: AnteriorState; cornea?: Strip; iridotomy?: boolean; irisSeg?: number; zonules?: boolean; iris?: { a: string; b: string; c: string } }

export function irisSurface(s: Strip, side: 'a' | 'b', arc: Arc, q = 1) {
  // sculpted relief: radial folds, collarette crest and contraction furrows
  const p = side === 'a' ? s.a : s.b, amp = side === 'a' ? 1 : .35;
  return (q < 1 ? surfaceFast : surface)((u, v) => { const t = arc.start + arc.sweep * v, [x, r] = at(p, u), w = Math.sin(t * 7 + 2) * .9, rel = amp * (.024 * Math.sin(t * 58 + w + u * 3) * Math.sin(Math.PI * Math.min(1, u * 1.3)) ** .6 + .020 * Math.sin(t * 31 + 1.7 * w) * (1 - u) + (side === 'a' ? .016 * Math.sin(u * 58) * E.ramp(.5, .7, u) * (1 - E.ramp(.88, 1, u)) : 0)); return [x + rel, r * Math.cos(t), r * Math.sin(t)]; }, Math.round(64 * q), Math.round(arc.seg * 2.4 * q), side === 'b');
}
export function buildIris(p: Part, s: AnteriorState, arc: Arc, iridotomy = false, tint?: { a: string; b: string; c: string }, q = 1) {
  const old = [...p.children] as THREE.Mesh[]; for (const c of old) { (c.material as THREE.Material).dispose(); } p.clearMeshes(); const st = E.iris(s), front = tissue({ color: '#ffffff', pattern: 'iris', bump: .035, bumpScale: 9, rough: .62, sss: .18, sssColor: '#b0703c' }), back = tissue({ color: '#241510', color2: '#38211a', bump: .03, rough: .6 });
  if (tint) { front.u.uIrisA.value.set(tint.a); front.u.uIrisB.value.set(tint.b); front.u.uIrisC.value.set(tint.c); }
  if (iridotomy && arc.sweep < 6) { // a peripheral opening lying in the cut plane (u .80–.87), shown in both profile and depth
    const lo = .78, hi = .865, sub = (a: number, b: number): Strip => ({ a: E.resample(slice(st.a, a, b), 40), b: E.resample(slice(st.b, a, b), 40) }), w = .16;
    const notch = (g: THREE.BufferGeometry) => { const q = g.attributes.position, uv = g.attributes.uv, ix = g.index!.array, keep: number[] = []; for (let i = 0; i < ix.length; i += 3) { let cx = 0, cu = 0; for (let k = 0; k < 3; k++) { const v = ix[i + k], z = Math.abs(q.getZ(v)); cx += z; cu += uv.getX(v); } cx /= 3; cu /= 3; if (!(cu > lo && cu < hi && cx < w * 3 && q.getY(ix[i]) > 0)) keep.push(ix[i], ix[i + 1], ix[i + 2]); } g.setIndex(keep); return g; };
    p.mesh(notch(irisSurface(st, 'a', arc, q)), front); p.mesh(notch(irisSurface(st, 'b', arc, q)), back);
    const cutM = tissue({ color: '#8a5a3c', pattern: 'irisCut', rough: .6 }), inner = sub(0, lo), outer = sub(hi, 1); const fix = (g: THREE.BufferGeometry, a: number, b: number) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, a + (b - a) * uv.getX(i)); return g; };
    const top = arc.start + arc.sweep; p.mesh(merge([fix(cap(inner, top, -1), 0, lo), fix(cap(outer, top, -1), hi, 1), cap(st, arc.start, 1)]), cutM);
  } else { p.mesh(irisSurface(st, 'a', arc, q), front); p.mesh(irisSurface(st, 'b', arc, q), back); const c = capsOf(st, arc); if (c.length) p.mesh(merge(c), tissue({ color: '#8a5a3c', pattern: 'irisCut', rough: .6 })); }
}
const slice = (p: E.Pt[], a: number, b: number) => Array.from({ length: 41 }, (_, i) => at(p, a + (b - a) * i / 40));

export function buildLens(p: Part, s: AnteriorState, arc: Arc) {
  p.clearMeshes(); const L = E.lens(s), solid = arc.sweep < 6;
  if (solid) { p.mesh(merge([revolve(L.a, arc, -1), revolve(L.b, arc, 1)]), tissue({ ...C.lens, glass: 0, color: '#efe7c6', rough: .16, coat: .8, sss: .4 })); p.mesh(merge(capsOf(L, arc, 28)), tissue(C.lensCut)); }
  else { p.mesh(merge([revolve(L.a, arc, -1), revolve(L.b, arc, 1)]), tissue(C.lens), { soft: true, order: 4 }); }
}
export function buildCiliary(p: Part, s: AnteriorState, arc: Arc) {
  p.clearMeshes(); const st = E.ciliary(s), N = 72; // ~70 ciliary processes
  const inner = (u: number, v: number): V3 => { const t = arc.start + arc.sweep * v, [x, r] = at(st.b, u), ph = t * N / (2 * Math.PI), k = Math.floor(ph), f = ph - k, big = .72 + .28 * Math.sin(k * 12.9898) ** 2, fold = Math.pow(Math.sin(Math.PI * f), .8) * big, h = E.processHeight(u) * fold, wav = .05 * Math.sin(u * 60 + k * 2) * fold * E.processHeight(u), R = r - h + wav; return [x + h * .22, R * Math.cos(t), R * Math.sin(t)]; };
  const m = tissue({ ...C.ciliary, double: true }), skin = surface(inner, 58, Math.round(N * 9 * arc.sweep / (2 * Math.PI)), true); p.mesh(skin, m);
  const cs = capsOf(st, arc); if (cs.length) p.mesh(merge(cs), tissue(C.ciliaryCut));
  if (cs.length) { // the process that happens to lie in the cut plane, drawn as a folded frond
    const fr = (y: 1 | -1): Strip => { const a: E.Pt[] = [], b: E.Pt[] = []; for (let i = 0; i <= 30; i++) { const u = .06 + .37 * i / 30, [x, r] = at(st.b, u), h = E.processHeight(u) * (.80 + .16 * Math.sin(i * 1.9)); a.push([x, r + .01]); b.push([x + h * .22, r - h]); } return { a, b }; };
    const f = fr(1); p.mesh(merge([cap(f, arc.start + arc.sweep, -1), cap(f, arc.start, 1)]), tissue({ color: '#c98478', color2: '#a65f58', scale: 6, mix: .8, rough: .5, sss: .4, polygonOffset: -1 }));
  }
}
export function buildZonules(p: Part, s: AnteriorState, arc: Arc, slack = 0) {
  p.clearMeshes(); const st = E.ciliary(s), L = E.lens(s), gs: THREE.BufferGeometry[] = [], R = rng(7), n = Math.round(104 * arc.sweep / 6.283);
  for (let i = 0; i < n; i++) { const t = arc.start + arc.sweep * (i + .5) / n; for (const [u, e, sd] of [[.20, .86, 'a'], [.33, .985, 'a'], [.45, .90, 'b'], [.30, .94, 'b']] as const) {
      const [x0, r0] = at(st.b, u), [x1, r1] = at(sd === 'a' ? L.a : L.b, e), j = (R() - .5) * .025, sag = slack * .16, mid: V3 = [(x0 + x1) / 2 + (sd === 'a' ? sag : -sag), ((r0 - .05) + r1) / 2 * Math.cos(t + j), ((r0 - .05) + r1) / 2 * Math.sin(t + j)];
      gs.push(tube([[x0, (r0 - .05) * Math.cos(t), (r0 - .05) * Math.sin(t)], mid, [x1, r1 * Math.cos(t + j), r1 * Math.sin(t + j)]], .0125, 3, 4)); } }
  p.mesh(merge(gs), tissue(C.zonule), { shadow: false });
}
export function buildAnterior(root: THREE.Object3D, ps: Parts, o: AnteriorOptions) {
  const { arc, state: s } = o, co = o.cornea ?? E.cornea();
  const cor = part(ps, root, 'cornea'); if (!cor.children.length) { cor.mesh(merge([revolve(co.a, arc, -1), revolve(co.b, arc, 1)]), tissue({ ...C.cornea, double: false }), { soft: true, order: 6 }); const cs = capsOf(co, arc); if (cs.length) cor.mesh(merge(cs), tissue(C.corneaCut)); }
  const tm = part(ps, root, 'trabecular'); if (!tm.children.length) addStrip(tm, E.meshwork(), arc, { ...C.meshwork, pattern: 'spongy', len: 60 }, C.meshwork);
  const sc = part(ps, root, 'schlemm'); if (!sc.children.length) { const [x, r] = E.angleMarks().schlemm, ring: E.Pt[] = Array.from({ length: 17 }, (_, i) => { const a = i / 16 * Math.PI * 2, u = .17 * Math.cos(a), w = .055 * Math.sin(a); return [x + u * .78 - w * .62, r - u * .62 - w * .78]; });
    sc.mesh(revolve(ring, arc, 1), tissue({ ...C.schlemm, double: true })); if (arc.sweep < 6) { const st: Strip = { a: ring.slice(0, 9), b: [...ring.slice(8)].reverse() }; const m = tissue({ color: '#1f6f9a', rough: .4, polygonOffset: -3, double: true }); sc.mesh(merge(capsOf(st, arc)), m); } }
  buildIris(part(ps, root, 'iris'), s, arc, o.iridotomy, o.iris); buildLens(part(ps, root, 'lens'), s, arc); buildCiliary(part(ps, root, 'ciliary'), s, arc); if (o.zonules !== false) buildZonules(part(ps, root, 'zonules'), s, arc, s.acc);
}

/* ── posterior coats ── */
export function retinaUV(g: THREE.BufferGeometry) { // azimuthal map centred on the posterior pole, shared with the wide fundus plate
  const p = g.attributes.position, uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i) - E.EYE.globeC, y = p.getY(i), z = p.getZ(i), rr = Math.hypot(y, z), t = Math.atan2(rr, -x), d = 11.2 * t, c = rr > 1e-5 ? d / rr : 0; uv.setXY(i, .5 - z * c / 48, .5 + y * c / 48); } return g;
}
export function buildCoats(root: THREE.Object3D, ps: Parts, o: { arc: Arc; al: number; retinaMap: THREE.Texture | null }) {
  const { arc, al } = o;
  const scl = part(ps, root, 'sclera'); { const s = E.sclera(al), m = tissue(C.sclera); scl.mesh(merge([revolve(s.a, arc, -1)]), m); scl.mesh(revolve(s.b, arc, 1), tissue({ color: '#8d5a48', rough: .8 })); const cs = capsOf(s, arc); if (cs.length) scl.mesh(merge(cs), tissue(C.scleraCut)); episclera(scl, arc, al); }
  addStrip(part(ps, root, 'choroid'), E.choroid(al), arc, C.choroid, C.choroidCut);
  const ret = part(ps, root, 'retina'), r = E.retina(al); ret.mesh(revolve(r.a, arc, -1), tissue({ color: '#d99a78', rough: .6 })); const inner = retinaUV(revolve(E.retina(24).b, arc, 1)); if (al !== 24) { const p = inner.attributes.position, q = E.retina(al).b, w = arc.seg + 1; for (let i = 0; i < p.count; i++) { const k = Math.floor(i / w), R = Math.hypot(p.getY(i), p.getZ(i)) || 1; p.setXYZ(i, q[k][0], p.getY(i) / R * q[k][1], p.getZ(i) / R * q[k][1]); } }
  ret.mesh(inner, tissue(o.retinaMap ? { color: '#ffffff', map: o.retinaMap, pattern: 'texture', rough: .46, coat: .22, sss: .22, bump: 0 } : { color: '#c8593a', rough: .4 })); const cs = capsOf(r, arc); if (cs.length) ret.mesh(merge([...cs, rim(r, 0, arc, 1)]), tissue(C.retinaCut));
}
/** Fine episcleral / anterior ciliary vessels so the white of the eye does not read as plastic. */
function episclera(p: Part, arc: Arc, al: number) {
  const R = rng(21), gs: THREE.BufferGeometry[] = [], full = arc.sweep > 6; const put = (ang: number, t: number): V3 => { const rr = E.EYE.globeR + .012, x = E.stretch(E.EYE.globeC + rr * Math.cos(ang), al); return [x, rr * Math.sin(ang) * Math.cos(t), rr * Math.sin(ang) * Math.sin(t)]; };
  for (let i = 0; i < (full ? 30 : 16); i++) { let t = arc.start + arc.sweep * (i + .2 + .6 * R()) / (full ? 30 : 16), a = 1.0 + .5 * R(); const pts: V3[] = [], end = .54 + .08 * R(), n = 9; for (let k = 0; k <= n; k++) { pts.push(put(a, t)); a += (end - a) / (n - k + 1); t += (R() - .5) * .05; if (!full) t = Math.max(arc.start + .03, Math.min(arc.start + arc.sweep - .03, t)); if (k === 5 && R() > .4) { let b = a, s = t; const q: V3[] = [put(b, s)]; for (let j = 0; j < 4; j++) { b -= .045; s += (R() > .5 ? 1 : -1) * .05; if (!full) s = Math.max(arc.start + .03, Math.min(arc.start + arc.sweep - .03, s)); q.push(put(b, s)); } gs.push(tube(q, u => .014 * (1 - .6 * u), 4, 10)); } } gs.push(tube(pts, u => .040 * (1 - .75 * u), 5, 22)); }
  p.mesh(merge(gs), tissue({ color: '#cf8578', color2: '#c0707a', mix: .8, scale: .7, rough: .5, sss: .5 }), { shadow: false });
}
/** Optic nerve with meninges, leaving through the disc; retrolaminar course heads nasally towards the apex. */
export const NERVE: V3[] = (() => { const d = E.DISC3(); return [[d[0] + .15, d[1], d[2]], [d[0] - .9, d[1] + .05, d[2] - .25], [d[0] - 4, d[1] + .1, d[2] - 1.5], [d[0] - 9, d[1] - .5, d[2] - 3.4], [d[0] - 15, d[1] - .35, d[2] - 5.0], [d[0] - 22, d[1] + .3, d[2] - 7.2]] as V3[]; })();
export function buildNerve(root: THREE.Object3D, ps: Parts, o: { length?: number; cut?: boolean } = {}) {
  const p = part(ps, root, 'optic'), L = o.length ?? .42, curve = new THREE.CatmullRomCurve3(NERVE.map(q => new THREE.Vector3(...q)), false, 'centripetal'), pts = Array.from({ length: 18 }, (_, i) => curve.getPointAt(i / 17 * L).toArray() as V3);
  p.mesh(tube(pts, u => (u < .10 ? .92 + 5.6 * u : 1.48), 22, 40), tissue(C.nerve)); const du = pts.slice(1); p.mesh(tube(du, u => 2.1 - .12 * Math.exp(-u * 22) + .05 * Math.sin(u * 17), 26, 40), tissue({ ...C.dura, double: true }));
  const end = curve.getPointAt(L), dir = curve.getTangentAt(L); // stepped cross-section: dura, subarachnoid space, nerve with central vessels
  const disk = (r0: number, r1: number, m: THREE.Material, off: number) => { const g = new THREE.RingGeometry(r0, r1, 40, 1); g.setIndex(g.index!); g.lookAt(dir); g.translate(end.x + dir.x * off, end.y + dir.y * off, end.z + dir.z * off); p.mesh(g, m); };
  disk(1.72, 2.13, tissue({ ...C.dura, double: true }), .02); disk(1.44, 1.74, tissue({ color: '#8fb7c4', rough: .3, double: true }), -.05); disk(0, 1.47, tissue({ color: '#f0dcae', color2: '#d9b878', scale: 5, mix: .8, double: true }), .03); for (const [c, y] of [['#a3221c', .16], ['#4a2348', -.18]] as const) { const g = new THREE.CircleGeometry(.17, 18); g.lookAt(dir); g.translate(end.x + dir.x * .07, end.y + dir.y * .07 + y, end.z + dir.z * .07 + y * .4); p.mesh(g, tissue({ color: c, double: true })); }
}
export function buildVitreous(root: THREE.Object3D, ps: Parts, s: AnteriorState, arc: Arc, al = 24) { const v = E.vitreous(s, al); part(ps, root, 'vitreous').mesh(revolve(v, arc, 1), tissue({ ...C.vitreous, double: false }), { soft: true, order: 3 }); }
export { FULL, HALF };

/* ── flow particles: instanced capsules riding along curves, drawn on the overlay layer ── */
export interface FlowPath { points: V3[]; color: string; rate: number; count: number; size: number; fade?: boolean; gate?: number }
export class Flow {
  group = new THREE.Group(); private sets: { m: THREE.InstancedMesh; c: THREE.CatmullRomCurve3; L: number; p: FlowPath; seeds: Float32Array; line: THREE.Mesh }[] = []; private t = 0; private o = new THREE.Object3D();
  constructor(paths: FlowPath[], guide = true) {
    const g = new THREE.CapsuleGeometry(1, 2.6, 4, 8); g.rotateX(Math.PI / 2);
    for (const p of paths) { const c = new THREE.CatmullRomCurve3(p.points.map(q => new THREE.Vector3(...q)), false, 'centripetal'); c.arcLengthDivisions = 120; const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: p.color, transparent: true, opacity: .96, toneMapped: false }), p.count); m.frustumCulled = false; m.layers.set(OVER_L); const seeds = new Float32Array(p.count).map((_, i) => (i + .37 * Math.sin(i * 91.7)) / p.count); m.renderOrder = 20;
      const line = new THREE.Mesh(tube(p.points, p.size * .30, 6, 60), new THREE.MeshBasicMaterial({ color: p.color, transparent: true, opacity: guide ? .34 : 0, toneMapped: false, depthWrite: false })); line.layers.set(OVER_L); line.renderOrder = 19; this.group.add(line, m); this.sets.push({ m, c, L: c.getLength(), p, seeds, line }); }
    this.step(0);
  }
  step(dt: number) {
    this.t += dt / 1000; const v = new THREE.Vector3(), d = new THREE.Vector3();
    for (const s of this.sets) { const { p } = s; for (let i = 0; i < p.count; i++) { let u = (s.seeds[i] + this.t * p.rate / s.L) % 1; if (u < 0) u += 1; const lim = p.gate ?? 1; if (u > lim) { this.o.scale.setScalar(0); } else { s.c.getPointAt(u, v); s.c.getTangentAt(u, d); this.o.position.copy(v); this.o.lookAt(v.x + d.x, v.y + d.y, v.z + d.z); const e = Math.min(1, u * 9, (lim - u) * 9); this.o.scale.set(p.size * e, p.size * e, p.size * e * 1.1); } this.o.updateMatrix(); s.m.setMatrixAt(i, this.o.matrix); } s.m.instanceMatrix.needsUpdate = true; }
  }
}
const OVER_L = 2;
