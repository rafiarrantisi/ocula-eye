import { ALL_QUADRANTS, fibrePath, key, type LesionSite, type Quadrant } from '../domain/neuro/visualPathway.ts';

// Geometry of the visual pathway (mm; +x = patient's right, +y superior, +z posterior).
// Every strand belongs to one field quadrant of one eye, and its route through
// the structures is taken from fibrePath(): drawing and field loss share one source.
export type V3 = [number, number, number];
export const EYE_AT = (s: 1 | -1): V3 => [31 * s, -20, -86], EYE_R = 11.6;
export const SEGMENTS = ['nerve', 'chiasm', 'tract', 'radiation', 'cortex'] as const;
export type Segment = (typeof SEGMENTS)[number];
export const LGN = (s: 1 | -1): V3 => [22.5 * s, -4, 4];
export const V1 = (s: 1 | -1, bank: 'upper' | 'lower'): V3 => [5.5 * s, bank === 'upper' ? 17 : 5, 80];

export interface Bundle { q: Quadrant; id: string; eyeSide: 1 | -1; hemi: 1 | -1; crosses: boolean; superiorRetina: boolean; path: string[] }
export const BUNDLES: Bundle[] = ALL_QUADRANTS.map(q => { const path = fibrePath(q), eyeSide = q.eye === 'OD' ? 1 : -1, hemi = path.some(p => p === 'optic-tract-R') ? 1 : -1; return { q, id: key(q), eyeSide, hemi, crosses: path.includes('chiasm'), superiorRetina: q.vert === 'lower', path }; });

/** Control points of one strand; (a, b) in [0,1]² picks its place inside the bundle. `cuts` index the segment ends. */
export function strand(b: Bundle, a: number, c: number): { pts: V3[]; cuts: number[] } {
  const e = b.eyeSide, h = b.hemi, up = b.superiorRetina ? 1 : -1, side = b.crosses ? -1 : 1 /* +1 lateral half of the nerve */, E0 = EYE_AT(e);
  const ang = Math.PI * (.10 + .38 * a), el = up * Math.PI * (.05 + .36 * c), r = EYE_R - .5, retina: V3 = [E0[0] + e * side * r * Math.sin(ang) * Math.cos(el), E0[1] + r * Math.sin(el), E0[2] + r * Math.cos(ang) * Math.cos(el)];
  const mid = (f: number): V3 => { const q = ang * (1 - f), k = el * (1 - f), rr = r; return [E0[0] + e * (side * rr * Math.sin(q) * Math.cos(k) - 3.4 * f), E0[1] + rr * Math.sin(k), E0[2] + rr * Math.cos(q) * Math.cos(k)]; };
  const disc: V3 = [E0[0] - e * 3.5, E0[1] + .4, E0[2] + r + .4], u = side * (.25 + 1.9 * a), v = up * (.2 + 1.9 * c), n = (p: V3, k = 1): V3 => [p[0] + e * u * k, p[1] + v * k, p[2]];
  // tract order after the chiasm: uncrossed fibres stay lateral, crossed fibres enter from the medial side
  const tu = (b.crosses ? -1 : 1) * (.25 + 1.7 * a), t = (p: V3, k = 1): V3 => [p[0] + h * tu * k, p[1] + v * .8 * k, p[2]], lat = b.crosses ? -.6 : .6, L = LGN(h), inLgn: V3 = [L[0] + h * (lat * 2.2 + (a - .5) * 2), L[1] + up * (.6 + 1.6 * c), L[2] + (a - .5) * 5];
  const nerve: V3[] = [retina, mid(.45), [disc[0] + e * u * .28, disc[1] + v * .28, disc[2] - 1.2], n([disc[0] - e * .4, disc[1] + .1, disc[2] + 4], .8), n([E0[0] - e * 8.2, -18, -58]), n([E0[0] - e * 15.5, -14.5, -45]), n([e * 9.2, -11.6, -36])];
  const chiasm: V3[] = b.crosses ? [[e * (4.6 - 1.2 * a), -10.6 + v * .7, -30.8 + a * .8], [e * (.9 - 1.6 * a) * .4, -10.2 + v * .6, -27.2 + (a - .5) * 2.4], [h * (4.4 - 1.0 * a), -9.9 + v * .6, -23.6 + a * .6]] : [[e * (7.2 + 1.0 * a), -10.8 + v * .7, -31], [e * (6.3 + 1.1 * a), -10.2 + v * .6, -27.2], [e * (7.0 + 1.1 * a), -9.8 + v * .6, -23.4]];
  const tract: V3[] = [t([h * 9.6, -9.2, -18.5]), t([h * 15.6, -8.2, -9.5]), t([h * 20.4, -6.2, -2.0], .9), inLgn];
  const lower = !b.superiorRetina, w = (a - .5), z = (c - .5), eyeOff = b.crosses ? .7 : -.7, radiation: V3[] = lower // inferior retina → Meyer's loop (tip ~30–35 mm behind the temporal pole, C-GEO-006) → lower bank
    ? [[h * (28 + 2.5 * a), -8 + z * 2, 0 - 4 * a], [h * (35.5 + 2 * w), -11.5 + z * 3, -6 - 6 * a], [h * (41.5 + 2.4 * w), -11 + z * 4, -3 - 5 * a], [h * (43 + 3 * w + eyeOff), -7 + z * 5, 12], [h * (38 + 4 * w + eyeOff), -2 + z * 5, 40], [h * (24 + 4 * w), 2 + z * 4, 62]]
    : [[h * (29 + 2 * a), 2 + z * 2, 8], [h * (35 + 3 * w + eyeOff), 12 + z * 4, 24], [h * (32 + 4 * w + eyeOff), 20 + z * 4, 46], [h * (20 + 4 * w), 20 + z * 4, 64]];
  const bank = V1(h, lower ? 'lower' : 'upper'), cortex: V3[] = [[bank[0] + h * (6 + 3 * w), bank[1] + z * 5, bank[2] - 7 + 7 * a], [bank[0] + h * .8 + eyeOff * .5, bank[1] + z * 7, bank[2] - 9 + 17 * a]];
  const pts = [...nerve, ...chiasm, ...tract, ...radiation, ...cortex], k0 = nerve.length - 1, k1 = k0 + chiasm.length, k2 = k1 + tract.length, k3 = k2 + radiation.length; return { pts, cuts: [k0, k1, k2, k3, pts.length - 1] };
}
/** Which structure name a segment of this bundle corresponds to in the routing model. */
export const siteOf = (b: Bundle, s: Segment): string | null => (s === 'nerve' ? b.path[0] : s === 'chiasm' ? (b.crosses ? 'chiasm' : null) : s === 'tract' ? b.path.find(p => p.startsWith('optic-tract'))! : s === 'radiation' ? b.path.find(p => /^(meyer|parietal)/.test(p))! : b.path[b.path.length - 1]);
export type FibreState = 'intact' | 'before' | 'after';
/** State of each segment for a lesion, derived only from the routing model. */
export function segmentStates(b: Bundle, lesion: LesionSite): Record<Segment, FibreState> {
  const hit = SEGMENTS.findIndex(s => siteOf(b, s) === lesion); return Object.fromEntries(SEGMENTS.map((s, i) => [s, hit < 0 ? 'intact' : i < hit ? 'before' : i === hit ? 'before' : 'after'])) as Record<Segment, FibreState>;
}
/** Fraction along the hit segment at which fibres are interrupted. */
export const CUT_AT = .5;
export const LESION_AT: Record<Exclude<LesionSite, 'none'>, { p: V3; r: V3 }> = {
  'optic-nerve-R': { p: [18, -15.6, -49], r: [4.6, 4.4, 3.4] }, 'optic-nerve-L': { p: [-18, -15.6, -49], r: [4.6, 4.4, 3.4] }, chiasm: { p: [0, -10.2, -27.2], r: [3.2, 4.6, 5.4] }, 'optic-tract-R': { p: [16, -8, -9.2], r: [4.8, 4.2, 4.2] }, 'optic-tract-L': { p: [-16, -8, -9.2], r: [4.8, 4.2, 4.2] },
  'meyer-R': { p: [41.4, -9.8, 0], r: [5, 6, 7.5] }, 'meyer-L': { p: [-41.4, -9.8, 0], r: [5, 6, 7.5] }, 'parietal-R': { p: [34, 15.5, 33], r: [6, 5.5, 6] }, 'parietal-L': { p: [-34, 15.5, 33], r: [6, 5.5, 6] }, 'occipital-R': { p: [8.5, 11, 78], r: [7, 12, 10] }, 'occipital-L': { p: [-8.5, 11, 78], r: [7, 12, 10] },
};
