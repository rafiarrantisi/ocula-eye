// Eye movements in time. Head frame in degrees: x towards the patient's right, y up.
//   saccade generator   six-equation burst model of Broomhead et al. as written out by Avramidis 2017 (eqs 2–8)
//   neural integrator   dn/dt = −n/TN + velocity commands; TN = 25 s when healthy
//   plant               second order, T1 = 0.15 s, T2 = 0.012 s; weak eyes settle where lib/domain/eye/muscles puts them.
//                       The velocity path is matched to T1 (pulse–step matching) so a healthy saccade ends without drift;
//                       in the infantile-nystagmus setting it is T1 + T2, exactly as published
//   pursuit             delayed retinal slip plus a copy of the pursuit command
//   VOR                 head velocity × canal function of the side the head turns towards
// Both eyes always receive one conjugate command (Hering); everything else follows from it.
import { affectedEye, pulseShare, type Direction, type Palsy, type PalsyInput, type Side } from './alignment.ts';

export type { Side } from './alignment.ts';
export const PLANT = { T1: .15, T2: .012 } as const;
export const HEALTHY_INTEGRATOR_S = 25;
export interface Burst { on: number; onRange: number; off: number; offRange: number; inhibition: number; rise: number }
/** On-response fitted here to the human main sequence of Guadron 2023; the other constants keep the model stable. */
export const NORMAL_BURST: Burst = { on: 530, onRange: 1.5, off: 10, offRange: 1, inhibition: .05, rise: .002 };
/** Avramidis 2017, Table 1, waveform B: parameters fitted to a recording of infantile nystagmus. */
export const INFANTILE_BURST: Burst = { on: 929.9803, onRange: 14.8863, off: 82.2252, offRange: 1.2288, inhibition: 3.1117, rise: .0034 };

export interface OculoState {
  palsy: Palsy; side: Side; severity: number;
  /** Eye that takes up fixation (the other may be deviated). */
  viewing: Side;
  /** Time constant of the neural integrator (s). */
  integrator: number;
  /** Drift added by unequal vestibular tone or cerebellar disinhibition (deg/s). */
  bias: Direction;
  /** Function of the right and left horizontal canal, 0..1. */
  canal: Record<Side, number>;
  /** False = darkness: no pursuit, no visual fixation; gaze is held on the remembered direction. */
  light: boolean;
  /** Pursuit / slip-cancelling gain, 0..1. */
  pursuit: number;
  infantile: boolean;
}
export const HEALTHY_STATE: OculoState = { palsy: 'none', side: 'R', severity: 0, viewing: 'L', integrator: HEALTHY_INTEGRATOR_S, bias: { x: 0, y: 0 }, canal: { R: 1, L: 1 }, light: true, pursuit: .9, infantile: false };

/** Timing. Dead zone and refractory time follow Optican 2017, Table 1. Pursuit onset (about 0.15 s) and
 *  gain (0.9) sit inside the healthy ranges of Seyedmadani 2025. Saccade latency, pursuit smoothing and the weaker
 *  slip cancelling on a still target (holdGain, holdMax; drifts below holdSmall deg/s are nulled) are representative values, not fitted to data. */
export const TIMING = { latency: .2, refractory: .2, deadZone: .5, darkReset: 3, slipDelay: .13, pursuitTau: .06, holdGain: .6, holdMax: 12, holdSmall: 1.5 } as const;
/** VOR gain with a healthy canal, and what the opposite canal still contributes when that side is lost. */
export const VOR = { gain: .95, residual: .25 } as const;
const LIMIT = 50, DT = .00025, GRID = 5;
export interface EyeNow extends Direction { t: number; vx: number; vy: number }
interface Eye extends EyeNow { vt: number }
export interface Kinematics { amplitude: number; peak: number; duration: number }

const F = (m: number, b: Burst) => (m >= 0 ? b.on * (1 - Math.exp(-m / b.onRange)) : -b.off / b.offRange * m * Math.exp(m / b.offRange));

/** Deterministic simulator. Call `advance` with elapsed milliseconds; it integrates in fixed steps. */
export class Oculomotor {
  t = 0; target: Direction = { x: 0, y: 0 }; targetV: Direction = { x: 0, y: 0 }; head: Direction = { x: 0, y: 0 }; headV: Direction = { x: 0, y: 0 };
  eyes: Record<Side, EyeNow>; /** Conjugate position command (neural integrator). */ n: Direction = { x: 0, y: 0 };
  /** Kinematics of the last completed saccade of the viewing eye. */ last: Kinematics | null = null; saccades = 0;
  private e: Record<Side, Eye>; private r = 0; private l = 0; private m = 0; private u: Direction = { x: 1, y: 0 }; private inSaccade = false; private since = -1; private ended = -1; private carry = 0;
  private vp: Direction = { x: 0, y: 0 }; private hist: Float32Array; private hk = 0; private goal: Direction & { t: number } = { x: 0, y: 0, t: 0 }; private meas: { x: number; y: number; t0: number; peak: number; end: number } | null = null; private lastTarget: Direction = { x: 0, y: 0 };
  s: OculoState;
  constructor(s: OculoState = HEALTHY_STATE) { this.s = s; const z = (): Eye => ({ x: 0, y: 0, t: 0, vx: 0, vy: 0, vt: 0 }); this.e = { R: z(), L: z() }; this.eyes = this.e; this.hist = new Float32Array(Math.ceil(TIMING.slipDelay / .001) * 2); this.settleNow(); }
  /** Changes the patient without jumping the eyes: they drift or refixate as the new state demands. */
  configure(s: OculoState) { const was = this.s; this.s = s; if (was.palsy !== s.palsy || was.side !== s.side || was.severity !== s.severity) this.grid.clear(); if (was.infantile !== s.infantile) { this.r = this.l = this.m = 0; this.inSaccade = false; if (s.infantile) { this.u = { x: 1, y: 0 }; this.m = 1.5; } } }
  /** Puts both eyes where they rest for the present command, without any movement. */
  settleNow(look?: Direction) { if (look) { this.n = { ...look }; this.target = { ...look }; } this.solve(); for (const k of ['R', 'L'] as const) { const g = this.goalOf(k); Object.assign(this.e[k], { x: g.x, y: g.y, t: g.t, vx: 0, vy: 0, vt: 0 }); } this.r = this.l = this.m = 0; this.inSaccade = false; this.vp = { x: 0, y: 0 }; this.hist.fill(0); this.lastTarget = { ...this.target }; this.since = -1; }
  private palsyInput(): PalsyInput { return { palsy: this.s.palsy, side: this.s.side, severity: this.s.severity }; }
  private weak(k: Side) { return this.s.palsy !== 'none' && this.s.severity > 0 && k === this.s.side; }
  private grid = new Map<number, readonly [number, number, number]>();
  /** Resting place of the weak eye at one node of a 5° command grid; solved the first time it is needed. */
  private node(i: number, j: number) { const k = i * 64 + j; let q = this.grid.get(k); if (!q) { const p = affectedEye(this.palsyInput(), { x: i * GRID, y: j * GRID }); q = [p.x - i * GRID, p.y - j * GRID, p.t]; this.grid.set(k, q); } return q; }
  private solve() { if (!this.weak(this.s.side)) return; const a = this.n.x / GRID, b = this.n.y / GRID, i = Math.floor(a), j = Math.floor(b), u = a - i, w = b - j, A = this.node(i, j), B = this.node(i + 1, j), C = this.node(i, j + 1), D = this.node(i + 1, j + 1), m = (k: 0 | 1 | 2) => (A[k] * (1 - u) + B[k] * u) * (1 - w) + (C[k] * (1 - u) + D[k] * u) * w; this.goal = { x: this.n.x + m(0), y: this.n.y + m(1), t: m(2) }; }
  private goalOf(k: Side) { return this.weak(k) ? this.goal : { x: this.n.x, y: this.n.y, t: 0 }; }
  /** Slow-phase velocity of the conjugate command right now (deg/s). */
  get slow(): Direction { const v = this.smooth(); return { x: v.x - this.n.x / this.s.integrator, y: v.y - this.n.y / this.s.integrator }; }
  private smooth(): Direction { const c = this.headV.x >= 0 ? this.s.canal.R : this.s.canal.L, g = VOR.gain * (VOR.residual + (1 - VOR.residual) * c); return { x: this.vp.x + this.s.bias.x - g * this.headV.x, y: this.vp.y + this.s.bias.y - VOR.gain * this.headV.y }; }
  /** Retinal error of the fixating eye. */
  error(): Direction { const e = this.e[this.s.viewing]; return { x: this.target.x - this.head.x - e.x, y: this.target.y - this.head.y - e.y }; }
  get busy() { const e = this.error(), q = this.slow; return this.s.infantile || this.inSaccade || Math.hypot(e.x, e.y) > TIMING.deadZone * 1.5 || Math.hypot(q.x, q.y) > .35 || Math.hypot(this.targetV.x, this.targetV.y, this.headV.x, this.headV.y) > .01 || (['R', 'L'] as const).some(k => Math.hypot(this.e[k].vx, this.e[k].vy, this.e[k].vt) > .05); }

  advance(ms: number) { this.carry += ms; while (this.carry >= 1) { this.carry -= 1; this.milli(); } }
  private milli() {
    const { s } = this, dt = .001; this.t += dt; this.target = { x: this.target.x + this.targetV.x * dt, y: this.target.y + this.targetV.y * dt }; this.head = { x: this.head.x + this.headV.x * dt, y: this.head.y + this.headV.y * dt };
    // pursuit: the slip seen one delay ago plus the command that was running then gives target velocity
    const q = this.slow, N = this.hist.length / 2, k = this.hk % N, sx = this.targetV.x - this.headV.x - q.x, sy = this.targetV.y - this.headV.y - q.y, oldX = this.hist[k * 2], oldY = this.hist[k * 2 + 1]; this.hist[k * 2] = sx + this.vp.x; this.hist[k * 2 + 1] = sy + this.vp.y; this.hk++;
    const moving = Math.hypot(this.targetV.x, this.targetV.y) > .01, g = s.light ? s.pursuit * (moving || Math.hypot(oldX, oldY) < TIMING.holdSmall ? 1 : TIMING.holdGain) : 0, cap = (x: number) => (moving ? x : Math.max(-TIMING.holdMax, Math.min(TIMING.holdMax, x))); this.vp = { x: this.vp.x + (g * cap(oldX) - this.vp.x) * dt / TIMING.pursuitTau, y: this.vp.y + (g * cap(oldY) - this.vp.y) * dt / TIMING.pursuitTau };
    if (s.infantile) { const d = this.target.x - this.lastTarget.x; if (d) this.m += d; } else this.decide(); this.lastTarget = { ...this.target };
    this.solve();
    const v = this.smooth(), B = s.infantile ? INFANTILE_BURST : NORMAL_BURST, gainUp = s.palsy === 'ino' ? 1 + .4 * s.severity : 1, { T1, T2 } = PLANT, T12 = T1 * T2, S = T1 + T2, path = s.infantile ? S : T1;
    const share = (['R', 'L'] as const).map(w => { if (!this.weak(w)) return 1; const b = this.r - this.l; return Math.abs(b) > 1 ? pulseShare(this.palsyInput(), this.u.x * b, this.u.y * b) : pulseShare(this.palsyInput(), v.x, v.y); });
    for (let i = 0; i < 4; i++) {
      const c = DT / B.rise, r1 = (this.r + c * F(this.m, B)) / (1 + c * (1 + B.inhibition * this.l * this.l)), l1 = (this.l + c * F(-this.m, B)) / (1 + c * (1 + B.inhibition * this.r * this.r)); this.r = r1; this.l = l1; const b = r1 - l1; this.m -= b * DT;
      this.n = { x: lim(this.n.x + (b * this.u.x + v.x - this.n.x / s.integrator) * DT), y: lim(this.n.y + (b * this.u.y + v.y - this.n.y / s.integrator) * DT) };
      (['R', 'L'] as const).forEach((w, j) => { const e = this.e[w], G = this.goalOf(w), px = b * this.u.x * (this.weak(w) ? 1 : gainUp) + v.x, py = b * this.u.y + v.y, a = (goal: number, pos: number, vel: number, pulse: number) => (goal - pos + path * share[j] * pulse - S * vel) / T12;
        e.vx += a(G.x, e.x, e.vx, px) * DT; e.vy += a(G.y, e.y, e.vy, py) * DT; e.vt += a(G.t, e.t, e.vt, 0) * DT; e.x += e.vx * DT; e.y += e.vy * DT; e.t += e.vt * DT; });
    }
    this.measure();
  }
  /** Fires a saccade once the error has been outside the dead zone for one latency. */
  private decide() {
    if (this.inSaccade) { if (Math.abs(this.m) < .02 && Math.abs(this.r - this.l) < 3) { this.inSaccade = false; this.ended = this.t; this.saccades++; } return; }
    const e = this.error(), size = Math.hypot(e.x, e.y), zone = this.s.light ? TIMING.deadZone : TIMING.darkReset; if (size < zone) { this.since = -1; return; } if (this.since < 0) this.since = this.t;
    const stuck = (Math.abs(this.n.x) >= LIMIT && e.x * this.n.x > 0 && Math.abs(e.y) < zone) || (Math.abs(this.n.y) >= LIMIT && e.y * this.n.y > 0 && Math.abs(e.x) < zone); if (stuck) return;
    if (this.t - this.since >= TIMING.latency && this.t - this.ended >= TIMING.refractory) { this.u = { x: e.x / size, y: e.y / size }; this.m = size; this.inSaccade = true; this.since = -1; }
  }
  private measure() {
    const e = this.e[this.s.viewing], v = Math.hypot(e.vx, e.vy); if (!this.meas) { if (v > 30 && (this.inSaccade || this.s.infantile)) this.meas = { x: e.x, y: e.y, t0: this.t, peak: v, end: this.t }; return; }
    if (v > this.meas.peak) this.meas.peak = v; if (v > 30) { this.meas.end = this.t; return; } if (this.t - this.meas.end > .004) { this.last = { amplitude: Math.hypot(e.x - this.meas.x, e.y - this.meas.y), peak: this.meas.peak, duration: (this.meas.end - this.meas.t0) * 1000 }; this.meas = null; }
  }
}
const lim = (x: number) => Math.max(-LIMIT, Math.min(LIMIT, x));
/** Peak velocity (deg/s) expected from the healthy group of Guadron 2023: 1 / (α/R + β), 1/α = 107 s⁻¹, 1/β = 616 deg/s. */
export const mainSequence = (amplitude: number) => 1 / (1 / (107 * amplitude) + 1 / 616);
