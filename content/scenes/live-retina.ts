import type { SceneDef } from './types.ts';

export const def: SceneDef = {
  id: 'live-retina', group: 'living', animated: true,
  title: { id: 'Retina yang merespons', en: 'The responding retina' }, short: { id: 'Retina yang merespons', en: 'The responding retina' },
  objective: { id: 'Rancangan', en: 'Draft' }, question: { id: 'Rancangan', en: 'Draft' }, reveal: { id: 'Rancangan', en: 'Draft' }, misconception: { id: 'Rancangan', en: 'Draft' },
  representation: 'quantitative-model', cue: { id: 'Rancangan', en: 'Draft' },
  params: {},
  steps: [{ id: 'draft', title: { id: 'Retina yang merespons', en: 'The responding retina' }, body: { id: 'Rancangan', en: 'Draft' }, claims: ['C-PHOTO-001'] }],
};
export default def;
