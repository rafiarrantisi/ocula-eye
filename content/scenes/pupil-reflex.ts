import { swingingFlashlight, type PupilLesion } from '../../lib/domain/neuro/pupil.ts';
import type { SceneDef } from './types.ts';

export const def: SceneDef = {
  id: 'pupil-reflex', group: 'physiology', animated: true,
  title: { id: 'Refleks cahaya pupil: langsung, konsensual, RAPD', en: 'Pupillary light reflex: direct, consensual, RAPD' }, short: { id: 'Refleks pupil', en: 'Pupil reflex' },
  objective: { id: 'Memisahkan defek aferen dan eferen dari respons kedua pupil.', en: 'Separate afferent from efferent defects using both pupils.' },
  question: { id: 'Cahaya ke mata dengan neuropati optik: apa yang terjadi pada kedua pupil?', en: 'Light into an eye with optic neuropathy: what do both pupils do?' },
  reveal: { id: 'Keduanya konstriksi lebih lemah (dorongan aferen turun); anisokoria tidak terjadi karena eferen utuh.', en: 'Both constrict less (afferent drive falls); no anisocoria because the efferent limb is intact.' },
  misconception: { id: 'RAPD tidak membuat pupil yang sakit lebih besar saat istirahat; kedua pupil tetap sama besar.', en: 'An RAPD does not make the affected pupil larger at rest; both pupils stay equal.' },
  representation: 'schematic', cue: { id: 'Tampilan menghadap pasien: mata kanan pasien di kiri gambar. Jalur sesuai urutan anatomi tetapi letaknya disederhanakan; diameter pupil 6→3 mm hanya ilustrasi.', en: 'View facing the patient: the patient’s right eye is on the left of the image. The route follows the anatomical order but positions are simplified; pupil size 6→3 mm is illustrative.' },
  params: { light: { kind: 'enum', values: ['none', 'R', 'L'], default: 'none' }, lesion: { kind: 'enum', values: ['none', 'optic-R', 'optic-L', 'cn3-R', 'cn3-L'], default: 'none' }, sev: { kind: 'number', min: 0, max: 1, step: 0.1, default: 1 } },
  controls: [
    { kind: 'segment', param: 'light', label: { id: 'Cahaya', en: 'Light' }, options: [{ value: 'R', label: { id: 'Mata kanan', en: 'Right eye' } }, { value: 'none', label: { id: 'Gelap', en: 'Dark' } }, { value: 'L', label: { id: 'Mata kiri', en: 'Left eye' } }], when: (_, s) => s !== 4 },
    { kind: 'select', param: 'lesion', label: { id: 'Lesi', en: 'Lesion' }, options: [{ value: 'none', label: { id: 'Tidak ada', en: 'None' } }, { value: 'optic-R', label: { id: 'N. optikus kanan', en: 'Right optic nerve' } }, { value: 'optic-L', label: { id: 'N. optikus kiri', en: 'Left optic nerve' } }, { value: 'cn3-R', label: { id: 'CN III kanan', en: 'Right CN III' } }, { value: 'cn3-L', label: { id: 'CN III kiri', en: 'Left CN III' } }] },
    { kind: 'range', param: 'sev', label: { id: 'Derajat lesi', en: 'Lesion severity' }, format: v => `${Math.round(v * 100)}%`, when: p => p.lesion !== 'none' },
  ],
  guard: true,
  readout: p => { if (p.lesion === 'none') return []; const r = swingingFlashlight(String(p.lesion) as PupilLesion, Number(p.sev)); return [{ label: { id: 'Senter berayun', en: 'Swinging flashlight' }, value: r.rapd ? `RAPD ${r.rapd === 'R' ? 'OD' : 'OS'}` : '—', tone: r.rapd ? 'warn' as const : undefined }]; },
  steps: [
    { id: 'dark', title: { id: 'Gelap', en: 'Dark' }, body: { id: 'Kedua pupil lebar dan sama besar.', en: 'Both pupils are large and equal.' }, claims: ['C-PUPIL-001'], set: { light: 'none', lesion: 'none', sev: 1 } },
    { id: 'direct-consensual', title: { id: 'Langsung dan konsensual', en: 'Direct and consensual' }, body: { id: 'Cahaya ke mata kanan saja.', en: 'Light into the right eye only.' }, claims: ['C-PUPIL-001'], set: { light: 'R', lesion: 'none', sev: 1 },
      prediction: { question: { id: 'Apakah pupil kiri ikut mengecil?', en: 'Does the left pupil constrict too?' }, options: [{ id: 'Ya', en: 'Yes' }, { id: 'Tidak', en: 'No' }], answer: 0, reveal: { id: 'Ya: tiap area pretektal mempersarafi kedua nukleus Edinger-Westphal, sehingga ada respons konsensual.', en: 'Yes: each pretectal area drives both Edinger-Westphal nuclei, giving a consensual response.' } } },
    { id: 'afferent-lesion', title: { id: 'Lesi aferen total', en: 'Complete afferent lesion' }, body: { id: 'N. optikus kanan terputus total; cahaya ke kanan lalu ke kiri.', en: 'Right optic nerve fully cut; light right, then left.' }, claims: ['C-PUPIL-001', 'C-PUPIL-002'], set: { light: 'R', lesion: 'optic-R', sev: 1 },
      prediction: { question: { id: 'Cahaya ke mata kiri (sehat): pupil kanan…', en: 'Light into the healthy left eye: the right pupil…' }, options: [{ id: 'Mengecil (konsensual)', en: 'Constricts (consensual)' }, { id: 'Tetap lebar', en: 'Stays large' }], answer: 0, reveal: { id: 'Mengecil: eferen kanan utuh, jadi respons konsensual dari mata kiri tetap ada.', en: 'Constricts: the right efferent limb is intact, so the consensual response from the left eye remains.' } } },
    { id: 'efferent-lesion', title: { id: 'Lesi eferen (CN III)', en: 'Efferent lesion (CN III)' }, body: { id: 'CN III kanan terganggu; cahaya ke mata kanan.', en: 'Right CN III impaired; light into the right eye.' }, claims: ['C-PUPIL-001', 'C-PUPIL-003'], set: { light: 'R', lesion: 'cn3-R', sev: 1 },
      prediction: { question: { id: 'Pupil mana yang mengecil?', en: 'Which pupil constricts?' }, options: [{ id: 'Kanan', en: 'Right' }, { id: 'Kiri', en: 'Left' }, { id: 'Keduanya', en: 'Both' }], answer: 1, reveal: { id: 'Hanya kiri: aferen kanan masih membawa sinyal, tetapi sfingter kanan tidak menerima eferen → anisokoria.', en: 'Only the left: the right afferent still signals, but the right sphincter loses its efferent → anisocoria.' } } },
    { id: 'swinging', title: { id: 'Uji senter berayun (RAPD)', en: 'Swinging flashlight (RAPD)' }, body: { id: 'Lesi parsial N. optikus kanan (60%). Putar animasi: cahaya berpindah kanan ↔ kiri.', en: 'Partial right optic nerve lesion (60%). Play: the light swings right ↔ left.' }, claims: ['C-PUPIL-002'], set: { lesion: 'optic-R', sev: 0.6 },
      prediction: { question: { id: 'Saat cahaya pindah dari kiri ke kanan, kedua pupil…', en: 'As the light swings from left to right, both pupils…' }, options: [{ id: 'Melebar', en: 'Dilate' }, { id: 'Mengecil', en: 'Constrict' }], answer: 0, reveal: { id: 'Melebar: dorongan aferen dari mata kanan lebih lemah, jadi konstriksi berkurang pada kedua mata (RAPD kanan).', en: 'Dilate: afferent drive from the right eye is weaker, so constriction falls in both eyes (right RAPD).' } } },
  ],
};
export default def;
