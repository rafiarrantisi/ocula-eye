import type { SceneDef } from './types.ts';
import { STRUCTURES, STRUCTURE_IDS, type StructureId } from '../structures.ts';

const TOUR: StructureId[] = ['sclera', 'choroid', 'retina', 'cornea', 'iris', 'lens', 'ciliary', 'zonules', 'anterior', 'posterior', 'vitreous', 'trabecular', 'schlemm', 'optic'];
export const claimsOf = (id: StructureId) => STRUCTURES[id].claims;
const free = { ctx: 'globe', vm: 'cutaway', iso: '', hidden: '', peel: 0 };
const mm = (v: number, l: string) => `${l === 'id' ? v.toFixed(1).replace('.', ',') : v.toFixed(1)} mm`;

export const def: SceneDef = {
  id: 'atlas', group: 'anatomy', title: { id: 'Atlas bola mata dan orbita', en: 'Atlas of the globe and orbit' }, short: { id: 'Atlas', en: 'Atlas' },
  objective: { id: 'Mengenali struktur bola mata dan orbita serta hubungan ruangnya dalam tiga dimensi.', en: 'Recognise the structures of the globe and orbit and their relations in three dimensions.' },
  question: { id: 'Apa yang memisahkan bilik posterior dari rongga vitreus?', en: 'What separates the posterior chamber from the vitreous cavity?' },
  reveal: { id: 'Lensa dan zonula. Bilik posterior adalah ruang sempit di belakang iris, sedangkan vitreus mengisi rongga besar di belakang lensa.', en: 'The lens and zonules. The posterior chamber is a narrow space behind the iris; the vitreous fills the large cavity behind the lens.' },
  misconception: { id: 'Bilik posterior bukan rongga vitreus, dan air mata bukan aqueous humor.', en: 'The posterior chamber is not the vitreous cavity, and tears are not aqueous humour.' },
  titleFor: p => (p.ctx === 'orbit' ? { id: 'Orbita', en: 'The orbit' } : null),
  representation: 'anatomical', cue: { id: 'Model parametrik mata kanan dewasa dalam milimeter, disusun dari ukuran literatur, bukan hasil segmentasi pasien. Jaringan halus seperti zonula, pembuluh, kanal Schlemm, dan punkta diperbesar agar terlihat; tulang orbita disederhanakan.', en: 'Parametric adult right eye in millimetres, built from published dimensions rather than patient segmentation. Fine tissue such as zonules, vessels, Schlemm’s canal and puncta is enlarged for visibility; orbital bone is simplified.' },
  params: {
    ctx: { kind: 'enum', values: ['globe', 'orbit'], default: 'globe' }, vm: { kind: 'enum', values: ['cutaway', 'intact', 'exploded'], default: 'cutaway' }, side: { kind: 'enum', values: ['right', 'left'], default: 'right' }, cam: { kind: 'enum', values: ['oblique', 'front', 'side'], default: 'oblique' },
    hidden: { kind: 'list', values: STRUCTURE_IDS, default: '' }, iso: { kind: 'list', values: STRUCTURE_IDS, default: '' }, peel: { kind: 'number', min: 0, max: 6, step: 1, default: 0 }, gap: { kind: 'number', min: 0.2, max: 1.4, step: 0.05, default: 1 }, op: { kind: 'number', min: 10, max: 100, step: 5, default: 100 },
    al: { kind: 'number', min: 21, max: 30, step: 0.1, default: 24 }, cd: { kind: 'number', min: 2, max: 3.8, step: 0.1, default: 3 }, pd: { kind: 'number', min: 2, max: 8, step: 0.1, default: 3.6 }, age: { kind: 'number', min: 18, max: 80, step: 1, default: 35 },
    sec: { kind: 'bool', default: false }, sa: { kind: 'number', min: -90, max: 90, step: 5, default: 0 }, se: { kind: 'number', min: -90, max: 90, step: 5, default: 0 }, so: { kind: 'number', min: -11, max: 11, step: 0.5, default: 0 },
  },
  controls: [
    { kind: 'segment', param: 'ctx', label: { id: 'Cakupan', en: 'Scope' }, options: [{ value: 'globe', label: { id: 'Bola mata', en: 'Globe' } }, { value: 'orbit', label: { id: 'Orbita', en: 'Orbit' } }] },
    { kind: 'segment', param: 'vm', label: { id: 'Tampilan', en: 'View' }, options: [{ value: 'cutaway', label: { id: 'Potongan', en: 'Cutaway' } }, { value: 'intact', label: { id: 'Utuh', en: 'Intact' } }, { value: 'exploded', label: { id: 'Terurai', en: 'Exploded' } }] },
    { kind: 'range', param: 'gap', label: { id: 'Jarak', en: 'Spread' }, format: v => `${v.toFixed(1)}×`, when: p => p.vm === 'exploded' },
  ],
  steps: [
    { id: 'explore', title: { id: 'Bola mata', en: 'The globe' }, body: { id: 'Putar model, lalu ketuk struktur atau namanya untuk melihat penjelasannya. Panah kanan memulai tur 14 struktur dari dinding luar sampai saraf optik.', en: 'Rotate the model, then tap a structure or its name for an explanation. The right arrow starts a 14-structure tour from the outer wall to the optic nerve.' }, claims: ['C-GLOBE-001', 'C-GLOBE-002', 'C-GEO-001', 'C-GEO-005'], set: free },
    ...TOUR.map(id => ({ id: `tour-${id}`, title: STRUCTURES[id].name, body: STRUCTURES[id].lead, claims: claimsOf(id), select: id as string, set: free })),
  ],
};
export const EXTRA_CONTROLS: Record<'camera' | 'anatomy' | 'section', import('./types.ts').ControlDef[]> = {
  camera: [{ kind: 'segment', param: 'cam', label: { id: 'Arah', en: 'Direction' }, options: [{ value: 'oblique', label: { id: 'Oblik', en: 'Oblique' } }, { value: 'front', label: { id: 'Depan', en: 'Front' } }, { value: 'side', label: { id: 'Samping', en: 'Side' } }] }, { kind: 'segment', param: 'side', label: { id: 'Mata', en: 'Eye' }, options: [{ value: 'right', label: { id: 'Kanan (OD)', en: 'Right (OD)' } }, { value: 'left', label: { id: 'Kiri (OS)', en: 'Left (OS)' } }] }],
  anatomy: [{ kind: 'range', param: 'peel', label: { id: 'Kupas lapisan', en: 'Peel layers' }, format: v => `${v}/6` }, { kind: 'range', param: 'al', label: { id: 'Panjang aksial', en: 'Axial length' }, format: mm }, { kind: 'range', param: 'cd', label: { id: 'Kedalaman bilik', en: 'Chamber depth' }, format: mm }, { kind: 'range', param: 'pd', label: { id: 'Diameter pupil', en: 'Pupil diameter' }, format: mm }, { kind: 'range', param: 'age', label: { id: 'Usia (tebal lensa)', en: 'Age (lens thickness)' } }],
  section: [{ kind: 'toggle', param: 'sec', label: { id: 'Potong bebas', en: 'Free section' } }, { kind: 'range', param: 'sa', label: { id: 'Putar', en: 'Turn' }, format: v => `${v}°`, when: p => Boolean(p.sec) }, { kind: 'range', param: 'se', label: { id: 'Miring', en: 'Tilt' }, format: v => `${v}°`, when: p => Boolean(p.sec) }, { kind: 'range', param: 'so', label: { id: 'Geser', en: 'Shift' }, format: v => `${v.toFixed(1)} mm`, when: p => Boolean(p.sec) }],
};
export const PEEL: StructureId[][] = [[], ['upper-lid', 'lower-lid', 'levator'], ['conjunctiva', 'tenon', 'orbital-fat', 'orbital-bone'], ['rectus-superior', 'rectus-inferior', 'rectus-medial', 'rectus-lateral', 'oblique-superior', 'oblique-inferior', 'lacrimal-gland', 'puncta', 'canaliculi', 'lacrimal-sac', 'nasolacrimal'], ['sclera', 'cornea'], ['choroid'], ['retina']];
export default def;
