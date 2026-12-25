// Generates the ophthalmologist (SpM) review sheet and coverage matrix from the
// live scene definitions and the evidence registry, so links, claims and limits
// can never drift from the app. Approval fields stay EMPTY by design.
// Usage: npx vite-node scripts/qa/review-sheet.ts [baseUrl]
import { writeFileSync, mkdirSync } from 'node:fs';
import { allScenes } from '../../content/scenes/index';
import { lectures } from '../../content/lectures';
import { evidenceRegistry } from '../../content/evidence/registry';
import { STRUCTURES, STRUCTURE_IDS } from '../../content/structures';
import { sourceById, toCsv } from '../../lib/domain/evidence/schema';

const BASE = process.argv[2] ?? 'https://<domain-anda>';
const OUT = 'docs/ocula/08';
mkdirSync(OUT, { recursive: true });
const claim = (id: string) => evidenceRegistry.claims.find(c => c.id === id);
const srcList = (ids: string[]) => [...new Set(ids.flatMap(id => claim(id)?.refs.map(r => sourceById(evidenceRegistry, r.sourceId)?.title ?? r.sourceId) ?? []))].join('; ');
const limits = (ids: string[]) => [...new Set(ids.map(id => claim(id)?.corroborationGap).filter(Boolean))].join(' | ');

type Row = { scene: string; link: string; tujuan: string; relasi: string; sumber: string; batas: string };
const rows: Row[] = [];

// Atlas: one row per structure that has registry evidence.
for (const sid of STRUCTURE_IDS) {
  const s = { id: sid, name: STRUCTURES[sid].name.id, description: STRUCTURES[sid].lead.id }, cs = STRUCTURES[sid].claims.map(x => claim(x)).filter(c => c !== undefined);
  if (!cs.length) continue;
  rows.push({
    scene: `Atlas 3D · ${s.name}`,
    link: `${BASE}/?s=${s.id}&panel=source&v=1`,
    tujuan: s.description,
    relasi: cs.map(c => `${c.id}: ${c.text.id}`).join(' / '),
    sumber: srcList(cs.map(c => c.id)),
    batas: [`Representasi: ${[...new Set(cs.map(c => c.representation))].join(', ')}`, limits(cs.map(c => c.id))].filter(Boolean).join(' | '),
  });
}
// Teaching room: one row per step.
for (const sc of allScenes.filter(x => x.id !== 'atlas')) sc.steps.forEach((st, i) => {
  rows.push({
    scene: `${sc.title.id} · ${i + 1}. ${st.title.id}`,
    link: `${BASE}/ajar?scene=${sc.id}&step=${i}&drawer=source&v=1`,
    tujuan: i === 0 ? sc.objective.id : st.body.id,
    relasi: st.claims.map(id => `${id}: ${claim(id)?.text.id ?? '?'}`).join(' / ') + (st.prediction ? ` || Prediksi: ${st.prediction.question.id} → ${st.prediction.options[st.prediction.answer].id}` : ''),
    sumber: srcList(st.claims),
    batas: [sc.cue.id, limits(st.claims)].filter(Boolean).join(' | '),
  });
});

const header = ['scene', 'link', 'tujuan', 'relasi_yang_diperiksa', 'sumber', 'batas', 'temuan_dokter', 'keputusan', 'tanggal'];
writeFileSync(`${OUT}/REVIEW_SpM.csv`, toCsv([header, ...rows.map(r => [r.scene, r.link, r.tujuan, r.relasi, r.sumber, r.batas, '', '', ''])]));

const md = [
  '# Lembar review dokter spesialis mata (SpM)', '',
  `Dibuat otomatis dari scene dan registry bukti v${evidenceRegistry.version} oleh \`npx vite-node scripts/qa/review-sheet.ts\`. **Kolom temuan, keputusan, dan tanggal sengaja kosong**: belum ada review ahli. Pemeriksaan teknis dan pemeriksaan sumber oleh tim pengembang bukan validasi klinis.`, '',
  '## Cara mereview', '',
  '1. Buka tautan pada kolom *link* (panel **Referensi** ikut terbuka). Tekan **N** untuk catatan pengajar.',
  '2. Periksa relasi anatomis/mekanistik pada kolom *relasi_yang_diperiksa* terhadap gambar dan teks yang tampil.',
  '3. Baca kolom *batas*: penyederhanaan yang disengaja dan celah sumber. Tandai bila batas itu menyesatkan untuk pengajaran.',
  '4. Isi *temuan_dokter*, *keputusan* (setuju / setuju dengan perubahan / tolak), dan *tanggal* di `REVIEW_SpM.csv`.', '',
  '## Prioritas review',
  '- Grup **Mata hidup**: hubungan kerusakan saraf, diskus, dan lapang pandang pada Glaukoma; pengalaman pasien pada Lewat mata pasien; sumbatan pada Peredaran retina.',
  '- Pelajaran unggulan **Blok pupil** (6 langkah) dan kuliah **Jalur visual** (tabel lesi → defek).',
  '- Ukuran geometri mata (klaim C-GEO-001 sampai C-GEO-006) dan arah otot ekstraokular.\n- Morfologi dan distribusi lesi retinopati diabetik per derajat (klaim C-DR-003).',
  '- Konvensi orientasi: lapang pandang dari sisi pasien, motilitas/pupil menghadap pasien, fundus OD tampilan pemeriksa.',
  '- Gambar patologi sintetis dan potongan geometris (bukan OCT).', '',
  `## Daftar scene (${rows.length} baris)`, '',
  '| Scene | Tautan | Sumber |', '|---|---|---|',
  ...rows.map(r => `| ${r.scene.replace(/\|/g, '/')} | [buka](${r.link}) | ${r.sumber.replace(/\|/g, '/')} |`), '',
].join('\n');
writeFileSync(`${OUT}/REVIEW_SpM.md`, md);

// Coverage matrix against the package's teaching areas.
const AREAS: [string, string[]][] = [
  ['Anatomi kasar & histologi', ['atlas']],
  ['Optik', ['optics']],
  ['Fisiologi', ['aqueous-balance', 'tear-film', 'pupil-reflex', 'phototransduction', 'retinal-circuit', 'retinal-flow', 'pupil-dynamics', 'live-retina', 'own-eyes']],
  ['Neuro-oftalmologi & motilitas', ['visual-pathway', 'motility', 'pupil-reflex', 'pupil-dynamics', 'eye-movement']],
  ['Patologi', ['glaucoma', 'patient-view', 'retinal-flow', 'pathology', 'pupil-block']],
  ['Pemeriksaan & citra', ['imaging', 'pathology']],
  ['Prinsip intervensi', ['interventions', 'pupil-block']],
];
const cov = ['# Matriks cakupan pengajaran', '', '| Area paket | Scene | Manipulasi bermakna | Konsekuensi terlihat | Pertanyaan + reveal | Penjelasan bersumber |', '|---|---|---|---|---|---|'];
for (const [area, ids] of AREAS) for (const id of ids) {
  if (id === 'atlas') { cov.push(`| ${area} | Atlas 3D (32 struktur) | Putar, potong bebas, isolasi, diseksi, exploded, biometri | Ya | Tur + cek pemahaman | ${new Set(STRUCTURE_IDS.flatMap(x => STRUCTURES[x].claims.map(y => claim(y)!).map(c => c.id))).size} klaim |`); continue; }
  const sc = allScenes.find(s => s.id === id)!;
  const preds = sc.steps.filter(s => s.prediction).length;
  cov.push(`| ${area} | ${sc.title.id} | ${Object.keys(sc.params).length ? Object.keys(sc.params).join(', ') : 'langkah'} | Ya | ${preds ? `${preds} prediksi` : '— (catatan dosen)'} | ${new Set(sc.steps.flatMap(s => s.claims)).size} klaim |`);
}
cov.push('', '## Kuliah siap buka', '', ...lectures.map(l => `- **${l.title.id}** — \`/ajar?lecture=${l.id}&pos=0\` (${l.items.length} langkah)`), '',
  '## Celah yang tercatat', '',
  '- Materi berikut **tidak** ada di navigasi karena belum lengkap: gonioskopi bergambar, tes warna, refleks kornea, nistagmus.',
  '- Sebagian besar klaim didukung satu sumber; AAO PPP, BCSC, FIPAT belum dibaca.',
  '- Tidak ada citra pasien nyata; semua gambar sintetis/skematik.', '');
writeFileSync(`${OUT}/COVERAGE.md`, cov.join('\n'));
console.log(`REVIEW_SpM: ${rows.length} rows; COVERAGE: ${AREAS.length} areas`);
