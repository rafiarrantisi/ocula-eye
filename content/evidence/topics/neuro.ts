import type { EvidenceTopic } from '../../../lib/domain/evidence/schema.ts';
import { S } from '../sources.ts';

// Neuro-ophthalmology and motility (GOAL 05). Field defects are computed by
// fibre routing (lib/domain/neuro/visualPathway.ts) and tested against an
// independent left/right table.
const VP = 'lib/domain/neuro/visualPathway.ts', MOT = 'lib/domain/neuro/motility.ts';
export const neuroTopic: EvidenceTopic = {
  id: 'neuro',
  sources: [S.visualPathway, S.bitemporal, S.eom, S.cn3palsy, S.cn4palsy, S.cn6palsy],
  claims: [
    {
      id: 'C-VP-001', scene: 'teach/visual-pathway', structure: 'scene:visual-pathway',
      text: { id: 'Serabut retina nasal menyilang di kiasma (±53–57% serabut), serabut temporal tetap ipsilateral; tiap traktus membawa lapang pandang kontralateral kedua mata; lesi pascakiasma menghasilkan defek homonim yang dapat diprediksi.', en: 'Nasal retinal fibres cross at the chiasm (~53–57% of fibres), temporal fibres stay ipsilateral; each tract carries the contralateral field of both eyes; post-chiasmal lesions give predictable homonymous defects.' },
      refs: [
        { sourceId: S.visualPathway.id, locator: 'Structure and Function › Optic chiasm', quote: 'Nasal retinal fibers decussate at this level, whereas temporal retinal fibers remain ipsilateral' },
        { sourceId: S.visualPathway.id, locator: 'Structure and Function › Optic tract', quote: 'Each tract conveys visual information from the contralateral visual field of both eyes' },
      ],
      scope: 'Rute serabut makro; organisasi makula dan sparing tidak dimodelkan.', uncertainty: 'low', representation: 'schematic',
      designImplication: 'fibrePath: kuadran lapang pandang → retina terbalik → silang bila nasal → traktus/radiasio/korteks kontralateral; defek = kuadran yang jalurnya melewati lesi.',
      code: [`${VP}#fibrePath`, 'components/teach/scenes/neuro.tsx#pathwayScene'], test: ['tests/neuro/visualPathway.test.ts'], review: 'source-checked',
      corroborationGap: 'Satu bab; inversi optik citra (temporal → retina nasal) diturunkan dari optika, konsisten dengan C-VF-001.',
    },
    {
      id: 'C-VP-002', scene: 'teach/visual-pathway', structure: 'scene:visual-pathway',
      text: { id: 'Radiasio optik: serabut inferior (loop Meyer, lobus temporal) mewakili lapang pandang superior; serabut superior (lobus parietal) mewakili lapang pandang inferior.', en: 'Optic radiations: inferior fibres (Meyer loop, temporal lobe) represent the superior field; superior fibres (parietal lobe) represent the inferior field.' },
      refs: [{ sourceId: S.visualPathway.id, locator: 'Structure and Function › Optic radiations', quote: 'Inferior fibers of the Meyer loop pass through the temporal lobe and represent the superior visual field' }],
      scope: 'Topografi radiasio.', uncertainty: 'low', representation: 'schematic',
      designImplication: 'Kuadran atas dirutekan lewat meyer-*, bawah lewat parietal-*; lesi menghasilkan kuadrantanopia homonim kontralateral.',
      code: [`${VP}#meyer`], test: ['tests/neuro/visualPathway.test.ts'], review: 'source-checked',
      corroborationGap: 'Satu sumber.',
    },
    {
      id: 'C-VP-003', scene: 'teach/visual-pathway', structure: 'scene:visual-pathway',
      text: { id: 'Hemianopia bitemporal adalah gangguan lapang pandang perifer pada separuh temporal kedua mata; kiasma terletak di atas kelenjar hipofisis.', en: 'Bitemporal hemianopia impairs peripheral vision in the temporal halves of both visual fields; the chiasm lies above the pituitary gland.' },
      refs: [
        { sourceId: S.bitemporal.id, locator: 'Introduction', quote: 'impaired peripheral vision in the outer temporal halves of the visual field' },
        { sourceId: S.bitemporal.id, locator: 'Structure and Function', quote: 'superior to the pituitary gland situated within the sella turcica' },
      ],
      scope: 'Lesi kiasma sentral.', uncertainty: 'low', representation: 'schematic',
      designImplication: 'Lesi "chiasm" memutus hanya serabut yang menyilang → kuadran temporal kedua mata hilang.',
      code: [`${VP}#chiasm`], test: ['tests/neuro/visualPathway.test.ts'], review: 'source-checked',
      corroborationGap: 'Satu bab; konsisten dengan C-VP-001 (persilangan nasal).',
    },
    {
      id: 'C-MOT-001', scene: 'teach/motility', structure: 'scene:motility',
      text: { id: 'Gerak otot ekstraokular dinilai pada sembilan arah pandang: primer, empat sekunder (atas, bawah, kiri, kanan), dan empat tersier (diagonal), misalnya dengan menelusuri huruf "H".', en: 'Extraocular movements are assessed in nine gaze positions: primary, four secondary (up, down, left, right) and four tertiary (diagonals), e.g. tracing a letter "H".' },
      refs: [{ sourceId: S.eom.id, locator: 'Clinical Significance', quote: 'The movement of the extraocular muscles can be assessed by having a patient look in 9 directions' }],
      scope: 'Pemeriksaan klinis dasar.', uncertainty: 'low', representation: 'schematic',
      designImplication: 'NINE_GAZES dan komposit 3×3 menghadap pasien.',
      code: [`${MOT}#NINE_GAZES`], test: ['tests/neuro/motility.test.ts'], review: 'source-checked',
      corroborationGap: 'Satu sumber.',
    },
    {
      id: 'C-MOT-002', scene: 'teach/motility', structure: 'scene:motility',
      text: { id: 'Palsi CN VI: kelemahan rektus lateral, defisit abduksi dengan esotropia; diplopia horizontal terbesar saat melihat ke sisi yang sakit dan sering memburuk saat melihat jauh.', en: 'CN VI palsy: lateral rectus weakness, abduction deficit with esotropia; horizontal diplopia is greatest looking toward the affected side and often worse at distance.' },
      refs: [{ sourceId: S.cn6palsy.id, locator: 'History and Physical', quote: 'binocular horizontal diplopia that is greatest when looking toward the affected side and often worsens at distance' }],
      scope: 'Pola klinis; etiologi tidak dimodelkan.', uncertainty: 'low', representation: 'qualitative',
      designImplication: 'Mata yang sakit tidak melewati garis tengah ke arah abduksi; worstGaze = sisi yang sakit.',
      code: [`${MOT}#cn6`], test: ['tests/neuro/motility.test.ts'], review: 'source-checked',
      corroborationGap: 'Satu sumber.',
    },
    {
      id: 'C-MOT-003', scene: 'teach/motility', structure: 'scene:motility',
      text: { id: 'Palsi CN III: ptosis karena levator lumpuh; mata ke bawah-luar karena rektus lateral dan oblik superior tetap bekerja tanpa lawan; pada lesi kompresif pupil lebar terfiksasi.', en: 'CN III palsy: ptosis from levator paralysis; the eye rests down and out because the lateral rectus and superior oblique act unopposed; compressive lesions give a fixed dilated pupil.' },
      refs: [{ sourceId: S.cn3palsy.id, locator: 'History and Physical', quote: 'sparing of the lateral rectus and superior oblique muscles, with unopposed action producing the characteristic down-and-out eye position' }],
      scope: 'Palsi komplet; palsi parsial/divisional tidak dimodelkan.', uncertainty: 'low', representation: 'qualitative',
      designImplication: 'Mata sakit diposisikan temporal-bawah di semua arah pandang; ptosis; pupil lebar hanya bila "pupil terlibat".',
      code: [`${MOT}#cn3`], test: ['tests/neuro/motility.test.ts'], review: 'source-checked',
      corroborationGap: 'Satu sumber; konsisten dengan aksi otot C-EOM-003.',
    },
    {
      id: 'C-MOT-004', scene: 'teach/motility', structure: 'scene:motility',
      text: { id: 'Palsi CN IV: hipertropia mata yang sakit bertambah saat melihat ke sisi berlawanan dan saat kepala dimiringkan ke sisi yang sama (uji Bielschowsky); pasien mengompensasi dengan memiringkan kepala ke sisi berlawanan.', en: 'CN IV palsy: the affected eye’s hypertropia increases in opposite gaze and with head tilt to the same side (Bielschowsky); patients compensate by tilting the head to the opposite side.' },
      refs: [
        { sourceId: S.cn4palsy.id, locator: 'Evaluation › Parks 3-step test', quote: 'the hypertropia of the paretic eye increases on the opposite gaze and on tilting the head to the same side' },
        { sourceId: S.cn4palsy.id, locator: 'History and Physical', quote: 'the patient may adopt a head tilt and face turn to the opposite side' },
      ],
      scope: 'Pola diagnostik; besar deviasi ilustratif.', uncertainty: 'low', representation: 'qualitative',
      designImplication: 'hypertropia naik saat mata sakit adduksi dan saat headTilt = sisi sakit; turun saat miring ke sisi lain.',
      code: [`${MOT}#cn4`], test: ['tests/neuro/motility.test.ts'], review: 'source-checked',
      corroborationGap: 'Satu sumber; sumber menyatakan uji 3 langkah tidak selalu tepat.',
    },
  ],
  structures: [
    { structure: 'scene:visual-pathway', claims: ['C-VP-001', 'C-VP-002', 'C-VP-003'] },
    { structure: 'scene:motility', claims: ['C-MOT-001', 'C-MOT-002', 'C-MOT-003', 'C-MOT-004', 'C-EOM-003'] },
    { structure: 'optic', claims: ['C-VP-001'] },
  ],
};
