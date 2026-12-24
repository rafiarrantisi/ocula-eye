import type { SceneDef } from './types.ts';

export const def: SceneDef = {
  id: 'micro-cornea', group: 'micro', title: { id: "Lima lapis kornea", en: "Five corneal layers" }, short: { id: "Kornea", en: "Cornea" },
  objective: { id: "Menyebutkan lima lapis kornea dari luar ke dalam dan mengaitkan tiap lapis dengan fungsinya.", en: "Name the five corneal layers from outside in and link each to its function." },
  question: { id: "Mengapa kornea jernih?", en: "Why is the cornea clear?" },
  reveal: { id: "Stromanya teratur, tidak berpembuluh, dan endotel terus memompa cairan keluar.", en: "Its stroma is ordered, it has no vessels, and the endothelium keeps pumping fluid out." },
  misconception: { id: "Endotel bukan pelapis pasif: tanpa pompanya, stroma membengkak dan keruh.", en: "The endothelium is not a passive lining: without its pump the stroma swells and clouds." },
  representation: 'schematic', cue: { id: "Skema mikroanatomi. Urutan lapisan benar; ketebalan, jumlah, dan ukuran sel diubah agar semuanya terlihat dalam satu gambar. Stroma sebenarnya mengisi sekitar 90% tebal kornea dan dipotong di sini.", en: "Microanatomy schematic. Layer order is correct; thickness, number and size of cells are altered so everything fits in one view. The stroma really makes up about 90% of corneal thickness and is shortened here." },
  params: {},

  steps: [
    { id: 'layers', title: { id: "Lima lapis", en: "Five layers" }, body: { id: "Dari luar ke dalam: epitel, lapisan Bowman, stroma, membran Descemet, dan endotel.", en: "From outside in: epithelium, Bowman layer, stroma, Descemet membrane and endothelium." }, claims: ["C-CORNEA-002"] },
    { id: 'epithelium', title: { id: "Epitel", en: "Epithelium" }, body: { id: "Epitel berlapis menghadap film air mata dan menjadi sawar pertama. Sel basal di bagian bawah, sel pipih di permukaan.", en: "The layered epithelium faces the tear film and is the first barrier. Basal cells sit at the bottom, flat cells at the surface." }, claims: ["C-CORNEA-002", "C-MCOR-001"] },
    { id: 'stroma', title: { id: "Stroma", en: "Stroma" }, body: { id: "Lembaran kolagen yang sejajar dan tersusun teratur mengisi sebagian besar tebal kornea. Keratosit tersebar di antaranya.", en: "Parallel, regularly arranged collagen sheets fill most of the corneal thickness. Keratocytes lie scattered between them." }, claims: ["C-CORNEA-002", "C-MCOR-001"] },
    { id: 'endothelium', title: { id: "Endotel dan pompanya", en: "Endothelium and its pump" }, body: { id: "Satu lapis sel heksagonal memindahkan cairan dari stroma ke bilik anterior sehingga kornea tetap jernih.", en: "A single layer of hexagonal cells moves fluid from stroma to anterior chamber and keeps the cornea clear." }, claims: ["C-CORNEA-006", "C-FUCHS-001"], prediction: { question: { id: "Apa yang terjadi bila banyak sel endotel hilang?", en: "What happens when many endothelial cells are lost?" }, options: [{ id: "Stroma membengkak", en: "Stroma swells" }, { id: "Stroma menipis", en: "Stroma thins" }, { id: "Tidak ada perubahan", en: "Nothing changes" }], answer: 0, reveal: { id: "Stroma membengkak: cairan tidak lagi dipompa keluar, dan sel endotel praktis tidak beregenerasi.", en: "Stroma swells: fluid is no longer pumped out, and endothelial cells hardly regenerate." } } },
  ],
};
export default def;
