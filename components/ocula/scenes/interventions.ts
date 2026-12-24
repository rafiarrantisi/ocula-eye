import * as THREE from 'three';
import * as E from '../../../lib/anatomy/eye';
import { pupilBlockState } from '../../../lib/domain/clinical/pupilBlock';
import { box, type SceneFactory, type SceneInput } from '../engine/host';
import { HALF, type FlowPath } from '../engine/parts';
import { cap, merge, revolve, surface, tube, type V3 } from '../engine/geometry';
import { C, tissue } from '../engine/materials';
import type { LabelSpec } from '../engine/Stage';
import { AnteriorModel, anteriorLabels, FLOW, FLOW_DARK, HALF_SECTION, lift, sectionFit } from './anterior';
import { blockFlow } from './pupil-block';

export const create: SceneFactory = async ctx => {
  const map = await ctx.texture('/fundus/retina-wide.webp'), models: Partial<Record<number, AnteriorModel>> = {}, col = () => (ctx.theme() === 'dark' ? FLOW_DARK : FLOW); let theme = '';
  function drugs() { const m = new AnteriorModel({ globe: map }); m.focus(true); return m; }
  function lpi() { const m = new AnteriorModel({ globe: map }); m.focus(true); m.set({ gap: .11 }, { iridotomy: true, snap: true }); return m; }
  function iol() { // foldable lens in the capsular bag; the anterior capsule keeps a central opening
    const m = new AnteriorModel({ globe: map, lens: false, state: { chamberDepth: 3.35 } }); m.focus(true); const L = E.lens(E.ANTERIOR), xm = 6.55, bagA: E.Pt[] = [], bagB: E.Pt[] = []; for (let k = 0; k <= 40; k++) { const t = k / 40, r = 2.55 + (E.EYE.lensR - 2.55) * t; bagA.push([xm + .62 * Math.sqrt(Math.max(0, 1 - ((r - 2.4) / 2.2) ** 2)) + .04, r]); } for (let k = 0; k <= 60; k++) { const r = E.EYE.lensR * k / 60; bagB.push([xm - .82 * Math.sqrt(Math.max(0, 1 - (r / E.EYE.lensR) ** 2)) ** .7, r]); }
    const bag = tissue({ color: '#e9dfb8', glass: .85, rough: .25, sss: .2, double: true }), g = new THREE.Group(); m.body.add(g); const put = (geo: THREE.BufferGeometry, mat: THREE.Material, id: string, o = 4) => { const x = new THREE.Mesh(geo, mat); x.userData.id = id; x.userData.soft = o > 3; x.renderOrder = o; g.add(x); return x; }; put(revolve(bagA, HALF, -1), bag, 'capsule'); put(revolve(bagB, HALF, 1), bag, 'capsule');
    const edge = tissue({ color: '#c9b878', rough: .4 }), line = (p: E.Pt[], s: 1 | -1) => tube(p.map(([x, r]) => [x, r * s, .015] as V3), .045, 6, 60); put(merge([line(bagA, 1), line(bagA, -1), line(bagB, 1), line(bagB, -1)]), edge, 'capsule', 1);
    const R = 3.0, h = .52, prof: E.Strip = { a: [], b: [] }; for (let k = 0; k <= 40; k++) { const r = R * k / 40, d = 1 - (r / R) ** 2; prof.a.push([xm + .08 + h * d + .07, r]); prof.b.push([xm + .08 - h * d - .07, r]); } const optic = tissue({ color: '#8fc4dc', color2: '#a9d6ea', mix: .4, opacity: .82, rough: .08, sss: .25, sssColor: '#bfe6f5', bump: 0, env: 1.6 }); put(merge([revolve(prof.a, HALF, -1), revolve(prof.b, HALF, 1), cap(prof, Math.PI, 1, 6), cap(prof, 2 * Math.PI, -1, 6)]), optic, 'iol', 3);
    const haptic = (s: 1 | -1) => tube(Array.from({ length: 14 }, (_, k) => { const t = k / 13, a = s > 0 ? Math.PI + .10 + t * 1.3 : 2 * Math.PI - .10 - t * 1.3, r = 2.95 + 1.42 * Math.sin(t * Math.PI * .5); return [xm + .08, r * Math.cos(a), r * Math.sin(a)] as V3; }), .10, 8, 40); put(merge([haptic(1), haptic(-1)]), tissue({ color: '#5a9fc0', rough: .2, sss: .3 }), 'iol', 2); void L; return m;
  }
  function filter() { // a new route under a scleral flap into a conjunctival bleb
    const m = new AnteriorModel({ globe: map }); m.focus(true); const g = m.body, dome = (r0: number) => surface((u, v) => { const t = .52 + .30 * u, th = 2 * Math.PI - (.5 * v), s = Math.max(0, Math.sin(Math.PI * u)) ** .7 * Math.max(0, Math.cos(v * Math.PI / 2)) ** .5, R = 12.05 + r0 + .95 * s; return [E.EYE.globeC + R * Math.cos(t), R * Math.sin(t) * Math.cos(th), R * Math.sin(t) * Math.sin(th)]; }, 40, 30, true); const x = new THREE.Mesh(dome(0), tissue({ color: '#eac7be', color2: '#dcaca2', mix: .6, glass: .75, rough: .18, sss: .4, double: true })); x.userData.id = 'bleb'; x.userData.soft = true; x.renderOrder = 7; g.add(x);
    const rimA: V3[] = Array.from({ length: 30 }, (_, k) => { const u = k / 29, t = .52 + .30 * u, R = 12.05 + .95 * Math.max(0, Math.sin(Math.PI * u)) ** .7; return [E.EYE.globeC + R * Math.cos(t), R * Math.sin(t), .02]; }); const e = new THREE.Mesh(tube(rimA, .07, 6, 60), tissue({ color: '#d79a90', rough: .4 })); e.userData.id = 'bleb'; g.add(e);
    const ch = new THREE.Mesh(tube([[8.95, 5.75, .03], [9.15, 6.1, .03], [8.95, 6.55, .03], [8.55, 7.15, .03]], .17, 10, 30), tissue({ color: '#2c6f8c', rough: .4 })); ch.userData.id = 'fistula'; g.add(ch); return m;
  }
  const make = [drugs, lpi, iol, filter];
  const flows = (i: SceneInput) => (s: E.AnteriorState): FlowPath[] => { const c = col(); if (i.step === 1) return blockFlow(pupilBlockState({ stage: 3, iridotomy: true, nonPupillaryMechanism: false }), c)(s); return ([1, -1] as const).flatMap(d => { const p = E.aqueousRoutes(s), base: FlowPath[] = [{ points: lift(p.front, d), color: c.shared, rate: 1.4, count: 9, size: .05 }]; if (i.step !== 2) base.push({ points: lift(p.behind, d), color: c.shared, rate: i.step === 0 ? .8 : 1.4, count: i.step === 0 ? 5 : 8, size: .05 }); if (i.step === 0) base.push({ points: lift(p.uveoscleral, d), color: c.uveo, rate: 1.5, count: 15, size: .06 }, { points: lift(p.conventional.slice(1), d), color: c.conv, rate: 1.2, count: 4, size: .045 }); if (i.step === 3 && d === 1) base.push({ points: [[9.3, 5.1, .16], [9.0, 5.8, .16], [9.1, 6.2, .16], [8.8, 6.7, .2], [8.65, 7.2, .2], [8.35, 7.75, .2], [7.8, 8.35, .2]], color: c.uveo, rate: 1.4, count: 11, size: .06 }); return base; }); };
  return {
    overlay: true,
    update(i, prev) { const m = (models[i.step] ??= make[i.step]()); if (!prev || prev.step !== i.step || theme !== ctx.theme()) { theme = ctx.theme(); m.flowSpec = flows(i); m.refreshFlow(); } },
    panes: i => ({ panes: [{ root: models[i.step]!.root }] }), bounds: () => box([-10, 3, -8], [9, 14, 1]), fit: i => ({ points: sectionFit(models[i.step]!, i.step === 1 || i.step === 3 ? [...HALF_SECTION, [4.9, -2.5, 0]] : undefined), dir: i.step === 2 ? [.12, .5, 1] : [0, .16, 1], margin: i.step === 0 ? .14 : .03, key: `s${i.step}` }),
    labels(i) {
      const m = models[i.step]!, id = i.lang === 'id', L = (k: string, a: string, b: string, p: THREE.Vector3, side: 'left' | 'right', o: Partial<LabelSpec> = {}): LabelSpec => ({ id: k, text: id ? a : b, at: p, priority: 9, side, always: true, ...o }), s = m.state(), pr = E.ciliary(s).b[14];
      if (i.step === 0) return [...anteriorLabels(m, i.lang, ['iris', ['lens', -1], ['tm', -1]]), L('beta', 'Produksi turun: penyekat beta, penghambat karbonat anhidrase', 'Less production: beta-blockers, carbonic anhydrase inhibitors', m.at(pr[0], pr[1] - .4, 1, .05), 'left', { tone: 'flow' }), L('pg', 'Aliran uveosklera naik: analog prostaglandin', 'More uveoscleral outflow: prostaglandin analogues', m.at(6.5, 8.25, -1, .2), 'right', { tone: 'flow' })];
      if (i.step === 1) { const ir = E.iris(s), k = Math.round(.822 * 56); return [...anteriorLabels(m, i.lang, ['cornea', 'tm', 'posterior', 'lens']), L('pi', 'Lubang di iris perifer', 'Opening in the peripheral iris', m.at((ir.a[k][0] + ir.b[k][0]) / 2, ir.a[k][1], 1, .05), 'left', { tone: 'flow', priority: 11 })]; }
      if (i.step === 2) return [...anteriorLabels(m, i.lang, ['cornea', 'iris', ['zonules', -1], ['ciliary', -1]]), L('iol', 'Lensa tanam lipat', 'Foldable intraocular lens', m.at(6.7, 1.6, -1, .05), 'right', { tone: 'flow' }), L('bag', 'Kantong kapsul dipertahankan', 'Capsular bag retained', m.at(5.95, 2.6, 1, .05), 'left'), L('rhexis', 'Bukaan kapsul anterior', 'Anterior capsule opening', m.at(7.18, 2.58, 1, .05), 'left', { priority: 7 })];
      return [...anteriorLabels(m, i.lang, ['iris', 'ciliary', 'tm']), L('fist', 'Jalur baru menembus sklera', 'New channel through the sclera', m.at(9.0, 6.5, 1, .2), 'left', { tone: 'flow' }), L('bleb', 'Bleb di bawah konjungtiva', 'Bleb beneath the conjunctiva', m.at(8.5, 7.95, 1, .1), 'left', { tone: 'flow' })];
    },
    overlayTick(dt, i) { models[i.step]?.flow?.step(dt); return true; },
    dispose() { for (const m of Object.values(models)) m?.root.traverse(o => { const x = o as THREE.Mesh; x.geometry?.dispose(); (x.material as THREE.Material | undefined)?.dispose?.(); }); }, 
  };
};
void C;
