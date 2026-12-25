// Static mechanics of the six extraocular muscles: Robinson's 1975 model as restated
// with all its constants by Clement (Aston University thesis, 1985). Pure functions.
//
// Coordinates of a RIGHT eye, mm from the centre of rotation: x temporal, y up, z forward.
// Rotation vectors use the same axes: +y turns gaze temporally, −x turns it up, +z rolls
// the top of the eye towards the nose (intorsion). A left eye is the mirror image.
//
// Used as published: muscle origins and insertions (Volkmann 1869), relative strengths,
// force–length–innervation curve, passive orbital force, temporal resting bias, reciprocal
// innervation. Each muscle acts about an axis fixed in the orbit, perpendicular to its plane
// in the primary position (Clement's "model 3", which he found close to Robinson's original).
export type Vec = readonly [number, number, number];
export const MUSCLES = ['lr', 'mr', 'sr', 'ir', 'so', 'io'] as const;
export type Muscle = (typeof MUSCLES)[number];
/** Strength of each muscle's active force, 1 = healthy, 0 = paralysed. */
export type Strength = Record<Muscle, number>;
/** Gaze in degrees: h towards the temple, v up, t extorsion (top of the eye towards the temple). */
export interface EyePosition { h: number; v: number; t: number }

export const HEALTHY: Strength = { lr: 1, mr: 1, sr: 1, ir: 1, so: 1, io: 1 };
/** Antagonist pairs share one command: an increase in the first is a decrease in the second. */
export const PAIRS: readonly (readonly [Muscle, Muscle])[] = [['lr', 'mr'], ['sr', 'ir'], ['so', 'io']];

const ORIGIN: Record<Muscle, Vec> = { lr: [-13, .6, -34], mr: [-17, .6, -30], sr: [-16, 3.6, -31.76], ir: [-16, -2.4, -31.76], so: [-15.27, 12.25, 8.24], io: [-11.1, -15.46, 11.34] };
const INSERTION: Record<Muscle, Vec> = { lr: [10.08, 0, 6.5], mr: [-9.65, 0, 8.84], sr: [0, 10.48, 7.63], ir: [0, -10.24, 8.02], so: [2.9, 11.05, -4.41], io: [8.7, 0, -7.18] };
/** Cross-sectional area relative to the lateral rectus. */
export const AREA: Strength = { lr: 1, mr: 1.04, sr: .68, ir: .95, so: .5, io: .47 };
const REST_TEMPORAL = 7.5, TONE = 4, SHIFT = 9.7, RAD = 180 / Math.PI;

const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: Vec) => Math.hypot(a[0], a[1], a[2]);
const unit = (a: Vec): Vec => { const l = len(a); return [a[0] / l, a[1] / l, a[2] / l]; };

interface Geometry { axis: Vec; arm: number; /** Extension in % of primary length per degree of rotation about the axis. */ perDeg: number; length: number }
const geometry = (m: Muscle): Geometry => {
  const o = ORIGIN[m], b = INSERTION[m], r = len(b), d = len(o), between = Math.acos(dot(o, b) / (r * d)), wrap = Math.max(0, between - Math.acos(r / d)); // straight run to the tangent point, then along the globe
  const length = Math.sqrt(d * d - r * r) + r * wrap; return { axis: unit(cross(b, o)), arm: r / 12, perDeg: r / RAD / length * 100, length };
};
export const GEOMETRY = Object.fromEntries(MUSCLES.map(m => [m, geometry(m)])) as Record<Muscle, Geometry>;

/** Active tension in grams of a lateral-rectus-sized muscle at extension `dl` (%) and innervation `e`. */
export const tension = (dl: number, e: number) => .9 * (dl + e) + Math.sqrt(38.94 + .81 * (dl + e) ** 2);
/** Passive orbital restoring force (g) at `deg` from the resting point. */
export const passive = (deg: number) => .48 * deg + .000156 * deg ** 3;
/** Innervation of both muscles of a pair from one command; satisfies (e1 + 9.7)(e2 + 9.7) = 13.7² for any d. */
export const pairInnervation = (d: number): readonly [number, number] => [(TONE + SHIFT) * Math.exp(d) - SHIFT, (TONE + SHIFT) * Math.exp(-d) - SHIFT];

/** Command to the three pairs (0 = primary-position tone). */
export type Command = Vec;
/** `held` limits how far a muscle may rise above its tone (internuclear lesion: 0 = no rise). */
export interface Paresis { strength: Strength; medialDrive?: number }
export function innervation(c: Command, medialDrive = 1): Strength {
  const e = {} as Strength; PAIRS.forEach(([a, b], i) => { const [p, q] = pairInnervation(c[i]); e[a] = p; e[b] = q; });
  if (medialDrive < 1 && e.mr > TONE) e.mr = TONE + (e.mr - TONE) * medialDrive; return e;
}
/** Tension (g) of every muscle for a command with the eye at rotation vector `q` (deg). */
export function tensions(q: Vec, c: Command, p: Paresis): Strength {
  const e = innervation(c, p.medialDrive), out = {} as Strength;
  for (const m of MUSCLES) out[m] = AREA[m] * p.strength[m] * tension(-dot(GEOMETRY[m].axis, q) * GEOMETRY[m].perDeg, e[m]); return out;
}
/** Net turning force (g at the globe's surface). */
export function netForce(q: Vec, c: Command, p: Paresis): Vec {
  const T = tensions(q, c, p); let x = 0, y = passive(REST_TEMPORAL), z = -passive(q[2]);
  for (const m of MUSCLES) { const { axis, arm } = GEOMETRY[m], f = T[m] * arm; x += axis[0] * f; y += axis[1] * f; z += axis[2] * f; }
  const tilt = Math.hypot(q[0], q[1]); if (tilt > 1e-9) { const f = passive(tilt) / tilt; x -= q[0] * f; y -= q[1] * f; }
  return [x, y, z];
}

/** Damped Newton iteration with a numerical 3×3 Jacobian. */
function solve(f: (u: Vec) => Vec, start: Vec, step: number, limit: number, maxMove: number): Vec {
  let u = start;
  for (let it = 0; it < 40; it++) {
    const r = f(u); if (Math.abs(r[0]) + Math.abs(r[1]) + Math.abs(r[2]) < 1e-7) break;
    const col = [0, 1, 2].map(i => { const w: [number, number, number] = [...u]; w[i] += step; const s = f(w); return [(s[0] - r[0]) / step, (s[1] - r[1]) / step, (s[2] - r[2]) / step] as Vec; });
    const det = dot(col[0], cross(col[1], col[2])); if (Math.abs(det) < 1e-14) break;
    const d: Vec = [-dot(r, cross(col[1], col[2])) / det, -dot(col[0], cross(r, col[2])) / det, -dot(col[0], cross(col[1], r)) / det], big = Math.max(Math.abs(d[0]), Math.abs(d[1]), Math.abs(d[2])), k = big > maxMove ? maxMove / big : 1;
    u = [0, 1, 2].map(i => Math.max(-limit, Math.min(limit, u[i] + d[i] * k))) as unknown as Vec;
  }
  return u;
}

/** Rotation vector (Listing: no torsion) that points gaze at h temporal, v up. */
export function listing(h: number, v: number): Vec {
  const a = h / RAD, b = v / RAD, g: Vec = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)], tilt = Math.acos(Math.min(1, g[2])), s = Math.hypot(g[0], g[1]);
  return s < 1e-9 ? [0, 0, 0] : [-g[1] / s * tilt * RAD, g[0] / s * tilt * RAD, 0];
}
/** Where an eye with rotation vector `q` looks. */
export function gazeOf(q: Vec): EyePosition {
  const a = len(q) / RAD; if (a < 1e-9) return { h: 0, v: 0, t: 0 }; const n = unit(q), s = Math.sin(a), k = 1 - Math.cos(a), g: Vec = [n[1] * s + n[0] * n[2] * k, -n[0] * s + n[1] * n[2] * k, Math.cos(a) + n[2] * n[2] * k];
  return { h: Math.atan2(g[0], g[2]) * RAD, v: Math.asin(Math.max(-1, Math.min(1, g[1]))) * RAD, t: -q[2] };
}
const NORMAL: Paresis = { strength: HEALTHY };
/** Command that holds a HEALTHY eye at a gaze: the innervation both eyes receive (Hering). */
export const commandFor = (h: number, v: number, warm: Command = [0, 0, 0]): Command => { const q = listing(h, v); return solve(c => netForce(q, c, NORMAL), warm, 1e-4, 4, .6); };
/** Position an eye settles in for a command. */
export const settle = (c: Command, p: Paresis, warm: Vec = [0, 0, 0]): Vec => solve(q => netForce(q, c, p), warm, 1e-3, 80, 12);
