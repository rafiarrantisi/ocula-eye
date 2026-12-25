// Course of the retinal nerve fibre bundles (claims C-SF-001, C-SF-002).
//
// Jansonius et al. 2009 describe every bundle by the angle phi0 at which it meets a
// circle 4 degrees from the disc centre:   phi(r) = phi0 + b(phi0) * (r - 4)^c(phi0)
// phi0 runs counter-clockwise in a right eye seen by the examiner: 0 nasal, 90 superior,
// 180 temporal (towards the fovea), -90 inferior.
//
// Sign note: the author manuscript prints c = 1.9 + 1.4 tanh(-(phi0 - 121)/14) for the superior half,
// while its text and Fig. 3 state that c RISES from 0.5 at the nasal side to about 3 at the temporal
// side. Only the plus sign gives that, and only the plus sign keeps the fibres on the retina
// (tests/eye/nerveFibre.test.ts). The plus sign is used here.
//
// The 2009 model excludes the nasal sector |phi0| < 60. Those fibres are filled in by letting the
// bend fade linearly to a straight line at phi0 = 0: a drawing assumption, never used as a result.
import { mmToDeg, type Point } from './coords.ts';

export const R0 = 4;
export const DISC_DEG: Readonly<Point> = Object.freeze({ x: 15, y: 2 });
const DEG = Math.PI / 180;

export function coefficients(phi0: number): { b: number; c: number } {
  const p = Math.max(-180, Math.min(180, phi0));
  if (p >= 60) return { b: Math.exp(-1.9 + 3.9 * Math.tanh(-(p - 121) / 14)), c: 1.9 + 1.4 * Math.tanh((p - 121) / 14) };
  if (p <= -60) return { b: -Math.exp(0.7 + 1.5 * Math.tanh(-(-p - 90) / 25)), c: 1.0 + 0.5 * Math.tanh((-p - 90) / 25) };
  const e = coefficients(p >= 0 ? 60 : -60);
  return { b: (e.b * Math.abs(p)) / 60, c: e.c };
}
/** Angular position (deg) of bundle phi0 at distance r (deg) from the disc centre. */
export function phi(phi0: number, r: number): number {
  if (r <= R0) return phi0;
  const { b, c } = coefficients(phi0);
  return phi0 + b * (r - R0) ** c;
}
/** Disc-centred model coordinates -> retina (deg), undoing the curvature of the raphe between fovea and disc. */
export function polarToRetina(r: number, phiDeg: number): Point {
  const x = r * Math.cos(phiDeg * DEG) + DISC_DEG.x, y = r * Math.sin(phiDeg * DEG);
  return { x, y: y + (x > 0 ? 2 * (x / 15) ** 2 : 0) };
}
export function retinaToPolar({ x, y }: Point): { r: number; phi: number } {
  const dx = x - DISC_DEG.x, dy = y - (x > 0 ? 2 * (x / 15) ** 2 : 0);
  return { r: Math.hypot(dx, dy), phi: Math.atan2(dy, dx) / DEG };
}
/**
 * Which bundle serves a retinal position (deg)? Inverts phi(r) on the half of the retina the point lies in:
 * bundles never cross the horizontal raphe, so each half is solved on its own.
 */
export function phi0At(p: Point): number {
  const { r, phi: at } = retinaToPolar(p);
  if (r <= R0) return at;
  const up = at >= 0; let lo = 0, hi = 180;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (Math.abs(phi(up ? mid : -mid, r)) < Math.abs(at)) lo = mid; else hi = mid; }
  return up ? (lo + hi) / 2 : -(lo + hi) / 2;
}
/** Points of one bundle from the disc outwards (deg), ending at the raphe or at rMax. */
export function trajectory(phi0: number, rMax = 32, step = 0.5): Point[] {
  const out: Point[] = [];
  for (let r = 3; r <= rMax; r += step) { const a = phi(phi0, r); if (Math.abs(a) > 180) break; out.push(polarToRetina(r, a)); }
  return out;
}
export interface BundleTable { rMax: number; nr: number; na: number; data: Float32Array }
/** phi0 / 180 tabulated over (r, phi) for the shaders: rows r = 0..rMax, columns phi = -180..180. */
export function bundleTable(nr = 128, na = 512, rMax = 42): BundleTable {
  const data = new Float32Array(nr * na), N = 720, line = new Float64Array(N + 1);
  for (let j = 0; j < nr; j++) {
    const r = (j / (nr - 1)) * rMax;
    for (const s of [1, -1]) {
      for (let k = 0; k <= N; k++) line[k] = Math.abs(phi((s * 180 * k) / N, r));
      let k = 0;
      for (let i = 0; i < na / 2; i++) {
        const want = (180 * (i + 0.5)) / (na / 2); while (k < N - 1 && line[k + 1] < want) k++;
        const f = line[k + 1] > line[k] ? Math.max(0, Math.min(1, (want - line[k]) / (line[k + 1] - line[k]))) : 0;
        data[j * na + (s > 0 ? na / 2 + i : na / 2 - 1 - i)] = (s * (k + f)) / N;
      }
    }
  }
  return { rMax, nr, na, data };
}
export const bundleAtMm = (p: Point): number => phi0At(mmToDeg(p));
