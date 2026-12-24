import type { EvidenceTopic, EvidenceClaim } from '../../../lib/domain/evidence/schema.ts';
import { S } from '../sources.ts';

// Clinical correlation (GOAL 04). Conceptual only: no dosing, no operative
// steps, no patient-specific prediction.
const claims: EvidenceClaim[] = [
  {
    id: 'C-GLC-001', scene: 'teach/aqueous-balance', structure: 'scene:aqueous-balance',
    text: { id: 'Glaukoma sudut terbuka primer ditandai peningkatan resistensi aliran di trabekular meshwork; TIO adalah faktor risiko penting dan target terapi, tetapi 40–50% kasus memiliki TIO < 22 mmHg pada satu kali skrining.', en: 'Primary open-angle glaucoma features increased resistance to drainage in the trabecular meshwork; IOP is an important risk factor and treatment target, yet 40–50% of cases have IOP < 22 mmHg at a single screening.' },
    refs: [
      { sourceId: S.oag.id, locator: 'Etiology', quote: 'characterized by increased resistance to drainage in the trabecular meshwork' },
      { sourceId: S.oag.id, locator: 'Pathophysiology › Aqueous Outflow', quote: 'About 40% to 50% of all OAG cases have IOP below 22 mm Hg in a single screening' },
    ],
    scope: 'Mekanisme TIO pada POAG; neuropati optik multifaktor.', uncertainty: 'low', representation: 'qualitative',
    designImplication: 'Langkah "resistensi trabekular naik" menurunkan C; catatan menegaskan TIO normal tidak menyingkirkan glaukoma.',
    code: ['content/scenes/aqueous-balance.ts#resistance'], test: ['tests/teach/scenes.test.ts'], review: 'source-checked',
    corroborationGap: 'AAO PPP POAG belum dibaca.',
  },
  {
    id: 'C-DRUG-001', scene: 'teach/interventions', structure: 'scene:interventions',
    text: { id: 'Penyekat beta (timolol) dan penghambat karbonat anhidrase menurunkan produksi aqueous di epitel siliaris; analog prostaglandin (latanoprost) meningkatkan aliran keluar uveosklera.', en: 'Beta-blockers (timolol) and carbonic anhydrase inhibitors reduce aqueous production by the ciliary epithelium; prostaglandin analogues (latanoprost) increase uveoscleral outflow.' },
    refs: [
      { sourceId: S.timolol.id, locator: 'Mechanism of Action', quote: 'Timolol is thought to inhibit β-receptors on the ciliary epithelium, which normally functions to increase the production of aqueous humor' },
      { sourceId: S.cai.id, locator: 'Mechanism of Action', quote: 'carbonic anhydrase inhibitors reduce the production of aqueous humor by the epithelium of the ciliary body' },
      { sourceId: S.latanoprost.id, locator: 'Mechanism of Action', quote: 'Latanoprost is a PGF2α analog (FP receptor agonist) that increases the uveoscleral outflow of the aqueous fluid' },
    ],
    scope: 'Kelas obat dan jaringan target; tanpa dosis, indikasi pasien, atau efek samping.', uncertainty: 'low', representation: 'qualitative',
    designImplication: 'Tiap kelas obat menyorot satu jaringan target dan menggerakkan satu parameter Goldmann (F turun atau U naik).',
    code: ['content/scenes/interventions.ts#drugs', 'content/scenes/aqueous-balance.ts#production'], test: ['tests/teach/scenes.test.ts'], review: 'source-checked',
  },
];


const sp = (code: string[], test: string[]) => ({ code, test, review: 'source-checked' as const });
const CS = 'content/scenes/';
claims.push(
  {
    id: 'C-PACG-001', scene: 'teach/pupil-block', structure: 'scene:pupil-block',
    text: { id: 'Blok pupil: kontak iris–lensa menghambat aliran aqueous dari bilik posterior ke anterior, menimbulkan perbedaan tekanan; iris melengkung ke depan, menyempitkan sudut, menyentuh TM, dan menutup sudut sehingga TIO naik mendadak.', en: 'Pupillary block: iris–lens contact impedes aqueous flow from posterior to anterior chamber, creating a pressure difference; the iris bows forward, narrows the angle, contacts the TM and closes it, so IOP rises abruptly.' },
    refs: [
      { sourceId: S.acg.id, locator: 'Pathophysiology', quote: 'impeding aqueous humor flow from the posterior to the anterior chamber. This results in a pressure difference between the chambers, known as a pupillary block' },
      { sourceId: S.acg.id, locator: 'Pathophysiology', quote: 'This bulging causes the iris to contact the TM, leading to acute closure of the angle between the iris and the cornea' },
    ],
    scope: 'Mekanisme blok pupil relatif primer.', uncertainty: 'low', representation: 'schematic',
    designImplication: 'pupilBlockState: tahap 1 aposisi → tahap 2 tekanan posterior>anterior + iris melengkung → tahap 3 bombé + sudut tertutup + akses TM tertutup; tanpa angka TIO.',
    ...sp(['lib/domain/clinical/pupilBlock.ts#pupilBlockState', CS + 'pupil-block.ts#relative-block'], ['tests/domain/pupilBlock.test.ts']),
    corroborationGap: 'AAO PPP Primary Angle-Closure Disease belum dibaca.',
  },
  {
    id: 'C-PACG-002', scene: 'teach/pupil-block', structure: 'scene:pupil-block',
    text: { id: 'Penutupan sudut juga dapat terjadi lewat mekanisme non-blok pupil: sindrom iris plateau, edema badan siliaris, lensa yang membesar/bergeser ke depan, dan glaukoma maligna.', en: 'Angle closure can also arise from non-pupillary-block mechanisms: plateau iris syndrome, ciliary body oedema, an enlarged or anteriorly displaced lens, and malignant glaucoma.' },
    refs: [{ sourceId: S.acg.id, locator: 'Pathophysiology', quote: 'These conditions include plateau iris syndrome, ciliary body edema, an anteriorly displaced or enlarged lens, and malignant glaucoma' }],
    scope: 'Daftar mekanisme lain; tidak disimulasikan.', uncertainty: 'low', representation: 'qualitative',
    designImplication: 'Opsi "mekanisme lain" membuat iridotomi tidak menormalkan sudut dan menampilkan caveat; mekanismenya sendiri tidak dimodelkan.',
    ...sp(['lib/domain/clinical/pupilBlock.ts#nonPupillaryMechanism'], ['tests/domain/pupilBlock.test.ts']),
    corroborationGap: 'Satu sumber.',
  },
  {
    id: 'C-PACG-003', scene: 'teach/pupil-block', structure: 'scene:pupil-block',
    text: { id: 'Iridotomi perifer laser adalah tatalaksana pilihan: lubang kecil di iris perifer memungkinkan aqueous mengalir dari bilik posterior ke anterior.', en: 'Laser peripheral iridotomy is the treatment of choice: a small peripheral iris opening lets aqueous flow from posterior to anterior chamber.' },
    refs: [{ sourceId: S.acg.id, locator: 'Treatment / Management', quote: 'create a small hole in the peripheral iris, allowing aqueous humor to flow from the posterior chamber' }],
    scope: 'Prinsip mekanisme; tanpa parameter laser atau indikasi pasien.', uncertainty: 'low', representation: 'qualitative',
    designImplication: 'Dengan iridotomi, perbedaan tekanan hilang dan iris mendatar (turunan mekanistik, tidak dijamin klinis).',
    ...sp(['lib/domain/clinical/pupilBlock.ts#iridotomy', CS + 'interventions.ts#lpi'], ['tests/domain/pupilBlock.test.ts']),
    corroborationGap: 'Pendataran iris setelah LPI diturunkan dari mekanisme, belum dikutip dari studi AS-OCT.',
  },
  {
    id: 'C-PACG-004', scene: 'teach/pathology', structure: 'scene:pathology',
    text: { id: 'Temuan sudut tertutup akut: bilik anterior dangkal, edema kornea, pupil lebar terfiksasi, injeksi siliar, dan sudut tertutup pada gonioskopi.', en: 'Acute angle-closure findings: shallow anterior chamber, corneal oedema, fixed dilated pupil, ciliary flush and a closed angle on gonioscopy.' },
    refs: [{ sourceId: S.acg.id, locator: 'Continuing Education Activity', quote: 'a shallow anterior chamber, corneal edema, fixed dilated pupil, conjunctival injection around the limbus (ciliary flush), and a closed angle on gonioscopy' }],
    scope: 'Korelasi pemeriksaan; bukan algoritme diagnosis.', uncertainty: 'low', representation: 'qualitative',
    designImplication: 'Teks langkah patologi PACG dan langkah blok pupil menyebut temuan ini; gambar tidak meniru foto pasien.',
    ...sp([CS + 'pathology.ts#pacg'], ['tests/teach/scenes.test.ts']),
    corroborationGap: 'Satu sumber; AAO PPP belum dibaca.',
  },
  {
    id: 'C-GLC-002', scene: 'teach/pathology', structure: 'scene:pathology',
    text: { id: 'Glaukoma sudut terbuka: neuropati optik kronik progresif dengan sudut terbuka, perubahan kepala saraf optik, penipisan RNFL, kehilangan lapang pandang perifer; asimtomatik sampai lanjut.', en: 'Open-angle glaucoma: chronic progressive optic neuropathy with an open angle, optic nerve head change, RNFL thinning and peripheral field loss; asymptomatic until advanced.' },
    refs: [{ sourceId: S.oag.id, locator: 'Continuing Education Activity; Introduction', quote: 'characterized by an open angle of the anterior chamber, typical optic nerve head changes, retinal nerve fiber layer thinning, and progressive loss of peripheral vision' }],
    scope: 'Definisi klinis.', uncertainty: 'low', representation: 'schematic',
    designImplication: 'Panel diskus: rasio cup diperbesar secara skematik (0,3 → 0,75), bukan nilai ambang diagnostik.',
    ...sp([CS + 'pathology.ts#poag'], ['tests/teach/scenes.test.ts']),
    corroborationGap: 'Satu sumber; AAO PPP POAG belum dibaca.',
  },
  {
    id: 'C-CAT-001', scene: 'teach/pathology', structure: 'lens',
    text: { id: 'Katarak: nuklear (nukleus kecokelatan), kortikal (opasitas baji/jari-jari, sering awal inferonasal, silau), subkapsular posterior (plak di depan kapsul posterior dekat titik nodal, sangat memengaruhi penglihatan, silau).', en: 'Cataract: nuclear (brown nucleus), cortical (wedge/spoke opacities, often first inferonasal, glare), posterior subcapsular (plaque in front of the posterior capsule near the nodal point, strongly affects vision, glare).' },
    refs: [
      { sourceId: S.cataract.id, locator: 'History and Physical › Cortical cataract', quote: 'typical cuneiform (wedge-shaped) or radial spoke-like opacity often seen initially in the inferonasal quadrant' },
      { sourceId: S.cataract.id, locator: 'History and Physical › Subcapsular cataract', quote: 'Since the posterior subcapsular opacity is located at the nodal point of the eye, it affects the vision profoundly' },
    ],
    scope: 'Morfologi katarak dewasa.', uncertainty: 'low', representation: 'schematic',
    designImplication: 'Panel lensa: nuklear = cakram sentral cokelat, kortikal = jari-jari perifer; selaras dengan modul katarak atlas.',
    ...sp([CS + 'pathology.ts#cataract', 'components/ocula/scenes/pathology.ts#cataract'], ['tests/teach/scenes.test.ts']),
    corroborationGap: 'Satu sumber (dua lokasi dalam bab yang sama).',
  },
  {
    id: 'C-CAT-002', scene: 'teach/interventions', structure: 'scene:interventions',
    text: { id: 'Fakoemulsifikasi: insisi kornea kecil, kapsuloreksis, nukleus diemulsikan dan diaspirasi, korteks dibersihkan dari kantong kapsul, lalu IOL lipat ditanam.', en: 'Phacoemulsification: small corneal incision, capsulorhexis, the nucleus is emulsified and aspirated, cortex removed from the capsular bag, then a foldable IOL is implanted.' },
    refs: [{ sourceId: S.phaco.id, locator: 'Introduction', quote: 'the remaining cortical matter is removed from the capsular bag, and a foldable IOL is implanted' }],
    scope: 'Prinsip tindakan; bukan instruksi operasi.', uncertainty: 'low', representation: 'schematic',
    designImplication: 'Langkah intervensi menampilkan kapsul dipertahankan dan IOL di kantong kapsul, tanpa detail teknik.',
    ...sp([CS + 'interventions.ts#phaco'], ['tests/teach/scenes.test.ts']),
    corroborationGap: 'Satu sumber.',
  },
  {
    id: 'C-DR-001', scene: 'teach/pathology', structure: 'scene:pathology',
    text: { id: 'Retinopati diabetik: hilangnya perisit, penebalan membran basal, kebocoran, oklusi kapiler → iskemia → IRMA dan neovaskularisasi; temuan fundus: mikroaneurisma, eksudat keras, edema makula, pembuluh baru.', en: 'Diabetic retinopathy: pericyte loss, basement-membrane thickening, leakage, capillary closure → ischaemia → IRMA and neovascularisation; fundus findings: microaneurysms, hard exudates, macular oedema, new vessels.' },
    refs: [
      { sourceId: S.dr.id, locator: 'Pathophysiology', quote: 'early loss of pericytes, basement membrane thickening, loss of endothelial cells, increased vascular permeability' },
      { sourceId: S.dr.id, locator: 'Introduction', quote: 'Typical fundus features of diabetic retinopathy include microaneurysms, hard exudates, macular edema' },
    ],
    scope: 'Mekanisme dan temuan; bukan klasifikasi derajat.', uncertainty: 'low', representation: 'schematic',
    designImplication: 'Fundus sintetis berlabel; tidak memakai foto pasien.',
    ...sp([CS + 'pathology.ts#dr'], ['tests/teach/scenes.test.ts']),
    corroborationGap: 'Satu sumber (dua lokasi dalam bab yang sama); klasifikasi ETDRS belum dirujuk.',
  },
  {
    id: 'C-AMD-001', scene: 'teach/pathology', structure: 'scene:pathology',
    text: { id: 'AMD melibatkan fotoreseptor, RPE, membran Bruch, dan koriokapilaris; deposit (drusen) terbentuk di bawah RPE.', en: 'AMD involves photoreceptors, RPE, Bruch membrane and choriocapillaris; deposits (drusen) form beneath the RPE.' },
    refs: [{ sourceId: S.amd.id, locator: 'Pathophysiology', quote: 'The structures involved in the disease process are the photoreceptor cells in the outer retina, the retinal pigment epithelium (RPE), Bruch’s membrane' }],
    scope: 'AMD kering/drusen; neovaskular tidak digambar.', uncertainty: 'low', representation: 'schematic',
    designImplication: 'Panel lapisan menempatkan drusen di antara RPE dan Bruch.',
    ...sp([CS + 'pathology.ts#amd'], ['tests/teach/scenes.test.ts']),
    corroborationGap: 'Satu sumber.',
  },
  {
    id: 'C-RD-001', scene: 'teach/pathology', structure: 'scene:pathology',
    text: { id: 'Ablasio retina: regmatogen (cairan dari vitreus melalui robekan ke ruang subretina), traksional, atau eksudatif; retina yang terlepas dari RPE–koroid kehilangan suplai oksigen dan nutrien.', en: 'Retinal detachment: rhegmatogenous (vitreous fluid through a break into the subretinal space), tractional or exudative; retina separated from RPE–choroid loses oxygen and nutrient supply.' },
    refs: [{ sourceId: S.rd.id, locator: 'Introduction', quote: 'fluid passing from the vitreous cavity via a retinal tear or a break into the potential space' }],
    scope: 'Klasifikasi dan mekanisme.', uncertainty: 'low', representation: 'schematic',
    designImplication: 'Panel menampilkan cairan subretina di antara retina sensorik dan RPE.',
    ...sp([CS + 'pathology.ts#rd'], ['tests/teach/scenes.test.ts']),
    corroborationGap: 'Satu sumber.',
  },
  {
    id: 'C-KC-001', scene: 'teach/pathology', structure: 'cornea',
    text: { id: 'Keratokonus: kelainan ektatik kornea progresif bilateral dengan penonjolan seperti kerucut, penipisan stroma ireguler, astigmatisme ireguler dan miopia.', en: 'Keratoconus: progressive bilateral corneal ectasia with cone-like steepening, irregular stromal thinning, irregular astigmatism and myopia.' },
    refs: [{ sourceId: S.keratoconus.id, locator: 'Continuing Education Activity', quote: 'a progressive bilateral corneal ectatic disorder characterized by cone-like steepening of the cornea, irregular stromal thinning' }],
    scope: 'Morfologi.', uncertainty: 'low', representation: 'schematic',
    designImplication: 'Profil kornea patologis menipis dan menonjol; ketebalan diperbesar.',
    ...sp([CS + 'pathology.ts#cornea'], ['tests/teach/scenes.test.ts']),
    corroborationGap: 'Satu sumber.',
  },
  {
    id: 'C-FUCHS-001', scene: 'teach/pathology', structure: 'cornea',
    text: { id: 'Distrofi Fuchs: sel endotel mati sehingga kemampuan memompa cairan dari stroma terganggu, cairan menumpuk di kornea dan penglihatan menurun.', en: 'Fuchs dystrophy: endothelial cells die, impairing fluid pumping from the stroma; fluid builds up in the cornea and vision declines.' },
    refs: [{ sourceId: 'ludwig-2023-cornea', locator: 'Clinical Significance', quote: 'Fuchs dystrophy is a malady in which the corneal endothelial cells die' }],
    scope: 'Mekanisme kualitatif.', uncertainty: 'low', representation: 'qualitative',
    designImplication: 'Teks langkah penyakit kornea menautkan Fuchs ke peran pompa endotel (C-CORNEA-006).',
    ...sp([CS + 'pathology.ts#Fuchs'], ['tests/teach/scenes.test.ts']),
    corroborationGap: 'Bab khusus Fuchs (NBK545248) belum dibaca.',
  },
  {
    id: 'C-IMG-001', scene: 'teach/imaging', structure: 'scene:imaging',
    text: { id: 'OCT adalah pencitraan non-invasif yang menghasilkan citra lintang jaringan (retina, kepala saraf optik) dengan interferometri koherensi rendah.', en: 'OCT is non-invasive imaging that produces cross-sectional images of tissue (retina, optic nerve head) using low-coherence interferometry.' },
    refs: [{ sourceId: S.oct.id, locator: 'Introduction; Time-Domain OCT', quote: 'uses a low-coherence interferometer to measure the time delay and magnitude of backscattered light from different tissue depths' }],
    scope: 'Prinsip modalitas.', uncertainty: 'low', representation: 'qualitative',
    designImplication: 'Panel potongan diberi label "potongan geometris — bukan OCT hasil akuisisi" secara permanen.',
    ...sp([CS + 'imaging.ts#scan-line'], ['tests/teach/clinical.test.ts']),
    corroborationGap: 'Satu sumber.',
  },
  {
    id: 'C-VF-001', scene: 'teach/imaging', structure: 'scene:imaging',
    text: { id: 'Bintik buta fisiologis terletak 10–20° temporal dari titik fiksasi dan sesuai dengan diskus optik.', en: 'The physiological blind spot lies 10–20° temporal to fixation and corresponds to the optic disc.' },
    refs: [{ sourceId: S.hvf.id, locator: 'Introduction / Anatomy', quote: 'The blind spot is located between 10° to 20° temporal to the point of fixation' }],
    scope: 'Lapang pandang normal.', uncertainty: 'low', representation: 'schematic',
    designImplication: 'Lapang pandang mata kanan menempatkan bintik buta ±15° di sisi temporal (kanan gambar, dilihat pasien).',
    ...sp([CS + 'imaging.ts#perimetry'], ['tests/teach/clinical.test.ts']),
    corroborationGap: 'Satu sumber; konsisten dengan C-RETINA-001 (diskus nasal).',
  },
  {
    id: 'C-FILT-001', scene: 'teach/interventions', structure: 'scene:interventions',
    text: { id: 'Untuk glaukoma lanjut, trabekulektomi dan alat drainase glaukoma dipakai; sebagian alat MIGS mengalirkan aqueous ke ruang subkonjungtiva. Penurunan TIO MIGS lebih kecil daripada trabekulektomi.', en: 'For advanced glaucoma, trabeculectomy and glaucoma drainage devices are used; some MIGS devices shunt aqueous to the subconjunctival space. MIGS lowers IOP less than trabeculectomy.' },
    refs: [
      { sourceId: S.migs.id, locator: 'Introduction', quote: 'The treatment for advanced stages can be trabeculectomy and glaucoma drainage devices (GDD)' },
      { sourceId: S.migs.id, locator: 'Introduction (mechanisms)', quote: 'aqueous shunt through subconjunctival space (XEN implant)' },
    ],
    scope: 'Prinsip jalur alternatif; bukan teknik bedah atau janji hasil.', uncertainty: 'moderate', representation: 'schematic',
    designImplication: 'Langkah filtrasi menggambar jalur ke ruang subkonjungtiva sebagai prinsip, tanpa detail flap/sklerostomi.',
    ...sp([CS + 'interventions.ts#filtration'], ['tests/teach/scenes.test.ts']),
    corroborationGap: 'Bab khusus trabekulektomi belum dibaca; mekanisme jalur subkonjungtiva trabekulektomi diinferensikan dari kategori filtrasi.',
  },
);

export const clinicalTopic: EvidenceTopic = {
  id: 'clinical',
  sources: [S.oag, S.timolol, S.cai, S.latanoprost, S.acg, S.cataract, S.phaco, S.dr, S.amd, S.rd, S.keratoconus, S.oct, S.hvf, S.migs],
  claims,
  structures: [
    { structure: 'scene:aqueous-balance', claims: ['C-GLC-001'] },
    { structure: 'scene:interventions', claims: ['C-DRUG-001', 'C-CAT-002', 'C-FILT-001', 'C-PACG-003'] },
    { structure: 'scene:pupil-block', claims: ['C-PACG-001', 'C-PACG-002', 'C-PACG-003'] },
    { structure: 'scene:pathology', claims: ['C-PACG-004', 'C-GLC-002', 'C-CAT-001', 'C-DR-001', 'C-AMD-001', 'C-RD-001', 'C-KC-001', 'C-FUCHS-001'] },
    { structure: 'scene:imaging', claims: ['C-IMG-001', 'C-VF-001'] },
    { structure: 'lens', claims: ['C-CAT-001'] },
    { structure: 'cornea', claims: ['C-KC-001', 'C-FUCHS-001'] },
    { structure: 'iris', claims: ['C-PACG-001', 'C-PACG-003'] },
  ],
};
