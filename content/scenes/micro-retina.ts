import type { SceneDef } from './types.ts';

export const def: SceneDef = {
  id: 'micro-retina', group: 'micro', title: { id: "Lapisan retina", en: "Layers of the retina" }, short: { id: "Retina", en: "Retina" },
  objective: { id: "Menyebutkan sepuluh lapis retina dan menghubungkannya dengan sel penyusunnya.", en: "Name the ten retinal layers and relate them to their cells." },
  question: { id: "Lapis mana yang berisi badan sel fotoreseptor?", en: "Which layer holds the photoreceptor cell bodies?" },
  reveal: { id: "Lapisan inti luar.", en: "The outer nuclear layer." },
  misconception: { id: "Fotoreseptor berada di sisi luar retina, bukan di permukaan yang menghadap vitreus.", en: "Photoreceptors lie on the outer side of the retina, not at the surface facing the vitreous." },
  representation: 'schematic', cue: { id: "Skema mikroanatomi. Urutan lapisan benar; ketebalan, jumlah, dan ukuran sel diubah agar semuanya terlihat dalam satu gambar.", en: "Microanatomy schematic. Layer order is correct; thickness, number and size of cells are altered so everything fits in one view." },
  params: {},

  steps: [
    { id: 'layers', title: { id: "Sepuluh lapis", en: "Ten layers" }, body: { id: "Dari vitreus ke koroid: membran limitans interna, serabut saraf, sel ganglion, pleksiform dalam, inti dalam, pleksiform luar, inti luar, membran limitans eksterna, segmen fotoreseptor, dan RPE.", en: "From vitreous to choroid: inner limiting membrane, nerve fibres, ganglion cells, inner plexiform, inner nuclear, outer plexiform, outer nuclear, external limiting membrane, photoreceptor segments and RPE." }, claims: ["C-MRET-001", "C-RETINA-001"] },
    { id: 'cells', title: { id: "Lapis inti dan lapis sinaps", en: "Nuclear and synaptic layers" }, body: { id: "Lapis inti berisi badan sel, sedangkan lapis pleksiform berisi sinaps di antaranya.", en: "Nuclear layers hold cell bodies; plexiform layers hold the synapses between them." }, claims: ["C-MRET-001", "C-RC-001"] },
    { id: 'fovea', title: { id: "Lekuk fovea", en: "The foveal pit" }, body: { id: "Di fovea, lapis dalam tersingkir ke samping sehingga cahaya langsung mencapai kerucut.", en: "At the fovea the inner layers are swept aside so light reaches the cones directly." }, claims: ["C-RETINA-001", "C-MRET-001"], prediction: { question: { id: "Mengapa penglihatan paling tajam di fovea?", en: "Why is vision sharpest at the fovea?" }, options: [{ id: "Kerucut paling padat dan lapis dalam tersingkir", en: "Cones are densest and inner layers are swept aside" }, { id: "Batang paling padat", en: "Rods are densest" }, { id: "Pembuluh paling banyak", en: "Vessels are most numerous" }], answer: 0, reveal: { id: "Pusat fovea hanya berisi kerucut, tanpa lapis dalam dan pembuluh yang menghalangi cahaya.", en: "The centre of the fovea contains only cones, with no inner layers or vessels in the light path." } } },
  ],
};
export default def;
