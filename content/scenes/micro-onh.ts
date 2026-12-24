import type { SceneDef } from './types.ts';

export const def: SceneDef = {
  id: 'micro-onh', group: 'micro', title: { id: "Kepala saraf optik", en: "Optic nerve head" }, short: { id: "Saraf optik", en: "Optic nerve" },
  objective: { id: "Menjelaskan jalur akson melalui diskus dan lamina kribrosa serta perubahan pada cupping.", en: "Explain how axons pass through the disc and lamina cribrosa and what changes with cupping." },
  question: { id: "Mengapa diskus optik tidak dapat melihat?", en: "Why can the optic disc not see?" },
  reveal: { id: "Tidak ada fotoreseptor; hanya akson dan pembuluh yang lewat.", en: "It has no photoreceptors; only axons and vessels pass through." },
  misconception: { id: "Cup yang besar tidak selalu berarti glaukoma; penipisan rim dan perubahannya dari waktu ke waktu yang bermakna.", en: "A large cup is not always glaucoma; rim thinning and change over time are what matter." },
  representation: 'schematic', cue: { id: "Potongan melalui diskus dengan lebar anatomis. Kedalaman cup dan pori lamina diperbesar agar terlihat.", en: "Section through the disc at anatomical width. Cup depth and laminar pores are enlarged for visibility." },
  params: { cup: { kind: 'number', min: 0.2, max: 0.9, step: 0.05, default: 0.3 } },
  controls: [{ kind: 'range', param: 'cup', label: { id: 'Rasio cup–disc', en: 'Cup-to-disc ratio' }, format: (v, l) => (l === 'id' ? v.toFixed(2).replace('.', ',') : v.toFixed(2)), when: (_, s) => s === 2 }],
  steps: [
    { id: 'axons', title: { id: "Akson berbelok keluar", en: "Axons turn outwards" }, body: { id: "Akson sel ganglion berkumpul di tepi diskus, berbelok 90 derajat, dan membentuk rim neuroretina.", en: "Ganglion cell axons gather at the disc edge, turn through 90 degrees and form the neuroretinal rim." }, claims: ["C-RETINA-001", "C-MONH-001"], set: { cup: 0.3 } },
    { id: 'lamina', title: { id: "Lamina kribrosa", en: "Lamina cribrosa" }, body: { id: "Lempeng berpori ini menyangga akson saat menembus sklera. Di belakangnya, akson mulai berselubung mielin.", en: "This porous plate supports the axons as they cross the sclera. Behind it the axons become myelinated." }, claims: ["C-MONH-001"], set: { cup: 0.3 } },
    { id: 'cupping', title: { id: "Cupping pada glaukoma", en: "Cupping in glaucoma" }, body: { id: "Hilangnya akson menipiskan rim, melebarkan cup, dan lamina melengkung ke belakang.", en: "Loss of axons thins the rim, widens the cup and lets the lamina bow backwards." }, claims: ["C-GLC-002", "C-MONH-001"], set: { cup: 0.8 } },
  ],
};
export default def;
