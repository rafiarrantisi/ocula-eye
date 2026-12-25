import type { SceneDef } from './types.ts';

const at = (...n: number[]) => (_: unknown, s: number) => n.includes(s);
export const def: SceneDef = {
  id: 'own-eyes', group: 'living', animated: true,
  title: { id: 'Buktikan di mata sendiri', en: 'Try it on your own eyes' }, short: { id: 'Mata sendiri', en: 'Own eyes' },
  objective: { id: 'Mengalami sendiri bahwa otak mengisi bagian yang tidak terlihat, lalu memakainya untuk memahami pasien.', en: 'Experience how the brain fills in what is not seen, then use it to understand patients.' },
  question: { id: 'Setiap mata punya lubang di lapang pandangnya. Mengapa kita tidak pernah melihatnya?', en: 'Every eye has a hole in its visual field. Why do we never see it?' },
  reveal: { id: 'Otak mengisinya dengan sekitarnya. Hal yang sama terjadi pada banyak pasien glaukoma dan degenerasi makula.', en: 'The brain fills it in from the surroundings. The same happens in many people with glaucoma or macular degeneration.' },
  misconception: { id: 'Bintik buta bukan titik hitam yang selalu ada. Ia tidak terlihat sebagai apa pun.', en: 'The blind spot is not a black dot that is always there. It is not seen as anything.' },
  representation: 'demonstration',
  cue: { id: 'Yang bekerja di sini adalah mata penonton, bukan simulasi. Letak bintik buta, lama memudar, dan jarak huruf berbeda pada setiap orang. Demonstrasi ini bukan pemeriksaan mata.', en: 'What works here is the viewer’s own eye, not a simulation. The position of the blind spot, fading time and letter spacing differ from person to person. This is not an eye test.' },
  params: {
    eye: { kind: 'enum', values: ['R', 'L'], default: 'R' }, w: { kind: 'number', min: 20, max: 400, step: 5, default: 35 }, gap: { kind: 'number', min: 0.12, max: 0.7, step: 0.02, default: 0.16 }, alone: { kind: 'bool', default: false },
  },
  controls: [
    { kind: 'segment', param: 'eye', label: { id: 'Mata terbuka', en: 'Open eye' }, options: [{ value: 'R', label: { id: 'Mata kanan', en: 'Right eye' } }, { value: 'L', label: { id: 'Mata kiri', en: 'Left eye' } }], when: at(0, 1) },
    { kind: 'range', param: 'w', label: { id: 'Lebar gambar di layar', en: 'Picture width on screen' }, format: (v, l) => (v >= 100 ? `${(v / 100).toFixed(2).replace(/0$/, '')} m`.replace('.', l === 'id' ? ',' : '.') : `${v} cm`), when: at(0, 1) },
    { kind: 'range', param: 'gap', label: { id: 'Jarak tetangga', en: 'Neighbour spacing' }, format: v => `${Math.round(v * 100)}%`, when: (p, s) => s === 2 && !p.alone }, { kind: 'toggle', param: 'alone', label: { id: 'Tanpa tetangga', en: 'No neighbours' }, when: at(2) }, { kind: 'trigger', name: 'letters', label: { id: 'Ganti huruf', en: 'New letters' }, when: at(2) },
    { kind: 'trigger', name: 'start', label: { id: 'Mulai', en: 'Start' }, when: at(3, 4) },
    { kind: 'link', label: { id: 'Bandingkan dengan glaukoma', en: 'Compare with glaucoma' }, to: () => ({ scene: 'patient-view', step: 1, params: {} }), when: at(1) },
  ],
  steps: [
    { id: 'blind-spot', title: { id: 'Cari bintik butamu', en: 'Find your blind spot' }, body: { id: 'Tutup mata kiri, tatap tanda silang dengan mata kanan, dan jangan lirik titiknya. Angkat tangan saat titik itu lenyap. Setiap tempat duduk mendapat giliran pada saat yang berbeda.', en: 'Cover the left eye, look at the cross with the right eye and do not glance at the dot. Raise your hand when it vanishes. Each seat gets its turn at a different moment.' }, claims: ['C-ENT-001', 'C-VF-001'], set: { eye: 'R' } },
    { id: 'filling-in', title: { id: 'Otak menyambung garisnya', en: 'The brain joins the line' }, body: { id: 'Garis ini terputus di titik jingga. Ketika titik itu jatuh di bintik buta, garisnya tampak utuh. Tidak ada lubang hitam, karena otak mengisinya. Pada banyak pasien glaukoma terjadi hal yang serupa.', en: 'This line is broken at the orange dot. When the dot falls on the blind spot the line looks whole. There is no black hole, because the brain fills it in. Something similar happens in many people with glaucoma.' }, claims: ['C-ENT-002', 'C-PV-001'], set: { eye: 'R' },
      prediction: { question: { id: 'Garis terputus di titik jingga. Apa yang terlihat saat titik itu masuk bintik buta?', en: 'The line is broken at the orange dot. What do you see when the dot enters the blind spot?' }, options: [{ id: 'Lubang hitam', en: 'A black hole' }, { id: 'Garis yang utuh', en: 'An unbroken line' }, { id: 'Garis yang terputus', en: 'A broken line' }], answer: 1, reveal: { id: 'Garis yang utuh. Otak melanjutkan apa yang ada di sekitarnya.', en: 'An unbroken line. The brain continues what surrounds it.' } } },
    { id: 'crowding', title: { id: 'Huruf yang tenggelam di kerumunan', en: 'A letter lost in the crowd' }, body: { id: 'Tatap tanda silang dan sebutkan huruf tengah di sisi kanan. Besar hurufnya tidak berubah; yang berubah hanya jarak tetangganya. Tetangga mulai mengganggu bila jaraknya kurang dari kira-kira sepertiga jarak huruf ke titik tatap.', en: 'Look at the cross and name the middle letter on the right. Its size never changes, only how close the neighbours are. They begin to interfere when they are nearer than about a third of the letter’s distance from the cross.' }, claims: ['C-ENT-003'], set: { gap: 0.16, alone: false } },
    { id: 'fading', title: { id: 'Yang diam akan memudar', en: 'What stays still fades' }, body: { id: 'Tatap titik tengah tanpa berkedip atau melirik, sekitar 20 detik. Bercak warnanya perlahan hilang. Gerakkan mata sedikit dan semuanya kembali: penglihatan butuh perubahan.', en: 'Stare at the centre without blinking or glancing for about 20 seconds. The coloured patches slowly vanish. Move your eyes slightly and all return: vision needs change.' }, claims: ['C-ENT-004'] },
    { id: 'afterimage', title: { id: 'Gambar abu-abu yang berwarna', en: 'A grey picture in colour' }, body: { id: 'Tekan Mulai dan tatap titik tengah sampai gambar berganti. Gambar kedua sebenarnya abu-abu. Warnanya datang dari retina yang masih beradaptasi, dan hilang dalam beberapa detik.', en: 'Press Start and stare at the centre until the picture changes. The second picture is really grey. Its colour comes from a retina that is still adapted, and goes within seconds.' }, claims: ['C-ENT-005'] },
  ],
};
export default def;
