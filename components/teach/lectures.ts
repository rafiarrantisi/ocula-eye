import type { L10n } from './types';

/** A lecture is an ordered walk through scene steps, driven by next/back only. */
export interface Lecture { id: string; title: L10n; items: { scene: string; step: number }[] }

const all = (scene: string, n: number) => Array.from({ length: n }, (_, step) => ({ scene, step }));

export const lectures: Lecture[] = [
  { id: 'blok-pupil', title: { id: 'Kuliah: Blok pupil', en: 'Lecture: Pupillary block' }, items: [...all('pupil-block', 6), { scene: 'interventions', step: 1 }, { scene: 'pathology', step: 1 }] },
  { id: 'jalur-visual', title: { id: 'Kuliah: Jalur visual dan pupil', en: 'Lecture: Visual pathway and pupil' }, items: [...all('visual-pathway', 7), ...all('pupil-reflex', 5), { scene: 'motility', step: 0 }, { scene: 'motility', step: 3 }] },
  { id: 'refraksi', title: { id: 'Kuliah: Refraksi dan akomodasi', en: 'Lecture: Refraction and accommodation' }, items: [...all('optics', 6), { scene: 'pupil-reflex', step: 0 }, { scene: 'pupil-reflex', step: 1 }] },
];

export function lectureItem(lecture: Lecture, pos: number) {
  return lecture.items[Math.max(0, Math.min(lecture.items.length - 1, pos))];
}
