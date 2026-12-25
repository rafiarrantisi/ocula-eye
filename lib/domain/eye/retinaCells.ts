// The responding retina: light -> cone current -> ON/OFF bipolar -> ganglion spikes.
// Pure, deterministic, no DOM. Every constant carries the claim it comes from.

/* ── cone: phototransduction with two calcium feedbacks (claim C-LRET-001) ──
 * Angueyra, Baudin, Schwartz & Rieke 2022 (macaque cones, > 20 degrees), Table 1, column for Fig. 8B-C, G-H:
 *   R' = G S(t) - s R          activated opsin, S in R* per cone per second
 *   P' = R + eta - phi P       phosphodiesterase
 *   g' = Y(C) - P g            cGMP;  Y = Ymax / (1 + (C/Kgc)^m)
 *   I  = k g^h / (1 + Cs/Cd)   membrane current (inward, pA)
 *   C' = q I - beta C          calcium;   Cs' = - betaS (Cs - C)   slow feedback on the channels
 * The published derived columns (g_dark 20, q 0.1125, Ymax 30909) fall out of the steady state only with the factor
 * 1 + Cs/Cd in the current, which confirms that form; the tests check them.
 */
export const CONE = Object.freeze({ gain: 10, sigma: 22, phi: 22, eta: 2000, k: 0.02, h: 3, beta: 9, betaSlow: 0.4, kgc: 0.5, m: 4, calciumDark: 1, darkCurrent: 80 });
const gDark = ((2 * CONE.darkCurrent) / CONE.k) ** (1 / CONE.h), pDark = CONE.eta / CONE.phi;
export const CONE_DERIVED = Object.freeze({ gDark, q: (CONE.beta * CONE.calciumDark) / CONE.darkCurrent, yMax: pDark * gDark * (1 + (CONE.calciumDark / CONE.kgc) ** CONE.m) });

/** Many cones integrated together; state is kept in flat arrays so a whole mosaic costs little. */
export class Cones {
  readonly r: Float64Array; readonly p: Float64Array; readonly g: Float64Array; readonly c: Float64Array; readonly s: Float64Array;
  /** Inward current, pA (80 in darkness, 0 when every channel is shut). */
  readonly current: Float64Array; readonly n: number;
  /** 1 while a cone sits in the steady state of its background: it is skipped until its light changes. */
  readonly quiet: Uint8Array; private background = 0; private rested = steady(0);
  constructor(n: number, background = 0) { this.n = n; this.quiet = new Uint8Array(n); this.r = new Float64Array(n); this.p = new Float64Array(n); this.g = new Float64Array(n); this.c = new Float64Array(n); this.s = new Float64Array(n); this.current = new Float64Array(n); this.rest(background); }
  /** Puts every cone in the steady state of a constant background (R* per cone per second). */
  rest(background: number): void {
    const f = steady(background);
    this.r.fill(f.r); this.p.fill(f.p); this.g.fill(f.g); this.c.fill(f.c); this.s.fill(f.c); this.current.fill(f.current); this.quiet.fill(1); this.background = background; this.rested = f;
  }
  /** One step of dt seconds; `light(i)` is the photoisomerisation rate of cone i. */
  step(dt: number, light: ArrayLike<number>): void {
    const { gain, sigma, phi, eta, k, beta, betaSlow, kgc } = CONE, { q, yMax } = CONE_DERIVED;
    for (let i = 0; i < this.n; i++) {
      const same = light[i] === this.background; if (this.quiet[i]) { if (same) continue; this.quiet[i] = 0; }
      const r = this.r[i], p = this.p[i], g = this.g[i], c = this.c[i], s = this.s[i], cur = (k * g * g * g) / (1 + s), y = yMax / (1 + (c / kgc) ** 4);
      this.r[i] = r + dt * (gain * light[i] - sigma * r); this.p[i] = p + dt * (r + eta - phi * p);
      // cGMP is stiff in bright light: integrate its decay exactly over the step
      const e = Math.exp(-p * dt); this.g[i] = g * e + (y / p) * (1 - e); this.c[i] = c + dt * (q * cur - beta * c); this.s[i] = s + dt * betaSlow * (c - s); this.current[i] = cur;
      // within 0.02 pA of rest nothing visible is left: settle there exactly
      if (same && Math.abs(cur - this.rested.current) < 0.02 && Math.abs(this.s[i] - this.rested.c) < 1e-3 && Math.abs(this.c[i] - this.rested.c) < 1e-3) { const f = this.rested; this.quiet[i] = 1; this.r[i] = f.r; this.p[i] = f.p; this.g[i] = f.g; this.c[i] = f.c; this.s[i] = f.c; this.current[i] = f.current; }
    }
  }
}
/** Steady state for a constant background, by bisection on the current. */
export function steady(background: number): { r: number; p: number; g: number; c: number; current: number } {
  const r = (CONE.gain * background) / CONE.sigma, p = (r + CONE.eta) / CONE.phi; let lo = 0, hi = CONE.darkCurrent * 1.0001;
  const g = (i: number) => { const c = (CONE_DERIVED.q * i) / CONE.beta; return CONE_DERIVED.yMax / (1 + (c / CONE.kgc) ** CONE.m) / p; };
  for (let n = 0; n < 60; n++) { const mid = (lo + hi) / 2, c = (CONE_DERIVED.q * mid) / CONE.beta; if ((CONE.k * g(mid) ** CONE.h) / (1 + c) > mid) lo = mid; else hi = mid; }
  const i = (lo + hi) / 2; return { r, p, g: g(i), c: (CONE_DERIVED.q * i) / CONE.beta, current: i };
}

/* ── receptive field: difference of Gaussians (claims C-LRET-002, C-LRET-003) ── */
/** Eccentricity of the modelled patch (mm from the fovea). */
export const PATCH_MM = 3;
/** Midget cell of the macaque (Wool et al. 2018, Table 1): cones per mm2 and dendritic radius against eccentricity in mm. */
export const coneDensity = (mm: number): number => 19890 * mm ** -0.6331;
export const centreRadius = (mm: number): number => 0.002738 * mm ** 1.327 * 1000; // micrometres, 1 sigma
export const SURROUND_SIZE = 6;
/** Integrated surround / centre gain (Croner & Kaplan 1995, average for P and M cells). */
export const SURROUND_GAIN = 0.55;
export interface Field { /** Centre sigma, micrometres. */ sc: number; ss: number; k: number }
export const midget = (mm = PATCH_MM): Field => ({ sc: centreRadius(mm), ss: centreRadius(mm) * SURROUND_SIZE, k: SURROUND_GAIN });
const share = (radius: number, sigma: number) => 1 - Math.exp(-(radius * radius) / (2 * sigma * sigma));
/** Response of an ON cell to a centred spot of light of this diameter (micrometres), as a fraction of centre gain. */
export const spotResponse = (f: Field, diameter: number): number => share(diameter / 2, f.sc) - f.k * share(diameter / 2, f.ss);
/** Diameter that drives the cell best. */
export function bestDiameter(f: Field): number { let best = 0, v = -1; for (let d = 1; d < 40 * f.sc; d += f.sc / 20) { const r = spotResponse(f, d); if (r > v) { v = r; best = d; } } return best; }

export interface Mosaic { x: Float64Array; z: Float64Array; n: number; /** Centre-to-centre distance, micrometres. */ pitch: number }
/** Hexagonal cone mosaic with the density of the modelled eccentricity. */
export function mosaic(cols: number, rows: number, mm = PATCH_MM): Mosaic {
  const pitch = Math.sqrt(2 / (Math.sqrt(3) * coneDensity(mm))) * 1000, n = cols * rows, x = new Float64Array(n), z = new Float64Array(n);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const k = j * cols + i; x[k] = (i - (cols - 1) / 2 + (j % 2 ? 0.25 : -0.25)) * pitch; z[k] = (j - (rows - 1) / 2) * pitch * Math.sqrt(3) / 2; }
  return { x, z, n, pitch };
}
/** Weights of every cone in a cell's centre and surround; each set sums to 1. */
export function weights(m: Mosaic, f: Field, x: number, z: number): { centre: Float64Array; surround: Float64Array } {
  const centre = new Float64Array(m.n), surround = new Float64Array(m.n); let a = 0, b = 0;
  for (let i = 0; i < m.n; i++) { const d = (m.x[i] - x) ** 2 + (m.z[i] - z) ** 2; a += centre[i] = Math.exp(-d / (2 * f.sc * f.sc)); b += surround[i] = Math.exp(-d / (2 * f.ss * f.ss)); }
  for (let i = 0; i < m.n; i++) { centre[i] /= a; surround[i] /= b; } return { centre, surround };
}

/* ── ganglion cell output ── */
/** Peak modulation of midget cells to an achromatic grating of 45 % contrast (Wool et al. 2018): about 54 spikes/s; the maintained rate is illustrative. */
export const RATE = Object.freeze({ rest: 18, perContrast: 54 / 0.45, max: 160 });
/** Spike rate for a signed drive (contrast units, ON positive). */
export const spikeRate = (drive: number): number => Math.max(0, Math.min(RATE.max, RATE.rest + RATE.perContrast * drive));
/** Turns a rate into spike times; phases differ per cell so neighbours never fire in lockstep. */
export class Spiker { private phase: number; constructor(seed = 0) { this.phase = (seed * 0.618) % 1; } step(rate: number, dt: number): boolean { this.phase += rate * dt; if (this.phase >= 1) { this.phase -= Math.floor(this.phase); return true; } return false; } }

/**
 * Slow subtractive adaptation of ganglion cells (Zaidi et al. 2012, claim C-LRET-004): the output is the input
 * minus an accumulating, exponentially decaying copy. Time constants were 5-12 s in almost all cells; the
 * rebound averaged 42 % of the largest response. First-order form, with the published rebound as its weight.
 */
export const SLOW = Object.freeze({ tau: 8, weight: 0.42 });
export class SlowAdaptation { a = 0; step(input: number, dt: number): number { this.a += (input - this.a) * (1 - Math.exp(-dt / SLOW.tau)); return input - SLOW.weight * this.a; } }

/* ── dark adaptation (claims C-LRET-005 .. C-LRET-007) ── */
export type Adapter = 'young' | 'older' | 'amd';
export interface DarkCurve { /** Threshold just after the bleach and final cone threshold, log cd/m2. */ start: number; cone: number; /** Cone time constant, min. */ tau: number; /** Rod-cone break, min. */ rcb: number; /** Slopes, log units per min. */ s2: number; s3: number; /** Threshold after 30 min, log cd/m2. */ t30: number }
/**
 * Exponential-bilinear model (McGwin 1999, as used by Patryas 2013). Break, slopes and 30-minute threshold are the
 * published group means; the cone time constant is Gaffney 2011 (controls, early AMD, 12 degrees). The cone
 * plateau and the starting threshold were not published there and are assumptions.
 */
export const DARK: Record<Adapter, DarkCurve> = {
  young: { start: 1.6, cone: -1.9, tau: 0.64, rcb: 7.04, s2: 0.23, s3: 0.05, t30: -4.4 },
  older: { start: 1.6, cone: -1.9, tau: 0.64, rcb: 7.2, s2: 0.19, s3: 0.04, t30: -4.34 },
  amd: { start: 1.6, cone: -1.9, tau: 3.49, rcb: 17.68, s2: 0.19, s3: 0.04, t30: -4.34 },
};
/** Time (min) at which the fast rod component S2 gives way to the slow S3, so that the curve passes through t30. */
export function transition(c: DarkCurve): number { const delay = c.rcb - DARK.older.rcb > 1 ? c.rcb - DARK.older.rcb : 0; return (c.cone - c.t30 + c.s2 * c.rcb - c.s3 * (30 + delay)) / (c.s2 - c.s3); }
export function coneThreshold(c: DarkCurve, t: number): number { return c.cone + (c.start - c.cone) * Math.exp(-Math.max(0, t) / c.tau); }
/** Threshold (log cd/m2) t minutes after the light goes out, and which receptors set it. */
export function threshold(who: Adapter, t: number): { log: number; by: 'cone' | 'rod' } {
  const c = DARK[who], cone = coneThreshold(c, t); if (t <= c.rcb) return { log: cone, by: 'cone' };
  const t2 = transition(c), rod = t <= t2 ? c.cone - c.s2 * (t - c.rcb) : c.cone - c.s2 * (t2 - c.rcb) - c.s3 * (t - t2); return { log: Math.max(-5, Math.min(rod, cone)), by: 'rod' };
}
/** Minutes needed to see a light of this luminance (log cd/m2); Infinity if never within an hour. */
export function minutesToSee(who: Adapter, log: number): number { for (let t = 0; t <= 60; t += 0.05) if (threshold(who, t).log <= log) return t; return Infinity; }
/** Below this luminance only rods work, so vision has no colour (Nigalye 2022: 10^-3 cd/m2). */
export const ROD_ONLY = -3;
