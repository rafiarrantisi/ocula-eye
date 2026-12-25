import type { ParamValues } from '../../lib/domain/teach/sceneState.ts';
import { axonsLost, course, fieldSummary, verticalCupDisc, type NerveDamage } from '../../lib/domain/eye/glaucoma.ts';
import type { SceneDef } from './types.ts';

/** The one cause every picture of this topic is computed from. */
export function damageOf(p: ParamValues, step: number): NerveDamage {
  if (step === 0) return { lesions: [], diffuse: 0 };
  if (step === 5) return course(Number(p.t));
  return { lesions: Number(p.loss) > 0 ? [{ angle: Number(p.ang), width: Number(p.wid), loss: Number(p.loss) }] : [], diffuse: Number(p.dif) };
}
const pct = (v: number) => `${Math.round(v * 100)}%`, lesion = (_: ParamValues, s: number) => s >= 1 && s <= 4;
const start = { ang: -105, wid: 16, loss: 0.9, dif: 0, t: 0 };

export const def: SceneDef = {
  id: 'glaucoma', group: 'living', animated: true,
  title: { id: 'Glaukoma: dari serabut saraf ke lapang pandang', en: 'Glaucoma: from nerve fibres to visual field' }, short: { id: 'Glaukoma', en: 'Glaucoma' },
  objective: { id: 'Menjelaskan mengapa hilangnya satu berkas serabut saraf menghasilkan penipisan rim, penipisan RNFL, dan defek lapang pandang yang saling cocok.', en: 'Explain why losing one nerve fibre bundle gives matching rim thinning, RNFL thinning and visual field loss.' },
  question: { id: 'Rim menipis di inferotemporal. Di mana defek lapang pandangnya?', en: 'The rim is thin inferotemporally. Where is the field defect?' },
  reveal: { id: 'Di atas: retina bawah melihat lapang pandang atas. Bentuknya melengkung karena serabutnya melengkung mengitari fovea.', en: 'Above: the lower retina sees the upper field. It is arched because the fibres arch around the fovea.' },
  misconception: { id: 'Lapang pandang yang normal tidak berarti saraf utuh. Bila separuh akson hilang, sensitivitas baru turun sekitar 3 dB.', en: 'A normal visual field does not mean an intact nerve. With half the axons gone, sensitivity is only about 3 dB lower.' },
  representation: 'quantitative-model',
  cue: { id: 'Jalur serabut memakai model rata-rata dari 55 foto fundus; letak masuknya di diskus berbeda antarorang sekitar 9° (rentang 1–18°). Serabut di sisi nasal diskus dan tepi lesi adalah perkiraan. Sensitivitas dianggap sebanding dengan akson yang tersisa, tanpa variasi hasil tes. Kedalaman cup dan tinggi serabut di model 3D diperbesar.', en: 'Fibre paths use an average model from 55 fundus photographs; where they enter the disc differs between people by about 9° (range 1–18°). Fibres nasal to the disc and lesion edges are approximations. Sensitivity is taken as proportional to the axons left, without test variability. Cup depth and fibre height are exaggerated in the 3D model.' },
  params: {
    ang: { kind: 'number', min: -180, max: 180, step: 1, default: -105 }, wid: { kind: 'number', min: 6, max: 60, step: 2, default: 16 }, loss: { kind: 'number', min: 0, max: 1, step: 0.05, default: 0.9 }, dif: { kind: 'number', min: 0, max: 0.9, step: 0.05, default: 0 },
    t: { kind: 'number', min: 0, max: 1, step: 0.02, default: 0 }, rf: { kind: 'bool', default: false }, db: { kind: 'bool', default: false },
  },
  controls: [
    { kind: 'segment', param: 'ang', label: { id: 'Berkas', en: 'Bundle' }, options: [{ value: -105, label: { id: 'Inferotemporal', en: 'Inferotemporal' } }, { value: 107, label: { id: 'Superotemporal', en: 'Superotemporal' } }, { value: -150, label: { id: 'Makula', en: 'Macular' } }], when: lesion },
    { kind: 'range', param: 'loss', label: { id: 'Akson hilang', en: 'Axons lost' }, format: pct, when: lesion },
    { kind: 'range', param: 'wid', label: { id: 'Lebar', en: 'Width' }, format: v => `±${v}°`, when: (_, s) => s === 2 || s === 3 },
    { kind: 'range', param: 't', label: { id: 'Perjalanan', en: 'Course' }, format: pct, when: (_, s) => s === 5 },
    { kind: 'trigger', name: 'grow', label: { id: 'Putar perjalanan', en: 'Play the course' }, when: (_, s) => s === 5 },
    { kind: 'toggle', param: 'rf', label: { id: 'Bebas merah', en: 'Red-free' }, when: (_, s) => s === 0 || s === 1 },
    { kind: 'toggle', param: 'db', label: { id: 'Nilai dB', en: 'dB values' }, when: (_, s) => s === 1 || s === 5 },
    { kind: 'link', label: { id: 'Lihat lewat mata pasien', en: 'See through the patient’s eyes' }, to: (p, s) => ({ scene: 'patient-view', step: 1, params: (s === 5 ? { crs: true, t: Number(p.t) } : { ang: Number(p.ang), wid: Number(p.wid), loss: Number(p.loss), dif: Number(p.dif) }) as ParamValues }), when: (_, s) => s === 1 || s === 5 },
    { kind: 'link', label: { id: 'Periksa pupilnya', en: 'Test the pupils' }, to: (p, s) => ({ scene: 'pupil-dynamics', step: 2, params: { lesion: 'none', afR: Math.round((1 - axonsLost(damageOf(p, s))) * 100) / 100 } }), when: (_, s) => s === 5 },
  ],
  guard: true,
  readout: (p, s) => { if (s === 0 || s === 4) return []; const d = damageOf(p, s), f = fieldSummary(d); return [
    { label: { id: 'Akson hilang, seluruh saraf', en: 'Axons lost, whole nerve' }, value: pct(axonsLost(d)), tone: 'main' },
    ...(s === 3 ? [] : [{ label: { id: 'Rata-rata lapang pandang', en: 'Mean visual field' }, value: `${f.meanDb > -0.05 ? '0.0' : f.meanDb.toFixed(1).replace('-', '−')} dB` }]),
    ...(s === 2 || s === 5 ? [{ label: { id: 'Rasio cup–disc vertikal', en: 'Vertical cup-to-disc ratio' }, value: verticalCupDisc(d).toFixed(2) }] : []),
  ]; },
  steps: [
    { id: 'path', title: { id: 'Satu titik, satu serabut', en: 'One point, one fibre' }, body: { id: 'Arahkan penunjuk ke retina atau ke lapang pandang. Garis terang menunjukkan serabut yang membawa titik itu ke diskus. Serabut temporal melengkung mengitari fovea dan tidak pernah menyeberangi garis horizontal.', en: 'Point at the retina or at the field. The bright line is the fibre that carries that point to the disc. Temporal fibres arch around the fovea and never cross the horizontal line.' }, claims: ['C-SF-001', 'C-SF-002'], set: start },
    { id: 'bundle', title: { id: 'Satu berkas hilang', en: 'One bundle lost' }, body: { id: 'Tarik di fundus untuk memindahkan kerusakan. Lapang pandang dihitung dari serabut yang tersisa.', en: 'Drag on the fundus to move the damage. The field is computed from the fibres that remain.' }, claims: ['C-SF-001', 'C-SF-003'], set: start,
      prediction: { question: { id: 'Berkas inferotemporal rusak. Di mana penglihatan hilang?', en: 'The inferotemporal bundle is damaged. Where is vision lost?' }, options: [{ id: 'Lapang pandang atas', en: 'Upper field' }, { id: 'Lapang pandang bawah', en: 'Lower field' }, { id: 'Tepat di titik fiksasi', en: 'Exactly at fixation' }], answer: 0, reveal: { id: 'Di atas, melengkung dari bintik buta: retina bawah melihat lapang pandang atas, dan serabutnya melengkung mengitari fovea.', en: 'Above, arching from the blind spot: the lower retina sees the upper field, and its fibres arch around the fovea.' } } },
    { id: 'rim', title: { id: 'Rim menipis, cup melebar', en: 'The rim thins, the cup widens' }, body: { id: 'Rim adalah kumpulan akson yang berbelok masuk ke saraf. Bila aksonnya hilang, rim menipis di sisi yang sama dan cup melebar ke arah itu. Putar diskus untuk melihat takiknya.', en: 'The rim is made of axons turning into the nerve. When they are lost the rim thins on that side and the cup extends towards it. Turn the disc to see the notch.' }, claims: ['C-SF-004', 'C-SF-005', 'C-GLC-002'], set: start },
    { id: 'rnfl', title: { id: 'Lapisan serabut saraf menipis', en: 'The nerve fibre layer thins' }, body: { id: 'Lingkaran pindai mengelilingi diskus. Kurva normal punya dua puncak, di superotemporal dan inferotemporal, tempat berkas arkuata masuk. Sekitar sepertiga tebalnya bukan akson, jadi tidak pernah turun sampai nol.', en: 'The scan circle runs around the disc. The normal curve has two peaks, superotemporal and inferotemporal, where the arcuate bundles enter. About a third of its thickness is not axons, so it never falls to zero.' }, claims: ['C-SF-003', 'C-SF-006'], set: start },
    { id: 'when', title: { id: 'Kapan kerusakan terlihat?', en: 'When does damage show?' }, body: { id: 'Geser akson yang hilang di berkas ini. RNFL turun lurus lalu berhenti di lantai; lapang pandang, yang memakai skala dB, turun pelan di awal dan curam di akhir. Karena itu OCT lebih berguna pada tahap awal dan perimetri pada tahap lanjut.', en: 'Slide the axons lost in this bundle. RNFL falls in a straight line and stops at a floor; the field, on a dB scale, falls slowly at first and steeply at the end. So OCT helps more early and perimetry more late.' }, claims: ['C-SF-003', 'C-SF-006'], set: { ...start, loss: 0.5 },
      prediction: { question: { id: 'Separuh akson di satu berkas sudah hilang. Berapa sensitivitasnya turun?', en: 'Half the axons of a bundle are gone. How far does sensitivity fall?' }, options: [{ id: 'Sekitar 3 dB', en: 'About 3 dB' }, { id: 'Sekitar 15 dB', en: 'About 15 dB' }, { id: 'Sekitar 30 dB', en: 'About 30 dB' }], answer: 0, reveal: { id: 'Sekitar 3 dB. Skala desibel bersifat logaritmik: separuh berarti −3 dB, sepersepuluh berarti −10 dB.', en: 'About 3 dB. The decibel scale is logarithmic: half is −3 dB, one tenth is −10 dB.' } } },
    { id: 'course', title: { id: 'Perjalanan kerusakan', en: 'The course of damage' }, body: { id: 'Kerusakan sering mulai di zona rentan inferotemporal, lalu meluas ke arah temporal, dan kemudian mengenai sisi superior. Kecepatannya sangat berbeda antarorang: tanpa pengobatan median −0,40 dB per tahun, rata-rata −1,08 dB per tahun.', en: 'Damage often starts in the inferotemporal vulnerability zone, spreads towards the temporal side and later involves the superior side. Its pace varies widely between people: untreated, a median of −0.40 dB per year and a mean of −1.08 dB per year.' }, claims: ['C-SF-007', 'C-SF-008'], set: { ...start, t: 0.3 } },
  ],
};
export default def;
