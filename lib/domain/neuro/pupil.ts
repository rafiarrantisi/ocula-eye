// Qualitative pupillary light reflex model (GOAL 03/05). Encodes only the
// sourced wiring (claims C-PUPIL-001..003): the lit eye's retina and optic
// nerve feed both pretectal areas, each pretectal area drives both
// Edinger-Westphal nuclei, and each eye's CN III / ciliary ganglion drives its
// own sphincter. Outputs are relative constriction (0..1), not millimetres.

export type Side = 'R' | 'L';
export type PupilLesion = 'none' | 'optic-R' | 'optic-L' | 'cn3-R' | 'cn3-L';
export interface PupilInput { light: 'none' | Side; lesion: PupilLesion; /** 0 = intact, 1 = complete loss at the lesion. */ severity: number }
export interface PupilOutput { R: number; L: number; afferentDrive: number }

export function pupilResponse({ light, lesion, severity }: PupilInput): PupilOutput {
  const s = Math.max(0, Math.min(1, severity));
  if (light === 'none') return { R: 0, L: 0, afferentDrive: 0 };
  // Afferent: only the stimulated eye's nerve carries the light signal.
  const afferentDrive = lesion === `optic-${light}` ? 1 - s : 1;
  // Bilateral pretectal → bilateral EW: both eyes receive the same drive.
  const efferent = (side: Side) => (lesion === `cn3-${side}` ? 1 - s : 1);
  return { R: afferentDrive * efferent('R'), L: afferentDrive * efferent('L'), afferentDrive };
}

/** Swinging-flashlight comparison: which eye shows paradoxical dilation when the light swings onto it. */
export function swingingFlashlight(lesion: PupilLesion, severity: number): { rapd: Side | null; litR: PupilOutput; litL: PupilOutput } {
  const litR = pupilResponse({ light: 'R', lesion, severity });
  const litL = pupilResponse({ light: 'L', lesion, severity });
  const diff = litR.afferentDrive - litL.afferentDrive;
  return { rapd: Math.abs(diff) < 1e-9 ? null : diff < 0 ? 'R' : 'L', litR, litL };
}

/** Illustrative diameter for drawing: 6 mm dark-adapted → 3 mm at full constriction. */
export const pupilDiameterMm = (constriction: number) => 6 - 3 * Math.max(0, Math.min(1, constriction));
