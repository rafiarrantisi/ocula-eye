import type { SceneDef } from './types.ts';

export const def: SceneDef = {
  id: 'interventions', group: 'clinical', animated: true,
  title: { id: 'Prinsip intervensi (konseptual)', en: 'Intervention principles (conceptual)' }, short: { id: 'Intervensi', en: 'Interventions' },
  objective: { id: 'Menautkan kelas obat dan tindakan dengan jaringan target dan mekanismenya.', en: 'Link drug classes and procedures to their target tissue and mechanism.' },
  question: { id: 'Obat mana yang bekerja pada jalur keluar, bukan produksi?', en: 'Which drug acts on outflow rather than production?' },
  reveal: { id: 'Analog prostaglandin (aliran uveosklera ↑).', en: 'Prostaglandin analogues (uveoscleral outflow ↑).' },
  misconception: { id: 'Prinsip mekanisme bukan anjuran terapi: tanpa dosis, indikasi pasien, atau langkah operasi.', en: 'A mechanism principle is not treatment advice: no dosing, patient indication or operative steps.' },
  representation: 'schematic', cue: { id: 'Prinsip mekanisme saja: tanpa dosis, indikasi pasien, atau langkah operasi.', en: 'Mechanism principles only: no dosing, patient indication or operative steps.' },
  params: {},

  steps: [
    { id: 'drugs', title: { id: 'Kelas obat dan jaringan target', en: 'Drug classes and target tissues' }, body: { id: 'Penyekat beta dan penghambat karbonat anhidrase menurunkan produksi di epitel siliaris; analog prostaglandin meningkatkan aliran uveosklera. Coba arah efeknya di scene Aqueous.', en: 'Beta-blockers and carbonic anhydrase inhibitors lower production at the ciliary epithelium; prostaglandin analogues raise uveoscleral outflow. Try the direction in the Aqueous scene.' }, claims: ['C-DRUG-001', 'C-AQ-003'],
      prediction: { question: { id: 'Latanoprost terutama…', en: 'Latanoprost mainly…' }, options: [{ id: 'Menurunkan produksi', en: 'Lowers production' }, { id: 'Meningkatkan aliran uveosklera', en: 'Raises uveoscleral outflow' }], answer: 1, reveal: { id: 'Meningkatkan aliran uveosklera (agonis reseptor FP).', en: 'Raises uveoscleral outflow (FP receptor agonist).' } } },
    { id: 'lpi', title: { id: 'Iridotomi perifer (prinsip)', en: 'Peripheral iridotomy (principle)' }, body: { id: 'Lubang kecil di iris perifer membuat aqueous mengalir dari bilik posterior ke anterior tanpa melewati pupil. Batas: lihat pelajaran Blok pupil.', en: 'A small peripheral iris opening lets aqueous pass from posterior to anterior chamber without crossing the pupil. Limits: see the Pupillary block lesson.' }, claims: ['C-PACG-003', 'C-PACG-002'] },
    { id: 'phaco', title: { id: 'Ekstraksi katarak dengan IOL (prinsip)', en: 'Cataract extraction with IOL (principle)' }, body: { id: 'Fakoemulsifikasi mengemulsikan nukleus melalui kapsuloreksis, korteks dibersihkan, dan IOL lipat ditanam di kantong kapsul.', en: 'Phacoemulsification emulsifies the nucleus through a capsulorhexis, cortex is removed, and a foldable IOL is placed in the capsular bag.' }, claims: ['C-CAT-002'] },
    { id: 'filtration', title: { id: 'Bedah filtrasi (prinsip)', en: 'Filtration surgery (principle)' }, body: { id: 'Untuk kasus lanjut, trabekulektomi dan alat drainase membuat jalur keluar alternatif; sebagian alat mengalirkan aqueous ke ruang subkonjungtiva.', en: 'For advanced cases, trabeculectomy and drainage devices create an alternative outflow; some devices shunt aqueous to the subconjunctival space.' }, claims: ['C-FILT-001'] },
  ],
};
export default def;
