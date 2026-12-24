import type { SceneDef } from './types.ts';

export const def: SceneDef = {
  id: 'micro-ciliary', group: 'micro', title: { id: "Iris dan badan siliaris", en: "Iris and ciliary body" }, short: { id: "Iris dan siliaris", en: "Iris and ciliary body" },
  objective: { id: "Menunjukkan letak sfingter, dilator, otot siliaris, dan prosesus siliaris serta fungsinya.", en: "Locate sphincter, dilator, ciliary muscle and ciliary processes and state what each does." },
  question: { id: "Otot iris mana yang bekerja saat cahaya terang?", en: "Which iris muscle acts in bright light?" },
  reveal: { id: "Sfingter pupil, melalui serabut parasimpatis CN III.", en: "The pupillary sphincter, through parasympathetic fibres of CN III." },
  misconception: { id: "Badan siliaris bukan hanya otot: epitel prosesusnya membentuk aqueous.", en: "The ciliary body is not only muscle: the epithelium of its processes forms aqueous." },
  representation: 'schematic', cue: { id: "Potongan meridional berukuran anatomis. Letak otot sesuai anatomi; serabutnya disederhanakan.", en: "Meridional section with anatomical dimensions. Muscle positions follow anatomy; fibres are simplified." },
  params: { pd: { kind: 'number', min: 2, max: 7, step: 0.5, default: 4 }, acc: { kind: 'number', min: 0, max: 8, step: 0.5, default: 0 } },
  controls: [
    { kind: 'range', param: 'pd', label: { id: 'Diameter pupil', en: 'Pupil diameter' }, format: (v, l) => `${l === 'id' ? v.toFixed(1).replace('.', ',') : v.toFixed(1)} mm`, when: (_, s) => s === 0 },
    { kind: 'range', param: 'acc', label: { id: 'Kontraksi', en: 'Contraction' }, format: v => `${Math.round(v / 8 * 100)}%`, when: (_, s) => s === 2 },
  ],
  steps: [
    { id: 'iris', title: { id: "Otot iris", en: "Iris muscles" }, body: { id: "Sfingter melingkar di dekat tepi pupil mengecilkan pupil. Dilator radial di sisi belakang melebarkannya. Geser diameter pupil.", en: "The circular sphincter near the pupil margin constricts it. The radial dilator at the back widens it. Change the pupil diameter." }, claims: ["C-MIRI-001", "C-PUPIL-003"], set: { pd: 4, acc: 0 } },
    { id: 'processes', title: { id: "Prosesus siliaris", en: "Ciliary processes" }, body: { id: "Sekitar 70 lipatan memperluas epitel yang membentuk aqueous humor.", en: "About 70 folds enlarge the epithelium that forms aqueous humour." }, claims: ["C-AQ-001", "C-MCIL-001"], set: { pd: 4, acc: 0 } },
    { id: 'muscle', title: { id: "Otot siliaris", en: "Ciliary muscle" }, body: { id: "Saat berkontraksi, otot bergeser ke depan dan ke dalam sehingga cincinnya mengecil dan zonula mengendur.", en: "When it contracts, the muscle moves forwards and inwards, so its ring narrows and the zonules slacken." }, claims: ["C-OPT-007", "C-MCIL-001"], set: { pd: 3, acc: 6 } },
  ],
};
export default def;
