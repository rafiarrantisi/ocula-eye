// Qualitative binocular motility model (GOAL 05). Positions are normalised
// (−1…1), x positive = patient's right, y positive = up. Rules come from
// claims C-EOM-003 and C-MOT-001..004; magnitudes are illustrative, only the
// direction and where a deviation is largest are claimed.

export type Side = 'R' | 'L';
export type Palsy = 'none' | 'cn3' | 'cn4' | 'cn6';
export interface Gaze { x: -1 | 0 | 1; y: -1 | 0 | 1 }
export interface MotilityInput { palsy: Palsy; side: Side; gaze: Gaze; headTilt: 'none' | Side; pupilInvolved: boolean }
export interface EyeState { x: number; y: number; ptosis: boolean; pupilDilated: boolean }
export interface MotilityState { R: EyeState; L: EyeState; /** Affected-eye vertical offset above the fellow eye (CN IV), illustrative units. */ hypertropia: number; /** Horizontal separation toward each other (positive = eso). */ eso: number }

export const NINE_GAZES: Gaze[] = ([1, 0, -1] as const).flatMap(y => ([-1, 0, 1] as const).map(x => ({ x, y })));

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** +1 if moving toward the eye's temporal side (abduction) for a positive x. */
const temporalSign = (eye: Side) => (eye === 'R' ? 1 : -1);

export function motility({ palsy, side, gaze, headTilt, pupilInvolved }: MotilityInput): MotilityState {
  const normal = (): EyeState => ({ x: gaze.x, y: gaze.y, ptosis: false, pupilDilated: false });
  const eyes: Record<Side, EyeState> = { R: normal(), L: normal() };
  const a = eyes[side];
  const t = temporalSign(side);
  let hypertropia = 0;
  if (palsy === 'cn6') {
    // Lateral rectus lost: no abduction past midline, small esotropia at rest.
    const abduction = gaze.x * t;
    a.x = abduction > 0 ? -0.15 * t : gaze.x - 0.15 * t;
  } else if (palsy === 'cn3') {
    // LR and SO unopposed: eye rests down and out; no adduction, elevation or useful depression.
    a.x = clamp(Math.max(gaze.x * t, 0.6), 0.6, 1) * t;
    a.y = -0.4;
    a.ptosis = true;
    a.pupilDilated = pupilInvolved;
  } else if (palsy === 'cn4') {
    // Superior oblique lost: hypertropia, larger in opposite gaze (eye adducted) and with head tilt to the same side.
    const adducted = gaze.x * t < 0;
    hypertropia = 0.15 + (adducted ? 0.15 : 0) + (adducted && gaze.y < 0 ? 0.1 : 0) + (headTilt === side ? 0.15 : headTilt !== 'none' ? -0.1 : 0);
    hypertropia = Math.max(0.02, hypertropia);
    a.y = clamp(gaze.y + hypertropia, -1, 1.4);
  }
  // Eyes turned toward each other: right eye's nasal is −x, left eye's nasal is +x.
  const eso = Number((eyes.L.x - eyes.R.x).toFixed(3));
  return { R: eyes.R, L: eyes.L, hypertropia, eso };
}

/** Gaze in which a palsy produces its largest deviation (diagnostic position). */
export function worstGaze(input: Omit<MotilityInput, 'gaze'>): Gaze {
  let best = NINE_GAZES[4], score = -1;
  for (const g of NINE_GAZES) {
    const s = motility({ ...input, gaze: g });
    const dev = Math.hypot(s.R.x - s.L.x, s.R.y - s.L.y);
    if (dev > score + 1e-9) { score = dev; best = g; }
  }
  return best;
}
