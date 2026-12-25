import type { SceneDef } from './types.ts';

export const def: SceneDef = {
  id: 'eye-movement', group: 'living', animated: true,
  title: { id: 'Gerak mata', en: 'Eye movements' }, short: { id: 'Gerak mata', en: 'Eye movements' },
  objective: { id: 'Rancangan', en: 'Draft' }, question: { id: 'Rancangan', en: 'Draft' }, reveal: { id: 'Rancangan', en: 'Draft' }, misconception: { id: 'Rancangan', en: 'Draft' },
  representation: 'quantitative-model', cue: { id: 'Rancangan', en: 'Draft' },
  params: {},
  steps: [{ id: 'draft', title: { id: 'Gerak mata', en: 'Eye movements' }, body: { id: 'Rancangan', en: 'Draft' }, claims: ['C-MOT-001'] }],
};
export default def;
