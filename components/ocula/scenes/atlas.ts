import * as THREE from 'three';
import * as E from '../../../lib/anatomy/eye';
import { ORBITAL, STRUCTURES, STRUCTURE_IDS, type StructureId } from '../../../content/structures';
import { PEEL } from '../../../content/scenes/atlas';
import { box, Eased, type SceneFactory, type SceneInput } from '../engine/host';
import { addStrip, buildAnterior, buildCoats, buildNerve, buildVitreous, FULL, HALF, NERVE, part, Part, type Parts } from '../engine/parts';
import { buildLacrimal, buildMuscles, lashes, lidMaterial } from '../engine/orbitParts';
import { cap, revolve, type V3 } from '../engine/geometry';
import { C, tissue, type Tissue } from '../engine/materials';
import { LACRIMAL, muscles } from '../../../lib/anatomy/orbit';
import type { LabelSpec } from '../engine/Stage';

const AX = E.EYE.globeC, on = (ang: number, th: number, R = 12): V3 => [AX + R * Math.cos(ang), R * Math.sin(ang) * Math.cos(th), R * Math.sin(ang) * Math.sin(th)];
/** Displacement in the exploded view (mm along the visual axis). */
const SPREAD: Partial<Record<StructureId, V3>> = { sclera: [-15, 0, 0], optic: [-15, 0, 0], choroid: [-6, 0, 0], vitreous: [11, 0, 0], ciliary: [15, 0, 0], zonules: [19, 0, 0], lens: [25, 0, 0], posterior: [30, 0, 0], iris: [31, 0, 0], anterior: [36, 0, 0], trabecular: [36, 0, 0], schlemm: [36, 0, 0], cornea: [41, 0, 0],
  'rectus-superior': [0, 9, 0], 'rectus-inferior': [0, -9, 0], 'rectus-medial': [0, 0, -9], 'rectus-lateral': [0, 0, 11], 'oblique-superior': [0, 13, -6], 'oblique-inferior': [0, -13, 4], levator: [0, 17, 0], 'orbital-bone': [0, -4, -20], 'orbital-fat': [0, -2, -14], 'upper-lid': [15, 9, 0], 'lower-lid': [15, -9, 0], 'lacrimal-gland': [4, 13, 11], puncta: [15, 0, -10], canaliculi: [12, 0, -14], 'lacrimal-sac': [8, 0, -18], nasolacrimal: [8, -6, -18], conjunctiva: [9, 0, 0], tenon: [-24, 0, 0] };
/** Where the lecturer should stand to see a structure, and what must step aside for it. */
const LOOK: Partial<Record<StructureId, { dir: V3; fade?: StructureId[] }>> = {
  'rectus-lateral': { dir: [.42, .22, 1] }, 'rectus-medial': { dir: [.40, 1, .12], fade: ['rectus-superior', 'levator', 'oblique-superior', 'orbital-bone', 'orbital-fat'] }, 'rectus-superior': { dir: [.35, .95, .55], fade: ['levator'] }, 'rectus-inferior': { dir: [.42, -.72, 1], fade: ['oblique-inferior', 'rectus-lateral'] },
  'oblique-superior': { dir: [.42, 1, .22], fade: ['levator', 'rectus-superior', 'orbital-bone', 'orbital-fat'] }, 'oblique-inferior': { dir: [.62, -.72, .85], fade: ['orbital-fat'] }, levator: { dir: [.42, .78, .85] }, 'orbital-bone': { dir: [.8, .42, 1], fade: ['sclera'] }, 'orbital-fat': { dir: [.45, .4, 1], fade: ['sclera', 'rectus-lateral', 'optic'] }, optic: { dir: [-.25, .32, 1], fade: ['rectus-lateral'] },
  'lacrimal-gland': { dir: [.9, .55, .62], fade: ['upper-lid'] }, 'upper-lid': { dir: [1, .1, .28] }, 'lower-lid': { dir: [1, .1, .28] }, puncta: { dir: [1, .05, -.18] }, canaliculi: { dir: [1, .08, -.1], fade: ['upper-lid', 'lower-lid'] }, 'lacrimal-sac': { dir: [1, .12, .05], fade: ['upper-lid', 'lower-lid'] }, nasolacrimal: { dir: [1, .12, .12], fade: ['upper-lid', 'lower-lid'] }, conjunctiva: { dir: [1, .3, .55], fade: ['upper-lid', 'lower-lid'] }, tenon: { dir: [.3, .3, 1], fade: ['rectus-lateral'] },
};
const ORBIT_CUT_HIDE: StructureId[] = ['upper-lid', 'lower-lid', 'conjunctiva', 'tenon'], CAMS: Record<string, V3> = { oblique: [.52, .26, 1], front: [1, .10, .16], side: [.02, .05, 1] };
const COLOR: Partial<Record<StructureId, string>> = { sclera: '#dcd2bf', choroid: '#7d2f24', retina: '#d99a78', cornea: '#b4d3da', iris: '#8a5a3c', lens: '#d9c48e', ciliary: '#b86a5e', vitreous: '#dbe9ee', optic: '#ead9ab' };
const main: StructureId[] = ['cornea', 'iris', 'lens', 'ciliary', 'sclera', 'choroid', 'retina', 'optic', 'vitreous'], mainOrbit: StructureId[] = ['rectus-superior', 'rectus-lateral', 'rectus-inferior', 'oblique-inferior', 'oblique-superior', 'levator', 'optic', 'orbital-bone', 'lacrimal-gland', 'cornea', 'sclera'];

export const create: SceneFactory = async (ctx, first) => {
  const map = await ctx.texture('/fundus/retina-wide.webp'), root = new THREE.Group(), rig = new THREE.Group(), globe = new THREE.Group(), orbit = new THREE.Group(), caps = new THREE.Group(); root.add(rig, caps); rig.add(globe, orbit);
  const ps: Parts = {}; let built = '', orbitReady = false, orbitWait: Promise<void> | null = null, bone: Promise<void> | null = null, turn = 0, secOn = false; const vis = new Map<string, Eased<{ f: number; x: number; y: number; z: number }>>(), plane = new THREE.Plane();
  const list = (v: unknown) => new Set(String(v).split(',').filter(Boolean)), inOrbit = (i: SceneInput) => i.params.ctx === 'orbit' || (i.selected !== null && ORBITAL.has(i.selected)) || [...list(i.params.iso)].some(x => ORBITAL.has(x));
  const full = (i: SceneInput) => i.params.vm === 'intact' || Boolean(i.params.sec) || (inOrbit(i) && i.params.vm !== 'exploded');
  const anterior = (i: SceneInput): E.AnteriorState => ({ ...E.ANTERIOR, pupilR: Number(i.params.pd) / 2, chamberDepth: Number(i.params.cd), lensThickness: E.EYE.lensThickness + (Number(i.params.age) - 35) * .012 });

  function buildGlobe(i: SceneInput) {
    const f = full(i), key = [f, i.params.al, i.params.cd, i.params.pd, i.params.age].join(); if (key === built) return false; const coats = built.split(',').slice(0, 2).join() !== key.split(',').slice(0, 2).join(); built = key; const arc = f ? FULL : HALF, s = anterior(i), al = Number(i.params.al);
    const ids = coats ? ['sclera', 'choroid', 'retina', 'optic', 'vitreous', 'cornea', 'trabecular', 'schlemm', 'iris', 'lens', 'ciliary', 'zonules', 'anterior', 'posterior', 'conjunctiva', 'tenon'] : ['iris', 'lens', 'ciliary', 'zonules', 'vitreous', 'anterior', 'posterior']; for (const id of ids) if (ps[id]) { ps[id].mats().forEach(m => m.dispose()); ps[id].clearMeshes(); }
    if (coats) {
      buildCoats(globe, ps, { arc, al, retinaMap: map }); buildNerve(globe, ps, { length: inOrbitNow ? .96 : .42 }); ps.optic.position.x = 0;
      const cj = part(ps, orbit, 'conjunctiva'), pr: E.Pt[] = Array.from({ length: 30 }, (_, k) => { const t = .52 + k / 29 * .72; return [AX + (12.16 + .3 * E.ramp(1.0, 1.24, t)) * Math.cos(t), (12.16 + .3 * E.ramp(1.0, 1.24, t)) * Math.sin(t)]; }); cj.mesh(revolve(pr, FULL, -1), tissue({ color: '#e3a9a2', color2: '#d58c88', mix: .8, scale: .5, glass: .55, rough: .22, sss: .4 }), { soft: true, order: 3 });
      const tn = part(ps, orbit, 'tenon'), tp: E.Pt[] = Array.from({ length: 60 }, (_, k) => { const t = .60 + k / 59 * 2.28; return [AX + 12.5 * Math.cos(t), 12.5 * Math.sin(t)]; }); tn.mesh(revolve(tp, { start: Math.PI * .5, sweep: Math.PI * 1.5, seg: 120 }, -1), tissue({ color: '#dfe6dc', color2: '#c4d2c6', mix: .7, scale: .8, glass: .62, rough: .4, sss: .3, double: true }), { soft: true, order: 3 });
    }
    buildAnterior(globe, ps, { arc, state: s }); buildVitreous(globe, ps, s, arc, al);
    const chamber = (id: string, st: E.Strip, col: string) => addStrip(part(ps, globe, id), st, arc, { color: col, glass: .22, rough: .3, sss: .1, env: .3 }, { color: col, opacity: .42, rough: .8, sss: .5, polygonOffset: -2 }, { soft: true }); chamber('anterior', E.anteriorChamber(s), '#6ec3d6'); chamber('posterior', E.posteriorChamber(s), '#a893d9'); for (const id of ['anterior', 'posterior']) ps[id].traverse(o => { o.userData.soft = true; o.castShadow = o.receiveShadow = false; });
    for (const id of ['retina', 'choroid', 'ciliary', 'zonules']) ps[id].mats().forEach(m => { m.u.uDim.value = f && !i.params.sec ? .045 : 1; }); if (f && !i.params.sec) ps.lens.mats().forEach(m => { m.u.uDim.value = .05; }); return true;
  }
  let inOrbitNow = false;
  function loadOrbit() { return (orbitWait ??= ctx.mesh('orbit').then(g => { const skin = lidMaterial(); part(ps, orbit, 'orbital-bone').mesh(g.boneCut, tissue({ ...C.bone, vertexAO: true })); part(ps, orbit, 'orbital-fat').mesh(g.fat, tissue({ ...C.fat, vertexAO: true })); part(ps, orbit, 'upper-lid').mesh(g.upperLid, skin); part(ps, orbit, 'lower-lid').mesh(g.lowerLid, skin.clone() as Tissue === skin ? skin : lidMaterial()); const hair = () => tissue({ color: '#2a1d18', rough: .6, bump: 0 }); ps['upper-lid'].mesh(lashes(true), hair()); ps['lower-lid'].mesh(lashes(false), hair()); buildMuscles(orbit, ps); buildLacrimal(orbit, ps, g.gland); orbitReady = true; }).catch(e => { orbitWait = null; throw e; })); }
  const loadBone = () => (bone ??= buildBone());
  async function buildBone() { const g = await ctx.mesh('bone'), p = ps['orbital-bone'], m = p.mesh(g.bone, tissue({ ...C.bone, vertexAO: true })); m.name = 'full'; m.visible = false; }

  function goals(i: SceneInput) {
    const orb = inOrbit(i), iso = list(i.params.iso), hid = list(i.params.hidden), peeled = new Set(PEEL.slice(0, Number(i.params.peel) + 1).flat()), sel = i.selected as StructureId | null, look = sel ? LOOK[sel] : undefined, vm = i.params.vm, spread = vm === 'exploded' ? Number(i.params.gap) : 0;
    for (const id of STRUCTURE_IDS) {
      let f = 1; if (ORBITAL.has(id) && !orb) f = 0; if (id === 'anterior' || id === 'posterior') f = sel === id || iso.has(id) || vm === 'exploded' ? 1 : 0; if (orb && vm === 'cutaway' && ORBIT_CUT_HIDE.includes(id) && !(sel && ['cover', 'lacrimal'].includes(STRUCTURES[sel].group) && sel !== 'orbital-fat' && sel !== 'orbital-bone' && id !== 'tenon')) f = 0; if (id === 'tenon' && sel !== 'tenon' && vm !== 'exploded') f = 0; if (id === 'vitreous' && full(i)) f = 0;
      if (sel !== id && look?.fade?.includes(id)) f *= .10; if (id === sel) f = f > 0 || !iso.size ? 1 : f; if (hid.has(id) || peeled.has(id)) f = 0; if (iso.size) f = iso.has(id) ? 1 : 0; if (id === sel && f > 0) f *= Number(i.params.op) / 100;
      const d = SPREAD[id] ?? [0, 0, 0], e = vis.get(id) ?? new Eased({ f, x: d[0] * spread, y: d[1] * spread, z: d[2] * spread }, 6); vis.set(id, e); e.set({ f, x: d[0] * spread, y: d[1] * spread, z: d[2] * spread }, ctx.reduced);
    }
  }
  function apply(i: SceneInput) { for (const id of STRUCTURE_IDS) { const p = ps[id], v = vis.get(id)?.v; if (!p || !v) continue; p.fade(v.f); p.position.set(v.x, v.y, v.z); p.select(id === i.selected ? 1 : 0); } if (ps.vitreous) ps.vitreous.mats().forEach(m => { m.u.uGlass.value = i.params.vm === 'exploded' || i.selected === 'vitreous' ? .5 : .13; }); const b = ps['orbital-bone']; if (b) { const whole = i.params.vm === 'intact' && b.children.some(c => c.name === 'full'); b.children.forEach(c => { c.visible = (c.name === 'full') === whole; }); } }

  /* free section: clip every tissue and close it with stencil caps */
  function section(i: SceneInput) {
    const want = Boolean(i.params.sec); for (const c of [...caps.children]) { caps.remove(c); (c as THREE.Mesh).geometry.dispose(); ((c as THREE.Mesh).material as THREE.Material).dispose(); }
    if (want) { const a = THREE.MathUtils.degToRad(Number(i.params.sa)), e = THREE.MathUtils.degToRad(Number(i.params.se)), n = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); plane.set(n.clone().negate(), Number(i.params.so)); }
    if (want !== secOn) { secOn = want; root.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !(o.parent === caps)) { m.clippingPlanes = want ? [plane] : null; m.clipShadows = want; m.needsUpdate = true; } }); }
    if (!want) return; let k = 1; const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), plane.normal.clone().negate());
    for (const id of STRUCTURE_IDS) { const p = ps[id]; if (!p?.visible || ['vitreous', 'anterior', 'posterior', 'conjunctiva', 'tenon', 'zonules'].includes(id)) continue; const order = -100 + k++; for (const c of p.children as THREE.Mesh[]) { if (!c.visible) continue; for (const [side, op] of [[THREE.BackSide, THREE.IncrementWrapStencilOp], [THREE.FrontSide, THREE.DecrementWrapStencilOp]] as const) { const m = new THREE.MeshBasicMaterial({ side, colorWrite: false, depthWrite: false, clippingPlanes: [plane], stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilFail: op, stencilZFail: op, stencilZPass: op }), x = new THREE.Mesh(c.geometry.clone(), m); x.position.copy(p.position); x.renderOrder = order; x.layers.set(1); x.userData.cap = true; caps.add(x); } }
      const m = tissue({ color: COLOR[id] ?? '#b5584c', color2: '#ffffff', mix: .06, scale: 1.4, rough: .75, bump: .02, sss: .12 }); m.stencilWrite = true; m.stencilRef = 0; m.stencilFunc = THREE.NotEqualStencilFunc; m.stencilFail = m.stencilZFail = m.stencilZPass = THREE.ZeroStencilOp; const g = new THREE.PlaneGeometry(90, 90), x = new THREE.Mesh(g, m); x.quaternion.copy(q); x.position.copy(plane.normal).multiplyScalar(-plane.constant - .004); x.renderOrder = order + .5; x.userData.id = id; x.layers.set(1); caps.add(x); }
  }
  const labelPoint = (id: StructureId, i: SceneInput): V3 => {
    const s = anterior(i), f = full(i), al = Number(i.params.al), mid = (st: E.Strip, u: number): V3 => { const k = Math.round(u * (st.a.length - 1)); return [(st.a[k][0] + st.b[k][0]) / 2, (st.a[k][1] + st.b[k][1]) / 2, .03]; }, neg = (v: V3): V3 => [v[0], -v[1], v[2]], m = muscles().find(x => x.id === id); if (m) { const u = { 'oblique-superior': .74, 'oblique-inferior': .5, levator: .5 }[id as string] ?? .58, p = m.path[Math.round(u * (m.path.length - 1))], t = m.thick(u) + .1; return [p.p[0] + p.n[0] * t, p.p[1] + p.n[1] * t, p.p[2] + p.n[2] * t]; }
    if (f && !i.params.sec) { const P: Partial<Record<StructureId, V3>> = { cornea: [11.9, 2.2, 1.9], sclera: on(1.5, 1.0, 12.02), iris: [8.9, -3.1, 2.4], lens: [9.1, .2, .4], optic: NERVE[inOrbitNow ? 3 : 2], conjunctiva: on(.85, .9, 12.3), tenon: on(1.9, 1.1, 12.5) }; if (P[id]) { const p = P[id]!; return id === 'optic' ? [p[0], p[1] + 1.4, p[2] + 1.5] : p; } }
    switch (id) { case 'cornea': return mid(E.cornea(), .42); case 'sclera': return mid(E.sclera(al), .42); case 'choroid': return neg(mid(E.choroid(al), .42)); case 'retina': { const p = E.onRetina(5.2, -5.4, al, .02); return p; } case 'iris': return neg(mid(E.iris(s), .45)); case 'lens': { const l = E.lensPoles(s); return [(l.front + l.back) / 2, -.8, .03]; } case 'ciliary': return mid(E.ciliary(s), .42); case 'zonules': return [7.25, -5.02, .03]; case 'vitreous': return [-3, 2.2, -.5]; case 'anterior': return neg(mid(E.anteriorChamber(s), .35)); case 'posterior': return mid(E.posteriorChamber(s), .7); case 'trabecular': return neg([8.98, 5.9, .03]); case 'schlemm': { const q = E.angleMarks().schlemm; return [q[0], q[1], .04]; } case 'optic': { const p = NERVE[2]; return [p[0], p[1] + 1.6, p[2] + 1.3]; }
      case 'conjunctiva': return on(.85, .9, 12.3); case 'tenon': return on(1.9, 1.1, 12.5); case 'orbital-bone': return i.params.vm === 'intact' ? [4, 17, 6] : [-12, -16.5, -4]; case 'orbital-fat': return [-20, -4, -7.5]; case 'upper-lid': return [13.9, 7.4, 3]; case 'lower-lid': return [13.4, -7.4, 3]; case 'lacrimal-gland': return [2.5, 12.4, 12.6]; case 'puncta': return LACRIMAL.punctaDown; case 'canaliculi': return LACRIMAL.up[2]; case 'lacrimal-sac': return [7.6, 2, -19.6]; default: return [4.6, -12, -17.8]; }
  };
  const world = (v: V3, id: StructureId) => { const d = vis.get(id)?.to; return new THREE.Vector3(v[0] + (d?.x ?? 0), v[1] + (d?.y ?? 0), (v[2] + (d?.z ?? 0)) * rig.scale.z); };

  const view = {
    async update(i: SceneInput) {
      const mine = ++turn, orb = inOrbit(i); if (orb !== inOrbitNow) { inOrbitNow = orb; built = ''; } buildGlobe(i); if (orb && !orbitReady) await loadOrbit(); if (orb && i.params.vm === 'intact') await loadBone(); if (mine !== turn) return; rig.scale.z = i.params.side === 'left' ? -1 : 1; if (secOn) secOn = false; goals(i); if (!i.params.sec) apply(i); else { for (const e of vis.values()) e.v = { ...e.to }; apply(i); } section(i);
    },
    panes: () => ({ panes: [{ root }] }),
    bounds: (i: SceneInput) => { if (i.params.vm === 'exploded') return box([-45, -26, -26], [56, 26, 26]); return inOrbit(i) ? box([-40, -24, -24], [18, 24, 24]) : box([-19, -13, -13], [13, 13, 13]); },
    fit(i: SceneInput) {
      const sel = i.selected as StructureId | null, orb = inOrbit(i), look = sel && orb ? LOOK[sel] : undefined, z = rig.scale.z, base = CAMS[String(i.params.cam)], d: V3 = i.params.vm === 'exploded' ? [.66, .34, 1] : look?.dir ?? (orb && i.params.cam === 'oblique' ? [.55, .32, 1] : i.params.vm === 'intact' && i.params.cam === 'oblique' ? [1, .22, .72] : base); let pts: THREE.Vector3[];
      const iso = list(i.params.iso), front = sel && orb && ['cover', 'lacrimal'].includes(STRUCTURES[sel].group) && !['orbital-bone', 'orbital-fat', 'nasolacrimal', 'tenon'].includes(sel);
      if (front && !iso.size && i.params.vm !== 'exploded') pts = [[13, 12, 15], [13, -11, 15], [13, 12, -21], [13, -11, -21]].map(([x, y, w]) => new THREE.Vector3(x, y, w * z));
      else { // frame exactly what is shown, at its final position
        pts = []; for (const id of STRUCTURE_IDS) { const t = vis.get(id)?.to, p = ps[id]; if (!p || !t || t.f < .3 || (id === 'nasolacrimal' && sel !== id && i.params.vm !== 'exploded')) continue; p.children.forEach(c => { const g = (c as THREE.Mesh).geometry?.attributes.position; if (!g || !c.visible) return; for (let k = 0; k < g.count; k += Math.max(11, Math.floor(g.count / 260))) pts.push(new THREE.Vector3(g.getX(k) + t.x, g.getY(k) + t.y, (g.getZ(k) + t.z) * z)); }); }
      }
      return { points: pts, dir: [d[0], d[1], d[2] * z] as V3, margin: .02, key: [i.params.cam, i.params.side, i.params.vm, orb, look ? sel : '', i.params.iso, i.params.vm === 'exploded' ? i.params.gap : '', i.params.sec].join() };
    },
    labels(i: SceneInput): LabelSpec[] { const orb = inOrbit(i), pri = new Set<string>(orb ? mainOrbit : main), ex = i.params.vm === 'exploded'; return STRUCTURE_IDS.filter(id => ps[id] && (vis.get(id)?.to.f ?? 0) > .3 && !(orb && !ORBITAL.has(id) && !['cornea', 'sclera', 'optic', 'iris'].includes(id) && i.selected !== id && !ex)).map(id => { const s = STRUCTURES[id], n = s.name[i.lang]; return { id, text: n, sub: s.latin !== n ? s.latin : undefined, at: world(labelPoint(id, i), id), priority: i.selected === id ? 10 : pri.has(id) ? 7 : 3, pick: ex || i.params.sec ? undefined : id }; }); },
    tick(dt: number, i: SceneInput) { let m = false; for (const e of vis.values()) if (e.step(dt)) m = true; if (m) apply(i); return m; },
  };
  inOrbitNow = inOrbit(first); return view;
};
