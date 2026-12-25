import type { SceneDef } from './types.ts';

export const def: SceneDef = {
  id: 'pupil-dynamics', group: 'living', animated: true,
  title: { id: 'Pupil menurut waktu', en: 'The pupil in time' }, short: { id: 'Pupil menurut waktu', en: 'The pupil in time' },
  objective: { id: 'Rancangan', en: 'Draft' }, question: { id: 'Rancangan', en: 'Draft' }, reveal: { id: 'Rancangan', en: 'Draft' }, misconception: { id: 'Rancangan', en: 'Draft' },
  representation: 'quantitative-model', cue: { id: 'Rancangan', en: 'Draft' },
  params: {},
  steps: [{ id: 'draft', title: { id: 'Pupil menurut waktu', en: 'The pupil in time' }, body: { id: 'Rancangan', en: 'Draft' }, claims: ['C-PUPIL-001'] }],
};
export default def;
