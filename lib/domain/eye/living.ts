// One eye, one state: every module describes what has gone wrong here, and every
// examination (field, pupil, picture seen by the patient) is read from it.
import type { Point } from './coords.ts';
import { axonsLost, HEALTHY, retained, type NerveDamage } from './glaucoma.ts';
import { fieldLoss, key, type Eye, type LesionSite } from '../neuro/visualPathway.ts';

export interface EyeState {
  eye: Eye;
  /** Axon loss at the disc. */
  nerve: NerveDamage;
  /** Lesion of the visual pathway behind the eye. */
  pathway: LesionSite;
}
export const healthyEye = (eye: Eye): EyeState => ({ eye, nerve: HEALTHY, pathway: 'none' });

/** Is this field position (deg; x temporal for the eye concerned) cut off by the pathway lesion? */
export function pathwayLost(s: EyeState, f: Point): boolean {
  if (s.pathway === 'none') return false;
  const right = s.eye === 'OD' ? f.x >= 0 : f.x < 0; // temporal is to the right for the right eye only
  return fieldLoss(s.pathway).get(key({ eye: s.eye, hemi: right ? 'right' : 'left', vert: f.y >= 0 ? 'upper' : 'lower' })) ?? false;
}
/** Linear sensitivity left at a field position, 0..1. */
export const sensitivity = (s: EyeState, f: Point): number => (pathwayLost(s, f) ? 0 : retained(s.nerve, f));
/** With both eyes open the better eye decides at each position (integrated visual field). x is to the patient's right. */
export const binocular = (r: EyeState, l: EyeState, x: number, y: number): number => Math.max(sensitivity(r, { x, y }), sensitivity(l, { x: -x, y }));
/** Share of the pupil's light signal an eye still sends: the optic nerve fibres left, the quantity Kerrison 2001 relates to an RAPD. */
export const afferent = (s: EyeState): number => (s.pathway === (s.eye === 'OD' ? 'optic-nerve-R' : 'optic-nerve-L') ? 0 : 1 - axonsLost(s.nerve));
