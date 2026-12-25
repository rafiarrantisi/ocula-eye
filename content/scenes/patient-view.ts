import type { SceneDef } from './types.ts';

export const def: SceneDef = {
  id: 'patient-view', group: 'living', animated: true,
  title: { id: 'Lewat mata pasien', en: 'Through the patient’s eyes' }, short: { id: 'Lewat mata pasien', en: 'Through the patient’s eyes' },
  objective: { id: 'Rancangan', en: 'Draft' }, question: { id: 'Rancangan', en: 'Draft' }, reveal: { id: 'Rancangan', en: 'Draft' }, misconception: { id: 'Rancangan', en: 'Draft' },
  representation: 'qualitative-animation', cue: { id: 'Rancangan', en: 'Draft' },
  params: {},
  steps: [{ id: 'draft', title: { id: 'Lewat mata pasien', en: 'Through the patient’s eyes' }, body: { id: 'Rancangan', en: 'Draft' }, claims: ['C-GLC-001'] }],
};
export default def;
