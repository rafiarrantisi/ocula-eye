'use client';
import { pupilResponse, swingingFlashlight, pupilDiameterMm, type PupilLesion } from '../../../lib/domain/neuro/pupil';
import { validateAqueousInput, evaluateAqueous } from '../../../lib/domain/simulation/aqueous';
import type { SceneDef, VisualProps, L10n } from '../types';
import { tr } from '../types';

const Arrow = () => <defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#7ed3e8" /></marker></defs>;
const L = (props: { x: number; y: number; t: L10n; lang: VisualProps['lang']; show: boolean; anchor?: 'start' | 'middle' | 'end'; small?: boolean }) =>
  props.show ? <text x={props.x} y={props.y} textAnchor={props.anchor ?? 'start'} className={props.small ? 'sv-small' : 'sv-label'}>{tr(props.t, props.lang)}</text> : null;

/* ───────────────────────── Tear film ───────────────────────── */
function TearVisual({ step, params, labels, lang, phase }: VisualProps) {
  const deficient = params.lipid === 'deficient';
  const thin = deficient ? 0.55 + 0.45 * (1 - phase) : 1;
  const evap = deficient ? 9 : 3;
  return <svg viewBox="0 0 1000 440" role="img" aria-label="Film air mata skematik"><Arrow />
    <rect x={120} y={300} width={760} height={90} fill="#d9a98f" opacity={0.75} />
    <rect x={120} y={290} width={760} height={10} fill="#c7d9b5" />
    <rect x={120} y={300 - 150 * thin} width={760} height={140 * thin} fill="#7cc6dc" opacity={0.35} />
    <rect x={120} y={300 - 150 * thin - 8} width={760} height={deficient ? 3 : 8} fill="#f3d27a" opacity={0.95} />
    {step >= 1 && Array.from({ length: evap }, (_, i) => { const x = 160 + i * (700 / evap); const y = 120 - ((phase * 80 + i * 17) % 80); return <path key={i} d={`M${x},${300 - 150 * thin - 12} L${x},${y}`} className="sv-flow" opacity={0.75} />; })}
    {step >= 2 && <path d="M880,250 C930,250 940,320 960,380" className="sv-flow" />}
    <L x={890} y={300 - 150 * thin - 2} t={{ id: 'Lapisan lipid (50–100 nm)', en: 'Lipid layer (50–100 nm)' }} lang={lang} show={labels} />
    <L x={890} y={240} t={{ id: 'Lapisan aqueous', en: 'Aqueous layer' }} lang={lang} show={labels} />
    <L x={890} y={292} t={{ id: 'Mucin + glikokaliks', en: 'Mucin + glycocalyx' }} lang={lang} show={labels} small />
    <L x={890} y={350} t={{ id: 'Epitel kornea', en: 'Corneal epithelium' }} lang={lang} show={labels} />
    {step >= 1 && <L x={500} y={50} anchor="middle" t={deficient ? { id: 'Lipid kurang → penguapan lebih cepat', en: 'Lipid deficient → faster evaporation' } : { id: 'Lipid normal memperlambat penguapan', en: 'Normal lipid slows evaporation' }} lang={lang} show={labels} />}
    {step >= 2 && <L x={960} y={405} anchor="end" t={{ id: 'ke punkta → duktus nasolakrimal', en: 'to puncta → nasolacrimal duct' }} lang={lang} show={labels} small />}
  </svg>;
}
function TearControls({ params, setParam, lang }: VisualProps) {
  return <label className="tctl">{lang === 'id' ? 'Lapisan lipid' : 'Lipid layer'}<select value={String(params.lipid)} onChange={e => setParam('lipid', e.target.value)}><option value="normal">{lang === 'id' ? 'Normal' : 'Normal'}</option><option value="deficient">{lang === 'id' ? 'Kurang (ilustratif)' : 'Deficient (illustrative)'}</option></select></label>;
}
export const tearScene: SceneDef = {
  id: 'tear-film', group: 'physiology', animated: true,
  title: { id: 'Film air mata: lapisan dan penguapan', en: 'Tear film: layers and evaporation' }, short: { id: 'Film air mata', en: 'Tear film' },
  objective: { id: 'Menghubungkan tiga lapisan film air mata dengan fungsinya.', en: 'Link the three tear-film layers to their functions.' },
  question: { id: 'Apa akibat lapisan lipid yang kurang?', en: 'What follows from a deficient lipid layer?' },
  reveal: { id: 'Penguapan lebih cepat sehingga film menipis lebih cepat.', en: 'Faster evaporation, so the film thins sooner.' },
  misconception: { id: 'Air mata bukan sekadar air: mucin melekatkan lapisan aqueous ke epitel hidrofobik.', en: 'Tears are not just water: mucins anchor the aqueous layer to the hydrophobic epithelium.' },
  representation: 'qualitative-animation', cue: { id: 'Skematik kualitatif · ketebalan tidak berskala · waktu animasi ilustratif', en: 'Qualitative schematic · thickness not to scale · animation timing illustrative' },
  params: { lipid: { kind: 'enum', values: ['normal', 'deficient'], default: 'normal' } },
  steps: [
    { id: 'layers', title: { id: 'Tiga lapisan', en: 'Three layers' }, body: { id: 'Mucin di dalam, aqueous di tengah, lipid tipis di luar; dalam praktik lapisan saling bercampur.', en: 'Mucin inside, aqueous in the middle, a thin lipid layer outside; in practice the layers mix.' }, claims: ['C-TEAR-001'], set: { lipid: 'normal' } },
    { id: 'evaporation', title: { id: 'Lipid dan penguapan', en: 'Lipid and evaporation' }, body: { id: 'Ganti lapisan lipid menjadi kurang dan jalankan animasi.', en: 'Switch the lipid layer to deficient and play.' }, claims: ['C-TEAR-002'], set: { lipid: 'deficient' },
      prediction: { question: { id: 'Bila lipid berkurang, film air mata akan…', en: 'With less lipid the tear film will…' }, options: [{ id: 'Menipis lebih cepat', en: 'Thin faster' }, { id: 'Lebih stabil', en: 'Be more stable' }], answer: 0, reveal: { id: 'Menipis lebih cepat: lapisan lipid menunda penguapan. Laju animasi bukan waktu klinis.', en: 'Thins faster: the lipid layer delays evaporation. Animation speed is not a clinical time.' } } },
    { id: 'drainage', title: { id: 'Ke mana air mata pergi', en: 'Where tears go' }, body: { id: 'Air mata menguap atau dialirkan lewat punkta ke kanalikuli, sakus, dan duktus nasolakrimal (lihat atlas orbita).', en: 'Tears evaporate or drain via the puncta to canaliculi, sac and nasolacrimal duct (see orbital atlas).' }, claims: ['C-TEAR-002', 'C-ORBIT-001'], set: { lipid: 'normal' } },
  ],
  Visual: TearVisual, Controls: TearControls,
};

/* ───────────────────────── Pupillary light reflex ───────────────────────── */
function Eye({ cx, d, lit, label }: { cx: number; d: number; lit: boolean; label: string }) {
  return <g><ellipse cx={cx} cy={110} rx={110} ry={62} fill="#f3efe6" stroke="#a9b6bf" /><circle cx={cx} cy={110} r={48} fill="#6f8a63" /><circle cx={cx} cy={110} r={d * 6.5} fill="#0b0f12" />
    {lit && <circle cx={cx} cy={110} r={58} fill="none" stroke="#ffd166" strokeWidth={4} strokeDasharray="6 6" />}<text x={cx} y={195} textAnchor="middle" className="sv-small">{label}</text></g>;
}
function PupilVisual({ params, labels, lang, phase, step }: VisualProps) {
  const lesion = String(params.lesion) as PupilLesion;
  const swing = step === 4;
  const light = swing ? (phase < 0.5 ? 'R' : 'L') : (String(params.light) as 'none' | 'R' | 'L');
  const out = pupilResponse({ light, lesion, severity: Number(params.sev) });
  const on = (v: number) => (v > 0.01 ? '#ffd166' : '#3a4d5a');
  const aff = (side: 'R' | 'L') => (light === side ? on(out.afferentDrive) : '#3a4d5a');
  // Patient faces the viewer: patient's right eye is on the viewer's left.
  return <svg viewBox="0 0 1000 440" role="img" aria-label="Refleks cahaya pupil">
    <Eye cx={270} d={pupilDiameterMm(out.R)} lit={light === 'R'} label={lang === 'id' ? 'Mata KANAN pasien (OD)' : "Patient's RIGHT eye (OD)"} />
    <Eye cx={730} d={pupilDiameterMm(out.L)} lit={light === 'L'} label={lang === 'id' ? 'Mata KIRI pasien (OS)' : "Patient's LEFT eye (OS)"} />
    <path d="M270,175 L470,300" stroke={aff('R')} strokeWidth={5} /><path d="M730,175 L530,300" stroke={aff('L')} strokeWidth={5} />
    <circle cx={430} cy={330} r={16} fill={on(out.afferentDrive)} /><circle cx={570} cy={330} r={16} fill={on(out.afferentDrive)} />
    <path d="M430,330 L570,330 M430,330 L470,390 M570,330 L530,390" stroke={on(out.afferentDrive)} strokeWidth={3} />
    <rect x={455} y={380} width={30} height={22} fill={on(out.afferentDrive)} /><rect x={515} y={380} width={30} height={22} fill={on(out.afferentDrive)} />
    <path d="M470,402 C380,420 260,360 250,200" stroke={on(out.R)} strokeWidth={4} fill="none" strokeDasharray={lesion === 'cn3-R' ? '3 9' : undefined} />
    <path d="M530,402 C620,420 740,360 750,200" stroke={on(out.L)} strokeWidth={4} fill="none" strokeDasharray={lesion === 'cn3-L' ? '3 9' : undefined} />
    {lesion.startsWith('optic') && <text x={lesion === 'optic-R' ? 360 : 640} y={235} textAnchor="middle" fontSize={30} fill="#e8918a">✕</text>}
    {lesion.startsWith('cn3') && <text x={lesion === 'cn3-R' ? 300 : 700} y={330} textAnchor="middle" fontSize={30} fill="#e8918a">✕</text>}
    {labels && <g>
      <text x={500} y={30} textAnchor="middle" className="sv-title">{lang === 'id' ? 'TAMPILAN MENGHADAP PASIEN' : 'VIEW FACING THE PATIENT'}</text>
      <text x={380} y={250} className="sv-small" textAnchor="end">{lang === 'id' ? 'aferen: N. optikus' : 'afferent: optic nerve'}</text>
      <text x={500} y={322} className="sv-small" textAnchor="middle">{lang === 'id' ? 'pretektal (bilateral)' : 'pretectal (bilateral)'}</text>
      <text x={500} y={428} className="sv-small" textAnchor="middle">Edinger-Westphal</text>
      <text x={210} y={330} className="sv-small" textAnchor="end">{lang === 'id' ? 'eferen: CN III → gg. siliaris' : 'efferent: CN III → ciliary ggl.'}</text>
    </g>}
  </svg>;
}
function PupilControls({ params, setParam, lang, step }: VisualProps) {
  const id = lang === 'id';
  const sw = swingingFlashlight(String(params.lesion) as PupilLesion, Number(params.sev));
  return <>
    {step !== 4 && <label className="tctl">{id ? 'Cahaya' : 'Light'}<select value={String(params.light)} onChange={e => setParam('light', e.target.value)}><option value="none">{id ? 'Gelap' : 'Dark'}</option><option value="R">{id ? 'Ke mata kanan' : 'Right eye'}</option><option value="L">{id ? 'Ke mata kiri' : 'Left eye'}</option></select></label>}
    <label className="tctl">{id ? 'Lesi' : 'Lesion'}<select value={String(params.lesion)} onChange={e => setParam('lesion', e.target.value)}>
      <option value="none">{id ? 'Tidak ada' : 'None'}</option><option value="optic-R">{id ? 'N. optikus kanan' : 'Right optic nerve'}</option><option value="optic-L">{id ? 'N. optikus kiri' : 'Left optic nerve'}</option><option value="cn3-R">{id ? 'CN III kanan (eferen)' : 'Right CN III (efferent)'}</option><option value="cn3-L">{id ? 'CN III kiri (eferen)' : 'Left CN III (efferent)'}</option></select></label>
    <label className="tctl">{id ? 'Derajat lesi' : 'Lesion severity'} <output>{Math.round(Number(params.sev) * 100)}%</output><input type="range" min={0} max={1} step={0.1} value={Number(params.sev)} onChange={e => setParam('sev', Number(e.target.value))} /></label>
    <div className="readout">{id ? 'Senter berayun' : 'Swinging flashlight'}: <b>{sw.rapd ? `RAPD ${sw.rapd === 'R' ? (id ? 'kanan' : 'right') : (id ? 'kiri' : 'left')}` : (id ? 'tidak ada RAPD' : 'no RAPD')}</b></div>
  </>;
}
export const pupilScene: SceneDef = {
  id: 'pupil-reflex', group: 'physiology', animated: true,
  title: { id: 'Refleks cahaya pupil: langsung, konsensual, RAPD', en: 'Pupillary light reflex: direct, consensual, RAPD' }, short: { id: 'Refleks pupil', en: 'Pupil reflex' },
  objective: { id: 'Memisahkan defek aferen dan eferen dari respons kedua pupil.', en: 'Separate afferent from efferent defects using both pupils.' },
  question: { id: 'Cahaya ke mata dengan neuropati optik: apa yang terjadi pada kedua pupil?', en: 'Light into an eye with optic neuropathy: what do both pupils do?' },
  reveal: { id: 'Keduanya konstriksi lebih lemah (dorongan aferen turun); anisokoria tidak terjadi karena eferen utuh.', en: 'Both constrict less (afferent drive falls); no anisocoria because the efferent limb is intact.' },
  misconception: { id: 'RAPD tidak membuat pupil yang sakit lebih besar saat istirahat; kedua pupil tetap sama besar.', en: 'An RAPD does not make the affected pupil larger at rest; both pupils stay equal.' },
  representation: 'schematic', cue: { id: 'Skematik jalur · diameter pupil ilustratif (6→3 mm) · tampilan menghadap pasien', en: 'Pathway schematic · illustrative pupil size (6→3 mm) · view facing the patient' },
  params: { light: { kind: 'enum', values: ['none', 'R', 'L'], default: 'none' }, lesion: { kind: 'enum', values: ['none', 'optic-R', 'optic-L', 'cn3-R', 'cn3-L'], default: 'none' }, sev: { kind: 'number', min: 0, max: 1, step: 0.1, default: 1 } },
  steps: [
    { id: 'dark', title: { id: 'Gelap', en: 'Dark' }, body: { id: 'Kedua pupil lebar dan sama besar.', en: 'Both pupils are large and equal.' }, claims: ['C-PUPIL-001'], set: { light: 'none', lesion: 'none', sev: 1 } },
    { id: 'direct-consensual', title: { id: 'Langsung dan konsensual', en: 'Direct and consensual' }, body: { id: 'Cahaya ke mata kanan saja.', en: 'Light into the right eye only.' }, claims: ['C-PUPIL-001'], set: { light: 'R', lesion: 'none', sev: 1 },
      prediction: { question: { id: 'Apakah pupil kiri ikut mengecil?', en: 'Does the left pupil constrict too?' }, options: [{ id: 'Ya', en: 'Yes' }, { id: 'Tidak', en: 'No' }], answer: 0, reveal: { id: 'Ya: tiap area pretektal mempersarafi kedua nukleus Edinger-Westphal, sehingga ada respons konsensual.', en: 'Yes: each pretectal area drives both Edinger-Westphal nuclei, giving a consensual response.' } } },
    { id: 'afferent-lesion', title: { id: 'Lesi aferen total', en: 'Complete afferent lesion' }, body: { id: 'N. optikus kanan terputus total; cahaya ke kanan lalu ke kiri.', en: 'Right optic nerve fully cut; light right, then left.' }, claims: ['C-PUPIL-001', 'C-PUPIL-002'], set: { light: 'R', lesion: 'optic-R', sev: 1 },
      prediction: { question: { id: 'Cahaya ke mata kiri (sehat): pupil kanan…', en: 'Light into the healthy left eye: the right pupil…' }, options: [{ id: 'Mengecil (konsensual)', en: 'Constricts (consensual)' }, { id: 'Tetap lebar', en: 'Stays large' }], answer: 0, reveal: { id: 'Mengecil: eferen kanan utuh, jadi respons konsensual dari mata kiri tetap ada.', en: 'Constricts: the right efferent limb is intact, so the consensual response from the left eye remains.' } } },
    { id: 'efferent-lesion', title: { id: 'Lesi eferen (CN III)', en: 'Efferent lesion (CN III)' }, body: { id: 'CN III kanan terganggu; cahaya ke mata kanan.', en: 'Right CN III impaired; light into the right eye.' }, claims: ['C-PUPIL-001', 'C-PUPIL-003'], set: { light: 'R', lesion: 'cn3-R', sev: 1 },
      prediction: { question: { id: 'Pupil mana yang mengecil?', en: 'Which pupil constricts?' }, options: [{ id: 'Kanan', en: 'Right' }, { id: 'Kiri', en: 'Left' }, { id: 'Keduanya', en: 'Both' }], answer: 1, reveal: { id: 'Hanya kiri: aferen kanan masih membawa sinyal, tetapi sfingter kanan tidak menerima eferen → anisokoria.', en: 'Only the left: the right afferent still signals, but the right sphincter loses its efferent → anisocoria.' } } },
    { id: 'swinging', title: { id: 'Uji senter berayun (RAPD)', en: 'Swinging flashlight (RAPD)' }, body: { id: 'Lesi parsial N. optikus kanan (60%). Putar animasi: cahaya berpindah kanan ↔ kiri.', en: 'Partial right optic nerve lesion (60%). Play: the light swings right ↔ left.' }, claims: ['C-PUPIL-002'], set: { lesion: 'optic-R', sev: 0.6 },
      prediction: { question: { id: 'Saat cahaya pindah dari kiri ke kanan, kedua pupil…', en: 'As the light swings from left to right, both pupils…' }, options: [{ id: 'Melebar', en: 'Dilate' }, { id: 'Mengecil', en: 'Constrict' }], answer: 0, reveal: { id: 'Melebar: dorongan aferen dari mata kanan lebih lemah, jadi konstriksi berkurang pada kedua mata (RAPD kanan).', en: 'Dilate: afferent drive from the right eye is weaker, so constriction falls in both eyes (right RAPD).' } } },
  ],
  Visual: PupilVisual, Controls: PupilControls,
};

/* ───────────────────────── Phototransduction ───────────────────────── */
function PhotoVisual({ step, labels, lang, phase }: VisualProps) {
  const light = step >= 1;
  const cgmpHigh = step < 3;
  const channelsOpen = step < 3;
  const potential = step >= 3 ? { id: 'lebih negatif (hiperpolarisasi)', en: 'more negative (hyperpolarised)' } : { id: '≈ −40 mV (terdepolarisasi relatif)', en: '≈ −40 mV (relatively depolarised)' };
  return <svg viewBox="0 0 1000 440" role="img" aria-label="Fototransduksi skematik">
    <rect x={120} y={80} width={360} height={280} rx={30} fill="#1d2b35" stroke="#4b5f6c" />
    {Array.from({ length: 6 }, (_, i) => <rect key={i} x={150} y={105 + i * 42} width={300} height={16} rx={8} fill="#7a5c8c" opacity={0.8} />)}
    {light && <path d={`M40,${120 + phase * 10} L${150 + 120 * Math.min(1, step / 2)},150`} stroke="#ffd166" strokeWidth={3} strokeDasharray="8 6" />}
    <rect x={480} y={200} width={26} height={60} fill={channelsOpen ? '#7ed3e8' : '#3a4d5a'} />
    {channelsOpen && Array.from({ length: 4 }, (_, i) => <circle key={i} cx={560 - ((phase * 120 + i * 30) % 120)} cy={218 + (i % 2) * 22} r={6} fill="#7ed3e8" />)}
    <rect x={600} y={150} width={160} height={160} rx={18} fill="#1d2b35" stroke="#4b5f6c" />
    <rect x={800} y={200} width={140} height={60} rx={10} fill="#1d2b35" stroke="#4b5f6c" />
    {Array.from({ length: step >= 4 ? 2 : 7 }, (_, i) => <circle key={i} cx={780 + ((phase * 40 + i * 9) % 40)} cy={210 + i * 6} r={4} fill="#9fd3bd" />)}
    <rect x={160} y={380} width={300} height={14} rx={7} fill="#26343e" /><rect x={160} y={380} width={cgmpHigh ? 260 : 70} height={14} rx={7} fill="#9fd3bd" />
    {labels && <g>
      <text x={300} y={70} textAnchor="middle" className="sv-label">{lang === 'id' ? 'Segmen luar (diskus + rodopsin)' : 'Outer segment (discs + rhodopsin)'}</text>
      <text x={493} y={190} textAnchor="middle" className="sv-small">{lang === 'id' ? 'kanal CNG' : 'CNG channel'}</text>
      <text x={560} y={190} className="sv-small">Na⁺/Ca²⁺</text>
      <text x={680} y={140} textAnchor="middle" className="sv-small">{lang === 'id' ? 'Potensial membran' : 'Membrane potential'}</text>
      <text x={680} y={235} textAnchor="middle" className="sv-label">{tr(potential, lang)}</text>
      <text x={870} y={190} textAnchor="middle" className="sv-small">{lang === 'id' ? 'Sinaps: glutamat' : 'Synapse: glutamate'}</text>
      <text x={160} y={372} className="sv-small">cGMP {cgmpHigh ? (lang === 'id' ? 'tinggi' : 'high') : (lang === 'id' ? 'turun' : 'falls')}</text>
      {step >= 1 && <text x={300} y={420} textAnchor="middle" className="sv-small">{step === 1 ? (lang === 'id' ? 'Foton: 11-cis → all-trans retinal' : 'Photon: 11-cis → all-trans retinal') : step === 2 ? (lang === 'id' ? 'Transducin → fosfodiesterase aktif' : 'Transducin → phosphodiesterase active') : (lang === 'id' ? 'PDE menghidrolisis cGMP' : 'PDE hydrolyses cGMP')}</text>}
    </g>}
  </svg>;
}
export const photoScene: SceneDef = {
  id: 'phototransduction', group: 'physiology', animated: true,
  title: { id: 'Fototransduksi: cahaya membuat hiperpolarisasi', en: 'Phototransduction: light hyperpolarises' }, short: { id: 'Foto\u00adtransduksi', en: 'Photo\u00adtransduction' },
  objective: { id: 'Menjelaskan mengapa cahaya mengurangi pelepasan glutamat fotoreseptor.', en: 'Explain why light reduces photoreceptor glutamate release.' },
  question: { id: 'Cahaya membuat fotoreseptor depolarisasi atau hiperpolarisasi?', en: 'Does light depolarise or hyperpolarise photoreceptors?' },
  reveal: { id: 'Hiperpolarisasi: cGMP turun, kanal menutup, pelepasan glutamat berkurang.', en: 'Hyperpolarise: cGMP falls, channels close, glutamate release drops.' },
  misconception: { id: 'Fotoreseptor tidak "menyala" saat terkena cahaya; sinyalnya justru berkurang.', en: 'Photoreceptors do not "fire" in light; their output falls.' },
  representation: 'qualitative-animation', cue: { id: 'Skematik kualitatif sel batang · tidak berskala · waktu ilustratif', en: 'Qualitative rod schematic · not to scale · timing illustrative' },
  params: {},
  steps: [
    { id: 'dark-current', title: { id: 'Arus gelap', en: 'Dark current' }, body: { id: 'Dalam gelap cGMP tinggi, kanal terbuka, sel relatif terdepolarisasi (±−40 mV) dan melepas banyak glutamat.', en: 'In darkness cGMP is high, channels open, the cell is relatively depolarised (~−40 mV) and releases much glutamate.' }, claims: ['C-PHOTO-001'] },
    { id: 'photon', title: { id: 'Foton diserap', en: 'Photon absorbed' }, body: { id: 'Retinal berubah dari 11-cis ke all-trans dan mengaktifkan rodopsin.', en: 'Retinal isomerises from 11-cis to all-trans, activating rhodopsin.' }, claims: ['C-PHOTO-002'] },
    { id: 'cascade', title: { id: 'Kaskade', en: 'Cascade' }, body: { id: 'Transducin mengaktifkan fosfodiesterase.', en: 'Transducin activates phosphodiesterase.' }, claims: ['C-PHOTO-002'],
      prediction: { question: { id: 'Apa yang terjadi pada membran setelah ini?', en: 'What happens to the membrane next?' }, options: [{ id: 'Depolarisasi', en: 'Depolarises' }, { id: 'Hiperpolarisasi', en: 'Hyperpolarises' }], answer: 1, reveal: { id: 'Hiperpolarisasi: cGMP dihidrolisis sehingga kanal CNG menutup.', en: 'Hyperpolarises: cGMP is hydrolysed so CNG channels close.' } } },
    { id: 'hyperpolarise', title: { id: 'Kanal menutup', en: 'Channels close' }, body: { id: 'cGMP turun, sebagian kanal menutup, membran hiperpolarisasi.', en: 'cGMP falls, some channels close, the membrane hyperpolarises.' }, claims: ['C-PHOTO-001', 'C-PHOTO-002'] },
    { id: 'less-glutamate', title: { id: 'Glutamat berkurang', en: 'Less glutamate' }, body: { id: 'Kanal Ca²⁺ sinaptik lebih sedikit terbuka; pelepasan transmiter turun.', en: 'Fewer synaptic Ca²⁺ channels open; transmitter release falls.' }, claims: ['C-PHOTO-003'] },
  ],
  Visual: PhotoVisual,
};

/* ───────────────────────── Retinal circuit ───────────────────────── */
function CircuitVisual({ step, labels, lang, phase }: VisualProps) {
  const col = (x: number, on: boolean) => <g key={x}>
    <rect x={x - 14} y={60} width={28} height={70} rx={10} fill="#7a5c8c" />
    <circle cx={x} cy={210} r={18} fill={step >= 2 ? (on ? '#9fd3bd' : '#e7c27d') : '#5d7a8a'} />
    <circle cx={x} cy={340} r={20} fill="#6b8fb5" />
    <path d={`M${x},130 L${x},192 M${x},228 L${x},320`} className="sv-flow" opacity={0.4 + 0.6 * ((phase * 2 + x / 300) % 1)} />
  </g>;
  return <svg viewBox="0 0 1000 440" role="img" aria-label="Sirkuit retina skematik"><Arrow />
    {[300, 500, 700].map((x, i) => col(x, i !== 2))}
    {step >= 1 && <g><rect x={260} y={160} width={480} height={14} rx={7} fill="#b07278" opacity={0.85} /><rect x={260} y={272} width={480} height={14} rx={7} fill="#c49a5e" opacity={0.85} /></g>}
    <rect x={0} y={400} width={1000} height={40} fill="#0b1117" />
    {labels && <g>
      <text x={790} y={100} className="sv-label">{lang === 'id' ? 'Fotoreseptor (batang/kerucut)' : 'Photoreceptors (rods/cones)'}</text>
      <text x={790} y={215} className="sv-label">{lang === 'id' ? 'Sel bipolar' : 'Bipolar cells'}{step >= 2 ? (lang === 'id' ? ' (ON hijau, OFF kuning)' : ' (ON green, OFF yellow)') : ''}</text>
      <text x={790} y={345} className="sv-label">{lang === 'id' ? 'Sel ganglion → N. optikus' : 'Ganglion cells → optic nerve'}</text>
      {step >= 1 && <><text x={250} y={168} textAnchor="end" className="sv-small">{lang === 'id' ? 'Horizontal (GABA ke bipolar)' : 'Horizontal (GABA onto bipolar)'}</text><text x={250} y={282} textAnchor="end" className="sv-small">{lang === 'id' ? 'Amakrin (hambat terminal bipolar)' : 'Amacrine (inhibit bipolar terminals)'}</text></>}
      <text x={500} y={425} textAnchor="middle" className="sv-small">{lang === 'id' ? 'Cahaya datang dari bawah (vitreus) melewati ganglion dan bipolar sebelum fotoreseptor' : 'Light enters from below (vitreous), crossing ganglion and bipolar cells before photoreceptors'}</text>
    </g>}
  </svg>;
}
export const circuitScene: SceneDef = {
  id: 'retinal-circuit', group: 'physiology', animated: true,
  title: { id: 'Sirkuit retina: jalur vertikal dan lateral', en: 'Retinal circuit: vertical and lateral paths' }, short: { id: 'Sirkuit retina', en: 'Retinal circuit' },
  objective: { id: 'Menelusuri sinyal fotoreseptor → bipolar → ganglion dan peran sel lateral.', en: 'Trace photoreceptor → bipolar → ganglion and the role of lateral cells.' },
  question: { id: 'Sel batang terhubung ke bipolar jenis apa?', en: 'Which bipolar type do rods connect to?' },
  reveal: { id: 'Hanya bipolar ON; kerucut memakai ON dan OFF.', en: 'Only ON bipolars; cones use both ON and OFF.' },
  misconception: { id: 'Sel ganglion bukan sekadar kabel: masukan bipolar sudah diolah oleh sel horizontal dan amakrin.', en: 'Ganglion cells are not mere cables: bipolar input is already shaped by horizontal and amacrine cells.' },
  representation: 'schematic', cue: { id: 'Skematik sirkuit · bukan susunan histologis berskala', en: 'Circuit schematic · not a scaled histological layout' },
  params: {},
  steps: [
    { id: 'vertical', title: { id: 'Jalur vertikal', en: 'Vertical pathway' }, body: { id: 'Fotoreseptor melepas glutamat ke bipolar; bipolar memberi masukan eksitatori ke ganglion.', en: 'Photoreceptors release glutamate onto bipolars; bipolars excite ganglion cells.' }, claims: ['C-RC-001'] },
    { id: 'lateral', title: { id: 'Jalur lateral', en: 'Lateral pathways' }, body: { id: 'Sel horizontal memberi masukan GABA ke bipolar; amakrin menghambat terminal bipolar di IPL.', en: 'Horizontal cells give GABA input to bipolars; amacrine cells inhibit bipolar terminals in the IPL.' }, claims: ['C-RC-001'] },
    { id: 'on-off', title: { id: 'ON dan OFF', en: 'ON and OFF' }, body: { id: 'Bipolar kerucut terdiri atas tipe ON dan OFF.', en: 'Cone bipolars come in ON and OFF types.' }, claims: ['C-RC-002'],
      prediction: { question: { id: 'Sel batang terhubung ke bipolar…', en: 'Rods connect to…' }, options: [{ id: 'ON saja', en: 'ON only' }, { id: 'OFF saja', en: 'OFF only' }, { id: 'ON dan OFF', en: 'ON and OFF' }], answer: 0, reveal: { id: 'ON saja (menurut NBK545310); kerucut membutuhkan ON dan OFF untuk detail dan warna.', en: 'ON only (per NBK545310); cones need both ON and OFF for detail and colour.' } } },
  ],
  Visual: CircuitVisual,
};

/* ───────────────────────── Aqueous steady state ───────────────────────── */
function AqVisual({ params, labels, lang, phase }: VisualProps) {
  const v = validateAqueousInput({ F: Number(params.F), C: Number(params.C), U: Number(params.U), Pv: 9 });
  const res = v.ok ? evaluateAqueous(v.state) : null;
  const ok = res && res.ok ? res.state : null;
  const w = (q: number) => 2 + q * 3;
  return <svg viewBox="0 0 1000 440" role="img" aria-label="Keseimbangan aqueous"><Arrow />
    <path d="M520,60 Q700,220 520,380" fill="none" stroke="#9fd8df" strokeWidth={6} />
    <ellipse cx={420} cy={220} rx={70} ry={120} fill="#e9dcb5" opacity={0.5} />
    <path d="M480,120 L560,170 M480,320 L560,270" stroke="#6f8a63" strokeWidth={10} />
    <path d="M330,90 L420,130" stroke="#b07278" strokeWidth={16} />
    {ok && <g>
      <path d={`M400,120 C470,140 490,190 520,215`} className="sv-flow" strokeWidth={w(Number(params.F))} strokeDashoffset={-phase * 40} strokeDasharray="10 8" />
      <path d="M560,200 C640,190 640,120 600,90" className="sv-flow" strokeWidth={w(ok.qConv)} />
      <path d="M560,240 C500,300 380,320 330,320" className="sv-flow" strokeWidth={w(ok.qU)} stroke="#d7aff8" />
    </g>}
    {labels && <g>
      <text x={300} y={80} className="sv-small" textAnchor="end">{lang === 'id' ? 'Badan siliaris (produksi F)' : 'Ciliary body (production F)'}</text>
      <text x={610} y={80} className="sv-small">{lang === 'id' ? 'TM → Schlemm (konvensional)' : 'TM → Schlemm (conventional)'}</text>
      <text x={320} y={345} className="sv-small" textAnchor="end">{lang === 'id' ? 'Uveosklera (U)' : 'Uveoscleral (U)'}</text>
    </g>}
    <g transform="translate(720 300)">
      {ok ? <><text className="sv-label" x={0} y={0}>{lang === 'id' ? 'TIO model' : 'Model IOP'}: {ok.IOP.toFixed(1)} mmHg</text>
        <text className="sv-small" x={0} y={22}>{lang === 'id' ? 'Konvensional' : 'Conventional'} {ok.qConv.toFixed(2)} · U {ok.qU.toFixed(2)} µL/min</text>
        <text className="sv-small" x={0} y={42}>{lang === 'id' ? 'Nilai hipotetis, bukan diagnosis' : 'Hypothetical values, not a diagnosis'}</text></>
        : <text className="sv-label sv-warn" x={0} y={0}>{lang === 'id' ? 'Input di luar domain: tidak dihitung' : 'Input outside domain: not computed'}</text>}
    </g>
  </svg>;
}
function AqControls({ params, setParam, lang }: VisualProps) {
  const r = (k: string, label: L10n, min: number, max: number, step: number, unit: string) => <label className="tctl" key={k}>{tr(label, lang)} <output>{Number(params[k]).toFixed(2)} {unit}</output><input type="range" min={min} max={max} step={step} value={Number(params[k])} onChange={e => setParam(k, Number(e.target.value))} /></label>;
  return <>{r('F', { id: 'Produksi F', en: 'Production F' }, 0.5, 4, 0.05, 'µL/min')}{r('C', { id: 'Fasilitas C', en: 'Facility C' }, 0.05, 0.5, 0.01, 'µL/min/mmHg')}{r('U', { id: 'Uveosklera U', en: 'Uveoscleral U' }, 0, 1.5, 0.05, 'µL/min')}</>;
}
export const aqueousScene: SceneDef = {
  id: 'aqueous-balance', group: 'physiology', animated: true,
  title: { id: 'Aqueous: produksi, aliran keluar, tekanan', en: 'Aqueous: production, outflow, pressure' }, short: { id: 'Aqueous', en: 'Aqueous' },
  objective: { id: 'Memprediksi arah perubahan TIO saat produksi atau fasilitas berubah (keadaan tunak).', en: 'Predict the direction of IOP change when production or facility changes (steady state).' },
  question: { id: 'Fasilitas trabekular turun separuh: TIO model naik atau turun?', en: 'Trabecular facility halves: does model IOP rise or fall?' },
  reveal: { id: 'Naik: P = (F − U)/C + Pv.', en: 'Rises: P = (F − U)/C + Pv.' },
  misconception: { id: 'Angka TIO model bukan prediksi pasien; model tunak tidak menggambarkan waktu.', en: 'The model IOP is not a patient prediction; a steady-state model has no time course.' },
  representation: 'quantitative-model', cue: { id: 'Goldmann tunak (Pv 9 mmHg) · animasi aliran ilustratif, tebal panah ∝ aliran model', en: 'Steady-state Goldmann (Pv 9 mmHg) · flow animation illustrative, arrow width ∝ model flow' },
  params: { F: { kind: 'number', min: 0.5, max: 4, step: 0.05, default: 2.5 }, C: { kind: 'number', min: 0.05, max: 0.5, step: 0.01, default: 0.3 }, U: { kind: 'number', min: 0, max: 1.5, step: 0.05, default: 0.5 } },
  steps: [
    { id: 'route', title: { id: 'Jalur aqueous', en: 'Aqueous route' }, body: { id: 'Dibentuk epitel siliaris (2–3 µL/menit), ke bilik posterior, melalui pupil, keluar lewat TM–Schlemm atau uveosklera.', en: 'Formed by ciliary epithelium (2–3 µL/min), into the posterior chamber, through the pupil, out via TM–Schlemm or uveoscleral routes.' }, claims: ['C-AQ-001', 'C-AQ-002'], set: { F: 2.5, C: 0.3, U: 0.5 } },
    { id: 'resistance', title: { id: 'Resistensi trabekular naik', en: 'Trabecular resistance rises' }, body: { id: 'Fasilitas C diturunkan dari 0,30 ke 0,15.', en: 'Facility C lowered from 0.30 to 0.15.' }, claims: ['C-AQ-003', 'C-GLC-001'], set: { F: 2.5, C: 0.15, U: 0.5 },
      prediction: { question: { id: 'TIO model akan…', en: 'Model IOP will…' }, options: [{ id: 'Naik', en: 'Rise' }, { id: 'Turun', en: 'Fall' }, { id: 'Tetap', en: 'Stay' }], answer: 0, reveal: { id: 'Naik dari 15,7 ke 22,3 mmHg pada model (nilai hipotetis).', en: 'Rises from 15.7 to 22.3 mmHg in the model (hypothetical values).' } } },
    { id: 'production', title: { id: 'Produksi diturunkan', en: 'Production lowered' }, body: { id: 'F diturunkan (prinsip penghambat produksi).', en: 'F lowered (principle of production-reducing drugs).' }, claims: ['C-AQ-003', 'C-DRUG-001'], set: { F: 1.8, C: 0.15, U: 0.5 } },
  ],
  Visual: AqVisual, Controls: AqControls,
};
