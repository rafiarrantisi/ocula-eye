import type { SceneDef } from './types.ts';

export const def: SceneDef = {
  id: 'micro-lens', group: 'micro', title: { id: "Struktur lensa", en: "Structure of the lens" }, short: { id: "Lensa", en: "Lens" },
  objective: { id: "Membedakan kapsul, epitel, korteks, dan nukleus lensa serta perubahan bentuknya saat akomodasi.", en: "Distinguish capsule, epithelium, cortex and nucleus and the shape change during accommodation." },
  question: { id: "Bagian lensa mana yang paling tua?", en: "Which part of the lens is oldest?" },
  reveal: { id: "Nukleus: serabut baru terus ditambahkan di luar sehingga serabut lama terdesak ke tengah.", en: "The nucleus: new fibres are added on the outside, pushing older ones to the centre." },
  misconception: { id: "Lensa tidak ditarik menjadi tebal; ia menebal ketika tarikan zonula berkurang.", en: "The lens is not pulled thicker; it thickens when zonular pull decreases." },
  representation: 'schematic', cue: { id: "Lensa dewasa berukuran anatomis dalam keadaan tanpa akomodasi. Kapsul, epitel, dan sutura dipertebal agar terlihat; perubahan bentuk mengikuti arah dan besar rata-rata pada sumber.", en: "Adult lens at anatomical size, unaccommodated. Capsule, epithelium and sutures are thickened for visibility; shape change follows the direction and mean size in the sources." },
  params: { acc: { kind: 'number', min: 0, max: 8, step: 0.5, default: 0 } },
  controls: [{ kind: 'range', param: 'acc', label: { id: 'Akomodasi', en: 'Accommodation' }, format: (v, l) => `${l === 'id' ? v.toFixed(1).replace('.', ',') : v.toFixed(1)} D`, when: (_, s) => s === 2 }],

  steps: [
    { id: 'structure', title: { id: "Kapsul, korteks, nukleus", en: "Capsule, cortex, nucleus" }, body: { id: "Kapsul membungkus lensa. Epitel hanya ada di bawah kapsul depan. Korteks mengelilingi nukleus yang lebih tua.", en: "A capsule wraps the lens. Epithelium lies only beneath the front capsule. Cortex surrounds the older nucleus." }, claims: ["C-LENS-001", "C-MLEN-001"], set: { acc: 0 } },
    { id: 'sutures', title: { id: "Serabut dan sutura", en: "Fibres and sutures" }, body: { id: "Serabut lensa memanjang dari depan ke belakang dan ujung-ujungnya bertemu di sutura berbentuk Y.", en: "Lens fibres run from front to back and their ends meet at Y-shaped sutures." }, claims: ["C-MLEN-001"], set: { acc: 0 } },
    { id: 'accommodation', title: { id: "Perubahan bentuk saat akomodasi", en: "Shape change in accommodation" }, body: { id: "Geser akomodasi: zonula mengendur, lensa menebal, dan bilik anterior sedikit mendangkal.", en: "Raise accommodation: zonules slacken, the lens thickens and the anterior chamber becomes slightly shallower." }, claims: ["C-OPT-007", "C-GEO-003"], set: { acc: 6 }, prediction: { question: { id: "Saat otot siliaris berkontraksi, tegangan zonula…", en: "When the ciliary muscle contracts, zonular tension…" }, options: [{ id: "Berkurang", en: "Decreases" }, { id: "Bertambah", en: "Increases" }], answer: 0, reveal: { id: "Berkurang, sehingga lensa elastis menebal dan dayanya naik.", en: "Decreases, so the elastic lens thickens and gains power." } } },
  ],
};
export default def;
