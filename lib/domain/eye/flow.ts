// Blood flow and dye transport in the synthetic retinal circulation (right eye).
//
// The vessels painted on the fundus are kept as two trees. Between them lies a
// sheet of capillaries, divided into square cells: each cell is fed by the
// nearest small arteries, drained by the nearest small veins and joined to its
// neighbours. Pressures follow from conservation of flow at every node, so an
// occlusion is nothing but a narrowed segment: the territory that loses its
// supply is solved, never drawn.
//
// Units: mm, seconds, mmHg, mm³/s (= µL/s). Pure functions, no DOM, no Three.js.
import type { ParamValues } from '../teach/sceneState.ts';

/* ── constants; every number names its source or says that it is assumed ── */
export const FLOW = Object.freeze({
  /** Lumen radii of the largest branch (mm). 1.44 mm from the disc margin the temporal vessels then measure 109–118 and 141 µm; Goldenberg 2013 found 123 ± 13 and 138 ± 14. */
  trunk: { artery: .0785, vein: .078 },
  /** Width of the visible blood column on the fundus plates relative to that lumen. */
  drawn: { artery: .060 / .0785, vein: 1 },
  /** Parent and daughter calibres: r^m adds up at a fork. Riva 1985 measured flow ∝ D^2.76 (arteries) and D^2.84 (veins). */
  murray: 2.75,
  /** Pressure at the disc before the branches and after them, and far up- and downstream (mmHg). Guidoboni 2014, Table 3. */
  pIn: 62.22, pDiscArtery: 40.19, pCapillary: 28.13, pDiscVein: 20.01, pOut: 14,
  /** Control retinal blood flow, mm³/s (40.9 µL/min). Guidoboni 2014; Szegedi 2020 measured 38–41 µL/min. */
  flow: .68178,
  /** Smallest lumen radius of a vessel that is still drawn (mm): assumed. */
  arteriole: .0085,
  /** Plasma viscosity, Pa·s, and capillary lumen, mm (An 2021, control eyes). */
  plasma: .001, capillary: .0076,
  /** Capillary counts by eccentricity (mm), used as relative density only. An 2021. */
  density: [[0, 127.6], [1, 127.6], [3, 119.8], [6, 88.4], [9, 57.1]] as const,
  /** Capillary length per area in the 3 mm ring, mm/mm²: 119.8 capillaries crossing a 3 × 3 grid of 1.24 mm, read as eight lines, times π/2. */
  capillaryLength: 119.8 / (8 * 1.24) * Math.PI / 2,
  /** Fastest capillary path relative to the mean transit time of a cell: set so the arteriovenous passage time is met. */
  fastest: .35,
  /** Exchange conductance per area between a cell and its arteries / veins, mm³/s/mmHg/mm²: solved once so that `flow` and `pCapillary` are met. */
  supply: 3e-4, drain: 2.5e-3,
  /** Resistance of the short stretch of the central artery / vein inside the lamina, where a central block sits, mmHg·s/mm³. Guidoboni 2014, Table 2 with the 2015 erratum (the vein was printed 100 times too large). */
  laminar: { artery: .196, vein: .0615 },
  /** Length of a block in a branch, mm: assumed. */ block: .5,
});
const PA = 133.322;

/** Apparent viscosity of blood (Pa·s) in a vessel of diameter d µm at haematocrit .45: the in vivo law of Pries et al. 1994. */
export function viscosity(d: number): number {
  const m = 6 * Math.exp(-.085 * d) + 3.2 - 2.44 * Math.exp(-.06 * d ** .645), k = (d / (d - 1.1)) ** 2; return FLOW.plasma * (1 + (m - 1) * k) * k;
}
/** Poiseuille conductance of a tube, mm³/s per mmHg; radius and length in mm. */
export const conductance = (r: number, length: number): number => Math.PI * (2 * r) ** 4 / (128 * viscosity(2000 * r) * length) * PA;

/* ── network ── */
export interface VesselTree {
  n: number; x: Float32Array; y: Float32Array; /** Node nearer the disc; −1 at the disc. */ parent: Int32Array; /** Lumen radius of the segment towards the parent (mm). */ radius: Float32Array; /** Radius of the visible blood column on the plates (mm). */ drawn: Float32Array;
  /** Length of that segment (mm). */ length: Float32Array; /** Branch each node belongs to; branches are runs of consecutive nodes. */ branch: Int32Array; start: Int32Array; count: Int32Array;
}
export interface CellGrid { step: number; nx: number; ny: number; x0: number; y0: number; n: number; /** Grid position → cell, or −1 outside the capillary bed. */ at: Int32Array; x: Float32Array; y: Float32Array; density: Float32Array }
interface Links { from: Int32Array; to: Int32Array; share: Float32Array }
export interface FlowNetwork { artery: VesselTree; vein: VesselTree; cilio: VesselTree; cells: CellGrid; /** Cell ↔ vessel links; node ids are local to their tree. */ supply: Links; supplyWithCilio: Links; drain: Links; crossings: Crossing[]; sites: Record<'brao' | 'brvo', number> }
export interface Crossing { x: number; y: number; artery: number; vein: number; calibre: number }

interface Header { q: number; trees: { name: string; n: number; parent: number[]; len: number[] }[] }
/** Reads the unzipped asset written by scripts/assets/retina_flow.py. */
export function decodeNetwork(bytes: Uint8Array): FlowNetwork {
  const hl = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + hl))) as Header; let o = 4 + hl; const trees: VesselTree[] = [];
  const plane = (n: number, q: number) => { const out = new Float32Array(n); let d = 0, v = 0; for (let i = 0; i < n; i++) { const z = bytes[o + i] | (bytes[o + n + i] << 8); d += (z >>> 1) ^ -(z & 1); v += d; out[i] = v * q; } o += 2 * n; return out; };
  for (const t of head.trees) {
    const x = plane(t.n, head.q), y = plane(t.n, head.q), parent = new Int32Array(t.n), branch = new Int32Array(t.n), start = new Int32Array(t.len.length), count = Int32Array.from(t.len); let k = 0;
    t.len.forEach((n, b) => { start[b] = k; for (let i = 0; i < n; i++, k++) { parent[k] = i ? k - 1 : t.parent[b]; branch[k] = b; } });
    trees.push(calibrate({ n: t.n, x, y, parent, branch, start, count, radius: new Float32Array(t.n), drawn: new Float32Array(t.n), length: new Float32Array(t.n) }, t.name === 'vein' ? FLOW.trunk.vein : t.name === 'cilio' ? .038 : FLOW.trunk.artery, t.name === 'vein' ? FLOW.drawn.vein : FLOW.drawn.artery));
  }
  return assemble(trees[0], trees[1], trees[2]);
}
/** First calibres and lengths, from the number of branches downstream as on the plates. */
function calibrate(t: VesselTree, trunk: number, column: number): VesselTree {
  const w = new Float32Array(t.n), kids = new Uint8Array(t.n); for (let i = 0; i < t.n; i++) if (t.parent[i] >= 0) kids[t.parent[i]]++; let max = 0;
  for (let i = t.n - 1; i >= 0; i--) { if (!kids[i]) w[i] = 1; const p = t.parent[i]; if (p >= 0) w[p] += w[i]; max = Math.max(max, w[i]); }
  for (let i = 0; i < t.n; i++) { t.radius[i] = trunk * (w[i] / max) ** (1 / FLOW.murray); t.drawn[i] = t.radius[i] * column; const p = t.parent[i]; t.length[i] = p < 0 ? .3 : Math.max(.01, Math.hypot(t.x[i] - t.x[p], t.y[i] - t.y[p])); } return t;
}
/** Lumen of every segment from the capillary bed it serves, so that flow ∝ D^m holds along each vessel and not only at forks. */
function bySupply(t: VesselTree, l: Links, c: CellGrid, trunk: number): void {
  const w = new Float64Array(t.n); for (let q = 0; q < l.from.length; q++) w[l.to[q]] += l.share[q] * c.density[l.from[q]]; let max = 0; for (let i = t.n - 1; i >= 0; i--) { const p = t.parent[i]; if (p >= 0) w[p] += w[i]; max = Math.max(max, w[i]); }
  for (let i = 0; i < t.n; i++) t.radius[i] = Math.max(FLOW.arteriole, trunk * (w[i] / max) ** (1 / FLOW.murray));
}
export function densityAt(r: number): number { const D = FLOW.density; for (let i = 1; i < D.length; i++) if (r < D[i][0]) return D[i - 1][1] + (D[i][1] - D[i - 1][1]) * (r - D[i - 1][0]) / (D[i][0] - D[i - 1][0]); return D[D.length - 1][1]; }

const POLE = { x: 1.25, y: .30 }, EDGE = 21.5, STEP = .42, DISC = { x: 4.5, y: .35, rx: .88, ry: .96 }, FAZ = .26;
function grid(): CellGrid {
  const step = STEP, nx = Math.ceil(2 * EDGE / step), ny = nx, x0 = POLE.x - nx * step / 2, y0 = POLE.y - ny * step / 2, at = new Int32Array(nx * ny).fill(-1), xs: number[] = [], ys: number[] = [], ds: number[] = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + .5) * step, y = y0 + (j + .5) * step, r = Math.hypot(x, y); if (Math.hypot(x - POLE.x, y - POLE.y) > EDGE || r < FAZ || Math.hypot((x - DISC.x) / DISC.rx, (y - DISC.y) / DISC.ry) < 1.02) continue; at[j * nx + i] = xs.length; xs.push(x); ys.push(y); ds.push(densityAt(r) / 119.8); }
  return { step, nx, ny, x0, y0, n: xs.length, at, x: Float32Array.from(xs), y: Float32Array.from(ys), density: Float32Array.from(ds) };
}
/** Links every cell with the two nearest branches (vessels under 70 µm); nearer branches carry more. */
function link(c: CellGrid, trees: VesselTree[]): Links {
  const REACH = .035, B = 1.5, key = (x: number, y: number) => Math.floor((x + 40) / B) * 64 + Math.floor((y + 40) / B), bin = new Map<number, number[]>(), off = trees.map((_, k) => trees.slice(0, k).reduce((s, t) => s + t.n, 0)), from: number[] = [], to: number[] = [], share: number[] = [];
  trees.forEach((t, k) => { for (let i = 0; i < t.n; i++) if (t.radius[i] < REACH) { const q = key(t.x[i], t.y[i]); let l = bin.get(q); if (!l) bin.set(q, l = []); l.push(k, i); } });
  for (let i = 0; i < c.n; i++) {
    const bx = Math.floor((c.x[i] + 40) / B), by = Math.floor((c.y[i] + 40) / B), best = new Map<number, [number, number]>();
    for (let R = 1; R <= 6 && best.size < 2; R++) { best.clear(); for (let u = -R; u <= R; u++) for (let v = -R; v <= R; v++) { const l = bin.get((bx + u) * 64 + by + v); if (!l) continue; for (let q = 0; q < l.length; q += 2) { const t = trees[l[q]], j = l[q + 1], d = (t.x[j] - c.x[i]) ** 2 + (t.y[j] - c.y[i]) ** 2, b = l[q] * 1e5 + t.branch[j], old = best.get(b); if (d < (R * B) ** 2 * 1.6 && (!old || d < old[0])) best.set(b, [d, off[l[q]] + j]); } } }
    const near = [...best.values()].sort((a, b) => a[0] - b[0]).slice(0, 2).map(([d, j]) => [1 / (d + .06) ** 1.5, j]), sum = near.reduce((s, a) => s + a[0], 0); for (const [w, j] of near) { from.push(i); to.push(j); share.push(w / sum); }
  }
  return { from: Int32Array.from(from), to: Int32Array.from(to), share: Float32Array.from(share) };
}
/** Places where an artery crosses a vein, the larger pairs first. */
function findCrossings(a: VesselTree, v: VesselTree): Crossing[] {
  const out: Crossing[] = [], big = (t: VesselTree, r: number) => Array.from({ length: t.n }, (_, i) => i).filter(i => t.parent[i] >= 0 && t.radius[i] > r && Math.hypot(t.x[i] - DISC.x, t.y[i] - DISC.y) > 1.1), V = big(v, .036);
  for (const i of big(a, .026)) { const p = a.parent[i], ax = a.x[p], ay = a.y[p], bx = a.x[i] - ax, by = a.y[i] - ay; for (const j of V) { const q = v.parent[j], cx = v.x[q] - ax, cy = v.y[q] - ay; if (Math.abs(cx) > 1 || Math.abs(cy) > 1) continue; const dx = v.x[j] - v.x[q], dy = v.y[j] - v.y[q], D = bx * dy - by * dx; if (Math.abs(D) < 1e-9) continue; const s = (cx * dy - cy * dx) / D, t = (cx * by - cy * bx) / D; if (s >= 0 && s <= 1 && t >= 0 && t <= 1) out.push({ x: ax + s * bx, y: ay + s * by, artery: i, vein: j, calibre: a.radius[i] + v.radius[j] }); } }
  return out.sort((p, q) => q.calibre - p.calibre);
}
function assemble(artery: VesselTree, vein: VesselTree, cilio: VesselTree): FlowNetwork {
  const cells = grid(), crossings = findCrossings(artery, vein), near = (t: VesselTree, x: number, y: number, r: number) => { let b = 0, d = 1e9; for (let i = 0; i < t.n; i++) { if (t.radius[i] < r) continue; const e = Math.hypot(t.x[i] - x, t.y[i] - y); if (e < d) { d = e; b = i; } } return b; };
  // the superotemporal quadrant: the artery trunk just after the disc, and the largest crossing on the vein that drains the macula from above
  const st = crossings.find(c => c.y > 1.2 && c.x < 3) ?? crossings[0]; const supply = link(cells, [artery]), supplyWithCilio = link(cells, [artery, cilio]), drain = link(cells, [vein]); bySupply(artery, supply, cells, FLOW.trunk.artery); bySupply(vein, drain, cells, FLOW.trunk.vein);
  return { artery, vein, cilio, cells, supply, supplyWithCilio, drain, crossings, sites: { brao: near(artery, 3.3, 2.85, .03), brvo: st ? st.vein : near(vein, 1.7, 3.95, .03) } };
}

/* ── occlusion ── */
export type OcclusionSite = 'none' | 'crao' | 'brao' | 'brvo' | 'crvo' | 'pick';
export const OCCLUSION_SITES: readonly OcclusionSite[] = ['none', 'crao', 'brao', 'brvo', 'crvo', 'pick'];
export interface Occlusion {
  site: OcclusionSite;
  /** For 'pick': artery node k as k + 1, vein node k as −(k + 1). */
  at?: number;
  /** Share of the diameter lost at the site, 0 … 1. */
  narrowing?: number;
  /** A cilioretinal artery, fed from the choroidal side, is present. */
  cilio?: boolean;
  /** Diabetic capillary dropout: share of the capillary bed lost in patches, 0 … 1. */
  dropout?: number;
}
export const OPEN: Occlusion = Object.freeze({ site: 'none' });
/** The blocked vessel, or null when nothing is blocked. The central vessels are blocked behind the disc. */
export function occludedNode(net: FlowNetwork, o: Occlusion): { tree: 'artery' | 'vein'; node: number } | null {
  if (!((o.narrowing ?? 1) > 0)) return null; if (o.site === 'brao') return { tree: 'artery', node: net.sites.brao }; if (o.site === 'brvo') return { tree: 'vein', node: net.sites.brvo }; if (o.site === 'crao') return { tree: 'artery', node: -1 }; if (o.site === 'crvo') return { tree: 'vein', node: -1 };
  const k = Math.abs(o.at ?? 0) - 1; if (o.site !== 'pick' || !o.at || k < 0) return null; const tree = o.at > 0 ? 'artery' : 'vein'; return k < net[tree].n ? { tree, node: k } : null;
}
/** Order in which capillaries disappear (highest first): patches around fixed seeds outside the fovea. The pattern is illustrative, the share lost is exact. */
function frailty(x: number, y: number): number {
  let v = 0; for (const [a, b, s] of PATCHES) v = Math.max(v, 1.25 * Math.exp(-(((x - a) ** 2 + (y - b) ** 2) / (s * s)))); return v + .16 * Math.sin(x * 2.3 + 1.1 * Math.sin(y * 1.7)) + .12 * Math.sin(y * 3.1 - x * 1.3);
}
/** 1 where the capillary bed of a cell is lost when `share` of it is gone within 9 mm of the fovea. */
export function dropout(c: CellGrid, share: number): Float32Array {
  const out = new Float32Array(c.n); if (share <= 0) return out; const v = out.map((_, i) => frailty(c.x[i], c.y[i])), near = Array.from(v.keys()).filter(i => Math.hypot(c.x[i], c.y[i]) < 9).sort((a, b) => v[b] - v[a]), total = near.reduce((s, i) => s + c.density[i], 0); let s = 0, cut = Infinity; for (const i of near) { s += c.density[i]; cut = v[i]; if (s >= total * share) break; } return v.map(q => (q >= cut ? 1 : 0));
}
const PATCHES = [[-3.1, 1.5, 1.5], [-1.5, -2.6, 1.3], [-5.0, -1.6, 1.9], [1.1, 2.5, 1.1], [7.2, 2.4, 1.6], [6.9, -2.6, 1.5], [-3.6, 5.4, 1.9], [-3.2, -5.6, 1.9], [2.3, -4.9, 1.5], [3.0, 5.9, 1.6], [-9.4, 1.4, 2.8], [-9, -6, 3], [-8, 8, 3], [12, 6, 3], [12, -5, 3], [4, 12, 3], [4, -12, 3], [-3, 13, 3], [-3, -13, 3]] as const;

/* ── solver ── */
export const LANES = 8;
export interface FlowState {
  occlusion: Occlusion;
  /** Total flow through the retina, mm³/s. */ total: number;
  pressure: { artery: Float32Array; vein: Float32Array; cilio: Float32Array; cell: Float32Array };
  /** Flow in the segment next to each node, mm³/s; positive = normal direction (out in arteries, back in veins). */
  flow: { artery: Float32Array; vein: Float32Array; cilio: Float32Array };
  /** Flow through each capillary cell, mm³/s. */ cellFlow: Float32Array;
  /** Mean time blood has travelled since the disc (s), and the time the first of it arrives; NO_FLOW where none does. */
  time: { artery: Float32Array; cilio: Float32Array; cell: Float32Array }; onset: { artery: Float32Array; cilio: Float32Array; cell: Float32Array };
  /** Veins carry LANES parallel streams of equal flow, ordered from the left wall to the right wall seen downstream. */
  laneTime: Float32Array; laneOnset: Float32Array;
  iterations: number;
}
export const NO_FLOW = 1e3;

/** Solutions that do not depend on the degree of narrowing, kept per network. */
const memory = new WeakMap<FlowNetwork, Map<string, Float64Array>>();
/**
 * Solves pressures, flows and transit times for one state of the vessels. Deterministic.
 * A block changes one conductance of a linear network, so after one extra solve per vessel
 * every degree of narrowing follows exactly from a rank-one update (Sherman–Morrison);
 * `direct` skips that shortcut and is there to check it.
 */
export function solveFlow(net: FlowNetwork, occlusion: Occlusion = OPEN, k: { supply: number; drain: number; direct?: boolean } = FLOW): FlowState {
  const { artery: A, vein: V, cilio: C, cells: G } = net, withC = !!occlusion.cilio, nC = withC ? C.n : 0, a0 = 0, c0 = A.n, v0 = c0 + nC, g0 = v0 + V.n, N = g0 + G.n, links = withC ? net.supplyWithCilio : net.supply, blocked = occludedNode(net, occlusion), more = 1 / Math.max(1e-7, (1 - Math.min(1, occlusion.narrowing ?? 1)) ** 4) - 1;
  // edges: tree segments, cell links, neighbouring cells
  const max = A.n + nC + V.n + links.from.length + net.drain.from.length + 2 * G.n, ei = new Int32Array(max), ej = new Int32Array(max), eg = new Float64Array(max), ev = new Float64Array(max); let E = 0; const edge = (i: number, j: number, g: number, vol = 0) => { ei[E] = i; ej[E] = j; eg[E] = g; ev[E] = vol; E++; }, diag = new Float64Array(N), rhs = new Float64Array(N);
  const root = (i: number, g: number, p: number) => { diag[i] += g; rhs[i] += g * p; }; let gIn = FLOW.flow / (FLOW.pIn - FLOW.pDiscArtery), gOut = FLOW.flow / (FLOW.pDiscVein - FLOW.pOut), hit = -1;
  const trunks = (t: VesselTree) => { const r: number[] = []; for (let i = 0; i < t.n; i++) if (t.parent[i] < 0) r.push(i); return r; }, rA = trunks(A), rV = trunks(V);
  for (const [t, o, tree] of [[A, a0, 'artery'], [V, v0, 'vein'], ...(withC ? [[C, c0, 'cilio']] : [])] as [VesselTree, number, string][]) for (let i = 0; i < t.n; i++) { const p = t.parent[i]; if (p < 0) continue; if (blocked?.tree === tree && blocked.node === i) hit = E; edge(o + i, o + p, conductance(t.radius[i], t.length[i]), Math.PI * t.radius[i] ** 2 * t.length[i]); }
  // the branches leave one central artery and meet in one central vein: tie them together at the disc
  for (let q = 1; q < rA.length; q++) edge(a0 + rA[q], a0 + rA[0], 1, .004); for (let q = 1; q < rV.length; q++) edge(v0 + rV[q], v0 + rV[0], 1, .006); root(a0 + rA[0], gIn, FLOW.pIn); root(v0 + rV[0], gOut, FLOW.pOut);
  // the cilioretinal artery comes from the ciliary circulation: same upstream pressure, its own share of the resistance
  if (withC) root(c0, 1 / ((FLOW.pIn - FLOW.pDiscArtery) / .03), FLOW.pIn);
  const area = G.step ** 2, gone = dropout(G, occlusion.dropout ?? 0), bed = G.density.map((d, i) => d * (1 - .985 * gone[i]));
  for (let q = 0; q < links.from.length; q++) edge(links.to[q] < A.n ? a0 + links.to[q] : c0 + links.to[q] - A.n, g0 + links.from[q], k.supply * area * bed[links.from[q]] * links.share[q]);
  for (let q = 0; q < net.drain.from.length; q++) edge(v0 + net.drain.to[q], g0 + net.drain.from[q], k.drain * area * bed[net.drain.from[q]] * net.drain.share[q]);
  const sheet = Math.PI * FLOW.capillary ** 4 / (128 * viscosity(FLOW.capillary * 1000)) * PA * FLOW.capillaryLength / 2;
  for (let j = 0; j < G.ny; j++) for (let i = 0; i < G.nx; i++) { const a = G.at[j * G.nx + i]; if (a < 0) continue; for (const b of [i + 1 < G.nx ? G.at[j * G.nx + i + 1] : -1, j + 1 < G.ny ? G.at[(j + 1) * G.nx + i] : -1]) if (b >= 0) edge(g0 + a, g0 + b, sheet * 2 * bed[a] * bed[b] / Math.max(1e-6, bed[a] + bed[b])); }
  for (let e = 0; e < E; e++) { diag[ei[e]] += eg[e]; diag[ej[e]] += eg[e]; }

  /* pressures: the open network, then the one conductance a block changes */
  let iterations = 0; const parts = { trees: [[a0, A], ...(withC ? [[c0, C] as [number, VesselTree]] : []), [v0, V]] as [number, VesselTree][], cells: g0 }, solve = (b: Float64Array) => { const r = conjugate(N, E, ei, ej, eg, diag, b, parts); iterations += r.iterations; return r.p; };
  let mem = memory.get(net); if (!mem) memory.set(net, mem = new Map()); const recall = (key: string, b: () => Float64Array) => { const id = `${k.supply}/${k.drain}/${withC}/${occlusion.dropout ?? 0}/${key}`; let v = mem.get(id); if (!v) { if (mem.size > 40) mem.clear(); v = solve(b()); mem.set(id, v); } return v; };
  let p: Float64Array;
  if (!blocked) p = recall('open', () => rhs); else {
    const central = blocked.node < 0, art = blocked.tree === 'artery', n1 = central ? (art ? a0 + rA[0] : v0 + rV[0]) : ei[hit], n2 = central ? -1 : ej[hit], g = central ? (art ? gIn : gOut) : eg[hit], outer = art ? FLOW.pIn : FLOW.pOut, spot = central ? FLOW.laminar[blocked.tree] : FLOW.block / (net[blocked.tree].length[blocked.node] * g), g1 = 1 / (1 / g + spot * more), dg = g1 - g;
    if (central) { if (art) gIn = g1; else gOut = g1; } else eg[hit] = g1;
    if (k.direct) { diag[n1] += dg; if (n2 >= 0) diag[n2] += dg; else rhs[n1] += dg * outer; p = solve(rhs); }
    else { if (!central) eg[hit] = g; const open = recall('open', () => rhs), w = recall(`${n1}`, () => { const b = new Float64Array(N); b[n1] = 1; if (n2 >= 0) b[n2] = -1; return b; }), at = (v: Float64Array, far: number) => v[n1] - (n2 >= 0 ? v[n2] : far), c = dg * at(open, outer) / (1 + dg * at(w, 0)); p = open.map((v, i) => v - c * w[i]); if (!central) eg[hit] = g1; }
  }

  /* transport: visit nodes from high to low pressure; everything that flows in has already been visited */
  const q = new Float64Array(E), head = new Int32Array(N).fill(-1), next = new Int32Array(E), inflow = new Float64Array(N); for (let e = 0; e < E; e++) { q[e] = eg[e] * (p[ei[e]] - p[ej[e]]); const to = q[e] > 0 ? ej[e] : ei[e]; next[e] = head[to]; head[to] = e; inflow[to] += Math.abs(q[e]); }
  const order = byPressure(p), T = new Float64Array(N).fill(NO_FLOW), S = new Float64Array(N).fill(NO_FLOW), lt = new Float32Array(V.n * LANES).fill(NO_FLOW), ls = new Float32Array(V.n * LANES).fill(NO_FLOW), tiny = 2e-9, heldIn = FLOW.capillaryLength * Math.PI / 4 * FLOW.capillary ** 2 * area, strips: Strip[] = [];
  const src = new Map<number, number>([[a0 + rA[0], gIn * (FLOW.pIn - p[a0 + rA[0]])]]); if (withC) src.set(c0, 1);
  for (const i of order) {
    const start = src.get(i); if (start !== undefined && start > tiny) { T[i] = 0; S[i] = 0; continue; } if (inflow[i] < tiny) continue;
    if (i >= v0 && i < g0) { const v = i - v0; gather(v, i); if (strips.length) pack(strips, lt, ls, v * LANES); let t = 0, m = NO_FLOW; for (let l = 0; l < LANES; l++) { t += lt[v * LANES + l]; m = Math.min(m, ls[v * LANES + l]); } T[i] = t / LANES; S[i] = m; continue; }
    let w = 0, t = 0, m = NO_FLOW; for (let e = head[i]; e >= 0; e = next[e]) { const f = ei[e] === i ? ej[e] : ei[e], Q = Math.abs(q[e]); if (T[f] >= NO_FLOW || Q < tiny) continue; const lag = ev[e] / Q; w += Q; t += Q * (T[f] + lag); if (Q > .04 * inflow[i]) m = Math.min(m, S[f] + lag); } if (!w) continue; t /= w; m = Math.min(m, t);
    if (i >= g0) { const stay = heldIn * bed[i - g0] / inflow[i]; t += stay / 2; m += FLOW.fastest * stay / 2; } T[i] = Math.min(NO_FLOW, t); S[i] = Math.min(m, T[i]);
  }
  /** Streams entering vein node v, from the left wall to the right wall. */
  function gather(v: number, i: number) {
    strips.length = 0; const p0 = V.parent[v], dx = p0 >= 0 ? V.x[p0] - V.x[v] : DISC.x - V.x[v], dy = p0 >= 0 ? V.y[p0] - V.y[v] : DISC.y - V.y[v], left: Strip[][] = [], right: Strip[][] = []; let main: Strip[] = [];
    for (let e = head[i]; e >= 0; e = next[e]) { const f = ei[e] === i ? ej[e] : ei[e], Q = Math.abs(q[e]); if (Q < tiny || T[f] >= NO_FLOW) continue; const lag = ev[e] / Q;
      if (f >= g0) { const c = f - g0, stay = heldIn * bed[c] / inflow[f] / 2, s: Strip = [Q, T[f] + stay, S[f] + FLOW.fastest * stay], side = dx * (G.y[c] - V.y[v]) - dy * (G.x[c] - V.x[v]); (side > 0 ? left : right).push([s]); continue; }
      const u = f - v0, back = u === p0, lanes: Strip[] = []; for (let l = 0; l < LANES; l++) { const s = u * LANES + (back ? LANES - 1 - l : l); if (lt[s] < NO_FLOW) lanes.push([Q / LANES, lt[s] + lag, ls[s] + lag]); }
      if (u === v + 1 && V.branch[u] === V.branch[v] || back) main = lanes; else { const side = dx * (V.y[u] - V.y[v]) - dy * (V.x[u] - V.x[v]); (side > 0 ? left : right).push(lanes); } }
    for (const l of left) strips.push(...l); strips.push(...main); for (const l of right.reverse()) strips.push(...l);
  }
  const cut = (o: number, n: number, f: (i: number) => number) => Float32Array.from({ length: n }, (_, i) => f(o + i)), none = new Float32Array(C.n).fill(NO_FLOW), seg = (o: number, t: VesselTree, sign: number) => { const out = new Float32Array(t.n); for (let e = 0; e < E; e++) if (ei[e] >= o && ei[e] < o + t.n && ej[e] < o + t.n && ej[e] >= o) out[ei[e] - o] = sign * q[e]; return out; };
  const fa = seg(a0, A, -1), fv = seg(v0, V, 1), total = gOut * (p[v0 + rV[0]] - FLOW.pOut); fa[rA[0]] = src.get(a0 + rA[0])! - rA.slice(1).reduce((s, r) => s + fa[r], 0); fv[rV[0]] = total - rV.slice(1).reduce((s, r) => s + fv[r], 0);
  return { occlusion, total, iterations, pressure: { artery: cut(a0, A.n, i => p[i]), vein: cut(v0, V.n, i => p[i]), cilio: withC ? cut(c0, C.n, i => p[i]) : new Float32Array(C.n), cell: cut(g0, G.n, i => p[i]) }, flow: { artery: fa, vein: fv, cilio: withC ? seg(c0, C, -1) : new Float32Array(C.n) }, cellFlow: cut(g0, G.n, i => inflow[i]),
    time: { artery: cut(a0, A.n, i => T[i]), cilio: withC ? cut(c0, C.n, i => T[i]) : none, cell: cut(g0, G.n, i => T[i]) }, onset: { artery: cut(a0, A.n, i => S[i]), cilio: withC ? cut(c0, C.n, i => S[i]) : none, cell: cut(g0, G.n, i => S[i]) }, laneTime: lt, laneOnset: ls };
}
/** Node numbers from high to low pressure. Pressure and number share one float so the native numeric sort can be used. */
function byPressure(p: Float64Array): Int32Array { const key = Float64Array.from(p, (v, i) => Math.round((200 - v) * 1e8) * 65536 + i).sort(); return Int32Array.from(key, v => v % 65536); }
type Strip = [flow: number, time: number, onset: number];
/** Re-divides ordered streams into LANES of equal flow; a lane that spans several streams takes their mean and the earliest arrival. */
function pack(s: Strip[], time: Float32Array, onset: Float32Array, o: number) {
  let total = 0; for (const a of s) total += a[0]; const w = total / LANES; let k = 0, left = s[0][0];
  for (let l = 0; l < LANES; l++) { let need = w, t = 0, m = NO_FLOW, got = 0; while (need > w * 1e-6 && k < s.length) { const d = Math.min(need, left), [, u, v] = s[k]; t += d * u; if (d > w * .1) m = Math.min(m, v); got += d; need -= d; left -= d; if (left <= total * 1e-9) { k++; if (k < s.length) left = s[k][0]; } } if (!got) { time[o + l] = time[o + l - 1]; onset[o + l] = onset[o + l - 1]; continue; } t /= got; time[o + l] = t; onset[o + l] = Math.min(m, t); }
}

/** Conjugate gradients with an exact solve of the vessel trees and a diagonal one of the cells as preconditioner. */
function conjugate(N: number, E: number, ei: Int32Array, ej: Int32Array, eg: Float64Array, diag: Float64Array, rhs: Float64Array, parts: { trees: [number, VesselTree][]; cells: number }) {
  const x = new Float64Array(N), r = Float64Array.from(rhs), z = new Float64Array(N), d = new Float64Array(N), Ad = new Float64Array(N), up = new Float64Array(N), D = Float64Array.from(diag), par = new Int32Array(N).fill(-1); for (const [o, t] of parts.trees) for (let i = 0; i < t.n; i++) if (t.parent[i] >= 0) par[o + i] = o + t.parent[i];
  for (let e = 0; e < E; e++) if (par[ei[e]] === ej[e]) up[ei[e]] = eg[e]; for (let i = parts.cells - 1; i >= 0; i--) if (par[i] >= 0) D[par[i]] -= up[i] ** 2 / D[i];
  const pre = () => { z.set(r); for (let i = parts.cells - 1; i >= 0; i--) if (par[i] >= 0) z[par[i]] += up[i] / D[i] * z[i]; for (let i = 0; i < parts.cells; i++) z[i] = (z[i] + (par[i] >= 0 ? up[i] * z[par[i]] : 0)) / D[i]; for (let i = parts.cells; i < N; i++) z[i] /= diag[i]; };
  let n0 = 0; for (let i = 0; i < N; i++) n0 += rhs[i] ** 2; pre(); d.set(z); let rz = 0; for (let i = 0; i < N; i++) rz += r[i] * z[i]; let it = 0;
  for (; it < 600; it++) { for (let i = 0; i < N; i++) Ad[i] = diag[i] * d[i]; for (let e = 0; e < E; e++) { const i = ei[e], j = ej[e], g = eg[e]; Ad[i] -= g * d[j]; Ad[j] -= g * d[i]; } let s = 0; for (let i = 0; i < N; i++) s += d[i] * Ad[i]; const a = rz / s; let rr = 0; for (let i = 0; i < N; i++) { x[i] += a * d[i]; r[i] -= a * Ad[i]; rr += r[i] ** 2; } if (rr < n0 * 1e-16) { it++; break; } pre(); let w = 0; for (let i = 0; i < N; i++) w += r[i] * z[i]; const b = w / rz; rz = w; for (let i = 0; i < N; i++) d[i] = z[i] + b * d[i]; }
  return { p: x, iterations: it };
}

/* ── what other modules read ── */
let loading: Promise<FlowNetwork> | null = null;
/** Fetches the network once (23 KB). */
export function loadFlowNetwork(url = '/models/retina-flow.bin'): Promise<FlowNetwork> {
  loading ??= (async () => { const res = await fetch(url); if (!res.ok || !res.body) throw new Error(`retinal flow network: ${res.status}`); return decodeNetwork(new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())); })().catch(e => { loading = null; throw e; }); return loading;
}
/** Occlusion as scene parameters: occ = site, at = picked vessel, deg = % of the diameter lost, cilio, drop = % of the capillary bed lost. */
/** Narrowing of the central vein is held at 85 %: the model has no other way out for the blood, so a full block would stop the circulation, which is not what patients show. */
export const CRVO_MAX = 85;
export function occlusionFromParams(p: ParamValues): Occlusion {
  const site = OCCLUSION_SITES.find(s => s === p.occ) ?? 'none'; return { site, at: Number(p.at ?? 0), narrowing: Math.min(Number(p.deg ?? 100), site === 'crvo' ? CRVO_MAX : 100) / 100, cilio: p.cilio === true, dropout: Number(p.drop ?? 0) / 100 };
}
/** Smooth interpolation of a per-cell value at a retinal position (mm; X nasal, Y superior, fovea = 0). */
export function sampleCells(net: FlowNetwork, v: ArrayLike<number>, x: number, y: number): number {
  const g = net.cells, u = (x - g.x0) / g.step - .5, w = (y - g.y0) / g.step - .5, i0 = Math.floor(u), j0 = Math.floor(w), fx = u - i0, fy = w - j0; let s = 0, q = 0;
  for (let R = 0; R < 5 && !q; R++) for (let j = j0 - R; j <= j0 + 1 + R; j++) for (let i = i0 - R; i <= i0 + 1 + R; i++) { if (i < 0 || j < 0 || i >= g.nx || j >= g.ny) continue; const c = g.at[j * g.nx + i]; if (c < 0) continue; const k = R ? 1 / (.2 + (i - u) ** 2 + (j - w) ** 2) : (i === i0 ? 1 - fx : fx) * (j === j0 ? 1 - fy : fy); s += k * v[c]; q += k; }
  return q ? s / q : 0;
}
/** Capillary flow that is left at a retinal position, 0 (none) … 1 (as before the occlusion). */
export function perfusionSampler(net: FlowNetwork, state: FlowState, healthy: FlowState): (xMm: number, yMm: number) => number {
  const rel = Float32Array.from(state.cellFlow, (q, i) => Math.min(1, q / Math.max(1e-12, healthy.cellFlow[i]))); return (x, y) => sampleCells(net, rel, x, y);
}
/** One-off form of `perfusionSampler`; prefer the sampler for many points. */
export const perfusionAt = (net: FlowNetwork, state: FlowState, healthy: FlowState, xMm: number, yMm: number): number => perfusionSampler(net, state, healthy)(xMm, yMm);

/* ── fluorescein ── */
export const DYE = Object.freeze({
  /** Mean arm-to-retina time, s (75 healthy volunteers). Wolf 1989. */ armRetina: 11.2,
  /** The choroid fills this much earlier, s: "arterial phase usually 1 to 2 seconds after the choroidal phase". StatPearls NBK576378. */ choroidLead: 1.5,
  /** Shape of the first pass in the artery (rise to peak in s, sharpness), and the recirculating share and its half-life in s: assumed; emptying takes about 10 min. */
  rise: 4.2, sharp: 1.5, recirculation: .34, halfLife: 210,
  /** Retinal blood flow per tissue (1/s), first-pass extraction in health and in mild diabetic retinopathy. Vavrek 2025, Table 2. */
  tissueFlow: 5 / 60, extraction: { healthy: .04, mildNpdr: .10 }, backflow: .003 / 60,
  /** Diffusion of the dye in the retina, mm²/s, and extraction at a focal leak: both assumed. */ diffusion: 3e-4, focal: .30,
});
/** Dye concentration in the retinal artery at the disc, u seconds after it arrives; peak of the first pass = 1. */
export function bolus(u: number): number {
  if (u <= 0) return 0; const x = u / DYE.rise, first = x ** DYE.sharp * Math.exp(DYE.sharp * (1 - x)), later = u > 6 ? DYE.recirculation * (1 - Math.exp(-(u - 6) / 7)) * .5 ** ((u - 6) / DYE.halfLife) : 0; return first + later;
}
/** Dye seen downstream, u seconds after the first of it can arrive, when blood takes on average m seconds longer than its fastest part. Tabulated: two mixing stages in series. */
export interface DyeTable { nu: number; nm: number; uMax: number; mMax: number; data: Float32Array }
export const dyeColumn = (u: number, t: Pick<DyeTable, 'uMax'>) => Math.log1p(Math.max(0, u) / 2) / Math.log1p(t.uMax / 2);
export function dyeTable(nu = 512, nm = 40, uMax = 700, mMax = 24): DyeTable {
  const data = new Float32Array(nu * nm), dt = .05; for (let k = 0; k < nm; k++) { const th = Math.max(.02, mMax * (k / (nm - 1)) ** 2 / 2), a = 1 - Math.exp(-dt / th); let y1 = 0, y2 = 0, i = 0, prev = 0; for (let n = 0; i < nu; n++) { const u = n * dt, b = bolus(u); prev = y2; if (n) { y1 += a * (b - y1); y2 += a * (y1 - y2); } for (; i < nu; i++) { const ui = 2 * Math.expm1(i / (nu - 1) * Math.log1p(uMax / 2)); if (ui > u) break; data[k * nu + i] = n ? prev + (y2 - prev) * (1 - (u - ui) / dt) : 0; } } }
  return { nu, nm, uMax, mMax, data };
}
export function dyeAt(t: DyeTable, u: number, m: number): number {
  if (u <= 0) return 0; const x = Math.min(1, dyeColumn(u, t)) * (t.nu - 1), y = Math.sqrt(Math.min(1, Math.max(0, m) / t.mMax)) * (t.nm - 1), i = Math.min(t.nu - 2, Math.floor(x)), j = Math.min(t.nm - 2, Math.floor(y)), a = x - i, b = y - j, d = t.data, o = j * t.nu + i; return (d[o] * (1 - a) + d[o + 1] * a) * (1 - b) + (d[o + t.nu] * (1 - a) + d[o + t.nu + 1] * a) * b;
}
/** Dye in an artery node, averaged over a vein, or in a capillary cell, s seconds after injection. */
export function dyeIn(state: FlowState, t: DyeTable, kind: 'artery' | 'vein' | 'cell', i: number, s: number): number {
  const u = s - DYE.armRetina; if (kind === 'vein') { let c = 0; for (let l = 0; l < LANES; l++) { const o = state.laneOnset[i * LANES + l]; if (o < NO_FLOW) c += dyeAt(t, u - o, state.laneTime[i * LANES + l] - o); } return c / LANES; } const o = state.onset[kind][i]; return o < NO_FLOW ? dyeAt(t, u - o, state.time[kind][i] - o) : 0;
}
export type Phase = 'before' | 'choroidal' | 'arterial' | 'arteriovenous' | 'venous' | 'late';
/** Named phase of a normal angiogram; the borders come from the solved healthy network at vein node v. */
export function phaseAt(healthy: FlowState, v: number, s: number): Phase {
  const u = s - DYE.armRetina, lanes = Array.from({ length: LANES }, (_, l) => healthy.laneOnset[v * LANES + l]), first = Math.min(...lanes), full = Math.max(...lanes) + 2; return u < -DYE.choroidLead ? 'before' : u < 0 ? 'choroidal' : u < first ? 'arterial' : u < full + first ? 'arteriovenous' : u < 26 ? 'venous' : 'late';
}

/* ── five ways to look bright or dark ── */
export type Pattern = 'leak' | 'pool' | 'stain' | 'window' | 'block';
/**
 * Dye outside the vessels around a leaking point (Gaussian source of radius w), exact solution of
 *   ∂C/∂t = D∇²C + F·(E − E₀)·Ca(t)·S(r) − k·C
 * with F, E and k of the adiabatic tissue model (Vavrek 2025). r in mm, s in seconds after injection.
 */
export function leakAt(r: number, s: number, w = .11, flow = 1): number {
  const T = s - DYE.armRetina; if (T <= 0) return 0; const n = 48, k = DYE.tissueFlow * flow * (DYE.focal - DYE.extraction.healthy); let c = 0;
  for (let i = 0; i < n; i++) { const a = T * ((i + .5) / n) ** 2, da = T * (2 * i + 1) / (n * n), v = w * w + 2 * DYE.diffusion * a; c += bolus(T - a) * (w * w / v) * Math.exp(-r * r / (2 * v) - DYE.backflow * a) * da; } return k * c;
}
/** Dye in a closed space that equilibrates with leaky choroidal blood (pooling) or bound in tissue (staining); time constants in s are assumed. */
export function compartmentAt(s: number, fill: number, empty: number): number { const T = s - DYE.armRetina + DYE.choroidLead; if (T <= 0) return 0; const n = Math.min(4000, Math.ceil(T * 4)), dt = T / n; let c = 0; for (let i = 0; i < n; i++) { const a = bolus((i + .5) * dt); c += dt * (a / fill - c / empty); } return c; }
export const COMPARTMENT = Object.freeze({ pool: { fill: 95, empty: 900 }, stain: { fill: 150, empty: 1500 } });
