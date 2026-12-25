import type { Group, L10n, SceneDef } from '../../content/scenes/types';
import type { SceneFactory } from './engine/host';

// Light index of every topic. Text, tissue code and assets of a topic load only
// when it is opened (or when its card is hovered), never with the first page.
export interface Topic { id: string; group: Group; title: L10n; def: () => Promise<{ default: SceneDef }>; view: () => Promise<{ create: SceneFactory }>; /** Opens the topic in a specific state. */ search?: string; poster?: string }
export const GROUPS: { id: Group; title: L10n }[] = [
  { id: 'living', title: { id: 'Mata hidup', en: 'Living eye' } },
  { id: 'anatomy', title: { id: 'Anatomi', en: 'Anatomy' } }, { id: 'micro', title: { id: 'Mikroanatomi', en: 'Microanatomy' } }, { id: 'optics', title: { id: 'Optik', en: 'Optics' } },
  { id: 'physiology', title: { id: 'Fisiologi', en: 'Physiology' } }, { id: 'clinical', title: { id: 'Klinis', en: 'Clinical' } }, { id: 'neuro', title: { id: 'Neuro-oftalmologi', en: 'Neuro-ophthalmology' } },
];
export const TOPICS: Topic[] = [
  { id: 'atlas', group: 'anatomy', title: { id: 'Bola mata', en: 'Globe' }, def: () => import('../../content/scenes/atlas'), view: () => import('./scenes/atlas') },
  { id: 'glaucoma', group: 'living', title: { id: 'Glaukoma', en: 'Glaucoma' }, def: () => import('../../content/scenes/glaucoma'), view: () => import('./scenes/glaucoma') },
  { id: 'patient-view', group: 'living', title: { id: 'Lewat mata pasien', en: 'Through the patient’s eyes' }, def: () => import('../../content/scenes/patient-view'), view: () => import('./scenes/patient-view') },
  { id: 'retinal-flow', group: 'living', title: { id: 'Peredaran retina', en: 'Retinal circulation' }, def: () => import('../../content/scenes/retinal-flow'), view: () => import('./scenes/retinal-flow') },
  { id: 'pupil-dynamics', group: 'living', title: { id: 'Pupil menurut waktu', en: 'The pupil in time' }, def: () => import('../../content/scenes/pupil-dynamics'), view: () => import('./scenes/pupil-dynamics') },
  { id: 'eye-movement', group: 'living', title: { id: 'Gerak mata', en: 'Eye movements' }, def: () => import('../../content/scenes/eye-movement'), view: () => import('./scenes/eye-movement') },
  { id: 'live-retina', group: 'living', title: { id: 'Retina yang merespons', en: 'The responding retina' }, def: () => import('../../content/scenes/live-retina'), view: () => import('./scenes/live-retina') },
  { id: 'own-eyes', group: 'living', title: { id: 'Buktikan di mata sendiri', en: 'Try it on your own eyes' }, def: () => import('../../content/scenes/own-eyes'), view: () => import('./scenes/own-eyes') },
  { id: 'atlas', group: 'anatomy', title: { id: 'Orbita', en: 'Orbit' }, search: '?p.ctx=orbit&v=1', poster: 'orbit', def: () => import('../../content/scenes/atlas'), view: () => import('./scenes/atlas') },
  { id: 'pupil-block', group: 'clinical', title: { id: 'Blok pupil', en: 'Pupillary block' }, def: () => import('../../content/scenes/pupil-block'), view: () => import('./scenes/pupil-block') },
  { id: 'pathology', group: 'clinical', title: { id: 'Patologi', en: 'Pathology' }, def: () => import('../../content/scenes/pathology'), view: () => import('./scenes/pathology') },
  { id: 'visual-pathway', group: 'neuro', title: { id: 'Jalur visual', en: 'Visual pathway' }, def: () => import('../../content/scenes/visual-pathway'), view: () => import('./scenes/visual-pathway') },
  { id: 'optics', group: 'optics', title: { id: 'Meja optik', en: 'Optical bench' }, def: () => import('../../content/scenes/optics'), view: () => import('./scenes/optics') },
  { id: 'aqueous-balance', group: 'physiology', title: { id: 'Aqueous humor', en: 'Aqueous humour' }, def: () => import('../../content/scenes/aqueous-balance'), view: () => import('./scenes/aqueous-balance') },
  { id: 'interventions', group: 'clinical', title: { id: 'Prinsip intervensi', en: 'Intervention principles' }, def: () => import('../../content/scenes/interventions'), view: () => import('./scenes/interventions') },
  { id: 'pupil-reflex', group: 'physiology', title: { id: 'Refleks pupil', en: 'Pupillary reflex' }, def: () => import('../../content/scenes/pupil-reflex'), view: () => import('./scenes/pupil-reflex') },
  { id: 'motility', group: 'neuro', title: { id: 'Motilitas okular', en: 'Ocular motility' }, def: () => import('../../content/scenes/motility'), view: () => import('./scenes/motility') },
  { id: 'phototransduction', group: 'physiology', title: { id: 'Fototransduksi', en: 'Phototransduction' }, def: () => import('../../content/scenes/phototransduction'), view: () => import('./scenes/phototransduction') },
  { id: 'retinal-circuit', group: 'physiology', title: { id: 'Sirkuit retina', en: 'Retinal circuit' }, def: () => import('../../content/scenes/retinal-circuit'), view: () => import('./scenes/retinal-circuit') },
  { id: 'tear-film', group: 'physiology', title: { id: 'Film air mata', en: 'Tear film' }, def: () => import('../../content/scenes/tear-film'), view: () => import('./scenes/tear-film') },
  { id: 'imaging', group: 'clinical', title: { id: 'Citra dan lapang pandang', en: 'Imaging and visual field' }, def: () => import('../../content/scenes/imaging'), view: () => import('./scenes/imaging') },
  { id: 'dr-mechanism', group: 'physiology', title: { id: 'Mekanisme retinopati diabetik', en: 'Diabetic retinopathy mechanism' }, def: () => import('../../content/scenes/dr-mechanism'), view: () => import('./scenes/dr-mechanism') },
  { id: 'micro-cornea', group: 'micro', title: { id: 'Kornea', en: 'Cornea' }, def: () => import('../../content/scenes/micro-cornea'), view: () => import('./scenes/micro-cornea') },
  { id: 'micro-angle', group: 'micro', title: { id: 'Sudut bilik mata', en: 'Chamber angle' }, def: () => import('../../content/scenes/micro-angle'), view: () => import('./scenes/micro-angle') },
  { id: 'micro-ciliary', group: 'micro', title: { id: 'Iris dan badan siliaris', en: 'Iris and ciliary body' }, def: () => import('../../content/scenes/micro-ciliary'), view: () => import('./scenes/micro-ciliary') },
  { id: 'micro-lens', group: 'micro', title: { id: 'Lensa', en: 'Lens' }, def: () => import('../../content/scenes/micro-lens'), view: () => import('./scenes/micro-lens') },
  { id: 'micro-retina', group: 'micro', title: { id: 'Retina', en: 'Retina' }, def: () => import('../../content/scenes/micro-retina'), view: () => import('./scenes/micro-retina') },
  { id: 'micro-onh', group: 'micro', title: { id: 'Kepala saraf optik', en: 'Optic nerve head' }, def: () => import('../../content/scenes/micro-onh'), view: () => import('./scenes/micro-onh') },
];
export const topicOf = (id: string) => TOPICS.find(t => t.id === id);
