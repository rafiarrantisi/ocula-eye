import type { SceneDef } from './types.ts';

export const def: SceneDef = {
  id: 'glaucoma', group: 'living', animated: true,
  title: { id: 'Glaukoma', en: 'Glaucoma' }, short: { id: 'Glaukoma', en: 'Glaucoma' },
  objective: { id: 'Rancangan', en: 'Draft' }, question: { id: 'Rancangan', en: 'Draft' }, reveal: { id: 'Rancangan', en: 'Draft' }, misconception: { id: 'Rancangan', en: 'Draft' },
  representation: 'quantitative-model', cue: { id: 'Rancangan', en: 'Draft' },
  params: {},
  steps: [{ id: 'draft', title: { id: 'Glaukoma', en: 'Glaucoma' }, body: { id: 'Rancangan', en: 'Draft' }, claims: ['C-GLC-002'] }],
};
export default def;
