'use client';
import { pupilBlockState, type CausalStage } from '../../../lib/domain/clinical/pupilBlock';
import { AnteriorSection, MiniEye } from './anteriorSection';
import type { SceneDef, VisualProps, L10n } from '../types';
import { tr } from '../types';

const Arrow = () => <defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#7ed3e8" /></marker></defs>;
const T = (x: number, y: number, t: L10n, lang: VisualProps['lang'], cls = 'sv-small', anchor: 'start' | 'middle' | 'end' = 'middle') => <text x={x} y={y} textAnchor={anchor} className={cls}>{tr(t, lang)}</text>;

/* ───────────────────────── Flagship: pupillary block ───────────────────────── */
function blockState(p: VisualProps['params']) {
  return pupilBlockState({ stage: Number(p.stage) as CausalStage, iridotomy: Boolean(p.pi), nonPupillaryMechanism: Boolean(p.plateau) });
}
function BlockVisual({ step, params, labels, lang, phase, revealed }: VisualProps) {
  const st = blockState(params);
  const compare = Boolean(params.compare);
  return <svg viewBox="0 0 1040 440" role="img" aria-label="Potongan segmen anterior"><Arrow />
    {step === 0 && <MiniEye x={20} y={20} />}
    {compare ? <>
      <AnteriorSection state={pupilBlockState({ stage: 0, iridotomy: false, nonPupillaryMechanism: false })} lang={lang} labels={labels} phase={phase} title={lang === 'id' ? 'BASELINE' : 'BASELINE'} x={0} scale={0.96} />
      <line x1={520} y1={40} x2={520} y2={430} stroke="#243340" />
      <AnteriorSection state={st} lang={lang} labels={labels} phase={phase} title={lang === 'id' ? 'TERDAMPAK' : 'AFFECTED'} x={525} scale={0.96} />
    </> : <AnteriorSection state={st} lang={lang} labels={labels} quiz={step === 1} revealed={revealed} phase={phase} x={step === 0 ? 250 : 260} scale={0.9} />}
    {labels && st.caveats.slice(1).map((c, i) => <text key={i} x={1030} y={420 - i * 18} textAnchor="end" className="sv-small sv-warn">{c}</text>)}
  </svg>;
}
function BlockControls({ params, setParam, lang, step }: VisualProps) {
  const id = lang === 'id';
  const stages: L10n[] = [{ id: 'Normal', en: 'Normal' }, { id: '1 · aposisi iris–lensa', en: '1 · iris–lens apposition' }, { id: '2 · tekanan posterior > anterior', en: '2 · posterior > anterior' }, { id: '3 · iris bombé, sudut tertutup', en: '3 · iris bombé, angle closed' }];
  return <>
    {step >= 2 && <div className="tctl" role="group" aria-label={id ? 'Langkah kausal' : 'Causal step'}>{id ? 'Langkah kausal (jeda di tiap langkah)' : 'Causal step (pause at each)'}
      <span>{stages.map((s, i) => <button key={i} type="button" className={`tbtn ${Number(params.stage) === i ? 'on' : ''}`} aria-pressed={Number(params.stage) === i} onClick={() => setParam('stage', i)}>{tr(s, lang)}</button>)}</span></div>}
    {step >= 3 && <label className="tctl"><span><input type="checkbox" checked={Boolean(params.compare)} onChange={e => setParam('compare', e.target.checked)} /> {id ? 'Banding baseline (kamera & skala terkunci)' : 'Compare with baseline (locked view & scale)'}</span></label>}
    {step >= 4 && <><label className="tctl"><span><input type="checkbox" checked={Boolean(params.pi)} onChange={e => setParam('pi', e.target.checked)} /> {id ? 'Iridotomi perifer' : 'Peripheral iridotomy'}</span></label>
      <label className="tctl"><span><input type="checkbox" checked={Boolean(params.plateau)} onChange={e => setParam('plateau', e.target.checked)} /> {id ? 'Ada mekanisme lain (mis. iris plateau)' : 'Another mechanism (e.g. plateau iris)'}</span></label></>}
    {step === 0 && <a className="tbtn" href="/?s=anterior&cam=side&v=1" target="_blank" rel="noopener">{id ? 'Buka di atlas 3D (tab baru)' : 'Open in 3D atlas (new tab)'}</a>}
  </>;
}
export const pupilBlockScene: SceneDef = {
  id: 'pupil-block', group: 'clinical', animated: true,
  title: { id: 'Blok pupil: dari aliran normal ke sudut tertutup', en: 'Pupillary block: from normal flow to a closed angle' }, short: { id: 'Blok pupil', en: 'Pupillary block' },
  objective: { id: 'Menjelaskan rantai kausal blok pupil relatif dan prinsip iridotomi perifer beserta batasnya.', en: 'Explain the causal chain of relative pupillary block and the principle and limits of peripheral iridotomy.' },
  question: { id: 'Mengapa lubang kecil di iris perifer dapat membuka kembali sudut?', en: 'Why can a small hole in the peripheral iris reopen the angle?' },
  reveal: { id: 'Aqueous memintas pupil, perbedaan tekanan posterior–anterior hilang, iris mendatar sehingga menjauh dari TM — bila penyebabnya blok pupil.', en: 'Aqueous bypasses the pupil, the posterior–anterior difference disappears and the iris flattens away from the TM — if pupillary block is the cause.' },
  misconception: { id: 'Iridotomi tidak menormalkan semua sudut tertutup: mekanisme non-blok pupil (iris plateau, lensa, siliaris) dapat menetap.', en: 'Iridotomy does not normalise every closed angle: non-pupillary mechanisms (plateau iris, lens, ciliary) can persist.' },
  representation: 'schematic', cue: { id: 'Potongan meridional skematik · proporsi tidak berskala · panah = arah aliran, bukan kecepatan · tanpa angka TIO', en: 'Schematic meridional section · not to scale · arrows = flow direction, not speed · no IOP numbers' },
  params: { stage: { kind: 'number', min: 0, max: 3, step: 1, default: 0 }, pi: { kind: 'bool', default: false }, plateau: { kind: 'bool', default: false }, compare: { kind: 'bool', default: false } },
  steps: [
    { id: 'orient', title: { id: 'Orientasi: dari bola mata ke potongan', en: 'Orientation: from globe to section' }, body: { id: 'Kotak kuning pada mata utuh = potongan meridional segmen anterior yang diperbesar. Buka atlas 3D untuk melihat sudut yang sama.', en: 'The yellow box on the whole eye is the enlarged meridional section. Open the 3D atlas to see the same angle.' }, claims: ['C-AQ-002', 'C-LENS-001'], set: { stage: 0, pi: false, plateau: false, compare: false } },
    { id: 'normal-flow', title: { id: 'Jalur aqueous normal', en: 'Normal aqueous pathway' }, body: { id: 'Ikuti nomor 1→5. Sembunyikan label (L) untuk kuis: nama struktur tersembunyi sampai jawaban dibuka.', en: 'Follow numbers 1→5. Hide labels (L) for a quiz: names stay hidden until the answer is revealed.' }, claims: ['C-AQ-001', 'C-AQ-002'], set: { stage: 0, pi: false, plateau: false, compare: false },
      prediction: { question: { id: 'Struktur nomor 3 yang dilewati aqueous dari bilik posterior ke anterior adalah…', en: 'Structure 3, which aqueous crosses from posterior to anterior chamber, is…' }, options: [{ id: 'Pupil', en: 'Pupil' }, { id: 'Kanal Schlemm', en: 'Schlemm canal' }, { id: 'Zonula', en: 'Zonule' }], answer: 0, reveal: { id: '1 badan siliaris · 2 bilik posterior · 3 pupil · 4 bilik anterior · 5 TM → kanal Schlemm.', en: '1 ciliary body · 2 posterior chamber · 3 pupil · 4 anterior chamber · 5 TM → Schlemm canal.' } } },
    { id: 'relative-block', title: { id: 'Blok pupil relatif', en: 'Relative pupillary block' }, body: { id: 'Gunakan tombol langkah kausal 1→3 dan berhenti di tiap langkah untuk meminta prediksi.', en: 'Use causal steps 1→3 and pause at each to ask for a prediction.' }, claims: ['C-PACG-001', 'C-PACG-004'], set: { stage: 1, pi: false, plateau: false, compare: false },
      prediction: { question: { id: 'Bila aliran di pupil terhambat, iris perifer akan…', en: 'If flow at the pupil is impeded, the peripheral iris will…' }, options: [{ id: 'Terdorong ke depan (bombé)', en: 'Bow forward (bombé)' }, { id: 'Tertarik ke belakang', en: 'Pull backward' }, { id: 'Tidak berubah', en: 'Stay unchanged' }], answer: 0, reveal: { id: 'Terdorong ke depan: tekanan di belakang iris lebih tinggi, iris perifer menyentuh TM dan menutup sudut.', en: 'Bows forward: pressure behind the iris is higher, the peripheral iris meets the TM and closes the angle.' } } },
    { id: 'compare', title: { id: 'Banding baseline vs terdampak', en: 'Baseline vs affected' }, body: { id: 'Skala dan bidang sama. Model hanya menetapkan arah perbedaan tekanan, bukan besar TIO.', en: 'Same scale and plane. The model establishes only the direction of the pressure difference, not the IOP value.' }, claims: ['C-PACG-001'], set: { stage: 3, pi: false, plateau: false, compare: true } },
    { id: 'iridotomy', title: { id: 'Prinsip iridotomi perifer', en: 'Principle of peripheral iridotomy' }, body: { id: 'Aktifkan iridotomi. Lalu aktifkan "mekanisme lain" untuk menunjukkan batasnya.', en: 'Turn on iridotomy. Then add "another mechanism" to show its limit.' }, claims: ['C-PACG-002', 'C-PACG-003'], set: { stage: 3, pi: true, plateau: false, compare: true },
      prediction: { question: { id: 'Apakah iridotomi selalu membuka kembali sudut?', en: 'Does iridotomy always reopen the angle?' }, options: [{ id: 'Ya, selalu', en: 'Yes, always' }, { id: 'Tidak selalu', en: 'Not always' }], answer: 1, reveal: { id: 'Tidak selalu: iridotomi menghilangkan blok pupil; mekanisme non-blok pupil tidak diatasi oleh model ini dan dapat menetap.', en: 'Not always: iridotomy removes pupillary block; non-pupillary mechanisms are not addressed by this model and may persist.' } } },
    { id: 'baseline', title: { id: 'Kembali ke baseline', en: 'Back to baseline' }, body: { id: 'Tekan R untuk kembali ke awal dalam satu aksi; salin tautan untuk membuka langkah mana pun di peramban lain.', en: 'Press R to return to the start in one action; copy the link to open any step in another browser.' }, claims: ['C-PACG-001'], set: { stage: 0, pi: false, plateau: false, compare: false } },
  ],
  Visual: BlockVisual, Controls: BlockControls,
};

/* ───────────────────────── Pathology catalogue ───────────────────────── */
type Pair = { normal: React.ReactElement; disease: React.ReactElement };
const disc = (cx: number, cup: number) => <g><circle cx={cx} cy={200} r={70} fill="#e9a37f" /><circle cx={cx} cy={200} r={70 * cup} fill="#f6dcb8" /><path d={`M${cx - 70},200 h140 M${cx},130 v140`} stroke="#b0412f" strokeWidth={4} opacity={0.6} /></g>;
const lens = (cx: number, kind: 'clear' | 'nuclear' | 'cortical' | 'psc') => <g><circle cx={cx} cy={200} r={95} fill="#f3e7c4" opacity={0.65} stroke="#d9c98f" />
  {kind === 'nuclear' && <circle cx={cx} cy={200} r={50} fill="#9a6a2a" opacity={0.75} />}
  {kind === 'cortical' && Array.from({ length: 7 }, (_, i) => { const a = Math.PI * (0.55 + i * 0.09); return <path key={i} d={`M${cx + 95 * Math.cos(a)},${200 + 95 * Math.sin(a)} L${cx + 45 * Math.cos(a)},${200 + 45 * Math.sin(a)}`} stroke="#fff" strokeWidth={9} opacity={0.85} />; })}
  {kind === 'psc' && <ellipse cx={cx} cy={205} rx={32} ry={22} fill="#e8e1d0" stroke="#bbb" />}</g>;
const layers = (x: number, kind: 'normal' | 'drusen' | 'rd') => <g transform={`translate(${x} 110)`}>
  <rect width={300} height={40} fill="#e5916e" y={kind === 'rd' ? -10 : 0} transform={kind === 'rd' ? 'skewY(-4)' : undefined} />
  {kind === 'rd' && <path d="M0,40 Q150,90 300,50 L300,120 L0,120 Z" fill="#7cc6dc" opacity={0.4} />}
  <rect width={300} height={14} y={120} fill="#4b3a2c" />
  {kind === 'drusen' && [50, 120, 190, 250].map(dx => <ellipse key={dx} cx={dx} cy={120} rx={18} ry={11} fill="#f2d16b" />)}
  <rect width={300} height={30} y={134} fill="#915043" />
</g>;
const fundus = (cx: number, dr: boolean) => <g><circle cx={cx} cy={210} r={150} fill="#c4523a" opacity={0.9} /><circle cx={cx + 60} cy={210} r={22} fill="#f2c79a" /><circle cx={cx - 40} cy={215} r={14} fill="#8a2c1c" />
  {[0, 1, 2, 3].map(i => <path key={i} d={`M${cx + 60},210 Q${cx - 20},${110 + i * 60} ${cx - 140},${90 + i * 75}`} stroke="#7a1b12" strokeWidth={4} fill="none" />)}
  {dr && <>{[[-30, -40], [-70, 30], [10, 60], [-90, -20]].map(([dx, dy], i) => <circle key={i} cx={cx + dx} cy={210 + dy} r={4} fill="#5c0d07" />)}{[[-60, -60], [-100, 10]].map(([dx, dy], i) => <circle key={i} cx={cx + dx} cy={210 + dy} r={6} fill="#f7e27a" />)}<path d={`M${cx + 20},${170} q10,-14 20,0 q10,14 20,0`} stroke="#ff3d2e" strokeWidth={2} fill="none" /></>}</g>;
const cornea = (cx: number, kind: 'normal' | 'cone') => <path d={kind === 'normal' ? `M${cx - 140},300 C${cx - 90},120 ${cx + 90},120 ${cx + 140},300` : `M${cx - 140},300 C${cx - 80},230 ${cx + 10},60 ${cx + 40},120 C${cx + 80},190 ${cx + 120},250 ${cx + 140},300`} fill="none" stroke="#9fd8df" strokeWidth={kind === 'normal' ? 16 : 9} />;

const PAIRS: Record<string, Pair> = {
  poag: { normal: disc(260, 0.3), disease: disc(760, 0.75) },
  pacg: { normal: <g transform="translate(20 20) scale(.85)"><AnteriorSection state={pupilBlockState({ stage: 0, iridotomy: false, nonPupillaryMechanism: false })} lang="id" labels={false} phase={0} /></g>, disease: <g transform="translate(520 20) scale(.85)"><AnteriorSection state={pupilBlockState({ stage: 3, iridotomy: false, nonPupillaryMechanism: false })} lang="id" labels={false} phase={0} /></g> },
  cataract: { normal: lens(260, 'clear'), disease: <g>{lens(660, 'nuclear')}{lens(860, 'cortical')}</g> },
  dr: { normal: fundus(260, false), disease: fundus(760, true) },
  amd: { normal: layers(110, 'normal'), disease: layers(610, 'drusen') },
  rd: { normal: layers(110, 'normal'), disease: layers(610, 'rd') },
  cornea: { normal: cornea(260, 'normal'), disease: cornea(760, 'cone') },
};
const DISEASES = ['poag', 'pacg', 'cataract', 'dr', 'amd', 'rd', 'cornea'] as const;
const CAPTIONS: Record<string, { n: L10n; d: L10n }> = {
  poag: { n: { id: 'Diskus normal (cup kecil)', en: 'Normal disc (small cup)' }, d: { id: 'Cupping meluas · sudut tetap terbuka', en: 'Enlarged cupping · angle open' } },
  pacg: { n: { id: 'Sudut terbuka', en: 'Open angle' }, d: { id: 'Iris bombé · sudut tertutup', en: 'Iris bombé · closed angle' } },
  cataract: { n: { id: 'Lensa jernih', en: 'Clear lens' }, d: { id: 'Nuklear (sentral)          Kortikal (jari-jari perifer)', en: 'Nuclear (central)          Cortical (peripheral spokes)' } },
  dr: { n: { id: 'Fundus normal mata kanan (tampilan pemeriksa)', en: 'Normal right fundus (examiner view)' }, d: { id: 'Mikroaneurisma, eksudat keras, neovaskular', en: 'Microaneurysms, hard exudates, new vessels' } },
  amd: { n: { id: 'Retina luar–RPE–Bruch–koroid', en: 'Outer retina–RPE–Bruch–choroid' }, d: { id: 'Drusen di bawah RPE', en: 'Drusen beneath the RPE' } },
  rd: { n: { id: 'Retina melekat pada RPE', en: 'Retina attached to RPE' }, d: { id: 'Cairan subretina memisahkan retina sensorik dari RPE', en: 'Subretinal fluid separates sensory retina from RPE' } },
  cornea: { n: { id: 'Kornea normal', en: 'Normal cornea' }, d: { id: 'Keratokonus: penipisan, penonjolan kerucut', en: 'Keratoconus: thinning, cone-like protrusion' } },
};
function PathVisual({ step, labels, lang }: VisualProps) {
  const k = DISEASES[step];
  return <svg viewBox="0 0 1040 440" role="img" aria-label={tr(CAPTIONS[k].d, lang)}>
    <line x1={520} y1={30} x2={520} y2={410} stroke="#243340" />
    {T(260, 30, { id: 'NORMAL', en: 'NORMAL' }, lang, 'sv-title')}{T(780, 30, { id: 'PATOLOGIS', en: 'PATHOLOGICAL' }, lang, 'sv-title')}
    {PAIRS[k].normal}{PAIRS[k].disease}
    {labels && <>{T(260, 400, CAPTIONS[k].n, lang, 'sv-label')}{T(780, 400, CAPTIONS[k].d, lang, 'sv-label')}</>}
  </svg>;
}
const pathStep = (id: typeof DISEASES[number], title: L10n, body: L10n, claims: string[], prediction?: SceneDef['steps'][number]['prediction']) => ({ id, title, body, claims, prediction });
export const pathologyScene: SceneDef = {
  id: 'pathology', group: 'clinical',
  title: { id: 'Patologi: normal dan patologis berdampingan', en: 'Pathology: normal and pathological side by side' }, short: { id: 'Patologi', en: 'Pathology' },
  objective: { id: 'Memetakan perubahan struktur ke mekanisme dan temuan pemeriksaan untuk tujuh kondisi.', en: 'Map structural change to mechanism and examination findings for seven conditions.' },
  question: { id: 'Pada glaukoma sudut terbuka, apakah TIO normal menyingkirkan diagnosis?', en: 'In open-angle glaucoma, does a normal IOP exclude the diagnosis?' },
  reveal: { id: 'Tidak: 40–50% kasus memiliki TIO < 22 mmHg pada satu kali skrining.', en: 'No: 40–50% of cases have IOP < 22 mmHg at a single screening.' },
  misconception: { id: 'Gambar berdampingan bukan urutan perjalanan penyakit; tiap kondisi tidak selalu melewati tahap yang sama.', en: 'Side-by-side images are not a disease timeline; conditions do not all pass through the same stages.' },
  representation: 'synthetic-image', cue: { id: 'GAMBAR SINTETIS/SKEMATIK — bukan citra pasien · skala dan bidang sama pada kedua panel', en: 'SYNTHETIC/SCHEMATIC — not patient images · same scale and plane in both panels' },
  params: {},
  steps: [
    pathStep('poag', { id: 'Glaukoma sudut terbuka', en: 'Open-angle glaucoma' }, { id: 'Neuropati optik progresif: perubahan kepala saraf optik, penipisan RNFL, kehilangan lapang pandang perifer; sudut terbuka; sering asimtomatik hingga lanjut.', en: 'Progressive optic neuropathy: optic nerve head change, RNFL thinning, peripheral field loss; open angle; often asymptomatic until late.' }, ['C-GLC-001', 'C-GLC-002'],
      { question: { id: 'TIO 18 mmHg pada satu skrining: glaukoma tersingkir?', en: 'IOP 18 mmHg at one screening: glaucoma excluded?' }, options: [{ id: 'Ya', en: 'Yes' }, { id: 'Tidak', en: 'No' }], answer: 1, reveal: { id: 'Tidak: 40–50% kasus OAG memiliki TIO < 22 mmHg pada satu skrining.', en: 'No: 40–50% of OAG cases have IOP < 22 mmHg at one screening.' } }),
    pathStep('pacg', { id: 'Glaukoma sudut tertutup (blok pupil)', en: 'Angle-closure glaucoma (pupillary block)' }, { id: 'Temuan akut: bilik anterior dangkal, edema kornea, pupil lebar terfiksasi, injeksi siliar, sudut tertutup pada gonioskopi. Lihat pelajaran Blok pupil.', en: 'Acute findings: shallow anterior chamber, corneal oedema, fixed dilated pupil, ciliary flush, closed angle on gonioscopy. See the Pupillary block lesson.' }, ['C-PACG-001', 'C-PACG-004']),
    pathStep('cataract', { id: 'Katarak', en: 'Cataract' }, { id: 'Nuklear: nukleus menguning–kecokelatan. Kortikal: opasitas jari-jari, sering awal di inferonasal. Subkapsular posterior: plak di depan kapsul posterior dekat titik nodal, silau.', en: 'Nuclear: yellow-brown nucleus. Cortical: spoke-like opacities, often first inferonasal. Posterior subcapsular: plaque in front of the posterior capsule near the nodal point, glare.' }, ['C-CAT-001']),
    pathStep('dr', { id: 'Retinopati diabetik', en: 'Diabetic retinopathy' }, { id: 'Hilangnya perisit dan oklusi kapiler → mikroaneurisma, kebocoran (eksudat keras, edema makula), iskemia → IRMA dan neovaskularisasi.', en: 'Pericyte loss and capillary closure → microaneurysms, leakage (hard exudates, macular oedema), ischaemia → IRMA and neovascularisation.' }, ['C-DR-001']),
    pathStep('amd', { id: 'Degenerasi makula terkait usia', en: 'Age-related macular degeneration' }, { id: 'Melibatkan fotoreseptor, RPE, membran Bruch, dan koriokapilaris; deposit (drusen) di bawah RPE.', en: 'Involves photoreceptors, RPE, Bruch membrane and choriocapillaris; deposits (drusen) beneath the RPE.' }, ['C-AMD-001']),
    pathStep('rd', { id: 'Ablasio retina', en: 'Retinal detachment' }, { id: 'Regmatogen: cairan dari rongga vitreus masuk lewat robekan ke ruang subretina. Tipe lain: traksional dan eksudatif. Retina terlepas kehilangan suplai dari RPE–koroid.', en: 'Rhegmatogenous: vitreous fluid passes through a break into the subretinal space. Other types: tractional and exudative. Detached retina loses RPE–choroid supply.' }, ['C-RD-001']),
    pathStep('cornea', { id: 'Penyakit kornea representatif', en: 'Representative corneal disease' }, { id: 'Keratokonus: ektasia progresif bilateral, penipisan stroma, astigmatisme ireguler. Fuchs: endotel mati → pompa gagal → edema stroma.', en: 'Keratoconus: progressive bilateral ectasia, stromal thinning, irregular astigmatism. Fuchs: endothelial loss → pump failure → stromal oedema.' }, ['C-KC-001', 'C-FUCHS-001', 'C-CORNEA-006']),
  ],
  Visual: PathVisual,
};

/* ───────────────────────── Imaging: fundus ↔ section, perimetry ───────────────────────── */
// x in −1..1 across a RIGHT fundus in examiner view: nasal (disc) is to the right (+), fovea temporal (−).
export const FOVEA_X = -0.15, DISC_X = 0.45;
export function retinaThickness(x: number) {
  const fovea = 1 - 0.75 * Math.exp(-((x - FOVEA_X) ** 2) / 0.006);
  const disc = Math.abs(x - DISC_X) < 0.08 ? 0 : 1;
  return { total: (0.55 + 0.45 * fovea) * (disc ? 1 : 0.05), nfl: Math.max(0.04, 0.5 * Math.exp(-((x - DISC_X) ** 2) / 0.08)) * disc, disc: disc === 0 };
}
function ImagingVisual({ step, params, labels, lang }: VisualProps) {
  const y = Number(params.scan);
  if (step === 2) {
    return <svg viewBox="0 0 1040 440" role="img" aria-label="Lapang pandang skematik mata kanan">
      <circle cx={520} cy={220} r={180} fill="#16222b" stroke="#4b5f6c" /><path d="M340,220 h360 M520,40 v360" className="sv-axis" />
      <ellipse cx={520 + 15 * 7} cy={226} rx={20} ry={28} fill="#0b1117" stroke="#e7c27d" />
      {labels && <>{T(520, 30, { id: 'LAPANG PANDANG MATA KANAN · DILIHAT PASIEN', en: 'RIGHT EYE VISUAL FIELD · AS SEEN BY PATIENT' }, lang, 'sv-title')}{T(680, 270, { id: 'Bintik buta ≈15° temporal', en: 'Blind spot ≈15° temporal' }, lang)}{T(340, 410, { id: 'nasal', en: 'nasal' }, lang)}{T(700, 410, { id: 'temporal', en: 'temporal' }, lang)}</>}
    </svg>;
  }
  const pts = Array.from({ length: 121 }, (_, i) => { const x = -1 + i / 60; return { x, ...retinaThickness(x) }; });
  const sx = (x: number) => 560 + x * 220, top = (v: number) => 300 - v * 110;
  return <svg viewBox="0 0 1040 440" role="img" aria-label="Fundus skematik dan potongan geometris">
    <circle cx={210} cy={220} r={170} fill="#c4523a" /><circle cx={210 + DISC_X * 170} cy={220} r={20} fill="#f2c79a" /><circle cx={210 + FOVEA_X * 170} cy={222} r={12} fill="#8a2c1c" />
    <line x1={50} x2={370} y1={220 + y * 160} y2={220 + y * 160} stroke="#7ed3e8" strokeWidth={3} />
    <path d={`M${sx(-1)},300 ${pts.map(p => `L${sx(p.x)},${top(p.total)}`).join(' ')} L${sx(1)},300 Z`} fill="#e5916e" opacity={0.85} />
    <path d={`${pts.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x)},${top(p.total) + p.nfl * 40}`).join(' ')}`} stroke="#f6dcb8" strokeWidth={2} fill="none" />
    <rect x={sx(-1)} y={300} width={440} height={12} fill="#4b3a2c" /><rect x={sx(-1)} y={312} width={440} height={26} fill="#915043" />
    {Math.abs(y) > 0.35 && <rect x={sx(-1)} y={150} width={440} height={200} fill="#0b1117" opacity={0.6} />}
    {labels && <>{T(210, 30, { id: 'FUNDUS SINTETIS · MATA KANAN · TAMPILAN PEMERIKSA', en: 'SYNTHETIC FUNDUS · RIGHT EYE · EXAMINER VIEW' }, lang, 'sv-title')}
      {T(800, 30, { id: 'POTONGAN GEOMETRIS — BUKAN OCT HASIL AKUISISI', en: 'GEOMETRIC SECTION — NOT AN ACQUIRED OCT' }, lang, 'sv-title')}
      {T(sx(FOVEA_X), top(retinaThickness(FOVEA_X).total) - 10, { id: 'fovea', en: 'fovea' }, lang)}{T(sx(DISC_X), 140, { id: 'diskus (tanpa fotoreseptor)', en: 'disc (no photoreceptors)' }, lang)}
      {T(sx(0.6), 360, { id: 'RPE · koroid', en: 'RPE · choroid' }, lang)}
      {Math.abs(y) > 0.35 && T(sx(0), 240, { id: 'Garis pindai di luar daerah makula–diskus yang dimodelkan', en: 'Scan line outside the modelled macula–disc band' }, lang, 'sv-label')}</>}
  </svg>;
}
function ImagingControls({ params, setParam, lang, step }: VisualProps) {
  if (step === 2) return null;
  return <label className="tctl">{lang === 'id' ? 'Garis pindai (atas ↔ bawah)' : 'Scan line (up ↔ down)'} <output>{Number(params.scan).toFixed(2)}</output><input type="range" min={-0.8} max={0.8} step={0.05} value={Number(params.scan)} onChange={e => setParam('scan', Number(e.target.value))} /></label>;
}
export const imagingScene: SceneDef = {
  id: 'imaging', group: 'clinical',
  title: { id: 'Pemeriksaan dan citra: fundus, potongan, lapang pandang', en: 'Examination and imaging: fundus, section, visual field' }, short: { id: 'Citra & periksa', en: 'Imaging & exam' },
  objective: { id: 'Menautkan lokasi pada fundus dengan potongan lintang dan lapang pandang.', en: 'Link a fundus location with its cross-section and visual field.' },
  question: { id: 'Mengapa bintik buta berada di temporal lapang pandang padahal diskus di nasal retina?', en: 'Why is the blind spot temporal in the field when the disc is nasal on the retina?' },
  reveal: { id: 'Optika mata membalik citra: retina nasal melihat lapang pandang temporal.', en: 'The eye’s optics invert the image: nasal retina sees the temporal field.' },
  misconception: { id: 'Potongan geometris dari model bukan OCT; OCT nyata adalah pengukuran interferometri pada pasien.', en: 'A geometric section of a model is not OCT; real OCT is an interferometric measurement of a patient.' },
  representation: 'geometric-section', cue: { id: 'Fundus SINTETIS · potongan GEOMETRIS dari model skematik, bukan OCT · ketebalan diperbesar', en: 'SYNTHETIC fundus · GEOMETRIC section of a schematic model, not OCT · thickness exaggerated' },
  params: { scan: { kind: 'number', min: -0.8, max: 0.8, step: 0.05, default: 0 } },
  steps: [
    { id: 'scan-line', title: { id: 'Garis pindai melalui makula dan diskus', en: 'Scan line through macula and disc' }, body: { id: 'Geser garis pindai. Potongan menunjukkan lekuk fovea dan hilangnya lapisan di diskus.', en: 'Move the scan line. The section shows the foveal pit and the missing layers at the disc.' }, claims: ['C-RETINA-001', 'C-IMG-001'], set: { scan: 0 } },
    { id: 'oct-principle', title: { id: 'Prinsip OCT', en: 'OCT principle' }, body: { id: 'OCT memakai interferometri koherensi rendah untuk citra lintang jaringan secara non-invasif. Panel kanan tetap potongan geometris, bukan OCT.', en: 'OCT uses low-coherence interferometry for non-invasive cross-sectional images. The right panel remains a geometric section, not OCT.' }, claims: ['C-IMG-001'], set: { scan: 0 },
      prediction: { question: { id: 'Panel kanan adalah…', en: 'The right panel is…' }, options: [{ id: 'OCT pasien', en: 'A patient OCT' }, { id: 'Potongan geometris model', en: 'A geometric section of a model' }], answer: 1, reveal: { id: 'Potongan geometris dari model skematik; tidak boleh dibaca sebagai hasil OCT.', en: 'A geometric section of a schematic model; never read it as an OCT result.' } } },
    { id: 'perimetry', title: { id: 'Lapang pandang dan bintik buta', en: 'Visual field and blind spot' }, body: { id: 'Bintik buta fisiologis 10–20° temporal dari fiksasi, sesuai letak diskus optik.', en: 'The physiological blind spot lies 10–20° temporal to fixation, matching the optic disc.' }, claims: ['C-VF-001', 'C-RETINA-001'], set: { scan: 0 } },
  ],
  Visual: ImagingVisual, Controls: ImagingControls,
};

/* ───────────────────────── Intervention principles ───────────────────────── */
function InterventionVisual({ step, labels, lang, phase }: VisualProps) {
  if (step === 1) return <svg viewBox="0 0 1040 440" role="img" aria-label="Iridotomi"><Arrow /><AnteriorSection state={pupilBlockState({ stage: 3, iridotomy: true, nonPupillaryMechanism: false })} lang={lang} labels={labels} phase={phase} x={240} /></svg>;
  if (step === 2) return <svg viewBox="0 0 1040 440" role="img" aria-label="Ekstraksi katarak dengan IOL"><Arrow />
    <path d="M300,330 C330,150 710,150 740,330" fill="none" stroke="#c9c0a8" strokeWidth={4} strokeDasharray="6 5" />
    <ellipse cx={520} cy={300} rx={120} ry={40} fill="#cfe6f0" opacity={0.8} stroke="#9fd8df" /><path d="M400,300 C330,280 310,250 300,230 M640,300 C710,280 730,250 740,230" stroke="#9fd8df" strokeWidth={4} fill="none" />
    {labels && <>{T(520, 120, { id: 'Kapsul lensa (dipertahankan)', en: 'Lens capsule (retained)' }, lang)}{T(520, 370, { id: 'IOL lipat di kantong kapsul', en: 'Foldable IOL in the capsular bag' }, lang)}</>}</svg>;
  if (step === 3) return <svg viewBox="0 0 1040 440" role="img" aria-label="Prinsip bedah filtrasi"><Arrow />
    <AnteriorSection state={pupilBlockState({ stage: 0, iridotomy: false, nonPupillaryMechanism: false })} lang={lang} labels={false} phase={phase} x={240} />
    <path d="M300,228 C260,150 230,120 200,90" className="sv-flow" stroke="#d7aff8" /><ellipse cx={200} cy={80} rx={50} ry={22} fill="#d7aff8" opacity={0.35} />
    {labels && T(200, 50, { id: 'Jalur baru ke ruang subkonjungtiva (prinsip)', en: 'New route to subconjunctival space (principle)' }, lang)}</svg>;
  return <svg viewBox="0 0 1040 440" role="img" aria-label="Target obat glaukoma"><Arrow />
    <AnteriorSection state={pupilBlockState({ stage: 0, iridotomy: false, nonPupillaryMechanism: false })} lang={lang} labels={false} phase={phase} x={240} />
    <circle cx={305} cy={312} r={40} fill="none" stroke="#e7c27d" strokeWidth={3} /><path d="M280,330 C250,370 240,400 230,420" className="sv-flow" stroke="#d7aff8" />
    {labels && <>{T(150, 300, { id: 'Penyekat beta, CAI: produksi ↓', en: 'Beta-blockers, CAIs: production ↓' }, lang, 'sv-label', 'end')}{T(230, 436, { id: 'Analog PG: uveosklera ↑', en: 'PG analogues: uveoscleral ↑' }, lang, 'sv-label')}</>}
  </svg>;
}
export const interventionsScene: SceneDef = {
  id: 'interventions', group: 'clinical', animated: true,
  title: { id: 'Prinsip intervensi (konseptual)', en: 'Intervention principles (conceptual)' }, short: { id: 'Intervensi', en: 'Interventions' },
  objective: { id: 'Menautkan kelas obat dan tindakan dengan jaringan target dan mekanismenya.', en: 'Link drug classes and procedures to their target tissue and mechanism.' },
  question: { id: 'Obat mana yang bekerja pada jalur keluar, bukan produksi?', en: 'Which drug acts on outflow rather than production?' },
  reveal: { id: 'Analog prostaglandin (aliran uveosklera ↑).', en: 'Prostaglandin analogues (uveoscleral outflow ↑).' },
  misconception: { id: 'Prinsip mekanisme bukan anjuran terapi: tanpa dosis, indikasi pasien, atau langkah operasi.', en: 'A mechanism principle is not treatment advice: no dosing, patient indication or operative steps.' },
  representation: 'schematic', cue: { id: 'Konseptual · tanpa dosis atau langkah operasi · bukan janji hasil', en: 'Conceptual · no dosing or operative steps · no promised outcome' },
  params: {},
  steps: [
    { id: 'drugs', title: { id: 'Kelas obat dan jaringan target', en: 'Drug classes and target tissues' }, body: { id: 'Penyekat beta dan penghambat karbonat anhidrase menurunkan produksi di epitel siliaris; analog prostaglandin meningkatkan aliran uveosklera. Coba arah efeknya di scene Aqueous.', en: 'Beta-blockers and carbonic anhydrase inhibitors lower production at the ciliary epithelium; prostaglandin analogues raise uveoscleral outflow. Try the direction in the Aqueous scene.' }, claims: ['C-DRUG-001', 'C-AQ-003'],
      prediction: { question: { id: 'Latanoprost terutama…', en: 'Latanoprost mainly…' }, options: [{ id: 'Menurunkan produksi', en: 'Lowers production' }, { id: 'Meningkatkan aliran uveosklera', en: 'Raises uveoscleral outflow' }], answer: 1, reveal: { id: 'Meningkatkan aliran uveosklera (agonis reseptor FP).', en: 'Raises uveoscleral outflow (FP receptor agonist).' } } },
    { id: 'lpi', title: { id: 'Iridotomi perifer (prinsip)', en: 'Peripheral iridotomy (principle)' }, body: { id: 'Lubang kecil di iris perifer membuat aqueous mengalir dari bilik posterior ke anterior tanpa melewati pupil. Batas: lihat pelajaran Blok pupil.', en: 'A small peripheral iris opening lets aqueous pass from posterior to anterior chamber without crossing the pupil. Limits: see the Pupillary block lesson.' }, claims: ['C-PACG-003', 'C-PACG-002'] },
    { id: 'phaco', title: { id: 'Ekstraksi katarak dengan IOL (prinsip)', en: 'Cataract extraction with IOL (principle)' }, body: { id: 'Fakoemulsifikasi mengemulsikan nukleus melalui kapsuloreksis, korteks dibersihkan, dan IOL lipat ditanam di kantong kapsul.', en: 'Phacoemulsification emulsifies the nucleus through a capsulorhexis, cortex is removed, and a foldable IOL is placed in the capsular bag.' }, claims: ['C-CAT-002'] },
    { id: 'filtration', title: { id: 'Bedah filtrasi (prinsip)', en: 'Filtration surgery (principle)' }, body: { id: 'Untuk kasus lanjut, trabekulektomi dan alat drainase membuat jalur keluar alternatif; sebagian alat mengalirkan aqueous ke ruang subkonjungtiva.', en: 'For advanced cases, trabeculectomy and drainage devices create an alternative outflow; some devices shunt aqueous to the subconjunctival space.' }, claims: ['C-FILT-001'] },
  ],
  Visual: InterventionVisual,
};
