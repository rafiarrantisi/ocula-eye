import type { EvidenceSource } from '../../lib/domain/evidence/schema.ts';

// Shared source records. Every entry was opened on the access date and the
// cited passages were read in the full text (NCBI Bookshelf through the
// built-in browser; NCBI blocks automated fetch). Lecture slides were read as
// rendered pages. Topic files cite these by object so metadata stays single.

const ACCESSED = '2026-12-21';
const sp = (nbk: string, title: string, authors: string, updated: string, year: number, pmid?: string): EvidenceSource => ({
  id: `sp-${nbk.toLowerCase()}`,
  kind: 'textbook',
  title,
  authors,
  container: `StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing; last update ${updated}`,
  year,
  url: `https://www.ncbi.nlm.nih.gov/books/${nbk}/`,
  ...(pmid ? { pmid } : {}),
  license: 'CC BY-NC-ND 4.0 (paraphrased, not reproduced)',
  accessed: ACCESSED,
  accessScope: 'full-text',
});

export const S = {
  eye: sp('NBK482428', 'Anatomy, Head and Neck, Eye', 'Rehman I, Hazhirkarzar B, Patel BC', '2023-07-24', 2023),
  eom: sp('NBK519565', 'Anatomy, Head and Neck, Eye Extraocular Muscles', 'Shumway CL, Motlagh M, Wade M', '2022-10-13', 2022),
  cn3: sp('NBK537126', 'Neuroanatomy, Cranial Nerve 3 (Oculomotor)', 'Joyce C, Le PH, Peterson DC', '2023-03-27', 2023),
  cn3palsy: sp('NBK526112', 'Cranial Nerve III Palsy (Oculomotor Palsy)', 'Modi P, Singh J', '2026-02-22', 2026),
  cn4palsy: sp('NBK565850', 'Trochlear Nerve Palsy', 'Khanam S, Sood G', '2024-09-08', 2024),
  cn6palsy: sp('NBK482177', 'Abducens Nerve Palsy', 'Kaur K, Gurnani B, Mohseni M', '2026-10-06', 2026),
  accommodation: sp('NBK542189', 'Physiology, Accommodation', 'Motlagh M, Geetha R', '2022-11-15', 2022),
  hyperopia: sp('NBK560716', 'Hyperopia', 'Majumdar S, Tripathy K', '2023-08-25', 2023),
  myopia: sp('NBK587350', 'Childhood Myopia and Ocular Development', 'Saluja G, Kaur K', '2026-06-24', 2026),
  plr: sp('NBK537180', 'Pupillary Light Reflex', 'Belliveau AP, Somani AN, Dossani RH', '2023-07-25', 2023),
  rapd: sp('NBK557675', 'Marcus Gunn Pupil', 'Simakurthy S, Stokkermans TJ, Tripathy K', '2026-04-30', 2026),
  tear: sp('NBK572136', 'Biochemistry, Tear Film', 'Chang AY, Purt B', '2023-06-05', 2023),
  aqueous: sp('NBK553209', 'Physiology, Aqueous Humor Circulation', 'Sunderland DK, Sapra A', '2023-03-12', 2023),
  retina: sp('NBK545310', 'Neuroanatomy, Retina', 'Jozsa F, Hall WA', '2026-02-22', 2026),
  acg: sp('NBK430857', 'Acute Angle-Closure Glaucoma', 'Khazaeni B, Zeppieri M, Khazaeni L', '2026-01-10', 2026),
  oag: sp('NBK441887', 'Open Angle Glaucoma', 'Tripathy K, Zeppieri M', '2024-03-07', 2024),
  dr: sp('NBK560805', 'Diabetic Retinopathy', 'Shukla UV, Tripathy K', '2023-08-25', 2023),
  amd: sp('NBK560778', 'Macular Degeneration', 'Ruia S, Kaufman EJ', '2023-07-31', 2023),
  rd: sp('NBK551502', 'Retinal Detachment', 'Blair K, Czyz CN', '2024-02-12', 2024),
  keratoconus: sp('NBK470435', 'Keratoconus', 'Asimellis G, Kaufman EJ', '2024-04-12', 2024),
  cataract: sp('NBK539699', 'Cataract', 'Nizami AA, Gurnani B, Gulani AC', '2024-02-27', 2024),
  phaco: sp('NBK576419', 'Phacoemulsification', 'Gurnani B, Kaur K', '2023-06-11', 2023),
  oct: sp('NBK606122', 'Optical Coherence Tomography', 'Enaholo ES, Musa MJ, Zeppieri M', '2024-10-06', 2024),
  hvf: sp('NBK585112', 'Humphrey Visual Field', 'Ruia S, Tripathy K', '2025-01-20', 2025),
  timolol: sp('NBK545176', 'Timolol', 'Barnes J, Moshirfar M', '2024-08-17', 2024),
  latanoprost: sp('NBK540978', 'Latanoprost', 'Tripathy K, Patel P, Geetha R', '2024-02-28', 2024),
  cai: sp('NBK557736', 'Carbonic Anhydrase Inhibitors', 'Aslam S, Gupta V', '2023-04-17', 2023),
  migs: sp('NBK582156', 'Minimally Invasive Glaucoma Surgery', 'Gurnani B, Tripathy K', '2023-08-25', 2023),
  visualPathway: sp('NBK553189', 'Neuroanatomy, Visual Pathway', 'Gupta M, Ireland AC, Omole AE, Bordoni B', '2026-03-23', 2026),
  bitemporal: sp('NBK545213', 'Neuroanatomy, Bitemporal Hemianopsia', 'Yoshihara MK, Lui F', '2023-08-07', 2023),
  purvesPhototransduction: {
    id: 'purves-2001-phototransduction',
    kind: 'textbook',
    title: 'Phototransduction. In: Neuroscience, 2nd edition',
    authors: 'Purves D, Augustine GJ, Fitzpatrick D, et al. (eds.)',
    container: 'Sunderland (MA): Sinauer Associates; 2001 (NCBI Bookshelf)',
    year: 2001,
    url: 'https://www.ncbi.nlm.nih.gov/books/NBK10806/',
    license: 'Publisher agreement: searchable on NCBI, not redistributed',
    accessed: ACCESSED,
    accessScope: 'full-text',
  },
  arizonaSchematicEye: {
    id: 'arizona-schematic-eyes',
    kind: 'textbook',
    title: 'Schematic Eyes & Ametropia (Class 02 lecture slides)',
    authors: 'Visual Optics Lab, Wyant College of Optical Sciences, University of Arizona',
    container: 'Course lecture slides (PDF, 23 pages); uploaded 2021-08',
    year: 2021,
    url: 'https://wp.optics.arizona.edu/visualopticslab/wp-content/uploads/sites/52/2021/08/Class02_21-Schematic-Eyes-Ametropia.pdf',
    accessed: ACCESSED,
    accessScope: 'full-text',
  },
} satisfies Record<string, EvidenceSource>;
