import type { EvidenceTopic } from '../../../lib/domain/evidence/schema.ts';
import { S } from '../sources.ts';

// Optics (GOAL 03). Lecture slides were read page by page as rendered images;
// locators are slide titles. The quantitative model is tested against an
// independent hand calculation (tests/fixtures/optics/handcalc.json).
const code = ['lib/domain/optics/eyeModel.ts'];
const test = ['tests/domain/optics.test.ts'];

export const opticsTopic: EvidenceTopic = {
  id: 'optics',
  sources: [S.arizonaSchematicEye, S.hyperopia, S.myopia, S.accommodation],
  claims: [
    {
      id: 'C-OPT-001', scene: 'teach/optics', structure: 'scene:optics',
      text: { id: 'Vergensi = indeks bias dibagi jarak ke titik temu sinar (dioptri); sinar divergen bernilai negatif, konvergen positif, gelombang datar nol.', en: 'Vergence is refractive index over distance to the ray meeting point (dioptres); diverging light is negative, converging positive, plane waves zero.' },
      refs: [{ sourceId: S.arizonaSchematicEye.id, locator: 'Slides "Vergence", "Vergence - Diverging Beam", "Vergence - Plane wave"', quote: 'Converging rays have positive vergence and diverging rays have negative vergence' }],
      scope: 'Optika paraksial.', uncertainty: 'low', representation: 'measured',
      designImplication: 'Model menghitung vergensi objek −1/jarak dan memindahkan vergensi antar-bidang dengan metode step-along.',
      code: [...code, 'lib/domain/optics/eyeModel.ts#transferVergence'], test, review: 'source-checked',
      corroborationGap: 'Definisi baku optik; satu sumber kuliah dipakai. Diuji silang dengan perhitungan independen (persamaan pencitraan Gauss).',
    },
    {
      id: 'C-OPT-002', scene: 'teach/optics', structure: 'scene:optics',
      text: { id: 'Model mata Gullstrand-LeGrand: daya total 59,94 D, indeks vitreus 1,336, bidang prinsipal belakang 1,908 mm di belakang verteks kornea dengan jarak P′F′ 22,289 mm.', en: 'Gullstrand-LeGrand eye: total power 59.94 D, vitreous index 1.336, back principal plane 1.908 mm behind the corneal vertex with P′F′ 22.289 mm.' },
      refs: [{ sourceId: S.arizonaSchematicEye.id, locator: 'Slides "Gullstrand-LeGrand Eye Model" and "Principal Planes"', quote: 'Φ = 1.336 / 22.28896 mm = 0.05994 mm-1 = 59.94 D' }],
      scope: 'Mata skematik rata-rata dewasa; permukaan sferis, tanpa aberasi.', uncertainty: 'moderate', representation: 'measured',
      designImplication: 'Konstanta EYE_POWER_D, N_VITREOUS, P_FRONT_MM (1,595), P_BACK_MM (1,908); panjang aksial emetrop model 24,197 mm. Akomodasi dimodelkan sebagai daya tambahan di bidang prinsipal (penyederhanaan).',
      code: [...code, 'lib/domain/optics/eyeModel.ts#EYE_POWER_D'], test, review: 'source-checked',
      corroborationGap: 'Nilai model skematik dari satu sumber kuliah; buku optik fisiologis (mis. Atchison & Smith) belum dibaca.',
    },
    {
      id: 'C-OPT-003', scene: 'teach/optics', structure: 'scene:optics',
      text: { id: 'Miopia: titik fokus di depan retina (mata terlalu panjang atau daya terlalu tinggi). Hiperopia: titik fokus di belakang retina. Emetropia: fokus di retina.', en: 'Myopia: focus in front of the retina (eye too long or power too high). Hyperopia: focus behind the retina. Emmetropia: focus on the retina.' },
      refs: [
        { sourceId: S.arizonaSchematicEye.id, locator: 'Slide "Definitions – Refractive Error"', quote: 'F′ is in front of retina because eye is too long or power is too high' },
        { sourceId: S.myopia.id, locator: 'Introduction', quote: 'Myopia results when parallel rays are focused in front of the retina with accommodation relaxed' },
        { sourceId: S.hyperopia.id, locator: 'History and Physical', quote: 'In hyperopia, infinity focuses beyond the neurosensory retina' },
      ],
      scope: 'Ametropia sferis; astigmatisme tidak dimodelkan.', uncertainty: 'low', representation: 'qualitative',
      designImplication: 'solveEye mengklasifikasikan fokus in-front/on-retina/behind dengan toleransi 0,125 D; adegan menampilkan teksnya.',
      code, test, review: 'source-checked',
    },
    {
      id: 'C-OPT-004', scene: 'teach/optics', structure: 'scene:optics',
      text: { id: 'Aturan praktis: perubahan panjang aksial 1 mm setara kira-kira 3 D (StatPearls: 1 mm → 3 D hiperopia; 0,35 mm per dioptri miopia). Model ini memberi ±2,7 D/mm.', en: 'Rule of thumb: 1 mm of axial length ≈ 3 D (StatPearls: 1 mm → 3 D of hyperopia; 0.35 mm per dioptre of myopia). This model gives about 2.7 D/mm.' },
      refs: [
        { sourceId: S.hyperopia.id, locator: 'Etiology › Axial hyperopia', quote: '1 mm decrease in axial length leads to 3 diopters of hyperopia' },
        { sourceId: S.myopia.id, locator: 'Etiology › Axial myopia', quote: 'Axial length increases by 0.35 mm for every diopter increase in myopia' },
      ],
      scope: 'Perkiraan klinis kasar; bergantung model mata dan bidang ukur.', uncertainty: 'moderate', representation: 'measured',
      designImplication: 'Tes memastikan sensitivitas model 2,4–3,6 D/mm (dalam ±20% aturan praktis); selisih dijelaskan di catatan dosen.',
      code, test: ['tests/domain/optics.test.ts#axial sensitivity'], review: 'source-checked',
    },
    {
      id: 'C-OPT-005', scene: 'teach/optics', structure: 'scene:optics',
      text: { id: 'Lensa mengubah vergensi: U + D = V (setara persamaan pencitraan Gauss).', en: 'A lens changes vergence: U + D = V (the Gaussian imaging equation).' },
      refs: [{ sourceId: S.arizonaSchematicEye.id, locator: 'Slide "Lenses"', quote: 'Lenses modify vergence such that U+D=V, where D is the power of the lens in diopters' }],
      scope: 'Lensa tipis paraksial.', uncertainty: 'low', representation: 'measured',
      designImplication: 'Koreksi kacamata: vergensi di lensa + daya lensa, lalu dipindahkan 12 mm + 1,595 mm ke bidang prinsipal depan.',
      code, test, review: 'source-checked',
      corroborationGap: 'Satu sumber; diuji silang oleh perhitungan independen yang memakai bayangan antara lensa kacamata.',
    },
    {
      id: 'C-OPT-006', scene: 'teach/optics', structure: 'scene:optics',
      text: { id: 'Miopia dikoreksi lensa minus; hiperopia manifes diukur dengan lensa plus (konveks) terkuat yang masih mempertahankan tajam penglihatan maksimal.', en: 'Myopia is corrected with minus lenses; manifest hyperopia is measured by the strongest plus (convex) lens that keeps maximal acuity.' },
      refs: [
        { sourceId: S.myopia.id, locator: 'History and Physical › common findings', quote: 'improvement with minus lens correction' },
        { sourceId: S.hyperopia.id, locator: 'Classification › manifest hyperopia', quote: 'measured by the strongest plus (or convex) lens with which the patient can still maintain the maximum vision' },
      ],
      scope: 'Prinsip koreksi; bukan resep pasien.', uncertainty: 'low', representation: 'qualitative',
      designImplication: 'Tombol "Koreksi penuh" memakai resep model di bidang kacamata 12 mm, dibulatkan 0,25 D hanya untuk tampilan.',
      code: ['components/teach/scenes/optics.tsx'], test, review: 'source-checked',
    },
    {
      id: 'C-OPT-007', scene: 'teach/optics', structure: 'scene:optics',
      text: { id: 'Akomodasi (teori Helmholtz): kontraksi otot siliaris mengendurkan zonula sehingga lensa menebal dan dayanya naik; bagian dari refleks dekat bersama konvergensi dan miosis. Presbiopia = hilangnya akomodasi dengan usia.', en: 'Accommodation (Helmholtz): ciliary muscle contraction relaxes the zonules so the lens thickens and gains power; part of the near reflex with convergence and miosis. Presbyopia is age-related loss of accommodation.' },
      refs: [{ sourceId: S.accommodation.id, locator: 'Introduction; Mechanism; Clinical Significance', quote: 'convergence of both eyes, contraction of the ciliary muscle resulting in a change in lens shape (accommodation), and pupillary constriction' }],
      scope: 'Mekanisme kualitatif; amplitudo per usia tidak dimodelkan.', uncertainty: 'low', representation: 'qualitative',
      designImplication: 'Slider akomodasi menambah daya; penebalan lensa di gambar hanya isyarat ilustratif.',
      code: ['components/teach/scenes/optics.tsx', 'lib/domain/optics/eyeModel.ts#accommodationD'], test, review: 'source-checked',
      corroborationGap: 'Satu sumber untuk mekanisme; teori Schachar disebut sumber sebagai alternatif.',
    },
  ],
  structures: [{ structure: 'scene:optics', claims: ['C-OPT-001', 'C-OPT-002', 'C-OPT-003', 'C-OPT-004', 'C-OPT-005', 'C-OPT-006', 'C-OPT-007'] }],
};
