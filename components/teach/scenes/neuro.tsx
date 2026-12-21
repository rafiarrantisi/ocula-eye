'use client';
import { fieldLoss, classify, fibrePath, ALL_QUADRANTS, key, LESIONS, type LesionSite, type Eye } from '../../../lib/domain/neuro/visualPathway';
import { motility, NINE_GAZES, type Palsy, type Side } from '../../../lib/domain/neuro/motility';
import type { SceneDef, VisualProps, L10n } from '../types';
import { tr } from '../types';

/* ───────────────────────── Visual pathway & lesions ───────────────────────── */
// Top-down diagram, anterior up, patient's left on the viewer's left (same as
// the field plots, which are drawn as the patient sees them).
const SITES: Record<Exclude<LesionSite, 'none'>, [number, number]> = {
  'optic-nerve-L': [440, 130], 'optic-nerve-R': [600, 130], chiasm: [520, 175],
  'optic-tract-L': [470, 225], 'optic-tract-R': [570, 225],
  'meyer-L': [400, 300], 'meyer-R': [640, 300], 'parietal-L': [455, 285], 'parietal-R': [585, 285],
  'occipital-L': [480, 395], 'occipital-R': [560, 395],
};
const SITE_NAMES: Record<LesionSite, L10n> = {
  none: { id: 'Tanpa lesi', en: 'No lesion' },
  'optic-nerve-R': { id: 'N. optikus kanan', en: 'Right optic nerve' }, 'optic-nerve-L': { id: 'N. optikus kiri', en: 'Left optic nerve' },
  chiasm: { id: 'Kiasma (sentral)', en: 'Chiasm (central)' },
  'optic-tract-R': { id: 'Traktus optikus kanan', en: 'Right optic tract' }, 'optic-tract-L': { id: 'Traktus optikus kiri', en: 'Left optic tract' },
  'meyer-R': { id: 'Loop Meyer kanan (temporal)', en: 'Right Meyer loop (temporal)' }, 'meyer-L': { id: 'Loop Meyer kiri (temporal)', en: 'Left Meyer loop (temporal)' },
  'parietal-R': { id: 'Radiasio parietal kanan', en: 'Right parietal radiation' }, 'parietal-L': { id: 'Radiasio parietal kiri', en: 'Left parietal radiation' },
  'occipital-R': { id: 'Korteks oksipital kanan', en: 'Right occipital cortex' }, 'occipital-L': { id: 'Korteks oksipital kiri', en: 'Left occipital cortex' },
};
const DEFECT: Record<string, L10n> = {
  normal: { id: 'Lapang pandang utuh', en: 'Full fields' },
  'monocular-loss': { id: 'Kehilangan monokular', en: 'Monocular loss' },
  'bitemporal-hemianopia': { id: 'Hemianopia bitemporal', en: 'Bitemporal hemianopia' },
  'homonymous-hemianopia': { id: 'Hemianopia homonim', en: 'Homonymous hemianopia' },
  'superior-quadrantanopia': { id: 'Kuadrantanopia superior homonim', en: 'Homonymous superior quadrantanopia' },
  'inferior-quadrantanopia': { id: 'Kuadrantanopia inferior homonim', en: 'Homonymous inferior quadrantanopia' },
};

function Field({ eye, cx, loss, labels, lang }: { eye: Eye; cx: number; loss: Map<string, boolean>; labels: boolean; lang: VisualProps['lang'] }) {
  const r = 92, cy = 230;
  const quad = (hemi: 'left' | 'right', vert: 'upper' | 'lower') => {
    const sx = hemi === 'left' ? -1 : 1, sy = vert === 'upper' ? -1 : 1;
    const lost = loss.get(key({ eye, hemi, vert }));
    return <path key={hemi + vert} d={`M${cx},${cy} L${cx + sx * r},${cy} A${r},${r} 0 0 ${sx * sy > 0 ? 1 : 0} ${cx},${cy + sy * r} Z`} fill={lost ? '#0b0f12' : '#d9e6ec'} stroke="#4b5f6c" data-quadrant={`${eye}:${hemi}:${vert}`} data-lost={lost ? '1' : '0'} />;
  };
  const blindX = cx + (eye === 'OD' ? 1 : -1) * r * 0.27; // ≈15° temporal
  return <g>{quad('left', 'upper')}{quad('right', 'upper')}{quad('left', 'lower')}{quad('right', 'lower')}
    <ellipse cx={blindX} cy={cy + 4} rx={7} ry={10} fill="#6b7f8c" />
    <text x={cx} y={cy + r + 26} textAnchor="middle" className="sv-label">{eye}</text>
    {labels && <text x={cx} y={cy - r - 12} textAnchor="middle" className="sv-small">{lang === 'id' ? (eye === 'OS' ? 'mata kiri' : 'mata kanan') : (eye === 'OS' ? 'left eye' : 'right eye')}</text>}</g>;
}

function PathwayVisual({ params, labels, lang, revealed, step }: VisualProps) {
  const lesion = String(params.lesion) as LesionSite;
  const loss = fieldLoss(lesion);
  const cls = classify(loss);
  const lostPaths = new Set(ALL_QUADRANTS.filter(q => loss.get(key(q))).flatMap(q => fibrePath(q)));
  const quiz = step >= 1 && step <= 6 && !revealed;
  const showAnswer = labels && !quiz;
  const seg = (id: string, d: string) => <path key={id} d={d} fill="none" stroke={lostPaths.has(id) && lesion !== 'none' ? '#e8918a' : '#7ed3e8'} strokeWidth={5} opacity={0.85} />;
  return <svg viewBox="0 0 1040 440" role="img" aria-label={showAnswer ? tr(DEFECT[cls.name], lang) : 'Jalur visual'}>
    <text x={520} y={24} textAnchor="middle" className="sv-title">{lang === 'id' ? 'DILIHAT DARI ATAS · ANTERIOR DI ATAS · KIRI GAMBAR = KIRI PASIEN' : 'VIEWED FROM ABOVE · ANTERIOR UP · LEFT OF IMAGE = PATIENT LEFT'}</text>
    <circle cx={440} cy={88} r={20} fill="#f3efe6" /><circle cx={600} cy={88} r={20} fill="#f3efe6" />
    {seg('optic-nerve-L', 'M440,108 L515,172')}{seg('optic-nerve-R', 'M600,108 L525,172')}
    <rect x={500} y={165} width={40} height={18} rx={6} fill="#26343e" />
    {seg('optic-tract-L', 'M510,182 L465,250')}{seg('optic-tract-R', 'M530,182 L575,250')}
    {seg('meyer-L', 'M465,250 C380,270 380,330 470,390')}{seg('parietal-L', 'M465,250 C450,300 460,350 480,392')}
    {seg('meyer-R', 'M575,250 C660,270 660,330 570,390')}{seg('parietal-R', 'M575,250 C590,300 580,350 560,392')}
    {seg('occipital-L', 'M470,390 L505,410')}{seg('occipital-R', 'M570,390 L535,410')}
    <Field eye="OS" cx={130} loss={loss} labels={labels} lang={lang} />
    <Field eye="OD" cx={910} loss={loss} labels={labels} lang={lang} />
    {(Object.entries(SITES) as [LesionSite, [number, number]][]).map(([id, [x, y]]) => <circle key={id} cx={x} cy={y} r={id === lesion ? 11 : 6} fill={id === lesion ? '#e8918a' : '#26343e'} stroke="#9fb2be" data-site={id} />)}
    {labels && <><text x={520} y={160} textAnchor="middle" className="sv-small">{lang === 'id' ? 'kiasma' : 'chiasm'}</text><text x={520} y={432} textAnchor="middle" className="sv-small">{lang === 'id' ? 'korteks oksipital (V1)' : 'occipital cortex (V1)'}</text>
      <text x={350} y={320} textAnchor="end" className="sv-small">Meyer</text><text x={690} y={320} className="sv-small">Meyer</text></>}
    {showAnswer && lesion !== 'none' && <text x={520} y={52} textAnchor="middle" className="sv-label">{tr(SITE_NAMES[lesion], lang)} → {tr(DEFECT[cls.name], lang)}{cls.side ? (lang === 'id' ? (cls.side === 'left' ? ' kiri' : ' kanan') : ` (${cls.side})`) : ''}</text>}
  </svg>;
}
function PathwayControls({ params, setParam, lang, step, revealed }: VisualProps) {
  if (step >= 1 && step <= 6 && !revealed) return <span className="readout">{lang === 'id' ? 'Tebak lokasi lesi dari pola lapang pandang, lalu buka jawaban.' : 'Guess the lesion site from the field pattern, then reveal.'}</span>;
  return <label className="tctl">{lang === 'id' ? 'Pilih lesi' : 'Choose lesion'}<select value={String(params.lesion)} onChange={e => setParam('lesion', e.target.value)}>{LESIONS.map(l => <option key={l} value={l}>{tr(SITE_NAMES[l], lang)}</option>)}</select></label>;
}
const quizStep = (n: number, lesion: LesionSite, answer: number, options: L10n[], reveal: L10n, claims: string[]) => ({
  id: `lesion-${lesion}`, title: { id: `Lesi misteri ${n}`, en: `Mystery lesion ${n}` }, body: { id: 'Baca pola lapang pandang kedua mata sebelum membuka jawaban.', en: 'Read both eyes’ field pattern before revealing.' }, claims, set: { lesion },
  prediction: { question: { id: 'Di mana lesinya?', en: 'Where is the lesion?' }, options, answer, reveal },
});
const O = (k: LesionSite) => SITE_NAMES[k];
export const pathwayScene: SceneDef = {
  id: 'visual-pathway', group: 'neuro',
  title: { id: 'Jalur visual: lokasi lesi dan pola lapang pandang', en: 'Visual pathway: lesion site and field pattern' }, short: { id: 'Jalur visual', en: 'Visual pathway' },
  objective: { id: 'Memprediksi pola lapang pandang dari lokasi lesi dan sebaliknya.', en: 'Predict the field pattern from the lesion site and vice versa.' },
  question: { id: 'Lesi traktus optikus kiri menyebabkan defek apa?', en: 'What does a left optic tract lesion cause?' },
  reveal: { id: 'Hemianopia homonim kanan: traktus membawa lapang pandang kontralateral kedua mata.', en: 'Right homonymous hemianopia: the tract carries the contralateral field of both eyes.' },
  misconception: { id: 'Lesi di belakang kiasma tidak menyebabkan kebutaan satu mata; defeknya homonim di kedua mata.', en: 'Lesions behind the chiasm do not blind one eye; the defect is homonymous in both eyes.' },
  representation: 'schematic', cue: { id: 'Skema rute serabut · lapang pandang digambar seperti dilihat pasien (OS kiri, OD kanan) · makula sparing tidak dimodelkan', en: 'Fibre-route schematic · fields drawn as seen by the patient (OS left, OD right) · macular sparing not modelled' },
  params: { lesion: { kind: 'enum', values: LESIONS, default: 'none' } },
  steps: [
    { id: 'conventions', title: { id: 'Konvensi dan persilangan', en: 'Conventions and crossing' }, body: { id: 'Serabut retina nasal menyilang di kiasma; traktus, radiasio, dan korteks membawa lapang pandang kontralateral. Pilih lesi untuk mencoba.', en: 'Nasal retinal fibres cross at the chiasm; tract, radiation and cortex carry the contralateral field. Choose a lesion to try.' }, claims: ['C-VP-001'], set: { lesion: 'none' } },
    quizStep(1, 'optic-nerve-R', 0, [O('optic-nerve-R'), O('chiasm'), O('optic-tract-R')], { id: 'N. optikus kanan: kehilangan seluruh lapang pandang OD saja (prakiasma).', en: 'Right optic nerve: loss of the whole OD field only (prechiasmal).' }, ['C-VP-001']),
    quizStep(2, 'chiasm', 1, [O('optic-tract-L'), O('chiasm'), O('occipital-R')], { id: 'Kiasma sentral: serabut nasal yang menyilang terputus → hemianopia bitemporal (mis. massa hipofisis di bawah kiasma).', en: 'Central chiasm: crossing nasal fibres interrupted → bitemporal hemianopia (e.g. a pituitary mass below the chiasm).' }, ['C-VP-001', 'C-VP-003']),
    quizStep(3, 'optic-tract-L', 2, [O('optic-nerve-L'), O('chiasm'), O('optic-tract-L')], { id: 'Traktus optikus kiri → hemianopia homonim kanan.', en: 'Left optic tract → right homonymous hemianopia.' }, ['C-VP-001']),
    quizStep(4, 'meyer-L', 0, [O('meyer-L'), O('parietal-L'), O('meyer-R')], { id: 'Loop Meyer kiri (lobus temporal) → kuadrantanopia superior homonim kanan.', en: 'Left Meyer loop (temporal lobe) → right homonymous superior quadrantanopia.' }, ['C-VP-002']),
    quizStep(5, 'parietal-L', 1, [O('meyer-L'), O('parietal-L'), O('parietal-R')], { id: 'Radiasio parietal kiri → kuadrantanopia inferior homonim kanan.', en: 'Left parietal radiation → right homonymous inferior quadrantanopia.' }, ['C-VP-002']),
    quizStep(6, 'occipital-R', 2, [O('optic-tract-L'), O('optic-nerve-R'), O('occipital-R')], { id: 'Korteks oksipital kanan → hemianopia homonim kiri (makula sparing tidak dimodelkan).', en: 'Right occipital cortex → left homonymous hemianopia (macular sparing not modelled).' }, ['C-VP-001', 'C-VP-002']),
  ],
  Visual: PathwayVisual, Controls: PathwayControls,
};

/* ───────────────────────── Ocular motility ───────────────────────── */
// Nine-gaze composite drawn as a clinical photo: patient faces the viewer, so
// the patient's right eye and right gaze appear on the viewer's LEFT.
function EyePair({ cx, cy, s, sel }: { cx: number; cy: number; s: ReturnType<typeof motility>; sel: boolean }) {
  const eye = (x0: number, e: ReturnType<typeof motility>['R']) => <g>
    <ellipse cx={x0} cy={cy} rx={36} ry={20} fill="#f3efe6" />
    <circle cx={x0 - e.x * 20} cy={cy - e.y * 12} r={11} fill="#6f8a63" />
    <circle cx={x0 - e.x * 20} cy={cy - e.y * 12} r={e.pupilDilated ? 7 : 4} fill="#0b0f12" />
    {e.ptosis && <path d={`M${x0 - 38},${cy - 6} Q${x0},${cy + 8} ${x0 + 38},${cy - 6} L${x0 + 38},${cy - 24} L${x0 - 38},${cy - 24} Z`} fill="#c99a83" />}
  </g>;
  return <g>{sel && <rect x={cx - 100} y={cy - 38} width={200} height={76} rx={10} fill="none" stroke="#ffd166" strokeWidth={2} />}{eye(cx - 48, s.R)}{eye(cx + 48, s.L)}</g>;
}
function MotilityVisual({ params, labels, lang }: VisualProps) {
  const palsy = String(params.palsy) as Palsy, side = String(params.side) as Side;
  const tilt = String(params.tilt) as 'none' | Side;
  const sel = String(params.gaze);
  return <svg viewBox="0 0 1040 440" role="img" aria-label="Sembilan arah pandang">
    <text x={520} y={22} textAnchor="middle" className="sv-title">{lang === 'id' ? 'MENGHADAP PASIEN · MATA KANAN PASIEN DI KIRI GAMBAR' : 'FACING THE PATIENT · PATIENT RIGHT EYE ON IMAGE LEFT'}</text>
    {NINE_GAZES.map(g => {
      const s = motility({ palsy, side, gaze: g, headTilt: tilt, pupilInvolved: Boolean(params.pupil) });
      const cx = 520 - g.x * 260, cy = 220 - g.y * 140;
      return <g key={`${g.x},${g.y}`}><EyePair cx={cx} cy={cy} s={s} sel={sel === `${g.x},${g.y}`} />
        {labels && g.x === 0 && g.y === 0 && <text x={cx} y={cy + 52} textAnchor="middle" className="sv-small">{lang === 'id' ? 'primer' : 'primary'}</text>}</g>;
    })}
    {labels && <><text x={130} y={430} textAnchor="middle" className="sv-small">{lang === 'id' ? '← pandang ke kanan pasien' : '← gaze to patient right'}</text><text x={910} y={430} textAnchor="middle" className="sv-small">{lang === 'id' ? 'pandang ke kiri pasien →' : 'gaze to patient left →'}</text></>}
    {palsy === 'cn4' && tilt !== 'none' && labels && <text x={520} y={430} textAnchor="middle" className="sv-small sv-warn">{lang === 'id' ? `Kepala miring ke ${tilt === 'R' ? 'kanan' : 'kiri'}` : `Head tilted ${tilt === 'R' ? 'right' : 'left'}`}</text>}
  </svg>;
}
function MotilityControls({ params, setParam, lang }: VisualProps) {
  const id = lang === 'id';
  return <>
    <label className="tctl">{id ? 'Palsi' : 'Palsy'}<select value={String(params.palsy)} onChange={e => setParam('palsy', e.target.value)}><option value="none">{id ? 'Tidak ada' : 'None'}</option><option value="cn3">CN III</option><option value="cn4">CN IV</option><option value="cn6">CN VI</option></select></label>
    <label className="tctl">{id ? 'Sisi' : 'Side'}<select value={String(params.side)} onChange={e => setParam('side', e.target.value)}><option value="R">{id ? 'Kanan' : 'Right'}</option><option value="L">{id ? 'Kiri' : 'Left'}</option></select></label>
    {params.palsy === 'cn4' && <label className="tctl">{id ? 'Kepala miring' : 'Head tilt'}<select value={String(params.tilt)} onChange={e => setParam('tilt', e.target.value)}><option value="none">{id ? 'Tegak' : 'Upright'}</option><option value="R">{id ? 'Ke kanan' : 'Right'}</option><option value="L">{id ? 'Ke kiri' : 'Left'}</option></select></label>}
    {params.palsy === 'cn3' && <label className="tctl"><span><input type="checkbox" checked={Boolean(params.pupil)} onChange={e => setParam('pupil', e.target.checked)} /> {id ? 'Pupil terlibat' : 'Pupil involved'}</span></label>}
    <label className="tctl">{id ? 'Sorot arah pandang' : 'Highlight gaze'}<select value={String(params.gaze)} onChange={e => setParam('gaze', e.target.value)}>{NINE_GAZES.map(g => <option key={`${g.x},${g.y}`} value={`${g.x},${g.y}`}>{`${g.y > 0 ? (id ? 'atas' : 'up') : g.y < 0 ? (id ? 'bawah' : 'down') : ''} ${g.x > 0 ? (id ? 'kanan' : 'right') : g.x < 0 ? (id ? 'kiri' : 'left') : ''}`.trim() || (id ? 'primer' : 'primary')}</option>)}</select></label>
  </>;
}
const GAZE_VALUES = NINE_GAZES.map(g => `${g.x},${g.y}`);
export const motilityScene: SceneDef = {
  id: 'motility', group: 'neuro',
  title: { id: 'Motilitas: sembilan arah pandang dan palsi saraf', en: 'Motility: nine gaze positions and nerve palsies' }, short: { id: 'Motilitas', en: 'Motility' },
  objective: { id: 'Mengenali pola palsi CN III, IV, VI dari posisi mata pada sembilan arah pandang.', en: 'Recognise CN III, IV and VI palsy patterns across the nine gaze positions.' },
  question: { id: 'Palsi CN VI kanan: di arah mana diplopia horizontal paling besar?', en: 'Right CN VI palsy: in which gaze is horizontal diplopia largest?' },
  reveal: { id: 'Saat melihat ke kanan (sisi yang sakit).', en: 'Looking right (toward the affected side).' },
  misconception: { id: 'Pada palsi CN IV, kepala justru dimiringkan menjauhi sisi yang sakit; memiringkan ke sisi yang sakit memperberat hipertropia.', en: 'In CN IV palsy the head tilts away from the affected side; tilting toward it worsens the hypertropia.' },
  representation: 'schematic', cue: { id: 'Skematik kualitatif · besar deviasi ilustratif · tampilan menghadap pasien', en: 'Qualitative schematic · deviation size illustrative · view facing the patient' },
  params: { palsy: { kind: 'enum', values: ['none', 'cn3', 'cn4', 'cn6'], default: 'none' }, side: { kind: 'enum', values: ['R', 'L'], default: 'R' }, tilt: { kind: 'enum', values: ['none', 'R', 'L'], default: 'none' }, pupil: { kind: 'bool', default: false }, gaze: { kind: 'enum', values: GAZE_VALUES, default: '0,0' } },
  steps: [
    { id: 'nine-gaze', title: { id: 'Sembilan arah pandang', en: 'Nine gaze positions' }, body: { id: 'Primer, empat sekunder, dan empat tersier (uji huruf H). Kedua mata bergerak bersama.', en: 'Primary, four secondary and four tertiary positions (the H test). Both eyes move together.' }, claims: ['C-MOT-001', 'C-EOM-003'], set: { palsy: 'none', side: 'R', tilt: 'none', pupil: false, gaze: '0,0' } },
    { id: 'cn6', title: { id: 'Palsi CN VI kanan', en: 'Right CN VI palsy' }, body: { id: 'Rektus lateral kanan lemah: abduksi kanan terbatas, esotropia.', en: 'Right lateral rectus weak: limited right abduction, esotropia.' }, claims: ['C-MOT-002', 'C-EOM-002'], set: { palsy: 'cn6', side: 'R', tilt: 'none', pupil: false, gaze: '0,0' },
      prediction: { question: { id: 'Di arah mana deviasi paling besar?', en: 'In which gaze is the deviation largest?' }, options: [{ id: 'Ke kanan', en: 'Right' }, { id: 'Ke kiri', en: 'Left' }, { id: 'Ke atas', en: 'Up' }], answer: 0, reveal: { id: 'Ke kanan (sisi yang sakit); diplopia horizontal sering lebih berat saat melihat jauh.', en: 'Right (affected side); horizontal diplopia is often worse at distance.' } } },
    { id: 'cn3', title: { id: 'Palsi CN III kanan', en: 'Right CN III palsy' }, body: { id: 'Ptosis; mata kanan ke bawah-luar karena rektus lateral dan oblik superior tidak terlawan. Aktifkan "pupil terlibat".', en: 'Ptosis; right eye down and out as lateral rectus and superior oblique are unopposed. Turn on "pupil involved".' }, claims: ['C-MOT-003', 'C-PUPIL-003'], set: { palsy: 'cn3', side: 'R', tilt: 'none', pupil: false, gaze: '0,0' } },
    { id: 'cn4', title: { id: 'Palsi CN IV kanan', en: 'Right CN IV palsy' }, body: { id: 'Hipertropia kanan. Ubah arah pandang dan kemiringan kepala (uji Bielschowsky).', en: 'Right hypertropia. Change gaze and head tilt (Bielschowsky test).' }, claims: ['C-MOT-004', 'C-EOM-003'], set: { palsy: 'cn4', side: 'R', tilt: 'none', pupil: false, gaze: '0,0' },
      prediction: { question: { id: 'Kemiringan kepala mana yang memperberat hipertropia kanan?', en: 'Which head tilt worsens the right hypertropia?' }, options: [{ id: 'Ke kanan', en: 'Right' }, { id: 'Ke kiri', en: 'Left' }], answer: 0, reveal: { id: 'Ke kanan (sisi yang sama); hipertropia juga bertambah saat melihat ke kiri.', en: 'Right (same side); the hypertropia also increases in left gaze.' } } },
    { id: 'mirror', title: { id: 'Sisi kiri: cermin', en: 'Left side: mirror image' }, body: { id: 'Palsi CN IV kiri dengan kepala miring ke kiri: pola tercermin.', en: 'Left CN IV palsy with head tilted left: the pattern mirrors.' }, claims: ['C-MOT-004'], set: { palsy: 'cn4', side: 'L', tilt: 'L', pupil: false, gaze: '0,0' } },
  ],
  Visual: MotilityVisual, Controls: MotilityControls,
};
