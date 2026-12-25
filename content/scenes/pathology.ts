import type { ParamValues } from '../../lib/domain/teach/sceneState.ts';
import type { SceneDef, L10n } from './types.ts';

export const DISEASES = ['poag', 'pacg', 'cataract', 'dr', 'amd', 'rd', 'cornea'] as const;
const pathStep = (id: typeof DISEASES[number], title: L10n, body: L10n, claims: string[], prediction?: SceneDef['steps'][number]['prediction']) => ({ id, title, body, claims, prediction });

export const def: SceneDef = {
  id: 'pathology', group: 'clinical',
  title: { id: 'Patologi: normal dan patologis berdampingan', en: 'Pathology: normal and pathological side by side' }, short: { id: 'Patologi', en: 'Pathology' },
  objective: { id: 'Memetakan perubahan struktur ke mekanisme dan temuan pemeriksaan untuk tujuh kondisi.', en: 'Map structural change to mechanism and examination findings for seven conditions.' },
  question: { id: 'Pada glaukoma sudut terbuka, apakah TIO normal menyingkirkan diagnosis?', en: 'In open-angle glaucoma, does a normal IOP exclude the diagnosis?' },
  reveal: { id: 'Tidak: 40–50% kasus memiliki TIO < 22 mmHg pada satu kali skrining.', en: 'No: 40–50% of cases have IOP < 22 mmHg at a single screening.' },
  misconception: { id: 'Gambar berdampingan bukan urutan perjalanan penyakit; tiap kondisi tidak selalu melewati tahap yang sama.', en: 'Side-by-side images are not a disease timeline; conditions do not all pass through the same stages.' },
  representation: 'synthetic-image', cue: { id: 'Ilustrasi edukasional sintetis, bukan citra pasien. Kedua panel memakai bidang, skala, dan kamera yang sama.', en: 'Synthetic educational illustration, not a patient image. Both panels share plane, scale and camera.' },
  params: {
    dr: { kind: 'number', min: 1, max: 4, step: 1, default: 2 }, cat: { kind: 'enum', values: ['nuclear', 'cortical', 'psc'], default: 'nuclear' }, amd: { kind: 'enum', values: ['drusen', 'atrophy', 'neo'], default: 'drusen' },
    cor: { kind: 'enum', values: ['cone', 'fuchs'], default: 'cone' }, cmp: { kind: 'enum', values: ['side', 'wipe', 'single'], default: 'side' }, hi: { kind: 'bool', default: false },
  },
  controls: [
    { kind: 'segment', param: 'dr', label: { id: 'Derajat', en: 'Severity' }, options: [{ value: 1, label: { id: 'NPDR ringan', en: 'Mild NPDR' } }, { value: 2, label: { id: 'Sedang', en: 'Moderate' } }, { value: 3, label: { id: 'Berat', en: 'Severe' } }, { value: 4, label: { id: 'PDR', en: 'PDR' } }], when: (_, s) => s === 3 },
    { kind: 'segment', param: 'cat', label: { id: 'Tipe', en: 'Type' }, options: [{ value: 'nuclear', label: { id: 'Nuklear', en: 'Nuclear' } }, { value: 'cortical', label: { id: 'Kortikal', en: 'Cortical' } }, { value: 'psc', label: { id: 'Subkapsular posterior', en: 'Posterior subcapsular' } }], when: (_, s) => s === 2 },
    { kind: 'segment', param: 'amd', label: { id: 'Bentuk', en: 'Form' }, options: [{ value: 'drusen', label: { id: 'Drusen', en: 'Drusen' } }, { value: 'atrophy', label: { id: 'Atrofi geografik', en: 'Geographic atrophy' } }, { value: 'neo', label: { id: 'Neovaskular', en: 'Neovascular' } }], when: (_, s) => s === 4 },
    { kind: 'segment', param: 'cor', label: { id: 'Penyakit', en: 'Disease' }, options: [{ value: 'cone', label: { id: 'Keratokonus', en: 'Keratoconus' } }, { value: 'fuchs', label: { id: 'Distrofi Fuchs', en: 'Fuchs dystrophy' } }], when: (_, s) => s === 6 },
    { kind: 'segment', param: 'cmp', label: { id: 'Tampilan', en: 'View' }, options: [{ value: 'side', label: { id: 'Berdampingan', en: 'Side by side' } }, { value: 'wipe', label: { id: 'Geser', en: 'Wipe' } }, { value: 'single', label: { id: 'Patologis saja', en: 'Disease only' } }] },
    { kind: 'toggle', param: 'hi', label: { id: 'Sorot temuan', en: 'Highlight findings' }, when: (_, s) => s === 3 },
    { kind: 'link', label: { id: 'Lewat mata pasien', en: 'Patient’s view' }, to: (p, s) => ({ scene: 'patient-view', step: s === 2 ? 3 : s === 4 ? 2 : 4, params: (s === 2 ? { cat: String(p.cat), ls: { nuclear: 1.22, cortical: 1.26, psc: 1.48 }[String(p.cat)] ?? 1.48 } : s === 4 ? { amd: p.amd === 'atrophy' ? 'ga' : p.amd === 'neo' ? 'neo' : 'dry' } : { ret: 'rd' }) as ParamValues }), when: (_, s) => s === 2 || s === 4 || s === 5 },
  ],
  compare: () => true,
  steps: [
    pathStep('poag', { id: 'Glaukoma sudut terbuka', en: 'Open-angle glaucoma' }, { id: 'Neuropati optik progresif: perubahan kepala saraf optik, penipisan RNFL, kehilangan lapang pandang perifer; sudut terbuka; sering asimtomatik hingga lanjut.', en: 'Progressive optic neuropathy: optic nerve head change, RNFL thinning, peripheral field loss; open angle; often asymptomatic until late.' }, ['C-GLC-001', 'C-GLC-002'],
      { question: { id: 'TIO 18 mmHg pada satu skrining: glaukoma tersingkir?', en: 'IOP 18 mmHg at one screening: glaucoma excluded?' }, options: [{ id: 'Ya', en: 'Yes' }, { id: 'Tidak', en: 'No' }], answer: 1, reveal: { id: 'Tidak: 40–50% kasus OAG memiliki TIO < 22 mmHg pada satu skrining.', en: 'No: 40–50% of OAG cases have IOP < 22 mmHg at one screening.' } }),
    pathStep('pacg', { id: 'Glaukoma sudut tertutup (blok pupil)', en: 'Angle-closure glaucoma (pupillary block)' }, { id: 'Temuan akut: bilik anterior dangkal, edema kornea, pupil lebar terfiksasi, injeksi siliar, sudut tertutup pada gonioskopi. Lihat pelajaran Blok pupil.', en: 'Acute findings: shallow anterior chamber, corneal oedema, fixed dilated pupil, ciliary flush, closed angle on gonioscopy. See the Pupillary block lesson.' }, ['C-PACG-001', 'C-PACG-004']),
    pathStep('cataract', { id: 'Katarak', en: 'Cataract' }, { id: 'Nuklear: nukleus menguning–kecokelatan. Kortikal: opasitas jari-jari, sering awal di inferonasal. Subkapsular posterior: plak di depan kapsul posterior dekat titik nodal, silau.', en: 'Nuclear: yellow-brown nucleus. Cortical: spoke-like opacities, often first inferonasal. Posterior subcapsular: plaque in front of the posterior capsule near the nodal point, glare.' }, ['C-CAT-001']),
    pathStep('dr', { id: 'Retinopati diabetik', en: 'Diabetic retinopathy' }, { id: 'Hilangnya perisit dan oklusi kapiler → mikroaneurisma, kebocoran (eksudat keras, edema makula), iskemia → IRMA dan neovaskularisasi.', en: 'Pericyte loss and capillary closure → microaneurysms, leakage (hard exudates, macular oedema), ischaemia → IRMA and neovascularisation.' }, ['C-DR-001', 'C-DR-003']),
    pathStep('amd', { id: 'Degenerasi makula terkait usia', en: 'Age-related macular degeneration' }, { id: 'Melibatkan fotoreseptor, RPE, membran Bruch, dan koriokapilaris; deposit (drusen) di bawah RPE.', en: 'Involves photoreceptors, RPE, Bruch membrane and choriocapillaris; deposits (drusen) beneath the RPE.' }, ['C-AMD-001']),
    pathStep('rd', { id: 'Ablasio retina', en: 'Retinal detachment' }, { id: 'Regmatogen: cairan dari rongga vitreus masuk lewat robekan ke ruang subretina. Tipe lain: traksional dan eksudatif. Retina terlepas kehilangan suplai dari RPE–koroid.', en: 'Rhegmatogenous: vitreous fluid passes through a break into the subretinal space. Other types: tractional and exudative. Detached retina loses RPE–choroid supply.' }, ['C-RD-001']),
    pathStep('cornea', { id: 'Penyakit kornea representatif', en: 'Representative corneal disease' }, { id: 'Keratokonus: ektasia progresif bilateral, penipisan stroma, astigmatisme ireguler. Fuchs: endotel mati → pompa gagal → edema stroma.', en: 'Keratoconus: progressive bilateral ectasia, stromal thinning, irregular astigmatism. Fuchs: endothelial loss → pump failure → stromal oedema.' }, ['C-KC-001', 'C-FUCHS-001', 'C-CORNEA-006']),
  ],
};
export default def;
