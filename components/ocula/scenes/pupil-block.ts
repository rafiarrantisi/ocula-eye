import * as E from '../../../lib/anatomy/eye';
import { pupilBlockState, irisBow, type CausalStage } from '../../../lib/domain/clinical/pupilBlock';
import { box, type SceneFactory, type SceneInput } from '../engine/host';
import type { FlowPath } from '../engine/parts';
import type { LabelSpec } from '../engine/Stage';
import { AnteriorModel, anteriorLabels, FLOW, FLOW_DARK, GLOBE, HALF_SECTION, lift, sectionFit } from './anterior';

export const blockOf = (p: SceneInput['params']) => pupilBlockState({ stage: Number(p.stage) as CausalStage, iridotomy: Boolean(p.pi), nonPupillaryMechanism: Boolean(p.plateau) });
type Block = ReturnType<typeof blockOf>;
/** Tissue configuration for a causal state (displacements are exaggerated for visibility). */
export const shapeOf = (b: Block, plateau: boolean) => ({ bow: plateau && b.aqueousRoute === 'iridotomy' ? .12 : irisBow(b), gap: b.apposition === 'increased' && b.aqueousRoute !== 'iridotomy' ? .012 : .11, press: b.pressureDifference === 'none' ? 0 : b.irisProfile === 'bombe' ? 1 : .7, plateau: plateau && b.angle === 'narrow-unresolved' ? 1 : 0 });
export function blockFlow(b: Block, col: typeof FLOW) {
  return (s: E.AnteriorState): FlowPath[] => {
    const out: FlowPath[] = [], blocked = b.aqueousRoute === 'impeded-at-pupil', closed = b.trabecularAccess === 'blocked';
    for (const side of [1, -1] as const) {
      const pi = b.aqueousRoute === 'iridotomy' && side === 1, r = E.aqueousRoutes(s, pi ? 'iridotomy' : 'pupil');
      out.push({ points: lift(r.behind, side), color: col.shared, rate: blocked ? .55 : 1.5, count: blocked ? 11 : 8, size: .05, gate: blocked ? .86 : 1 });
      const n = blocked ? (closed ? 2 : 4) : b.aqueousRoute === 'iridotomy' && side === -1 ? 4 : 10, pts = closed ? r.front.slice(0, -4) : r.front;
      out.push({ points: lift(pts, side), color: col.shared, rate: blocked ? .8 : 1.5, count: n, size: .05 });
      if (!closed) out.push({ points: lift(r.conventional.slice(1), side), color: col.conv, rate: 1.3, count: b.trabecularAccess === 'reduced' ? 3 : 6, size: .042 });
    }
    return out;
  };
}

export const create: SceneFactory = async (ctx, first) => {
  const map = await ctx.texture('/fundus/retina-wide.webp'), normal = pupilBlockState({ stage: 0, iridotomy: false, nonPupillaryMechanism: false });
  const A = new AnteriorModel({ globe: map }), B = new AnteriorModel({ globe: map }); let theme = '';
  const col = () => (ctx.theme() === 'dark' ? FLOW_DARK : FLOW); A.flowSpec = blockFlow(normal, col()); A.refreshFlow();
  const both = (i: SceneInput) => Boolean(i.params.compare);
  return {
    overlay: true,
    update(i, prev) { const b = blockOf(i.params); if (theme !== ctx.theme()) { theme = ctx.theme(); A.flowSpec = blockFlow(normal, col()); A.refreshFlow(); } B.flowSpec = blockFlow(b, col()); B.set(shapeOf(b, Boolean(i.params.plateau)), { iridotomy: Boolean(i.params.pi), snap: !prev || ctx.reduced }); A.focus(i.step > 0); B.focus(i.step > 0); },
    panes: i => ({ panes: both(i) ? [{ root: A.root }, { root: B.root }] : [{ root: B.root }], mode: both(i) ? 'side' : 'single' }),
    bounds: i => (i.step === 0 ? box([-13, -20, -13], [13, 13, 2]) : box([-9, 3, -8], [9, 13, 1])),
    fit: i => (i.step === 0 ? { points: sectionFit(B, GLOBE), dir: [.42, .22, 1], margin: .02, key: 'globe' } : { points: sectionFit(B, both(i) ? HALF_SECTION : undefined), dir: [0, .16, 1], margin: .03, gutter: 'left', key: `section:${both(i)}` }),
    labels: i => {
      const L = i.lang, id = L === 'id', b = blockOf(i.params);
      if (i.step === 0) return anteriorLabels(B, L, ['cornea', 'iris', 'ciliary', ['lens', -1], ['tm', -1], ['sclera', -1]]);
      const base = (m: AnteriorModel, pane?: number): LabelSpec[] => anteriorLabels(m, L, pane === undefined ? ['cornea', 'iris', 'ciliary', 'zonules', 'processes', 'limbus', ['anterior', -1], ['tm', -1], ['schlemm', -1], ['posterior', -1], ['lens', -1], ['spur', -1], ['pupil', -1]] : ['cornea', 'iris', 'tm', 'posterior', 'ciliary', 'lens'], pane, false);
      const hide = (l: LabelSpec[]) => (i.step === 1 && !i.revealed ? l.map(x => (x.id === 'pupil' ? { ...x, text: '3 ?', sub: undefined, priority: 9 } : x)) : l);
      const ev = (m: AnteriorModel, pane?: number): LabelSpec[] => { const s = m.state(), out: LabelSpec[] = [], ir = E.iris(s); const push = (k: string, t: string, x: number, r: number, sd: 1 | -1, tone: 'lesion' | 'flow' = 'lesion') => { const side = pane === undefined ? sd : 1; out.push({ id: k, text: t, at: m.at(x, r, side, .05), priority: 10, tone, side: side > 0 ? 'left' : 'right', pane, always: true }); };
        if (b.aqueousRoute === 'impeded-at-pupil') push('ev-pupil', id ? 'Aliran terhambat di pupil' : 'Flow impeded at the pupil', E.lensFrontX(s.pupilR + .1, s) + .05, s.pupilR + .1, 1);
        if (b.pressureDifference !== 'none') { const pc = E.posteriorChamber(s); push('ev-press', id ? 'Tekanan posterior > anterior' : 'Posterior > anterior pressure', (pc.a[24][0] + pc.b[24][0]) / 2, pc.a[24][1], -1); }
        if (b.angle === 'closed') push('ev-angle', id ? 'Sudut tertutup iris' : 'Angle closed by iris', 8.95, 5.72, -1); if (b.angle === 'narrowing') push('ev-angle', id ? 'Sudut menyempit' : 'Angle narrowing', 8.95, 5.72, -1); if (b.angle === 'narrow-unresolved') push('ev-angle', id ? 'Sudut tetap sempit' : 'Angle still narrow', 8.95, 5.72, -1);
        if (b.aqueousRoute === 'iridotomy') { const k = Math.round(.822 * 56); push('ev-pi', id ? 'Iridotomi perifer' : 'Peripheral iridotomy', (ir.a[k][0] + ir.b[k][0]) / 2, ir.a[k][1], 1, 'flow'); } return out; };
      if (both(i)) return [...base(A, 0), ...base(B, 1).filter(l => !(l.id === 'tm' && b.angle !== 'open') && !(l.id === 'posterior' && b.pressureDifference !== 'none')), ...ev(B, 1)];
      return hide([...base(B).filter(l => i.step < 2 || (!(l.id === 'tm' && b.angle !== 'open') && !(l.id === 'posterior' && b.pressureDifference !== 'none') && !(l.id === 'pupil' && b.aqueousRoute !== 'pupil'))), ...(i.step >= 2 && i.revealed ? ev(B) : [])]);
    },
    tick: dt => { const m = B.tick(dt); if (m) ctx.relabel(); return m; },
    overlayTick: (dt, i) => { B.flow?.step(dt); if (both(i)) A.flow?.step(dt); return true; },
  };
};
