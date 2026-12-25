// The pupil in time. Diameters are entrance-pupil millimetres (as seen through the cornea).
//   steady state  Watson & Yellott 2012, unified formula (light, field, age, one or both eyes)
//   delay         Stark's latency formula as quoted by Schepelmann 2026, eq. 4
//   speed         the first-order iris equation of Pamplona & Oliveira (Schepelmann 2026, eqs 1–3):
//                 equal steps in M = atanh((D − 4.9)/3), redilation three times slower than constriction
//   wiring        lib/domain/neuro/pupil.ts: either eye's light drives both sphincters
// Fitted here: overall speed (to 50 healthy adults, Kamal 2024) and the Horner terms (Disse 2024).

export type Side = 'R' | 'L';
/** Square degrees of field per lux at the cornea and cd/m²: illuminance = luminance × solid angle. */
const SR_PER_DEG2 = (Math.PI / 180) ** 2, PER_LUX = 1 / SR_PER_DEG2;
export const REFERENCE_AGE = 28.58;

/** Stanley & Davies 1995, eq. 10, as a function of corneal flux density (cd/m²·deg²). */
export const stanleyDavies = (flux: number) => { const x = (Math.max(0, flux) / 846) ** .41; return 7.75 - 5.75 * x / (x + 2); };
/** Diameter from effective corneal flux density and age: eqs 18–21, and 24–25 below 20 years. */
export function diameterFor(flux: number, age: number): number { const y = age < 20 ? 19.291 + 44.03 * Math.exp(-age / 4.8441) : Math.min(83, age), d = stanleyDavies(flux); return d + (y - REFERENCE_AGE) * (.02132 - .009562 * d); }
/** The published formula: luminance (cd/m²), field area (deg²), age (years), number of adapted eyes. */
export const unifiedPupil = (luminance: number, area: number, age: number, eyes: 1 | 2) => diameterFor(luminance * area * (eyes === 1 ? .1 : 1), age);

/**
 * One eye alone counts as a tenth of the light on both (Watson & Yellott, M(e)). For unequal light the two
 * eyes are pooled with the exponent that reproduces both published cases exactly; in between it is an assumption.
 */
const POOL = Math.log10(2);
export const pooledFlux = (a: number, b: number) => (Math.max(0, a * .1) ** POOL + Math.max(0, b * .1) ** POOL) ** (1 / POOL);
/**
 * Afferent function 0..1 to effective light. Exponent set so that losing 53 % of the optic nerve fibres dims
 * the light by 0.6 log unit, the relation measured in monkeys (Kerrison 2001).
 */
const AFFERENT = .6 / -Math.log10(1 - .533);
export const afferentLogLoss = (function_: number) => (function_ <= 0 ? Infinity : -AFFERENT * Math.log10(Math.min(1, function_)));
const dim = (lux: number, f: number) => (f <= 0 ? 0 : lux * Math.min(1, f) ** AFFERENT);

/** Latency in seconds for light of this level at the cornea (Stark: 253 − 14 ln L, L in foot-lamberts over a 60° field). */
export function latency(lux: number): number { const L = Math.max(1e-3, lux) * PER_LUX / (900 * Math.PI) / 3.426; return Math.max(.18, Math.min(.45, (253 - 14 * Math.log(L)) / 1000)); }

export interface PupilPatient {
  age: number;
  /** Afferent function of each eye, 0..1 (retina and optic nerve). */
  afferent: Record<Side, number>;
  /** Working fraction of each parasympathetic supply (CN III), light and near alike. */
  sphincter: Record<Side, number>;
  /** Working fraction of each sympathetic supply. */
  dilator: Record<Side, number>;
  /** Severity 0..1 of a tonic (Adie) pupil: light fibres lost, near response spared but slow. */
  tonic: Record<Side, number>;
}
export const HEALTHY_PUPILS: PupilPatient = { age: 30, afferent: { R: 1, L: 1 }, sphincter: { R: 1, L: 1 }, dilator: { R: 1, L: 1 }, tonic: { R: 0, L: 0 } };

/** Speeds (s). Constriction fitted to Kamal 2024; ratio 3 published; the rest are marked where used. */
export const SPEED = { drive: .1, constrict: .33, redilate: 3 } as const;
/**
 * Horner pupil: smaller in the dark and slower to redilate. Fitted to the size of the greatest anisocoria after
 * lights-off in Disse 2024 (1.1 mm). Its time is not matched: the patients peaked at 5.7 s, this model near 2 s,
 * because the slow after-effect of bright light on redilation is left out.
 */
export const HORNER = { small: .6, slow: 1.3 } as const;
/** Illustrative: size of the near response and sluggishness of a tonic pupil are not published as constants. */
export const NEAR = { depth: .45, tonicSlow: 9 } as const;
const MAX_D = 7.8, MIN_D = 2.05;
const toM = (d: number) => Math.atanh((Math.max(MIN_D, Math.min(MAX_D, d)) - 4.9) / 3), toD = (m: number) => 4.9 + 3 * Math.tanh(m);

export interface PupilInputs { /** Illuminance at each cornea, lux. */ lux: Record<Side, number>; /** Looking at a near target. */ near: boolean }

/** Diameter each pupil would settle at. */
export function steadyPupils(p: PupilPatient, i: PupilInputs): Record<Side, number> { const drive = reflexDiameter(p, i.lux); return { R: efferent(p, 'R', drive, i.near), L: efferent(p, 'L', drive, i.near) }; }
/** Size asked of both pupils by the shared reflex centre. */
export const reflexDiameter = (p: PupilPatient, lux: Record<Side, number>) => diameterFor(pooledFlux(dim(lux.R, p.afferent.R) * PER_LUX, dim(lux.L, p.afferent.L) * PER_LUX), p.age);
/** What one iris makes of the shared command. */
function efferent(p: PupilPatient, s: Side, light: number, near: boolean): number {
  const dark = diameterFor(0, p.age), nearD = near ? Math.max(MIN_D, light - NEAR.depth * (light - 2)) : light, t = p.tonic[s];
  // tonic pupil: the light share of the constriction is lost, the near share remains
  const lit = dark - (dark - light) * (1 - t), wanted = near ? Math.min(lit, nearD) : lit, moved = dark - (dark - wanted) * p.sphincter[s];
  return moved - (1 - p.dilator[s]) * HORNER.small * (moved - 2) / Math.max(1, dark - 2);
}

interface Pending { at: number; lux: Record<Side, number> }
/** Deterministic simulator; `advance` integrates in fixed 2 ms steps. */
export class PupilSim {
  t = 0; d: Record<Side, number>; patient: PupilPatient;
  private now: PupilInputs; private seen: Record<Side, number>; private queue: Pending[] = []; private drive: Record<Side, number>; private m: Record<Side, number>; private carry = 0; private nearSeen: boolean; private nearAt = Infinity;
  constructor(patient: PupilPatient = HEALTHY_PUPILS, inputs: PupilInputs = { lux: { R: 100, L: 100 }, near: false }) { this.patient = patient; this.now = inputs; this.seen = { ...inputs.lux }; this.nearSeen = inputs.near; this.d = steadyPupils(patient, inputs); this.drive = { R: toM(this.d.R), L: toM(this.d.L) }; this.m = { ...this.drive }; }
  /** Jumps to the resting state of the present inputs. */
  settle() { this.queue = []; this.seen = { ...this.now.lux }; this.nearSeen = this.now.near; this.nearAt = Infinity; this.d = steadyPupils(this.patient, this.now); this.drive = { R: toM(this.d.R), L: toM(this.d.L) }; this.m = { ...this.drive }; }
  get inputs() { return this.now; }
  set(i: PupilInputs) {
    const p = this.now; this.now = i; if (i.near !== p.near) this.nearAt = this.t + .25; if (i.lux.R === p.lux.R && i.lux.L === p.lux.L) return;
    // a change is seen one latency later; a brighter light overtakes a slower change still on its way
    const at = this.t + latency(Math.max(dim(i.lux.R, this.patient.afferent.R), dim(i.lux.L, this.patient.afferent.L), 1e-3));
    this.queue = [...this.queue.filter(q => q.at < at), { at, lux: { ...i.lux } }];
  }
  advance(ms: number) { this.carry += ms; while (this.carry >= 2) { this.carry -= 2; this.step(.002); } }
  private step(dt: number) {
    this.t += dt; while (this.queue.length && this.queue[0].at <= this.t) this.seen = this.queue.shift()!.lux; if (this.t >= this.nearAt) { this.nearSeen = this.now.near; this.nearAt = Infinity; }
    const goal = steadyPupils(this.patient, { lux: this.seen, near: this.nearSeen }), d = { R: 0, L: 0 };
    for (const s of ['R', 'L'] as const) {
      this.drive[s] += (toM(goal[s]) - this.drive[s]) * dt / SPEED.drive; const closing = this.drive[s] < this.m[s], slow = 1 + this.patient.tonic[s] * (NEAR.tonicSlow - 1), tau = SPEED.constrict * (closing ? Math.sqrt(slow) : SPEED.redilate * slow * (1 + (1 - this.patient.dilator[s]) * (HORNER.slow - 1)));
      this.m[s] += (this.drive[s] - this.m[s]) * dt / tau; d[s] = toD(this.m[s]);
    }
    this.d = d;
  }
  /** Nothing left to happen: no pending change and both pupils at rest. */
  get idle() { return !this.queue.length && this.nearAt === Infinity && (['R', 'L'] as const).every(s => Math.abs(this.drive[s] - this.m[s]) < .002 && Math.abs(toM(steadyPupils(this.patient, { lux: this.seen, near: this.nearSeen })[s]) - this.drive[s]) < .002); }
}
/** Swinging flashlight at rest: how far both pupils redilate when the light moves from one eye to the other (mm, + = right eye defective). */
export function swingDifference(p: PupilPatient, torch: number, ambient = 0): number { const at = (s: Side) => reflexDiameter(p, { R: ambient + (s === 'R' ? torch : 0), L: ambient + (s === 'L' ? torch : 0) }); return at('R') - at('L'); }
