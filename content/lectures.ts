import type { L10n } from './scenes/types.ts';

/** A lecture is an ordered walk through scene steps, driven by next/back only. */
export interface Lecture { id: string; title: L10n; items: { scene: string; step: number }[] }

const all = (scene: string, n: number) => Array.from({ length: n }, (_, step) => ({ scene, step }));

export const lectures: Lecture[] = [
  { id: 'blok-pupil', title: { id: 'Blok pupil', en: 'Pupillary block' }, items: [...all('pupil-block', 6), { scene: 'interventions', step: 1 }, { scene: 'pathology', step: 1 }] },
  { id: 'jalur-visual', title: { id: 'Jalur visual dan pupil', en: 'Visual pathway and pupil' }, items: [...all('visual-pathway', 7), ...all('pupil-reflex', 5), { scene: 'motility', step: 0 }, { scene: 'motility', step: 3 }] },
  { id: 'refraksi', title: { id: 'Refraksi dan akomodasi', en: 'Refraction and accommodation' }, items: [...all('optics', 6), { scene: 'pupil-reflex', step: 0 }, { scene: 'pupil-reflex', step: 1 }] },
  { id: 'glaukoma', title: { id: 'Glaukoma: dari serabut ke penglihatan', en: 'Glaucoma: from fibre to sight' }, items: [...all('glaucoma', 6), { scene: 'patient-view', step: 1 }, { scene: 'pupil-dynamics', step: 2 }] },
  { id: 'sumbatan-retina', title: { id: 'Sumbatan pembuluh retina', en: 'Retinal vessel occlusion' }, items: [...all('retinal-flow', 7), { scene: 'patient-view', step: 4 }] },
  { id: 'pupil-gerak-mata', title: { id: 'Memeriksa pupil dan gerak mata', en: 'Examining pupils and eye movements' }, items: [...all('pupil-dynamics', 6), ...all('eye-movement', 8), { scene: 'patient-view', step: 6 }] },
];

export function lectureItem(lecture: Lecture, pos: number) {
  return lecture.items[Math.max(0, Math.min(lecture.items.length - 1, pos))];
}
