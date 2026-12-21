// Visual pathway routing model (GOAL 05). Field defects are *computed* by
// routing every field quadrant of each eye along its fibre path and checking
// whether the lesion lies on it — they are not a lookup table. Rules (claims
// C-VP-001..003): the optics invert the image (temporal field → nasal retina,
// superior field → inferior retina); nasal retinal fibres cross at the chiasm;
// each tract and cortex carries the contralateral hemifield; inferior
// (Meyer loop, temporal lobe) radiation fibres carry the superior field and
// superior (parietal) fibres the inferior field.

export type Eye = 'OD' | 'OS';
export type Hemi = 'left' | 'right'; // patient's left/right in visual space
export type Vert = 'upper' | 'lower';
export interface Quadrant { eye: Eye; hemi: Hemi; vert: Vert }
export type Side = 'R' | 'L';
export type LesionSite = 'none' | `optic-nerve-${Side}` | 'chiasm' | `optic-tract-${Side}` | `meyer-${Side}` | `parietal-${Side}` | `occipital-${Side}`;
export const LESIONS: LesionSite[] = ['none', 'optic-nerve-R', 'optic-nerve-L', 'chiasm', 'optic-tract-R', 'optic-tract-L', 'meyer-R', 'meyer-L', 'parietal-R', 'parietal-L', 'occipital-R', 'occipital-L'];

const eyeSide = (eye: Eye): Side => (eye === 'OD' ? 'R' : 'L');

/** The sequence of structures a quadrant's fibres pass through. */
export function fibrePath(q: Quadrant): string[] {
  // Field side relative to the eye: temporal field is on the eye's own side.
  const temporalField = (q.eye === 'OD') === (q.hemi === 'right');
  const nasalRetina = temporalField; // image inversion
  const crosses = nasalRetina;
  const hemisphere: Side = crosses ? (eyeSide(q.eye) === 'R' ? 'L' : 'R') : eyeSide(q.eye);
  const radiation = q.vert === 'upper' ? `meyer-${hemisphere}` : `parietal-${hemisphere}`;
  return [`optic-nerve-${eyeSide(q.eye)}`, ...(crosses ? ['chiasm'] : []), `optic-tract-${hemisphere}`, radiation, `occipital-${hemisphere}`];
}

export const ALL_QUADRANTS: Quadrant[] = (['OS', 'OD'] as Eye[]).flatMap(eye => (['left', 'right'] as Hemi[]).flatMap(hemi => (['upper', 'lower'] as Vert[]).map(vert => ({ eye, hemi, vert }))));

/** True where the quadrant is lost. A central chiasmal lesion only interrupts crossing fibres. */
export function fieldLoss(lesion: LesionSite): Map<string, boolean> {
  const out = new Map<string, boolean>();
  for (const q of ALL_QUADRANTS) out.set(key(q), lesion !== 'none' && fibrePath(q).includes(lesion));
  return out;
}
export const key = (q: Quadrant) => `${q.eye}:${q.hemi}:${q.vert}`;

export type DefectName = 'normal' | 'monocular-loss' | 'bitemporal-hemianopia' | 'homonymous-hemianopia' | 'superior-quadrantanopia' | 'inferior-quadrantanopia';

/** Classifies a computed field pattern (used for captions and tests). */
export function classify(loss: Map<string, boolean>): { name: DefectName; side?: Hemi; eye?: Eye } {
  const lost = ALL_QUADRANTS.filter(q => loss.get(key(q)));
  if (!lost.length) return { name: 'normal' };
  const eyes = new Set(lost.map(q => q.eye));
  if (eyes.size === 1 && lost.length === 4) return { name: 'monocular-loss', eye: lost[0].eye };
  const temporal = lost.every(q => (q.eye === 'OD') === (q.hemi === 'right'));
  if (temporal && lost.length === 4) return { name: 'bitemporal-hemianopia' };
  const hemis = new Set(lost.map(q => q.hemi));
  if (hemis.size === 1 && eyes.size === 2) {
    const side = lost[0].hemi;
    if (lost.length === 4) return { name: 'homonymous-hemianopia', side };
    if (lost.every(q => q.vert === 'upper')) return { name: 'superior-quadrantanopia', side };
    if (lost.every(q => q.vert === 'lower')) return { name: 'inferior-quadrantanopia', side };
  }
  throw new Error(`unclassified pattern for ${lost.map(key).join(',')}`);
}
