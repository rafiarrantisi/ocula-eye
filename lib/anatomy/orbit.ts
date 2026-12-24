import { EYE } from './eye.ts';

// Extraocular muscles as paths that leave the annulus of Zinn (or their own
// origin), run straight to the globe and then wrap it to a measured insertion.
// Insertion distances from the limbus: C-EOM-001 (spiral of Tillaux).
export type V3 = [number, number, number];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a: V3) => Math.hypot(...a), unit = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const CENTRE: V3 = [EYE.globeC, 0, 0];
export const LIMBUS_ANGLE = 28.6 * Math.PI / 180;
export const INSERTION_MM = { 'rectus-medial': 5.5, 'rectus-inferior': 6.5, 'rectus-lateral': 6.9, 'rectus-superior': 7.7 } as const;
export type MuscleId = keyof typeof INSERTION_MM | 'oblique-superior' | 'oblique-inferior' | 'levator';

export interface Station { p: V3; n: V3; s: V3; wrap: number }
/** Straight run from `from` to the tangent point, then the great circle to `ins`, `h` mm above the sclera. */
export function wrapPath(from: V3, ins: V3, h: number, n = 48, via?: V3[]): Station[] {
  const R = EYE.globeR + h, i = unit(sub(ins, CENTRE)), last = via?.length ? via[via.length - 1] : from, o = sub(last, CENTRE), d = len(o), axis = unit(cross(i, o)), a0 = Math.acos(Math.min(1, dot(i, unit(o)))), tan = Math.acos(Math.min(1, R / d)), arc = Math.max(0.02, a0 - tan), t = cross(axis, i);
  const on = (a: number, r = R): V3 => add(CENTRE, [i[0] * Math.cos(a) + t[0] * Math.sin(a), i[1] * Math.cos(a) + t[1] * Math.sin(a), i[2] * Math.cos(a) + t[2] * Math.sin(a)], r), touch = on(arc), pts: V3[] = [from, ...(via ?? [])], L: number[] = []; let straight = 0; for (let k = 0; k < pts.length; k++) { const nx = pts[k + 1] ?? touch; L.push(len(sub(nx, pts[k]))); straight += L[k]; }
  const total = straight + arc * R, out: Station[] = [];
  for (let k = 0; k <= n; k++) { const s = total * k / n; if (s < straight) { let q = s, j = 0; while (j < L.length - 1 && q > L[j]) q -= L[j++]; const a = pts[j], b = pts[j + 1] ?? touch, p = add(a, sub(b, a), q / L[j]), dir = unit(sub(b, a)), nn = unit(cross(axis, dir)); out.push({ p, n: dot(nn, sub(p, CENTRE)) < 0 ? [-nn[0], -nn[1], -nn[2]] : nn, s: axis, wrap: Math.max(0, 1 - (straight - s) / 9) }); } else { const a = arc - (s - straight) / R, p = on(a); out.push({ p, n: unit(sub(p, CENTRE)), s: axis, wrap: 1 }); } }
  return out;
}
export interface Muscle { id: MuscleId; path: Station[]; width: (u: number) => number; thick: (u: number) => number; tendon: [number, number] }
const bell = (u: number, c: number, w: number) => Math.exp(-(((u - c) / w) ** 2)), ramp = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const dirAt = (ang: number, theta: number): V3 => [CENTRE[0] + EYE.globeR * Math.cos(ang), EYE.globeR * Math.sin(ang) * Math.cos(theta), EYE.globeR * Math.sin(ang) * Math.sin(theta)];
export const TROCHLEA: V3 = [2.2, 13.6, -15.2];
export function muscles(): Muscle[] {
  const ins = (id: keyof typeof INSERTION_MM, th: number) => dirAt(LIMBUS_ANGLE + INSERTION_MM[id] / EYE.globeR, th);
  const rectus = (id: keyof typeof INSERTION_MM, from: V3, th: number, w: number, t: number): Muscle => ({ id, path: wrapPath(from, ins(id, th), .28), width: u => 2.1 + (w - 2.1) * ramp(0, .42, u) + .9 * ramp(.86, 1, u), thick: u => .32 + t * bell(u, .42, .27) * ramp(0, .1, u) + .5 * (1 - ramp(0, .14, u)), tendon: [.03, .15] });
  return [
    rectus('rectus-lateral', [-37.2, .8, -11.6], Math.PI / 2, 4.7, 1.75), rectus('rectus-medial', [-37.2, 1.6, -17.8], -Math.PI / 2, 4.8, 2.05), rectus('rectus-superior', [-37.2, 4.2, -14.6], .10, 4.8, 1.75), rectus('rectus-inferior', [-37.2, -1.8, -14.8], Math.PI - .10, 4.8, 2.1),
    { id: 'oblique-superior', path: wrapPath([-37.6, 5.2, -17.2], [CENTRE[0] - 3.9, 10.2, 4.9], .12, 64, [[-16, 11.3, -17.4], [-1, 13.5, -16.1], TROCHLEA]), width: u => (u < .60 ? 1.2 + 1.75 * bell(u, .26, .2) : .75 + 4.2 * ramp(.74, 1, u)), thick: u => (u < .60 ? .5 + 1.35 * bell(u, .26, .2) : .62 - .42 * ramp(.72, 1, u)), tendon: [.03, .46] },
    { id: 'oblique-inferior', path: wrapPath([5.2, -14.6, -12.4], [CENTRE[0] - 7.4, -2.6, 9.0], 2.7, 44).map((q, k, a) => { const u = k / (a.length - 1), d = 2.55 * ramp(.62, 1, u); return { ...q, p: add(q.p, q.n, -d) }; }), width: u => 2.0 + 2.7 * ramp(0, .5, u), thick: u => .4 + 1.25 * bell(u, .4, .3), tendon: [.04, .06] },
    { id: 'levator', path: wrapPath([-37.8, 6.2, -15.6], [11.6, 8.6, .4], 3.1, 52, [[-14, 15.0, -4.4]]), width: u => 2.0 + 2.6 * ramp(0, .4, u) + 9.2 * ramp(.66, 1, u), thick: u => .36 + 1.05 * bell(u, .36, .26), tendon: [.03, .34] },
  ];
}
/** Lacrimal drainage of the right eye; `up`/`down` canaliculi meet before the sac. */
export const LACRIMAL = { punctaUp: [11.7, 1.75, -13.4] as V3, punctaDown: [11.6, -1.75, -13.2] as V3, up: [[11.7, 1.75, -13.4], [11.3, 3.5, -13.7], [10.2, 3.2, -15.8], [8.6, 1.9, -18.2]] as V3[], down: [[11.6, -1.75, -13.2], [11.2, -3.4, -13.6], [10.1, -2.7, -15.8], [8.6, .5, -18.2]] as V3[], common: [[8.6, 1.9, -18.2], [8.6, .5, -18.2], [7.3, 1.1, -19.7]] as V3[], sac: [[6.7, 6.2, -20.0], [6.7, 3, -20.2], [6.3, -1.5, -20.1], [5.7, -5.5, -19.7]] as V3[], duct: [[5.7, -5.5, -19.7], [4.6, -10, -19.0], [3.2, -16, -18.3], [1.8, -22, -17.9]] as V3[] };
