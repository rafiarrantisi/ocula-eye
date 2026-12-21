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
    code: ['components/teach/scenes/physiology.tsx#resistance'], test: ['tests/teach/scenes.test.ts'], review: 'source-checked',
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
    code: ['components/teach/scenes/physiology.tsx#production'], test: ['tests/teach/scenes.test.ts'], review: 'source-checked',
  },
];

export const clinicalTopic: EvidenceTopic = {
  id: 'clinical',
  sources: [S.oag, S.timolol, S.cai, S.latanoprost],
  claims,
  structures: [
    { structure: 'scene:aqueous-balance', claims: ['C-GLC-001'] },
    { structure: 'scene:interventions', claims: ['C-DRUG-001'] },
  ],
};
