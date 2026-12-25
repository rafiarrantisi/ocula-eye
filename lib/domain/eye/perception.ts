// What reaches awareness, as far as it can be computed or has been described by patients.
// Quantitative parts: blur-disc size, straylight veil. Everything else is a picture of
// what patients report (claims C-PV-*), never a measurement of what they see.

import { unifiedPupil } from './pupil.ts';

const DEG = 180 / Math.PI;
/** Angular diameter (deg) of the blur disc for a pupil (mm) and a defocus (dioptres): pupil times defocus, in radians. */
export const blurDisc = (pupilMm: number, defocusD: number): number => (pupilMm / 1000) * Math.abs(defocusD) * DEG;

export interface Refraction { /** Refractive error, dioptres; myopia negative. */ error: number; /** Accommodation available, dioptres. */ amplitude: number }
/** Vergence (dioptres, 1/distance) the eye is focused for while it looks at a target of vergence `target`. */
export function focusFor(r: Refraction, target: number): number { const a = Math.max(0, Math.min(r.amplitude, target + r.error)); return -r.error + a; }
export const defocusAt = (r: Refraction, target: number, v: number): number => v - focusFor(r, target);

/** Straylight parameter with age for eyes without cataract (van den Berg 2007): log s = log s0 + log(1 + (age/65)^4). */
export const LOG_S_YOUNG = 0.9; // printed in Gholami 2017, Eq. 1
export const logStraylight = (age: number): number => LOG_S_YOUNG + Math.log10(1 + (age / 65) ** 4);
/** Mean straylight by cataract type (Gholami 2017, log units). */
export const CATARACT_LOG_S = Object.freeze({ nuclear: 1.22, cortical: 1.26, psc: 1.48 });
export type CataractKind = keyof typeof CATARACT_LOG_S;
/** Veil added on top of what a young eye already scatters; multiplies the veil map computed for s = 1. */
export const extraStraylight = (logS: number): number => Math.max(0, 10 ** logS - 10 ** LOG_S_YOUNG);

/** Objective amplitude of accommodation with age, dioptres (Anderson 2008, 376 people aged 3 to 70). */
export const accommodationAt = (age: number): number => 7.083 / (1 + Math.exp(0.2031 * (age - 36.2) - 0.6109));
/** Daylight and lit-street luminance (cd/m2): assumed scene values that set the pupil through the unified formula. */
export const STREET = Object.freeze({ day: 2000, night: 1, fieldDeg2: Math.PI * 20 ** 2 });
export const streetPupil = (age: number, night: boolean): number => unifiedPupil(night ? STREET.night : STREET.day, STREET.fieldDeg2, age, 2);

/**
 * How lost sensitivity is drawn, in dB below a healthy eye. Patients matched "normal", "mild blur" and "severe blur or
 * missing" at mean thresholds of about 24, 17 and 9 dB (Gagrani 2022); with a healthy threshold near 30 dB that is a
 * loss of about 7, 13 and 21 dB. The scatter in that study is large, and it gives no width for the blur.
 */
export const FELT = Object.freeze({ startDb: 7, mildDb: 13, severeDb: 21 });
export const dbLost = (t: number): number => Math.min(30, -10 * Math.log10(Math.max(1e-3, t)));
