import type { SceneDef } from './types.ts';

export const def: SceneDef = {
  id: 'dr-mechanism', group: 'physiology', title: { id: "Mekanisme retinopati diabetik", en: "Mechanism of diabetic retinopathy" }, short: { id: "Mekanisme DR", en: "DR mechanism" },
  objective: { id: "Menghubungkan kerusakan kapiler dengan kebocoran, iskemia, dan neovaskularisasi.", en: "Link capillary damage to leakage, ischaemia and new vessels." },
  question: { id: "Apa perbedaan kebocoran dan nonperfusi?", en: "How do leakage and non-perfusion differ?" },
  reveal: { id: "Kebocoran berarti dinding kapiler tidak lagi rapat. Nonperfusi berarti aliran darahnya hilang.", en: "Leakage means the capillary wall is no longer tight. Non-perfusion means its blood flow is lost." },
  misconception: { id: "Kebocoran dan iskemia adalah dua proses yang dapat muncul sendiri-sendiri atau bersamaan.", en: "Leakage and ischaemia are two processes that can occur alone or together." },
  representation: 'qualitative-animation', cue: { id: "Skema kapiler retina. Keadaan mewakili mekanisme, bukan urutan perjalanan pasien, dan ukuran selnya disederhanakan.", en: "Schematic retinal capillary. States represent mechanisms, not a patient timeline, and cell sizes are simplified." },
  params: { sc: { kind: 'enum', values: ["normal_barrier", "leakage", "capillary_nonperfusion", "ischemia_neovascularization", "combined"], default: 'normal_barrier' } },
  guard: true, animated: true,
  steps: [
    { id: 'normal', title: { id: "Sawar darah–retina utuh", en: "Intact blood–retinal barrier" }, body: { id: "Sel endotel tersambung rapat dan perisit memeluk kapiler, sehingga plasma tetap di dalam pembuluh.", en: "Endothelial cells are tightly joined and pericytes embrace the capillary, keeping plasma inside." }, claims: ["C-DR-001", "C-DR-002"], set: { sc: 'normal_barrier' } },
    { id: 'leakage', title: { id: "Kebocoran", en: "Leakage" }, body: { id: "Perisit hilang, dinding menggembung menjadi mikroaneurisma, lalu plasma dan lipid keluar ke retina.", en: "Pericytes are lost, the wall balloons into a microaneurysm, and plasma and lipid escape into the retina." }, claims: ["C-DR-001", "C-DR-002"], set: { sc: 'leakage' }, prediction: { question: { id: "Temuan fundus apa yang berasal dari lipid yang bocor?", en: "Which fundus finding comes from leaked lipid?" }, options: [{ id: "Eksudat keras", en: "Hard exudates" }, { id: "Cotton-wool spot", en: "Cotton-wool spots" }, { id: "Neovaskular", en: "New vessels" }], answer: 0, reveal: { id: "Eksudat keras. Cotton-wool spot berasal dari iskemia lapisan serabut saraf.", en: "Hard exudates. Cotton-wool spots come from nerve fibre layer ischaemia." } } },
    { id: 'nonperfusion', title: { id: "Kapiler tidak lagi dialiri", en: "Capillary non-perfusion" }, body: { id: "Kapiler tersumbat dan aliran darah berhenti. Jaringan di sekitarnya kekurangan oksigen.", en: "The capillary closes and blood flow stops. The surrounding tissue lacks oxygen." }, claims: ["C-DR-001"], set: { sc: 'capillary_nonperfusion' } },
    { id: 'neovascularisation', title: { id: "Iskemia memicu pembuluh baru", en: "Ischaemia drives new vessels" }, body: { id: "Retina yang iskemik memicu tumbuhnya pembuluh baru yang rapuh ke arah vitreus.", en: "Ischaemic retina prompts fragile new vessels that grow towards the vitreous." }, claims: ["C-DR-001", "C-DR-002"], set: { sc: 'ischemia_neovascularization' } },
    { id: 'combined', title: { id: "Kebocoran dan iskemia bersamaan", en: "Leakage and ischaemia together" }, body: { id: "Pada satu mata, kebocoran dan iskemia sering ditemukan bersamaan di area yang berbeda.", en: "In one eye, leakage and ischaemia are often found together in different areas." }, claims: ["C-DR-001"], set: { sc: 'combined' } },
  ],
};
export default def;
