import { NINE_GAZES } from '../../lib/domain/neuro/motility.ts';
import type { SceneDef } from './types.ts';

const GAZE_VALUES = NINE_GAZES.map(g => `${g.x},${g.y}`);

export const def: SceneDef = {
  id: 'motility', group: 'neuro',
  title: { id: 'Motilitas: sembilan arah pandang dan palsi saraf', en: 'Motility: nine gaze positions and nerve palsies' }, short: { id: 'Motilitas', en: 'Motility' },
  objective: { id: 'Mengenali pola palsi CN III, IV, VI dari posisi mata pada sembilan arah pandang.', en: 'Recognise CN III, IV and VI palsy patterns across the nine gaze positions.' },
  question: { id: 'Palsi CN VI kanan: di arah mana diplopia horizontal paling besar?', en: 'Right CN VI palsy: in which gaze is horizontal diplopia largest?' },
  reveal: { id: 'Saat melihat ke kanan (sisi yang sakit).', en: 'Looking right (toward the affected side).' },
  misconception: { id: 'Pada palsi CN IV, kepala justru dimiringkan menjauhi sisi yang sakit; memiringkan ke sisi yang sakit memperberat hipertropia.', en: 'In CN IV palsy the head tilts away from the affected side; tilting toward it worsens the hypertropia.' },
  representation: 'schematic', cue: { id: 'Tampilan menghadap pasien: mata kanan pasien di kiri gambar. Arah deviasi mengikuti sumber; besarnya hanya ilustrasi.', en: 'View facing the patient: the patient’s right eye is on the left of the image. Deviation direction follows the sources; its size is illustrative.' },
  params: { palsy: { kind: 'enum', values: ['none', 'cn3', 'cn4', 'cn6'], default: 'none' }, side: { kind: 'enum', values: ['R', 'L'], default: 'R' }, tilt: { kind: 'enum', values: ['none', 'R', 'L'], default: 'none' }, pupil: { kind: 'bool', default: false }, gaze: { kind: 'enum', values: GAZE_VALUES, default: '0,0' } },
  controls: [
    { kind: 'segment', param: 'palsy', label: { id: 'Palsi', en: 'Palsy' }, options: [{ value: 'none', label: { id: 'Tidak ada', en: 'None' } }, { value: 'cn3', label: { id: 'CN III', en: 'CN III' } }, { value: 'cn4', label: { id: 'CN IV', en: 'CN IV' } }, { value: 'cn6', label: { id: 'CN VI', en: 'CN VI' } }] },
    { kind: 'segment', param: 'side', label: { id: 'Sisi', en: 'Side' }, options: [{ value: 'R', label: { id: 'Kanan', en: 'Right' } }, { value: 'L', label: { id: 'Kiri', en: 'Left' } }], when: p => p.palsy !== 'none' },
    { kind: 'segment', param: 'tilt', label: { id: 'Kepala', en: 'Head tilt' }, options: [{ value: 'R', label: { id: 'Miring kanan', en: 'Tilt right' } }, { value: 'none', label: { id: 'Tegak', en: 'Upright' } }, { value: 'L', label: { id: 'Miring kiri', en: 'Tilt left' } }], when: p => p.palsy === 'cn4' },
    { kind: 'toggle', param: 'pupil', label: { id: 'Pupil terlibat', en: 'Pupil involved' }, when: p => p.palsy === 'cn3' },
  ],
  guard: true,
  steps: [
    { id: 'nine-gaze', title: { id: 'Sembilan arah pandang', en: 'Nine gaze positions' }, body: { id: 'Primer, empat sekunder, dan empat tersier (uji huruf H). Kedua mata bergerak bersama.', en: 'Primary, four secondary and four tertiary positions (the H test). Both eyes move together.' }, claims: ['C-MOT-001', 'C-EOM-003'], set: { palsy: 'none', side: 'R', tilt: 'none', pupil: false, gaze: '0,0' } },
    { id: 'cn6', title: { id: 'Palsi CN VI kanan', en: 'Right CN VI palsy' }, body: { id: 'Rektus lateral kanan lemah: abduksi kanan terbatas, esotropia.', en: 'Right lateral rectus weak: limited right abduction, esotropia.' }, claims: ['C-MOT-002', 'C-EOM-002'], set: { palsy: 'cn6', side: 'R', tilt: 'none', pupil: false, gaze: '0,0' },
      prediction: { question: { id: 'Di arah mana deviasi paling besar?', en: 'In which gaze is the deviation largest?' }, options: [{ id: 'Ke kanan', en: 'Right' }, { id: 'Ke kiri', en: 'Left' }, { id: 'Ke atas', en: 'Up' }], answer: 0, reveal: { id: 'Ke kanan (sisi yang sakit); diplopia horizontal sering lebih berat saat melihat jauh.', en: 'Right (affected side); horizontal diplopia is often worse at distance.' } } },
    { id: 'cn3', title: { id: 'Palsi CN III kanan', en: 'Right CN III palsy' }, body: { id: 'Ptosis; mata kanan ke bawah-luar karena rektus lateral dan oblik superior tidak terlawan. Aktifkan "pupil terlibat".', en: 'Ptosis; right eye down and out as lateral rectus and superior oblique are unopposed. Turn on "pupil involved".' }, claims: ['C-MOT-003', 'C-PUPIL-003'], set: { palsy: 'cn3', side: 'R', tilt: 'none', pupil: false, gaze: '0,0' } },
    { id: 'cn4', title: { id: 'Palsi CN IV kanan', en: 'Right CN IV palsy' }, body: { id: 'Hipertropia kanan. Ubah arah pandang dan kemiringan kepala (uji Bielschowsky).', en: 'Right hypertropia. Change gaze and head tilt (Bielschowsky test).' }, claims: ['C-MOT-004', 'C-EOM-003'], set: { palsy: 'cn4', side: 'R', tilt: 'none', pupil: false, gaze: '0,0' },
      prediction: { question: { id: 'Kemiringan kepala mana yang memperberat hipertropia kanan?', en: 'Which head tilt worsens the right hypertropia?' }, options: [{ id: 'Ke kanan', en: 'Right' }, { id: 'Ke kiri', en: 'Left' }], answer: 0, reveal: { id: 'Ke kanan (sisi yang sama); hipertropia juga bertambah saat melihat ke kiri.', en: 'Right (same side); the hypertropia also increases in left gaze.' } } },
    { id: 'mirror', title: { id: 'Sisi kiri: cermin', en: 'Left side: mirror image' }, body: { id: 'Palsi CN IV kiri dengan kepala miring ke kiri: pola tercermin.', en: 'Left CN IV palsy with head tilted left: the pattern mirrors.' }, claims: ['C-MOT-004'], set: { palsy: 'cn4', side: 'L', tilt: 'L', pupil: false, gaze: '0,0' } },
  ],
};
export default def;
