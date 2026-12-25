import { fmtD, refraction, solveEye, accommodationDemand, EMMETROPIC_AXIAL_MM } from '../../lib/domain/optics/eyeModel.ts';
import type { SceneDef } from './types.ts';
import type { ParamValues } from '../../lib/domain/teach/sceneState.ts';

export const OBJECTS = ['inf', '6', '1', '0.5', '0.4', '0.33', '0.25'] as const;
const C = { opt: ['C-OPT-001', 'C-OPT-002'], err: ['C-OPT-003', 'C-OPT-004'], corr: ['C-OPT-005', 'C-OPT-006'], acc: ['C-OPT-007'] };

export const eyeInput = (p: ParamValues) => ({ axialLengthMm: Number(p.al), accommodationD: Number(p.acc), objectDistanceM: p.obj === 'inf' ? null : Number(p.obj), correction: p.corr ? { powerD: Number(p.lens), vertexMm: 12 } : null });

export const def: SceneDef = {
  id: 'optics',
  group: 'optics',
  title: { id: 'Meja optik: refraksi, akomodasi, koreksi', en: 'Optical bench: refraction, accommodation, correction' },
  short: { id: 'Meja optik', en: 'Optical bench' },
  objective: { id: 'Menjelaskan letak fokus relatif retina dari panjang aksial, jarak objek, akomodasi, dan lensa koreksi.', en: 'Explain where focus falls relative to the retina from axial length, object distance, accommodation and corrective lens.' },
  question: { id: 'Mata 1 mm lebih panjang: berapa kira-kira lensa kacamata yang dibutuhkan?', en: 'An eye 1 mm longer: roughly what spectacle lens is needed?' },
  reveal: { id: 'Sekitar −2,7 D pada model ini (aturan praktis ±3 D per mm).', en: 'About −2.7 D in this model (rule of thumb ~3 D per mm).' },
  misconception: { id: 'Miopia bukan "lensa terlalu lemah": pada miopia aksial daya optik normal tetapi retina terlalu jauh.', en: 'Myopia is not a "weak lens": in axial myopia optical power is normal but the retina is too far back.' },
  representation: 'quantitative-model',
  cue: { id: 'Letak fokus dihitung dengan model paraksial Gullstrand-LeGrand. Panjang bola mata berskala; tinggi sinar dan perubahan bentuk lensa diperbesar, dan jarak objek tidak berskala.', en: 'Focus is computed with the paraxial Gullstrand-LeGrand model. Globe length is to scale; ray height and lens shape change are exaggerated, and object distance is not to scale.' },
  params: {
    obj: { kind: 'enum', values: OBJECTS, default: 'inf' },
    al: { kind: 'number', min: 21, max: 28, step: 0.1, default: 24.2 },
    acc: { kind: 'number', min: 0, max: 10, step: 0.25, default: 0 },
    lens: { kind: 'number', min: -10, max: 10, step: 0.25, default: 0 },
    corr: { kind: 'bool', default: false },
  },
  controls: [
    { kind: 'select', param: 'obj', label: { id: 'Jarak objek', en: 'Object distance' }, options: OBJECTS.map(o => ({ value: o, label: o === 'inf' ? { id: 'Jauh (∞)', en: 'Far (∞)' } : { id: `${o.replace('.', ',')} m`, en: `${o} m` } })) },
    { kind: 'range', param: 'al', label: { id: 'Panjang aksial', en: 'Axial length' }, format: (v, l) => `${l === 'id' ? v.toFixed(1).replace('.', ',') : v.toFixed(1)} mm` },
    { kind: 'range', param: 'acc', label: { id: 'Akomodasi', en: 'Accommodation' }, format: v => fmtD(v) },
    { kind: 'range', param: 'lens', label: { id: 'Lensa kacamata', en: 'Spectacle lens' }, format: v => fmtD(v), set: { corr: true } },
    { kind: 'action', label: { id: 'Koreksi penuh', en: 'Full correction' }, run: p => { const r = refraction(Number(p.al)); return r.ok ? { lens: Math.round(r.value.spectacleD * 4) / 4, corr: true } as ParamValues : {} as ParamValues; }, when: p => !p.corr },
    { kind: 'action', label: { id: 'Lepas lensa', en: 'Remove lens' }, run: () => ({ corr: false, lens: 0 }), when: p => Boolean(p.corr) },
    { kind: 'link', label: { id: 'Lewat mata pasien', en: 'Patient’s view' }, to: p => { const r = refraction(Number(p.al)); return { scene: 'patient-view', step: 7, params: { ref: r.ok ? Math.max(-8, Math.min(5, Math.round(r.value.spectacleD * 2) / 2)) + 0 : 0 } }; }, when: (p, s) => s > 0 && !p.corr && Math.abs(Number(p.al) - 24.2) > 0.3 },
  ],
  guard: true,
  readout: p => {
    const rx = refraction(Number(p.al)), r = solveEye(eyeInput(p)), need = accommodationDemand(eyeInput(p)), out = [];
    if (r.ok) { const gap = r.value.imageFromVertexMm - r.value.retinaFromVertexMm; out.push({ label: { id: 'Bayangan', en: 'Image' }, value: r.value.focus === 'on-retina' ? '0 mm' : `${gap > 0 ? '+' : '−'}${Math.abs(gap).toFixed(2)} mm`, tone: 'main' as const }); }
    if (rx.ok) out.push({ label: { id: 'Refraksi', en: 'Refraction' }, value: fmtD(rx.value.ocularD) }, { label: { id: 'Kacamata (12 mm)', en: 'Spectacles (12 mm)' }, value: fmtD(rx.value.spectacleD) });
    if (need.ok) out.push({ label: { id: 'Akomodasi perlu', en: 'Accommodation needed' }, value: need.value < 0 ? '—' : fmtD(need.value) });
    return out;
  },
  steps: [
    { id: 'emmetropia', title: { id: 'Emetropia', en: 'Emmetropia' }, body: { id: `Mata acuan (aksial ${EMMETROPIC_AXIAL_MM.toFixed(1)} mm, daya 59,94 D) memfokuskan cahaya sejajar tepat di retina tanpa akomodasi.`, en: `The reference eye (axial ${EMMETROPIC_AXIAL_MM.toFixed(1)} mm, 59.94 D) focuses parallel light on the retina without accommodating.` }, claims: C.opt, set: { obj: 'inf', al: 24.2, acc: 0, corr: false, lens: 0 } },
    { id: 'axial-myopia', title: { id: 'Miopia aksial', en: 'Axial myopia' }, body: { id: 'Panjang aksial bertambah 1 mm, daya optik tetap.', en: 'Axial length grows by 1 mm; optical power is unchanged.' }, claims: C.err, set: { obj: 'inf', al: 25.2, acc: 0, corr: false, lens: 0 },
      prediction: { question: { id: 'Di mana fokus cahaya sejajar sekarang?', en: 'Where does parallel light focus now?' }, options: [{ id: 'Di depan retina', en: 'In front of the retina' }, { id: 'Di retina', en: 'On the retina' }, { id: 'Di belakang retina', en: 'Behind the retina' }], answer: 0, reveal: { id: 'Di depan retina: retina terlalu jauh dari titik fokus. Akomodasi justru menambah daya, jadi tidak menolong.', en: 'In front: the retina sits beyond the focal point. Accommodating adds power, so it cannot help.' } } },
    { id: 'minus-correction', title: { id: 'Koreksi lensa minus', en: 'Minus-lens correction' }, body: { id: 'Lensa kacamata 12 mm di depan kornea memindahkan fokus kembali ke retina.', en: 'A spectacle lens 12 mm in front of the cornea moves focus back to the retina.' }, claims: C.corr, set: { obj: 'inf', al: 25.2, acc: 0, corr: true, lens: -2.75 },
      prediction: { question: { id: 'Lensa apa yang mengoreksi mata ini?', en: 'Which lens corrects this eye?' }, options: [{ id: 'Plus (konveks)', en: 'Plus (convex)' }, { id: 'Minus (konkaf)', en: 'Minus (concave)' }], answer: 1, reveal: { id: 'Minus: lensa menyebarkan cahaya sehingga vergensi yang tiba di mata negatif. Model menghitung −2,67 D di bidang kacamata; tampilan dibulatkan ke 0,25 D.', en: 'Minus: it diverges light so the vergence reaching the eye is negative. The model gives −2.67 D at the spectacle plane; display rounds to 0.25 D.' } } },
    { id: 'hyperopia', title: { id: 'Hiperopia aksial', en: 'Axial hyperopia' }, body: { id: 'Mata 1 mm lebih pendek, tanpa akomodasi.', en: 'An eye 1 mm shorter, accommodation relaxed.' }, claims: C.err, set: { obj: 'inf', al: 23.2, acc: 0, corr: false, lens: 0 },
      prediction: { question: { id: 'Tanpa kacamata, apa yang bisa dilakukan mata muda?', en: 'Without glasses, what can a young eye do?' }, options: [{ id: 'Tidak ada', en: 'Nothing' }, { id: 'Berakomodasi', en: 'Accommodate' }, { id: 'Menyipitkan pupil saja', en: 'Only constrict the pupil' }], answer: 1, reveal: { id: 'Berakomodasi: menambah daya hingga fokus jatuh di retina (hiperopia fakultatif). Biayanya akomodasi tidak tersisa banyak untuk dekat.', en: 'Accommodate: adding power until focus lands on the retina (facultative hyperopia), at the cost of reserve for near work.' } } },
    { id: 'hyperopia-accommodation', title: { id: 'Hiperopia diatasi akomodasi', en: 'Hyperopia offset by accommodation' }, body: { id: 'Akomodasi ±2,8 D membawa fokus ke retina untuk objek jauh.', en: 'About 2.8 D of accommodation brings distant focus onto the retina.' }, claims: [...C.err, ...C.acc], set: { obj: 'inf', al: 23.2, acc: 2.75, corr: false, lens: 0 } },
    { id: 'near-object', title: { id: 'Objek dekat', en: 'Near object' }, body: { id: 'Emetrop membaca pada 40 cm. Naikkan akomodasi sampai fokus di retina.', en: 'An emmetrope reads at 40 cm. Raise accommodation until focus lands on the retina.' }, claims: [...C.opt, ...C.acc], set: { obj: '0.4', al: 24.2, acc: 0, corr: false, lens: 0 },
      prediction: { question: { id: 'Berapa akomodasi yang dibutuhkan?', en: 'How much accommodation is needed?' }, options: [{ id: '≈0,4 D', en: '≈0.4 D' }, { id: '≈2,5 D', en: '≈2.5 D' }, { id: '≈10 D', en: '≈10 D' }], answer: 1, reveal: { id: '≈2,5 D: vergensi objek pada 0,4 m = −1/0,4 m. Model menghitung 2,49 D (jarak diukur ke bidang prinsipal).', en: '≈2.5 D: object vergence at 0.4 m is −1/0.4 m. The model gives 2.49 D (distance measured to the principal plane).' } } },
  ],
};
export default def;
