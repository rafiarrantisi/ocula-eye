import type { Phase } from '../../../lib/domain/eye/flow';

// The running angiogram, shared by the scene (which advances it) and the time
// strip (which draws it and lets the lecturer drag it). Outside React, so the
// clock never re-renders the interface.
export const T0 = 9.6, T1 = 600, EARLY = 1.6, RUN = 46;
const K = Math.log((T1 - T0) / EARLY + 1);
/** Position on the strip (0 … 1) ↔ seconds after injection: the first seconds are stretched, the late minutes compressed. */
export const toStrip = (t: number): number => Math.log(Math.max(0, t - T0) / EARLY + 1) / K;
export const fromStrip = (x: number): number => T0 + EARLY * Math.expm1(Math.max(0, Math.min(1, x)) * K);
export const STRIP_SAMPLES = 181;

export interface FlowClock {
  /** Seconds after injection. */ t: number; /** Goes up whenever curves, borders or flow numbers change. */ version: number;
  curves: { artery: Float32Array; cell: Float32Array; vein: Float32Array }; /** Where each phase begins, s. */ phases: { phase: Phase; from: number }[];
  /** Retinal blood flow now and in the healthy eye, µL/min. */ flow: number; normal: number;
  /** Leakage step: brightness of the lesion and of the normal background. */ lesion: Float32Array | null; ready: boolean;
}
const empty = () => new Float32Array(STRIP_SAMPLES);
export const flowClock: FlowClock = { t: T0, version: 0, curves: { artery: empty(), cell: empty(), vein: empty() }, phases: [], flow: 0, normal: 0, lesion: null, ready: false };
