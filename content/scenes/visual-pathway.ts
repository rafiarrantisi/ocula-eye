import { LESIONS, type LesionSite } from '../../lib/domain/neuro/visualPathway.ts';
import type { SceneDef, L10n } from './types.ts';

export const SITE_NAMES: Record<LesionSite, L10n> = {
  none: { id: 'Tanpa lesi', en: 'No lesion' },
  'optic-nerve-R': { id: 'N. optikus kanan', en: 'Right optic nerve' }, 'optic-nerve-L': { id: 'N. optikus kiri', en: 'Left optic nerve' },
  chiasm: { id: 'Kiasma (sentral)', en: 'Chiasm (central)' },
  'optic-tract-R': { id: 'Traktus optikus kanan', en: 'Right optic tract' }, 'optic-tract-L': { id: 'Traktus optikus kiri', en: 'Left optic tract' },
  'meyer-R': { id: 'Loop Meyer kanan (temporal)', en: 'Right Meyer loop (temporal)' }, 'meyer-L': { id: 'Loop Meyer kiri (temporal)', en: 'Left Meyer loop (temporal)' },
  'parietal-R': { id: 'Radiasio parietal kanan', en: 'Right parietal radiation' }, 'parietal-L': { id: 'Radiasio parietal kiri', en: 'Left parietal radiation' },
  'occipital-R': { id: 'Korteks oksipital kanan', en: 'Right occipital cortex' }, 'occipital-L': { id: 'Korteks oksipital kiri', en: 'Left occipital cortex' },
};
export const DEFECT: Record<string, L10n> = {
  normal: { id: 'Lapang pandang utuh', en: 'Full fields' },
  'monocular-loss': { id: 'Kehilangan monokular', en: 'Monocular loss' },
  'bitemporal-hemianopia': { id: 'Hemianopia bitemporal', en: 'Bitemporal hemianopia' },
  'homonymous-hemianopia': { id: 'Hemianopia homonim', en: 'Homonymous hemianopia' },
  'superior-quadrantanopia': { id: 'Kuadrantanopia superior homonim', en: 'Homonymous superior quadrantanopia' },
  'inferior-quadrantanopia': { id: 'Kuadrantanopia inferior homonim', en: 'Homonymous inferior quadrantanopia' },
};
const quizStep = (n: number, lesion: LesionSite, answer: number, options: L10n[], reveal: L10n, claims: string[]) => ({
  id: `lesion-${lesion}`, title: { id: `Lesi misteri ${n}`, en: `Mystery lesion ${n}` }, body: { id: 'Baca pola lapang pandang kedua mata sebelum membuka jawaban.', en: 'Read both eyes’ field pattern before revealing.' }, claims, set: { lesion },
  prediction: { question: { id: 'Di mana lesinya?', en: 'Where is the lesion?' }, options, answer, reveal },
});
const O = (k: LesionSite) => SITE_NAMES[k];

export const def: SceneDef = {
  id: 'visual-pathway', group: 'neuro',
  title: { id: 'Jalur visual: lokasi lesi dan pola lapang pandang', en: 'Visual pathway: lesion site and field pattern' }, short: { id: 'Jalur visual', en: 'Visual pathway' },
  objective: { id: 'Memprediksi pola lapang pandang dari lokasi lesi dan sebaliknya.', en: 'Predict the field pattern from the lesion site and vice versa.' },
  question: { id: 'Lesi traktus optikus kiri menyebabkan defek apa?', en: 'What does a left optic tract lesion cause?' },
  reveal: { id: 'Hemianopia homonim kanan: traktus membawa lapang pandang kontralateral kedua mata.', en: 'Right homonymous hemianopia: the tract carries the contralateral field of both eyes.' },
  misconception: { id: 'Lesi di belakang kiasma tidak menyebabkan kebutaan satu mata; defeknya homonim di kedua mata.', en: 'Lesions behind the chiasm do not blind one eye; the defect is homonymous in both eyes.' },
  representation: 'schematic', cue: { id: 'Serabut dan defek lapang pandang dihitung dari rute yang sama. Dilihat dari atas, kiri gambar adalah kiri pasien; lapang pandang digambar seperti dilihat pasien. Otak disederhanakan dan macular sparing tidak dimodelkan.', en: 'Fibres and field defects are computed from the same routes. Seen from above, image left is the patient’s left; fields are drawn as the patient sees them. The brain is simplified and macular sparing is not modelled.' },
  params: { show: { kind: 'enum', values: ['cross', 'field'], default: 'cross' }, near: { kind: 'bool', default: false }, lesion: { kind: 'enum', values: LESIONS, default: 'none' } },
  controls: [
    { kind: 'select', param: 'lesion', label: { id: 'Lokasi lesi', en: 'Lesion site' }, options: LESIONS.map(l => ({ value: l, label: SITE_NAMES[l] })) },
    { kind: 'segment', param: 'show', label: { id: 'Warnai menurut', en: 'Colour by' }, options: [{ value: 'cross', label: { id: 'Persilangan', en: 'Crossing' } }, { value: 'field', label: { id: 'Lapang pandang', en: 'Visual field' } }] },
    { kind: 'toggle', param: 'near', label: { id: 'Dekatkan kiasma', en: 'Zoom to chiasm' } },
    { kind: 'link', label: { id: 'Lewat mata pasien', en: 'Patient’s view' }, to: p => ({ scene: 'patient-view', step: 5, params: { les: String(p.lesion) } }), when: p => p.lesion !== 'none' },
  ],
  guard: true, animated: true,
  steps: [
    { id: 'conventions', title: { id: 'Konvensi dan persilangan', en: 'Conventions and crossing' }, body: { id: 'Serabut retina nasal menyilang di kiasma; traktus, radiasio, dan korteks membawa lapang pandang kontralateral. Pilih lesi untuk mencoba.', en: 'Nasal retinal fibres cross at the chiasm; tract, radiation and cortex carry the contralateral field. Choose a lesion to try.' }, claims: ['C-VP-001'], set: { lesion: 'none' } },
    quizStep(1, 'optic-nerve-R', 0, [O('optic-nerve-R'), O('chiasm'), O('optic-tract-R')], { id: 'N. optikus kanan: kehilangan seluruh lapang pandang OD saja (prakiasma).', en: 'Right optic nerve: loss of the whole OD field only (prechiasmal).' }, ['C-VP-001']),
    quizStep(2, 'chiasm', 1, [O('optic-tract-L'), O('chiasm'), O('occipital-R')], { id: 'Kiasma sentral: serabut nasal yang menyilang terputus → hemianopia bitemporal (mis. massa hipofisis di bawah kiasma).', en: 'Central chiasm: crossing nasal fibres interrupted → bitemporal hemianopia (e.g. a pituitary mass below the chiasm).' }, ['C-VP-001', 'C-VP-003']),
    quizStep(3, 'optic-tract-L', 2, [O('optic-nerve-L'), O('chiasm'), O('optic-tract-L')], { id: 'Traktus optikus kiri → hemianopia homonim kanan.', en: 'Left optic tract → right homonymous hemianopia.' }, ['C-VP-001']),
    quizStep(4, 'meyer-L', 0, [O('meyer-L'), O('parietal-L'), O('meyer-R')], { id: 'Loop Meyer kiri (lobus temporal) → kuadrantanopia superior homonim kanan.', en: 'Left Meyer loop (temporal lobe) → right homonymous superior quadrantanopia.' }, ['C-VP-002']),
    quizStep(5, 'parietal-L', 1, [O('meyer-L'), O('parietal-L'), O('parietal-R')], { id: 'Radiasio parietal kiri → kuadrantanopia inferior homonim kanan.', en: 'Left parietal radiation → right homonymous inferior quadrantanopia.' }, ['C-VP-002']),
    quizStep(6, 'occipital-R', 2, [O('optic-tract-L'), O('optic-nerve-R'), O('occipital-R')], { id: 'Korteks oksipital kanan → hemianopia homonim kiri (makula sparing tidak dimodelkan).', en: 'Right occipital cortex → left homonymous hemianopia (macular sparing not modelled).' }, ['C-VP-001', 'C-VP-002']),
  ],
};
export default def;
