import type { SceneDef } from './types.ts';

export const def: SceneDef = {
  id: 'own-eyes', group: 'living', animated: true,
  title: { id: 'Buktikan di mata sendiri', en: 'Try it on your own eyes' }, short: { id: 'Buktikan di mata sendiri', en: 'Try it on your own eyes' },
  objective: { id: 'Rancangan', en: 'Draft' }, question: { id: 'Rancangan', en: 'Draft' }, reveal: { id: 'Rancangan', en: 'Draft' }, misconception: { id: 'Rancangan', en: 'Draft' },
  representation: 'qualitative-animation', cue: { id: 'Rancangan', en: 'Draft' },
  params: {},
  steps: [{ id: 'draft', title: { id: 'Buktikan di mata sendiri', en: 'Try it on your own eyes' }, body: { id: 'Rancangan', en: 'Draft' }, claims: ['C-VF-001'] }],
};
export default def;
