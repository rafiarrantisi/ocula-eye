import { evaluateAqueous } from '../../lib/domain/simulation/aqueous.ts';
import type { SceneDef } from './types.ts';

export const def: SceneDef = {
  id: 'aqueous-balance', group: 'physiology', animated: true,
  title: { id: 'Aqueous: produksi, aliran keluar, tekanan', en: 'Aqueous: production, outflow, pressure' }, short: { id: 'Aqueous', en: 'Aqueous' },
  objective: { id: 'Memprediksi arah perubahan TIO saat produksi atau fasilitas berubah (keadaan tunak).', en: 'Predict the direction of IOP change when production or facility changes (steady state).' },
  question: { id: 'Fasilitas trabekular turun separuh: TIO model naik atau turun?', en: 'Trabecular facility halves: does model IOP rise or fall?' },
  reveal: { id: 'Naik: P = (F − U)/C + Pv.', en: 'Rises: P = (F − U)/C + Pv.' },
  misconception: { id: 'Angka TIO model bukan prediksi pasien; model tunak tidak menggambarkan waktu.', en: 'The model IOP is not a patient prediction; a steady-state model has no time course.' },
  representation: 'quantitative-model', cue: { id: 'TIO dihitung dengan persamaan Goldmann keadaan tunak: P = (F − U)/C + Pv, dengan Pv 9 mmHg. Nilainya hipotetis, bukan diagnosis; kepadatan partikel mengikuti laju model tetapi kecepatannya ilustrasi.', en: 'IOP uses the steady-state Goldmann equation: P = (F − U)/C + Pv, with Pv 9 mmHg. Values are hypothetical, not a diagnosis; particle density follows model flow but speed is illustrative.' },
  params: { F: { kind: 'number', min: 0.5, max: 4, step: 0.05, default: 2.5 }, C: { kind: 'number', min: 0.05, max: 0.5, step: 0.01, default: 0.3 }, U: { kind: 'number', min: 0, max: 1.5, step: 0.05, default: 0.5 } },
  controls: [
    { kind: 'range', param: 'F', label: { id: 'Produksi (F)', en: 'Production (F)' }, format: (v, l) => `${l === 'id' ? v.toFixed(2).replace('.', ',') : v.toFixed(2)} µL/min` },
    { kind: 'range', param: 'C', label: { id: 'Fasilitas (C)', en: 'Facility (C)' }, format: (v, l) => (l === 'id' ? v.toFixed(2).replace('.', ',') : v.toFixed(2)) },
    { kind: 'range', param: 'U', label: { id: 'Uveosklera (U)', en: 'Uveoscleral (U)' }, format: (v, l) => `${l === 'id' ? v.toFixed(2).replace('.', ',') : v.toFixed(2)} µL/min` },
  ],
  guard: true,
  readout: p => { const r = evaluateAqueous({ F: Number(p.F), C: Number(p.C), U: Number(p.U), Pv: 9 }); return r.ok ? [{ label: { id: 'TIO model', en: 'Model IOP' }, value: `${r.state.IOP.toFixed(1)} mmHg`, tone: 'main' as const }, { label: { id: 'Konvensional', en: 'Conventional' }, value: `${r.state.qConv.toFixed(2)} µL/min` }, { label: { id: 'Uveosklera', en: 'Uveoscleral' }, value: `${r.state.qU.toFixed(2)} µL/min` }] : [{ label: { id: 'Di luar domain model', en: 'Outside the model domain' }, value: '—', tone: 'warn' as const }]; },
  steps: [
    { id: 'route', title: { id: 'Jalur aqueous', en: 'Aqueous route' }, body: { id: 'Dibentuk epitel siliaris (2–3 µL/menit), ke bilik posterior, melalui pupil, keluar lewat TM–Schlemm atau uveosklera.', en: 'Formed by ciliary epithelium (2–3 µL/min), into the posterior chamber, through the pupil, out via TM–Schlemm or uveoscleral routes.' }, claims: ['C-AQ-001', 'C-AQ-002'], set: { F: 2.5, C: 0.3, U: 0.5 } },
    { id: 'resistance', title: { id: 'Resistensi trabekular naik', en: 'Trabecular resistance rises' }, body: { id: 'Fasilitas C diturunkan dari 0,30 ke 0,15.', en: 'Facility C lowered from 0.30 to 0.15.' }, claims: ['C-AQ-003', 'C-GLC-001'], set: { F: 2.5, C: 0.15, U: 0.5 },
      prediction: { question: { id: 'TIO model akan…', en: 'Model IOP will…' }, options: [{ id: 'Naik', en: 'Rise' }, { id: 'Turun', en: 'Fall' }, { id: 'Tetap', en: 'Stay' }], answer: 0, reveal: { id: 'Naik dari 15,7 ke 22,3 mmHg pada model (nilai hipotetis).', en: 'Rises from 15.7 to 22.3 mmHg in the model (hypothetical values).' } } },
    { id: 'production', title: { id: 'Produksi diturunkan', en: 'Production lowered' }, body: { id: 'F diturunkan (prinsip penghambat produksi).', en: 'F lowered (principle of production-reducing drugs).' }, claims: ['C-AQ-003', 'C-DRUG-001'], set: { F: 1.8, C: 0.15, U: 0.5 } },
    { id: 'uveoscleral', title: { id: 'Aliran uveosklera dinaikkan', en: 'Uveoscleral outflow raised' }, body: { id: 'U dinaikkan dari 0,50 ke 1,00 (prinsip analog prostaglandin). Fasilitas trabekular tetap rendah, tetapi beban jalur konvensional berkurang.', en: 'U raised from 0.50 to 1.00 (principle of prostaglandin analogues). Trabecular facility stays low, but the conventional route carries less.' }, claims: ['C-AQ-003', 'C-DRUG-001'], set: { F: 2.5, C: 0.15, U: 1 } },
  ],
};
export default def;
