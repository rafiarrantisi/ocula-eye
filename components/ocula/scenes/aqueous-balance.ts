import * as E from '../../../lib/anatomy/eye';
import { evaluateAqueous } from '../../../lib/domain/simulation/aqueous';
import { box, type SceneFactory, type SceneInput } from '../engine/host';
import type { FlowPath } from '../engine/parts';
import { AnteriorModel, anteriorLabels, FLOW, FLOW_DARK, lift, sectionFit } from './anterior';

export const create: SceneFactory = async (ctx) => {
  const m = new AnteriorModel({ globe: await ctx.texture('/fundus/retina-wide.webp') }); m.focus(true); let key = '';
  // particle spacing is proportional to the computed flow on each branch
  const spec = (i: SceneInput) => (s: E.AnteriorState): FlowPath[] => { const r = evaluateAqueous({ F: Number(i.params.F), C: Number(i.params.C), U: Number(i.params.U), Pv: 9 }), c = ctx.theme() === 'dark' ? FLOW_DARK : FLOW; if (!r.ok) return []; const F = Number(i.params.F), n = (q: number, k: number) => Math.max(q > 0 ? 1 : 0, Math.round(q * k)); return ([1, -1] as const).flatMap(d => { const p = E.aqueousRoutes(s); return [{ points: lift(p.behind, d), color: c.shared, rate: 1.4, count: n(F, 3.6), size: .05 }, { points: lift(p.front, d), color: c.shared, rate: 1.4, count: n(F, 4.4), size: .05 }, { points: lift(p.conventional.slice(1), d), color: c.conv, rate: 1.2, count: n(r.state.qConv, 3), size: .05 }, { points: lift(p.uveoscleral, d), color: c.uveo, rate: 1.0, count: n(r.state.qU, 11), size: .05 }].filter(x => x.count > 0); }); };
  return {
    overlay: true, update(i) { const k = JSON.stringify([i.params, ctx.theme()]); if (k !== key) { key = k; m.flowSpec = spec(i); m.refreshFlow(); } }, panes: () => ({ panes: [{ root: m.root }] }), bounds: () => box([-9, 3, -8], [9, 13, 1]), fit: () => ({ points: sectionFit(m), dir: [0, .16, 1], margin: .03, key: 'section' }),
    labels: i => { const id = i.lang === 'id'; return [...anteriorLabels(m, i.lang, ['cornea', 'iris', 'processes', 'ciliary', 'zonules', ['anterior', -1], ['tm', -1], ['schlemm', -1], ['lens', -1], ['posterior', -1]]), { id: 'conv', text: id ? 'Jalur konvensional' : 'Conventional route', at: m.at(9.5, 6.86, 1, .2), priority: 9, tone: 'flow' as const, side: 'left' as const, always: true }, { id: 'uveo', text: id ? 'Jalur uveosklera' : 'Uveoscleral route', at: m.at(6.5, 8.25, -1, .2), priority: 9, tone: 'flow' as const, side: 'right' as const, always: true }]; },
    overlayTick(dt) { m.flow?.step(dt); return true; },
  };
};
