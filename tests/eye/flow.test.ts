import { readFileSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { bolus, decodeNetwork, DYE, dropout, dyeAt, dyeIn, dyeTable, FLOW, LANES, leakAt, NO_FLOW, occludedNode, occlusionFromParams, perfusionSampler, phaseAt, sampleCells, solveFlow, viscosity, conductance, type FlowState, type VesselTree } from '../../lib/domain/eye/flow.ts';

const FILE = 'public/models/retina-flow.bin', net = decodeNetwork(new Uint8Array(gunzipSync(readFileSync(FILE)))), open = solveFlow(net), table = dyeTable();
const near = (t: VesselTree, x: number, y: number, r = 0) => { let b = 0, d = 1e9; for (let i = 0; i < t.n; i++) { const e = t.radius[i] < r ? 1e9 : Math.hypot(t.x[i] - x, t.y[i] - y); if (e < d) { d = e; b = i; } } return b; };
const speed = (t: VesselTree, q: Float32Array, mm: number, tol: number) => { const v: number[] = []; for (let i = 0; i < t.n; i++) if (Math.abs(2 * t.radius[i] - mm) < tol && Math.hypot(t.x[i] - 1.5, t.y[i]) < 8) v.push(q[i] / (Math.PI * t.radius[i] ** 2)); return v.reduce((a, b) => a + b, 0) / v.length; };
const share = (s: FlowState, limit: number, base = open) => { let n = 0, m = 0; for (let i = 0; i < net.cells.n; i++) if (Math.hypot(net.cells.x[i] - 1.55, net.cells.y[i] - .1) < 7.9) { n++; if (s.cellFlow[i] < limit * base.cellFlow[i]) m++; } return m / n; };

describe('retinal flow network', () => {
  it('is small enough to load with the topic', () => { expect(statSync(FILE).size).toBeLessThan(40_000); expect(net.artery.n + net.vein.n).toBeGreaterThan(8000); });
  it('uses the published viscosity law and Poiseuille resistance', () => {
    // hand calculation at d = 10 µm, haematocrit .45: μ* = 6e^−.85 + 3.2 − 2.44e^(−.06·10^.645)
    const m = 6 * Math.exp(-.85) + 3.2 - 2.44 * Math.exp(-.06 * 10 ** .645), k = (10 / 8.9) ** 2; expect(viscosity(10)).toBeCloseTo(.001 * (1 + (m - 1) * k) * k, 9);
    expect(viscosity(8)).toBeGreaterThan(viscosity(40)); expect(conductance(.02, 1) / conductance(.01, 1)).toBeGreaterThan(16);
  });
  it('conserves blood: what enters the disc leaves it, and every cell drains what it receives', () => {
    const roots = (t: VesselTree, q: Float32Array) => { let s = 0; for (let i = 0; i < t.n; i++) if (t.parent[i] < 0) s += q[i]; return s; }; expect(roots(net.artery, open.flow.artery)).toBeCloseTo(open.total, 5); expect(roots(net.vein, open.flow.vein)).toBeCloseTo(open.total, 5);
  });
  it('meets measured pressure, total flow and calibre', () => {
    expect(open.total * 60).toBeGreaterThan(33); expect(open.total * 60).toBeLessThan(41); let p = 0, q = 0; open.pressure.cell.forEach((v, i) => { p += v * open.cellFlow[i]; q += open.cellFlow[i]; }); expect(p / q).toBeGreaterThan(24.25); expect(p / q).toBeLessThan(32);
    // Goldenberg 2013 measured the temporal vessels 1.44 mm from the disc margin: 123 ± 13 and 138 ± 14 µm
    const margin = (x: number, y: number) => { const dx = x - 4.5, dy = y - .35; return Math.hypot(dx, dy) * (1 - 1 / Math.hypot(dx / .88, dy / .96)); }, widest = (t: VesselTree, up: boolean) => { let d = 0; for (let i = 0; i < t.n; i++) { const p = t.parent[i]; if (p >= 0 && t.x[i] < 4.6 && (t.y[i] > 0) === up && (margin(t.x[p], t.y[p]) - 1.44) * (margin(t.x[i], t.y[i]) - 1.44) <= 0) d = Math.max(d, 2000 * t.radius[i]); } return d; };
    for (const up of [true, false]) { expect(Math.abs(widest(net.artery, up) - 123)).toBeLessThan(13.5 * 1.2); expect(Math.abs(widest(net.vein, up) - 138)).toBeLessThan(13.9); }
  });
  it('predicts blood speed in vessels it was not fitted to (Tracey 2019, within one standard deviation)', () => { const a = speed(net.artery, open.flow.artery, .0431, .0066), v = speed(net.vein, open.flow.vein, .0459, .008); expect(Math.abs(a - 7.17)).toBeLessThan(2.6); expect(Math.abs(v - 6.05)).toBeLessThan(1.96); });
  it('is deterministic', () => { expect(solveFlow(net).total).toBe(open.total); });
  it('the closed form for a block equals a full solve of the narrowed network', () => {
    for (const o of [{ site: 'brao', narrowing: .8 }, { site: 'brvo' }, { site: 'crao', narrowing: .85 }, { site: 'crvo', narrowing: .9 }, { site: 'pick', at: 2094, narrowing: .95 }] as const) { const fast = solveFlow(net, o), full = solveFlow(net, o, { ...FLOW, direct: true }); let d = 0; fast.pressure.cell.forEach((v, i) => { d = Math.max(d, Math.abs(v - full.pressure.cell[i])); }); expect(d, o.site).toBeLessThan(.02); expect(fast.total).toBeCloseTo(full.total, 4); }
  }, 30_000);
});

describe('dye passage', () => {
  const a = near(net.artery, 3.4, 2.7, .03), v = near(net.vein, 3.0, 3.0, .05), curve = (f: (t: number) => number) => Array.from({ length: 900 }, (_, i) => f(9 + i * .05)), first = (c: number[]) => 9 + .05 * c.findIndex(x => x > .05 * Math.max(...c));
  it('arteriovenous passage time lies near the measured 1.45 s', () => { const t = first(curve(s => dyeIn(open, table, 'vein', v, s))) - first(curve(s => dyeIn(open, table, 'artery', a, s))); expect(t).toBeGreaterThan(1); expect(t).toBeLessThan(2.1); });
  it('veins fill from the walls: the outer lanes are reached before the middle ones', () => { const l = Array.from({ length: LANES }, (_, k) => open.laneTime[v * LANES + k]); expect(Math.min(l[0], l[LANES - 1])).toBeLessThan(Math.min(l[3], l[4])); });
  it('blood reaches an artery later the further it is from the disc (end arterioles may be reached first from neighbouring capillaries)', () => { for (let i = 0; i < net.artery.n; i++) { const p = net.artery.parent[i]; if (p >= 0 && net.artery.radius[i] > .0125) expect(open.onset.artery[i]).toBeGreaterThanOrEqual(open.onset.artery[p] - 1e-4); } });
  it('phases follow the clinical order', () => { const seen: string[] = []; for (let t = 5; t < 600; t += .1) { const p = phaseAt(open, v, t); if (seen.at(-1) !== p) seen.push(p); } expect(seen).toEqual(['before', 'choroidal', 'arterial', 'arteriovenous', 'venous', 'late']); });
  it('the lookup table equals direct mixing of the bolus and keeps the amount of dye', () => {
    const direct = (u: number, m: number) => { const th = m / 2, n = 4000, h = u / n; let s = 0; for (let i = 0; i < n; i++) { const w = (i + .5) * h; s += bolus(u - w) * w / th ** 2 * Math.exp(-w / th) * h; } return s; };
    for (const [u, m] of [[3, 1], [6, 3], [12, 6], [40, 2]]) expect(dyeAt(table, u, m)).toBeCloseTo(direct(u, m), 1); expect(dyeAt(table, -1, 1)).toBe(0);
  });
});

describe('occlusion', () => {
  it('a branch artery block starves its own territory and little else', () => { const s = solveFlow(net, { site: 'brao' }), f = perfusionSampler(net, s, open); expect(f(-2.4, 2.6)).toBeLessThan(.25); expect(f(-2.2, -3)).toBeGreaterThan(.9); expect(f(7, 1)).toBeGreaterThan(.9); const lost = share(s, .3); expect(lost).toBeGreaterThan(.1); expect(lost).toBeLessThan(.4); });
  it('narrowing matters little until it is severe', () => { const s = (n: number) => perfusionSampler(net, solveFlow(net, { site: 'brao', narrowing: n }), open)(-2.4, 2.6); expect(s(.5)).toBeGreaterThan(.85); expect(s(.9)).toBeLessThan(.5); expect(s(.7)).toBeGreaterThan(s(.8)); });
  it('a central artery block stops retinal flow; a cilioretinal artery spares the fovea', () => {
    const s = solveFlow(net, { site: 'crao' }); expect(s.total / open.total).toBeLessThan(.01); expect(share(s, .05)).toBeGreaterThan(.99); const base = solveFlow(net, { site: 'none', cilio: true }), c = perfusionSampler(net, solveFlow(net, { site: 'crao', cilio: true }), base); expect(c(1, .5)).toBeGreaterThan(.4); expect(c(-4, 3)).toBeLessThan(.1);
  });
  it('a vein block raises capillary pressure upstream, an artery block lowers it', () => {
    const at = (s: FlowState, x: number, y: number) => sampleCells(net, s.pressure.cell, x, y) - sampleCells(net, open.pressure.cell, x, y); expect(at(solveFlow(net, { site: 'brvo' }), -2.2, 3.1)).toBeGreaterThan(3); expect(at(solveFlow(net, { site: 'brao' }), -2.4, 2.6)).toBeLessThan(-2); const c = solveFlow(net, { site: 'crvo', narrowing: .9 }); for (const [x, y] of [[-3, 3], [-3, -3], [7, 3], [7, -3]]) expect(at(c, x, y)).toBeGreaterThan(5);
  });
  it('capillary dropout removes exactly the stated share of the bed', () => { for (const k of [.1, .25, .5]) { const d = dropout(net.cells, k); let lost = 0, all = 0; for (let i = 0; i < net.cells.n; i++) if (Math.hypot(net.cells.x[i], net.cells.y[i]) < 9) { all += net.cells.density[i]; lost += d[i] * net.cells.density[i]; } expect(lost / all).toBeCloseTo(k, 1); } expect(perfusionSampler(net, solveFlow(net, { site: 'none', dropout: .25 }), open)(0, 0)).toBeGreaterThan(.8); });
  it('reads scene parameters and ignores a picked vessel that does not exist', () => { expect(occlusionFromParams({ occ: 'brvo', deg: 80 })).toMatchObject({ site: 'brvo', narrowing: .8 }); expect(occlusionFromParams({ occ: 'nope' }).site).toBe('none'); expect(occludedNode(net, { site: 'pick', at: 99999 })).toBeNull(); expect(occludedNode(net, { site: 'pick', at: -5 })).toEqual({ tree: 'vein', node: 4 }); expect(occludedNode(net, { site: 'crao', narrowing: 0 })).toBeNull(); });
});

describe('leakage', () => {
  it('spreads and dims at its centre only by diffusion, supply and return', () => {
    const half = (t: number) => { let r = 0; while (leakAt(r, t) > leakAt(0, t) / 2) r += .005; return r; }; expect(half(300)).toBeGreaterThan(half(60) * 1.2); expect(leakAt(.3, 5)).toBe(0);
    // mass balance: ∫C dA must equal the supply of the Gaussian source minus what returned to the blood
    const t = 120, w = .11, T = t - DYE.armRetina; let m = 0; for (let r = .005; r < 4; r += .01) m += leakAt(r, t) * 2 * Math.PI * r * .01; let q = 0; const n = 4000; for (let i = 0; i < n; i++) { const s = (i + .5) * T / n; q += bolus(s) * Math.exp(-DYE.backflow * (T - s)) * T / n; } q *= DYE.tissueFlow * (DYE.focal - DYE.extraction.healthy) * 2 * Math.PI * w * w; expect(m / q).toBeCloseTo(1, 1);
  });
  it('needs flow: no blood, no leak', () => { expect(leakAt(0, 120, .11, 0)).toBe(0); expect(NO_FLOW).toBeGreaterThan(700); expect(FLOW.murray).toBe(2.75); });
  it('a central vein occlusion slows the circulation but never stops it', () => {
    const s = solveFlow(net, occlusionFromParams({ occ: 'crvo', deg: 100 })); expect(s.total / open.total).toBeGreaterThan(.25); expect(s.total / open.total).toBeLessThan(.6);
  });
});
