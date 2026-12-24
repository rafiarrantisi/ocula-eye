import type { SceneDef } from './types.ts';

export const def: SceneDef = {
  id: 'retinal-circuit', group: 'physiology', animated: true,
  title: { id: 'Sirkuit retina: jalur vertikal dan lateral', en: 'Retinal circuit: vertical and lateral paths' }, short: { id: 'Sirkuit retina', en: 'Retinal circuit' },
  objective: { id: 'Menelusuri sinyal fotoreseptor → bipolar → ganglion dan peran sel lateral.', en: 'Trace photoreceptor → bipolar → ganglion and the role of lateral cells.' },
  question: { id: 'Sel batang terhubung ke bipolar jenis apa?', en: 'Which bipolar type do rods connect to?' },
  reveal: { id: 'Hanya bipolar ON; kerucut memakai ON dan OFF.', en: 'Only ON bipolars; cones use both ON and OFF.' },
  misconception: { id: 'Sel ganglion bukan sekadar kabel: masukan bipolar sudah diolah oleh sel horizontal dan amakrin.', en: 'Ganglion cells are not mere cables: bipolar input is already shaped by horizontal and amacrine cells.' },
  representation: 'schematic', cue: { id: 'Sirkuit skematik: urutan lapisan benar, tetapi jumlah, ukuran, dan jarak sel disederhanakan.', en: 'Circuit schematic: the layer order is correct, but cell number, size and spacing are simplified.' },
  params: {},

  steps: [
    { id: 'vertical', title: { id: 'Jalur vertikal', en: 'Vertical pathway' }, body: { id: 'Fotoreseptor melepas glutamat ke bipolar; bipolar memberi masukan eksitatori ke ganglion.', en: 'Photoreceptors release glutamate onto bipolars; bipolars excite ganglion cells.' }, claims: ['C-RC-001'] },
    { id: 'lateral', title: { id: 'Jalur lateral', en: 'Lateral pathways' }, body: { id: 'Sel horizontal memberi masukan GABA ke bipolar; amakrin menghambat terminal bipolar di IPL.', en: 'Horizontal cells give GABA input to bipolars; amacrine cells inhibit bipolar terminals in the IPL.' }, claims: ['C-RC-001'] },
    { id: 'on-off', title: { id: 'ON dan OFF', en: 'ON and OFF' }, body: { id: 'Bipolar kerucut terdiri atas tipe ON dan OFF.', en: 'Cone bipolars come in ON and OFF types.' }, claims: ['C-RC-002'],
      prediction: { question: { id: 'Sel batang terhubung ke bipolar…', en: 'Rods connect to…' }, options: [{ id: 'ON saja', en: 'ON only' }, { id: 'OFF saja', en: 'OFF only' }, { id: 'ON dan OFF', en: 'ON and OFF' }], answer: 0, reveal: { id: 'ON saja (menurut NBK545310); kerucut membutuhkan ON dan OFF untuk detail dan warna.', en: 'ON only (per NBK545310); cones need both ON and OFF for detail and colour.' } } },
  ],
};
export default def;
