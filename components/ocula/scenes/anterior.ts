import * as THREE from 'three';
import * as E from '../../../lib/anatomy/eye';
import { HALF, buildAnterior, buildCiliary, buildCoats, buildIris, buildLens, buildNerve, buildVitreous, buildZonules, Flow, part, type FlowPath, type Parts } from '../engine/parts';
import { cap, type V3 } from '../engine/geometry';
import { setEdge, tissue, type Tissue } from '../engine/materials';
import { Eased } from '../engine/host';
import type { LabelSpec } from '../engine/Stage';
import type { L10n } from '../../../content/scenes/types';
import type { TeachLang } from '../../../lib/domain/teach/sceneState';

// The anterior segment shared by pupillary block, aqueous balance, pathology and
// interventions: one anatomical model, cut meridionally, cornea up (the way
// anterior-segment imaging is read). Tissue moves by re-evaluating the profile.

export const FLOW = { shared: '#1b8fb0', conv: '#0c9a83', uveo: '#8a5cc7' };
export const FLOW_DARK = { shared: '#6fd0ec', conv: '#63dcc0', uveo: '#c6a2f5' };
type Num = { pupilR: number; bow: number; acc: number; lensThickness: number; chamberDepth: number; plateau: number; gap: number; press: number };
const REST: Num = { ...E.ANTERIOR, press: 0 };

export class AnteriorModel {
  root = new THREE.Group(); body = new THREE.Group(); ps: Parts = {}; st = new Eased<Num>(REST, 4.2); flow: Flow | null = null; iridotomy = false; private hiQ = true; private deep = false; private pcMat: Tissue; private pc: THREE.Mesh; private flowKey = ''; flowSpec: ((s: E.AnteriorState) => FlowPath[]) | null = null;
  constructor(o: { cornea?: E.Strip; lens?: boolean; globe?: THREE.Texture | null; state?: Partial<Num> } = {}) {
    this.root.add(this.body); this.body.rotation.z = Math.PI / 2; this.st.set(o.state ?? {}, true); const b = this.body, ps = this.ps, s = this.state();
    buildCoats(b, ps, { arc: HALF, al: 24, retinaMap: o.globe ?? null }); buildNerve(b, ps); buildAnterior(b, ps, { arc: HALF, state: s, cornea: o.cornea }); buildVitreous(b, ps, s, HALF); if (o.lens === false) { ps.lens.visible = false; }
    this.pcMat = tissue({ color: '#e8973a', rough: .9, sss: .6, opacity: .999, bump: 0, polygonOffset: -2 }); this.pcMat.transparent = true; this.pc = new THREE.Mesh(this.pressGeo(s), this.pcMat); this.pc.renderOrder = 2; this.pc.userData.soft = true; this.body.add(this.pc); this.pressFade();
  }
  /** Fade the posterior globe so the anterior segment owns the frame. */
  focus(on: boolean) { this.near = on; setEdge(this.body, on ? 4.9 : -999, on ? 2.4 : -1000); }
  private near = false;
  state(): E.AnteriorState { return this.st.v as unknown as E.AnteriorState; }
  private pressGeo(s: E.AnteriorState) { const c = E.posteriorChamber(s), g = cap(c, HALF.start + HALF.sweep, -1), h = cap(c, HALF.start, 1); const a = new Float32Array([...g.attributes.position.array, ...h.attributes.position.array]), n = new Float32Array([...g.attributes.normal.array, ...h.attributes.normal.array]), k = g.attributes.position.count, r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(a, 3)); r.setAttribute('normal', new THREE.BufferAttribute(n, 3)); r.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(k * 4), 2)); r.setIndex([...g.index!.array, ...[...h.index!.array].map(i => i + k)]); g.dispose(); h.dispose(); return r; }
  private pressFade() { const f = this.st.v.press; this.pc.visible = f > .02; this.pcMat.u.uFade.value = f * .62; }
  set(t: Partial<Num>, o: { iridotomy?: boolean; snap?: boolean } = {}) { const pi = o.iridotomy ?? this.iridotomy, ch = pi !== this.iridotomy; this.iridotomy = pi; this.st.set(t, o.snap); if (ch || o.snap) this.rebuild(1, true); this.refreshFlow(); }
  private rebuild(q: number, all = false) { const s = this.state(), ps = this.ps, k = this.st; buildIris(ps.iris, s, HALF, this.iridotomy, undefined, q); if (all || k.v.acc !== k.to.acc || k.v.lensThickness !== k.to.lensThickness || k.v.chamberDepth !== k.to.chamberDepth || k.v.plateau !== k.to.plateau) { if (ps.lens.visible) buildLens(ps.lens, s, HALF); buildCiliary(ps.ciliary, s, HALF); buildZonules(ps.zonules, s, HALF, s.acc); } this.pc.geometry.dispose(); this.pc.geometry = this.pressGeo(s); this.pressFade(); if (this.near) this.focus(true); }
  /** Only what moves is rebuilt per frame: lens, processes and zonules follow accommodation and depth, not the iris. */
  tick(dt: number) { const { v, to } = this.st; if (v.acc !== to.acc || v.lensThickness !== to.lensThickness || v.chamberDepth !== to.chamberDepth || v.plateau !== to.plateau) this.deep = true; if (this.st.step(dt)) { this.hiQ = false; this.rebuild(.42); this.refreshFlow(); return true; } if (!this.hiQ) { this.rebuild(1, this.deep); this.hiQ = true; this.deep = false; return true; } return false; }
  refreshFlow() { if (!this.flowSpec) return; const spec = this.flowSpec(this.state()), key = JSON.stringify(spec); if (key === this.flowKey) return; this.flowKey = key; if (this.flow) { this.body.remove(this.flow.group); this.flow.group.traverse(o => { const m = o as THREE.Mesh; if (m.geometry) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); } this.flow = new Flow(spec); this.body.add(this.flow.group); }
  /** Section-plane point → world. */
  at(x: number, r: number, side: 1 | -1 = 1, z = .02) { this.root.updateMatrixWorld(true); return this.body.localToWorld(new THREE.Vector3(x, r * side, z)); }
}
export const lift = (p: E.Pt[], side: 1 | -1, z = .16): V3[] => p.map(([x, r]) => [x, r * side, z]);

const N: Record<string, [L10n, string, string, number]> = {
  cornea: [{ id: 'Kornea', en: 'Cornea' }, 'Cornea', 'cornea', 9], limbus: [{ id: 'Limbus', en: 'Limbus' }, 'Limbus corneae', 'sclera', 4], anterior: [{ id: 'Bilik anterior', en: 'Anterior chamber' }, 'Camera anterior', '', 8], posterior: [{ id: 'Bilik posterior', en: 'Posterior chamber' }, 'Camera posterior', '', 8],
  iris: [{ id: 'Iris', en: 'Iris' }, 'Iris', 'iris', 9], root: [{ id: 'Akar iris', en: 'Iris root' }, 'Margo ciliaris', 'iris', 4], pupil: [{ id: 'Pupil', en: 'Pupil' }, 'Pupilla', '', 7], lens: [{ id: 'Lensa', en: 'Lens' }, 'Lens', 'lens', 9], zonules: [{ id: 'Zonula', en: 'Zonules' }, 'Fibrae zonulares', 'zonules', 6],
  ciliary: [{ id: 'Badan siliaris', en: 'Ciliary body' }, 'Corpus ciliare', 'ciliary', 8], processes: [{ id: 'Prosesus siliaris', en: 'Ciliary processes' }, 'Processus ciliares', 'ciliary', 6], tm: [{ id: 'Trabekular meshwork', en: 'Trabecular meshwork' }, 'Reticulum trabeculare', 'trabecular', 8], schlemm: [{ id: 'Kanal Schlemm', en: 'Schlemm’s canal' }, 'Sinus venosus sclerae', 'schlemm', 7], sclera: [{ id: 'Sklera', en: 'Sclera' }, 'Sclera', 'sclera', 4], spur: [{ id: 'Taji sklera', en: 'Scleral spur' }, 'Calcar sclerae', 'sclera', 4],
};
/** Anatomical callouts for the section; `side` −1 places a label on the inferior half (image right). */
export function anteriorLabels(m: AnteriorModel, lang: TeachLang, ids: (keyof typeof N | [keyof typeof N, 1 | -1])[], pane?: number, latin = true): LabelSpec[] {
  const s = m.state(), ir = E.iris(s), mid = (st: E.Strip, i: number): E.Pt => [(st.a[i][0] + st.b[i][0]) / 2, (st.a[i][1] + st.b[i][1]) / 2], mk = E.angleMarks(), pc = E.posteriorChamber(s), ac = E.anteriorChamber(s), pr = E.lensPoles(s), cb = E.ciliary(s);
  const P: Record<string, E.Pt> = { cornea: mid(E.cornea(), 20), limbus: [9.62, 6.12], anterior: mid(ac, 16), posterior: mid(pc, 27), iris: mid(ir, 24), root: mid(ir, 52), pupil: [pr.front + .25, .02], lens: [(pr.front + pr.back) / 2, 1.9], zonules: [7.2, 5.02], ciliary: [7.2, 7.15], processes: [cb.b[14][0], cb.b[14][1] - .32], tm: [8.98, 5.92], schlemm: mk.schlemm, sclera: [6.2, 9.4], spur: [8.62, 6.27] };
  return ids.map(e => { const [k, sd] = Array.isArray(e) ? e : [e, 1 as const]; const [t, l, pick, pr2] = N[k]; return { id: k as string, text: t[lang], sub: latin && lang === 'id' && l !== t.id ? l : undefined, at: m.at(P[k][0], P[k][1], sd, .03), priority: pr2, pick: pick || undefined, side: sd > 0 ? 'left' as const : 'right' as const, pane }; });
}
export const SECTION: V3[] = [[12.6, 0, 0], [11, 4.6, 0], [11, -4.6, 0], [8.4, 7.6, 0], [8.4, -7.6, 0], [4.4, 9.2, 0], [4.4, -9.2, 0]];
/** One angle at higher magnification, used when two panes share the stage. */
export const HALF_SECTION: V3[] = [[12.6, .4, 0], [11.4, 4.6, 0], [9, 7.2, 0], [4.9, 8.7, 0], [4.9, -.6, 0], [12.3, -.6, 0]];
export const sectionFit = (m: AnteriorModel, pts = SECTION) => pts.map(p => { m.root.updateMatrixWorld(true); return m.body.localToWorld(new THREE.Vector3(...p)); });
export const GLOBE: V3[] = [...Array.from({ length: 24 }, (_, i) => { const a = i / 24 * 6.2832; return [-.84 + 12 * Math.cos(a), 12 * Math.sin(a), 0] as V3; }), [12.6, 0, 0], [-17.5, .4, -5]];
