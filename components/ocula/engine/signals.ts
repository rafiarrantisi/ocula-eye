import type { L10n } from '../../../content/scenes/types';

// Time signals written by a running simulation and drawn by <Trace>. A ring
// buffer outside React, so 60 samples a second never re-render the interface.
export type Tone = 'ink' | 'accent' | 'lesion' | 'flow' | 'muted';
export interface Channel { label: L10n; tone: Tone; dash?: boolean }
export interface SignalSpec { channels: Channel[]; /** Visible window in seconds. */ seconds: number; min: number; max: number; unit: string; title: L10n; ticks?: number[] }
export class Signal {
  private n = 0; private readonly cap: number; private readonly t: Float32Array; private readonly v: Float32Array; version = 0;
  constructor(public spec: SignalSpec, hz = 120) { this.cap = Math.ceil(spec.seconds * hz) + 2; this.t = new Float32Array(this.cap); this.v = new Float32Array(this.cap * spec.channels.length); }
  /** `t` in simulation seconds; NaN leaves a gap in that channel. */
  push(t: number, values: number[]) { const k = this.n % this.cap; this.t[k] = t; const c = this.spec.channels.length; for (let i = 0; i < c; i++) this.v[k * c + i] = values[i]; this.n++; this.version++; }
  clear() { this.n = 0; this.version++; }
  get now() { return this.n ? this.t[(this.n - 1) % this.cap] : 0; }
  each(f: (t: number, values: (i: number) => number) => void) { const c = this.spec.channels.length; for (let q = Math.max(0, this.n - this.cap); q < this.n; q++) { const k = q % this.cap; f(this.t[k], i => this.v[k * c + i]); } }
}
export const signals = new Map<string, Signal>();
/** Registers a signal for the topic being shown; replaces an older one with the same name. */
export function signal(name: string, spec: SignalSpec, hz?: number): Signal { const s = new Signal(spec, hz); signals.set(name, s); return s; }
