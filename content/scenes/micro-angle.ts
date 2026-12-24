import type { SceneDef } from './types.ts';

export const def: SceneDef = {
  id: 'micro-angle', group: 'micro', title: { id: "Sudut bilik mata", en: "Chamber angle" }, short: { id: "Sudut bilik mata", en: "Chamber angle" },
  objective: { id: "Mengenali struktur sudut dari garis Schwalbe sampai badan siliaris dan menelusuri aqueous sampai vena episklera.", en: "Recognise angle structures from Schwalbe’s line to the ciliary body and trace aqueous to the episcleral veins." },
  question: { id: "Struktur apa yang tertutup lebih dulu ketika iris maju?", en: "Which structure is covered when the iris moves forward?" },
  reveal: { id: "Trabekular meshwork, sehingga jalur konvensional tertutup.", en: "The trabecular meshwork, which closes the conventional route." },
  misconception: { id: "Aqueous tidak langsung masuk ke vena: ia harus melewati meshwork dan dinding kanal Schlemm.", en: "Aqueous does not drain straight into veins: it must cross the meshwork and the wall of Schlemm’s canal." },
  representation: 'schematic', cue: { id: "Potongan meridional berukuran anatomis, dengan meshwork dan kanal Schlemm sedikit diperbesar agar terlihat.", en: "Meridional section with anatomical dimensions; meshwork and Schlemm’s canal are slightly enlarged for visibility." },
  params: {},

  steps: [
    { id: 'landmarks', title: { id: "Urutan struktur", en: "Order of structures" }, body: { id: "Dari kornea ke iris: garis Schwalbe, trabekular meshwork, taji sklera, lalu pita badan siliaris. Urutan ini pula yang dicari pada gonioskopi.", en: "From cornea to iris: Schwalbe’s line, trabecular meshwork, scleral spur, then the ciliary body band. Gonioscopy looks for the same order." }, claims: ["C-MANG-001", "C-AQ-002"] },
    { id: 'outflow', title: { id: "Jalur keluar konvensional", en: "Conventional outflow" }, body: { id: "Aqueous menembus meshwork, masuk kanal Schlemm, lalu kanal kolektor dan vena episklera.", en: "Aqueous crosses the meshwork into Schlemm’s canal, then collector channels and episcleral veins." }, claims: ["C-AQ-002", "C-MANG-001"] },
    { id: 'resistance', title: { id: "Tempat hambatan utama", en: "Where resistance arises" }, body: { id: "Hambatan terbesar berada di jaringan jukstakanalikular, tepat di samping dinding dalam kanal Schlemm.", en: "Most resistance lies in the juxtacanalicular tissue, right beside the inner wall of Schlemm’s canal." }, claims: ["C-GLC-001", "C-MANG-001"], prediction: { question: { id: "Di mana hambatan aliran terbesar?", en: "Where is outflow resistance greatest?" }, options: [{ id: "Dekat kanal Schlemm", en: "Next to Schlemm’s canal" }, { id: "Di pupil", en: "At the pupil" }, { id: "Di vena episklera", en: "In the episcleral veins" }], answer: 0, reveal: { id: "Di jaringan jukstakanalikular dekat dinding dalam kanal Schlemm.", en: "In the juxtacanalicular tissue near the inner wall of Schlemm’s canal." } } },
  ],
};
export default def;
