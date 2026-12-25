// Structure and function computed from one cause: which nerve fibres are lost (claims C-SF-001 .. C-SF-007).
// Angles follow nerveFibre.ts: 0 nasal, 90 superior, +/-180 temporal, -90 inferior, right eye.
import { MM_PER_DEG, type Point } from './coords.ts';
import { phi0At } from './nerveFibre.ts';
import { DISC_AT } from '../../anatomy/retina.ts';

/** A group of bundles that has lost axons at the disc margin. */
export interface Lesion { /** Centre at the disc margin, degrees. */ angle: number; /** Half-width, degrees. */ width: number; /** Fraction of axons lost at the centre, 0..1. */ loss: number }
export interface NerveDamage { lesions: Lesion[]; /** Fraction of axons lost everywhere, 0..1. */ diffuse: number }
export const HEALTHY: NerveDamage = Object.freeze({ lesions: [], diffuse: 0 }) as NerveDamage;

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
export const angleGap = (a: number, b: number): number => ((((a - b + 180) % 360) + 360) % 360) - 180;
/** Lesion edge: full loss over the inner 60 % of the half-width, then a cosine fall to zero at 1.25 half-widths. */
const edge = (u: number) => (u <= 0.6 ? 1 : u >= 1.25 ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * (u - 0.6)) / 0.65));

/** Fraction of axons lost in the bundle phi0. */
export function axonLoss(d: NerveDamage, phi0: number): number {
  let keep = 1 - clamp01(d.diffuse);
  for (const l of d.lesions) keep *= 1 - clamp01(l.loss) * edge(Math.abs(angleGap(phi0, l.angle)) / Math.max(1, l.width));
  return 1 - keep;
}

/* ── function: the visual field ── */
export const FLOOR_DB = -30;
/** Sensitivity relative to normal on a linear scale, assumed equal to the fraction of axons that remain (Hood & Kardon 2007). */
export const toDecibel = (t: number): number => Math.max(FLOOR_DB, 10 * Math.log10(Math.max(1e-6, t)));
/** Field position (deg; x temporal, y up; right eye) -> is it the optic disc? */
export function inBlindSpot(f: Point): boolean { const x = f.x * MM_PER_DEG, y = -f.y * MM_PER_DEG; return ((x - DISC_AT.x) / DISC_AT.rx) ** 2 + ((y - DISC_AT.y) / DISC_AT.ry) ** 2 < 1; }
const TAPS: Point[] = [{ x: 0, y: 0 }, { x: 1.2, y: 0 }, { x: -1.2, y: 0 }, { x: 0, y: 1.2 }, { x: 0, y: -1.2 }];
/** Linear sensitivity retained at a field position, averaged over a small neighbourhood. */
export function retained(d: NerveDamage, f: Point): number {
  let s = 0; for (const q of TAPS) { let y = f.y + q.y; if (y * f.y < 0) y = f.y * 0.05; s += 1 - axonLoss(d, phi0At({ x: f.x + q.x, y: -y })); } return s / TAPS.length;
}
export const totalDeviation = (d: NerveDamage, f: Point): number => toDecibel(retained(d, f));
/** Test locations of the 24-2 pattern for a right eye: a 6 degree grid offset by 3 degrees, extended to 27 degrees nasally. */
export const GRID_24_2: readonly Point[] = Object.freeze(([[21, -9, 9], [15, -15, 15], [9, -21, 21], [3, -27, 21], [-3, -27, 21], [-9, -21, 21], [-15, -15, 15], [-21, -9, 9]] as const).flatMap(([y, a, b]) => Array.from({ length: (b - a) / 6 + 1 }, (_, i) => ({ x: a + 6 * i, y }))));
/** The two locations at the blind spot are left out of averages, as perimeters do. */
export const isBlindSpotPoint = (p: Point): boolean => p.x === 15 && Math.abs(p.y) === 3;
export function fieldSummary(d: NerveDamage): { points: { at: Point; db: number }[]; meanDb: number; meanLinear: number } {
  const points = GRID_24_2.map(at => ({ at, db: isBlindSpotPoint(at) ? FLOOR_DB : totalDeviation(d, at) })), used = GRID_24_2.filter(p => !isBlindSpotPoint(p)).map(p => retained(d, p));
  return { points, meanDb: used.reduce((s, t) => s + toDecibel(t), 0) / used.length, meanLinear: used.reduce((s, t) => s + t, 0) / used.length };
}

/* ── structure: nerve fibre layer on the 3.46 mm scan circle ── */
/** Published quadrant means +/- SD in micrometres (Alasil 2013, spectral-domain OCT, 190 healthy people). */
export const QUADRANT = Object.freeze({ inferior: [126, 15.8], superior: [117.2, 16.13], nasal: [75, 13.9], temporal: [70.6, 10.8] } as const);
/** Mean peak positions (Gowrisankaran 2025: 70.5 and 281.0 degrees counted from temporal through superior). */
export const PEAKS = Object.freeze({ superior: 180 - 70.5, inferior: 180 - 281 });
/** Shape between those anchors: two bell-shaped humps on a base. Amplitudes reproduce the quadrant means exactly. */
const HUMP = 34, SHAPE = { t: 55.608, n: 75.089, s: 90.895, i: 99.380 };
const bell = (d: number) => Math.exp(-((d / HUMP) ** 2));
export function normalRnfl(a: number): number { const w = 0.5 + 0.5 * Math.cos((a * Math.PI) / 180); return SHAPE.t + (SHAPE.n - SHAPE.t) * w + SHAPE.s * bell(angleGap(a, PEAKS.superior)) + SHAPE.i * bell(angleGap(a, PEAKS.inferior)); }
/** Part of the normal thickness that stays when every axon is gone: glia and vessels, about one third (Hood & Kardon 2007). */
export const RESIDUAL = 1 / 3;
export const rnfl = (d: NerveDamage, a: number): number => normalRnfl(a) * (RESIDUAL + (1 - RESIDUAL) * (1 - axonLoss(d, a)));
export const quadrantOf = (a: number): keyof typeof QUADRANT => { const q = angleGap(a, 0); return Math.abs(q) <= 45 ? 'nasal' : Math.abs(q) >= 135 ? 'temporal' : q > 0 ? 'superior' : 'inferior'; };
export function meanOver(f: (a: number) => number, from = -180, to = 180, step = 1): number { let s = 0, n = 0; for (let a = from + step / 2; a < to; a += step) { s += f(a); n++; } return s / n; }
/** Share of all axons lost; bundles count in proportion to the thickness of axons they carry. */
export function axonsLost(d: NerveDamage): number { return meanOver(a => axonLoss(d, a) * normalRnfl(a)) / meanOver(normalRnfl); }

/* ── structure: neuroretinal rim ── */
/** Normal disc 1.76 x 1.92 mm with mean cup-to-disc ratios 0.39 horizontally and 0.34 vertically (Jonas 1988); the cup sits slightly up and temporal so the rim is widest below, then above, nasally and temporally. */
export const CUP = Object.freeze({ x: -0.055, y: 0.035, rx: 0.343, ry: 0.326 });
const rad = (a: number) => (a * Math.PI) / 180;
export function discRadius(a: number): number { const c = Math.cos(rad(a)) / DISC_AT.rx, s = Math.sin(rad(a)) / DISC_AT.ry; return 1 / Math.hypot(c, s); }
export function normalCupRadius(a: number): number { // distance from the disc centre to the cup edge along direction a
  const c = Math.cos(rad(a)), s = Math.sin(rad(a)), A = (c / CUP.rx) ** 2 + (s / CUP.ry) ** 2, B = -2 * ((c * CUP.x) / CUP.rx ** 2 + (s * CUP.y) / CUP.ry ** 2), C = (CUP.x / CUP.rx) ** 2 + (CUP.y / CUP.ry) ** 2 - 1;
  return (-B + Math.sqrt(B * B - 4 * A * C)) / (2 * A);
}
/** Rim width (mm) in the disc plane: normal width scaled by the axons that remain, blended over neighbouring bundles. */
export function rimWidth(d: NerveDamage, a: number): number { let s = 0, w = 0; for (let k = -3; k <= 3; k++) { const g = Math.exp(-((k / 2) ** 2)); s += g * (1 - axonLoss(d, a + k * 4)); w += g; } return (discRadius(a) - normalCupRadius(a)) * (s / w); }
export const cupRadius = (d: NerveDamage, a: number): number => discRadius(a) - rimWidth(d, a);
export const verticalCupDisc = (d: NerveDamage): number => (cupRadius(d, 90) + cupRadius(d, -90)) / (discRadius(90) + discRadius(-90));

/* ── course over time ── */
/**
 * Order of damage after Hood et al. 2023: it starts in the inferior and superior vulnerability zones and
 * spreads towards the temporal quadrant. `t` is progress 0..1, not years; edge speeds are illustrative.
 */
export function course(t: number): NerveDamage {
  const k = clamp01(t), grow = (from: number, to: number, a: number, b: number) => a + (b - a) * clamp01((k - from) / (to - from));
  const inf: Lesion = { angle: grow(0.15, 1, -104, -126), width: grow(0.05, 1, 9, 52), loss: grow(0, 0.75, 0, 0.98) }, sup: Lesion = { angle: grow(0.55, 1, 106, 122), width: grow(0.45, 1, 9, 40), loss: grow(0.4, 1, 0, 0.92) };
  return { lesions: [inf, sup], diffuse: grow(0.6, 1, 0, 0.35) };
}
