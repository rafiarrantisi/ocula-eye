import type { SceneDef } from './types.ts';

export const def: SceneDef = {
  id: 'tear-film', group: 'physiology', animated: true,
  title: { id: 'Film air mata: lapisan dan penguapan', en: 'Tear film: layers and evaporation' }, short: { id: 'Film air mata', en: 'Tear film' },
  objective: { id: 'Menghubungkan tiga lapisan film air mata dengan fungsinya.', en: 'Link the three tear-film layers to their functions.' },
  question: { id: 'Apa akibat lapisan lipid yang kurang?', en: 'What follows from a deficient lipid layer?' },
  reveal: { id: 'Penguapan lebih cepat sehingga film menipis lebih cepat.', en: 'Faster evaporation, so the film thins sooner.' },
  misconception: { id: 'Air mata bukan sekadar air: mucin melekatkan lapisan aqueous ke epitel hidrofobik.', en: 'Tears are not just water: mucins anchor the aqueous layer to the hydrophobic epithelium.' },
  representation: 'qualitative-animation', cue: { id: 'Balok skematik permukaan mata. Ketebalan lapisan tidak berskala, lapisan aslinya saling bercampur, dan kecepatan penipisan hanya ilustrasi.', en: 'Schematic block of the ocular surface. Layer thickness is not to scale, real layers intermix, and thinning speed is illustrative only.' },
  params: { lipid: { kind: 'enum', values: ['normal', 'deficient'], default: 'normal' } },
  controls: [{ kind: 'segment', param: 'lipid', label: { id: 'Lapisan lipid', en: 'Lipid layer' }, options: [{ value: 'normal', label: { id: 'Normal', en: 'Normal' } }, { value: 'deficient', label: { id: 'Kurang', en: 'Deficient' } }], when: (_, s) => s < 2 }],
  guard: true,
  steps: [
    { id: 'layers', title: { id: 'Tiga lapisan', en: 'Three layers' }, body: { id: 'Mucin di dalam, aqueous di tengah, lipid tipis di luar; dalam praktik lapisan saling bercampur.', en: 'Mucin inside, aqueous in the middle, a thin lipid layer outside; in practice the layers mix.' }, claims: ['C-TEAR-001'], set: { lipid: 'normal' } },
    { id: 'evaporation', title: { id: 'Lipid dan penguapan', en: 'Lipid and evaporation' }, body: { id: 'Ganti lapisan lipid menjadi kurang dan jalankan animasi.', en: 'Switch the lipid layer to deficient and play.' }, claims: ['C-TEAR-002'], set: { lipid: 'deficient' },
      prediction: { question: { id: 'Bila lipid berkurang, film air mata akan…', en: 'With less lipid the tear film will…' }, options: [{ id: 'Menipis lebih cepat', en: 'Thin faster' }, { id: 'Lebih stabil', en: 'Be more stable' }], answer: 0, reveal: { id: 'Menipis lebih cepat: lapisan lipid menunda penguapan. Laju animasi bukan waktu klinis.', en: 'Thins faster: the lipid layer delays evaporation. Animation speed is not a clinical time.' } } },
    { id: 'drainage', title: { id: 'Ke mana air mata pergi', en: 'Where tears go' }, body: { id: 'Air mata menguap atau dialirkan lewat punkta ke kanalikuli, sakus, dan duktus nasolakrimal (lihat atlas orbita).', en: 'Tears evaporate or drain via the puncta to canaliculi, sac and nasolacrimal duct (see orbital atlas).' }, claims: ['C-TEAR-002', 'C-ORBIT-001'], set: { lipid: 'normal' } },
  ],
};
export default def;
