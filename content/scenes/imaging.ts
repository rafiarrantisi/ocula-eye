import type { SceneDef } from './types.ts';

export const def: SceneDef = {
  id: 'imaging', group: 'clinical',
  title: { id: 'Pemeriksaan dan citra: fundus, potongan, lapang pandang', en: 'Examination and imaging: fundus, section, visual field' }, short: { id: 'Citra & periksa', en: 'Imaging & exam' },
  objective: { id: 'Menautkan lokasi pada fundus dengan potongan lintang dan lapang pandang.', en: 'Link a fundus location with its cross-section and visual field.' },
  question: { id: 'Mengapa bintik buta berada di temporal lapang pandang padahal diskus di nasal retina?', en: 'Why is the blind spot temporal in the field when the disc is nasal on the retina?' },
  reveal: { id: 'Optika mata membalik citra: retina nasal melihat lapang pandang temporal.', en: 'The eye’s optics invert the image: nasal retina sees the temporal field.' },
  misconception: { id: 'Potongan geometris dari model bukan OCT; OCT nyata adalah pengukuran interferometri pada pasien.', en: 'A geometric section of a model is not OCT; real OCT is an interferometric measurement of a patient.' },
  representation: 'geometric-section', cue: { id: 'Fundus sintetis dan potongan geometris dari model, bukan OCT hasil pemeriksaan. Tebal retina diperbesar agar lapisannya terlihat.', en: 'Synthetic fundus with a geometric section of a model, not OCT. Retinal thickness is exaggerated so the layers are visible.' },
  params: { scan: { kind: 'number', min: -0.8, max: 0.8, step: 0.05, default: 0 } },
  controls: [{ kind: 'range', param: 'scan', label: { id: 'Garis pindai', en: 'Scan line' }, format: v => (v > 0 ? `↓ ${(v * 6).toFixed(1)} mm` : v < 0 ? `↑ ${(-v * 6).toFixed(1)} mm` : '0 mm'), when: (_, s) => s < 2 }],
  steps: [
    { id: 'scan-line', title: { id: 'Garis pindai melalui makula dan diskus', en: 'Scan line through macula and disc' }, body: { id: 'Geser garis pindai. Potongan menunjukkan lekuk fovea dan hilangnya lapisan di diskus.', en: 'Move the scan line. The section shows the foveal pit and the missing layers at the disc.' }, claims: ['C-RETINA-001', 'C-IMG-001'], set: { scan: 0 } },
    { id: 'oct-principle', title: { id: 'Prinsip OCT', en: 'OCT principle' }, body: { id: 'OCT memakai interferometri koherensi rendah untuk citra lintang jaringan secara non-invasif. Panel kanan tetap potongan geometris, bukan OCT.', en: 'OCT uses low-coherence interferometry for non-invasive cross-sectional images. The right panel remains a geometric section, not OCT.' }, claims: ['C-IMG-001'], set: { scan: 0 },
      prediction: { question: { id: 'Panel kanan adalah…', en: 'The right panel is…' }, options: [{ id: 'OCT pasien', en: 'A patient OCT' }, { id: 'Potongan geometris model', en: 'A geometric section of a model' }], answer: 1, reveal: { id: 'Potongan geometris dari model skematik; tidak boleh dibaca sebagai hasil OCT.', en: 'A geometric section of a schematic model; never read it as an OCT result.' } } },
    { id: 'perimetry', title: { id: 'Lapang pandang dan bintik buta', en: 'Visual field and blind spot' }, body: { id: 'Bintik buta fisiologis 10–20° temporal dari fiksasi, sesuai letak diskus optik.', en: 'The physiological blind spot lies 10–20° temporal to fixation, matching the optic disc.' }, claims: ['C-VF-001', 'C-RETINA-001'], set: { scan: 0 } },
  ],
};
export default def;
