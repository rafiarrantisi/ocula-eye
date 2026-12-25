import type { SceneDef } from './types.ts';

export const def: SceneDef = {
  id: 'retinal-flow', group: 'living', animated: true,
  title: { id: 'Peredaran retina', en: 'Retinal circulation' }, short: { id: 'Peredaran retina', en: 'Retinal circulation' },
  objective: { id: 'Rancangan', en: 'Draft' }, question: { id: 'Rancangan', en: 'Draft' }, reveal: { id: 'Rancangan', en: 'Draft' }, misconception: { id: 'Rancangan', en: 'Draft' },
  representation: 'qualitative-animation', cue: { id: 'Rancangan', en: 'Draft' },
  params: {},
  steps: [{ id: 'draft', title: { id: 'Peredaran retina', en: 'Retinal circulation' }, body: { id: 'Rancangan', en: 'Draft' }, claims: ['C-DR-001'] }],
};
export default def;
