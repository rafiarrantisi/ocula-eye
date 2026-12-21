'use client';
import { solveEye, refraction, accommodationDemand, fmtD, N_VITREOUS, P_FRONT_MM, P_BACK_MM, EMMETROPIC_AXIAL_MM } from '../../../lib/domain/optics/eyeModel';
import type { SceneDef, VisualProps } from '../types';
import { tr } from '../types';

// Optical bench (GOAL 03): rays are drawn from the vergence model, never the
// other way round. Horizontal scale 17 px/mm inside the eye; vertical ray
// heights are exaggerated; object distance is not to scale (shown as text).
const X0 = 470, Y0 = 220, KX = 17, KY = 30;
const OBJECTS = ['inf', '6', '1', '0.5', '0.4', '0.33', '0.25'] as const;
const objM = (v: string) => (v === 'inf' ? null : Number(v));
const HEIGHTS = [-2.4, -1.2, 0, 1.2, 2.4];

function eyeInput(p: VisualProps['params']) {
  return {
    axialLengthMm: Number(p.al), accommodationD: Number(p.acc), objectDistanceM: objM(String(p.obj)),
    correction: p.corr ? { powerD: Number(p.lens), vertexMm: 12 } : null,
  };
}

function Rays({ p }: { p: VisualProps['params'] }) {
  const input = eyeInput(p);
  const r = solveEye(input);
  if (!r.ok) return null;
  const xP = X0 + P_FRONT_MM * KX, retinaX = X0 + input.axialLengthMm * KX;
  const zImgMm = (N_VITREOUS * 1000) / r.value.imageVergenceD; // from back principal plane
  const imgX = X0 + (P_BACK_MM + zImgMm) * KX;
  const paths: { d: string; dashed: boolean }[] = [];
  for (const hmm of HEIGHTS) {
    let hP = hmm, pre: [number, number][] = [];
    if (input.correction) {
      const lensX = X0 - 12 * KX;
      const v0 = input.objectDistanceM === null ? 0 : -1 / (input.objectDistanceM - 0.012);
      const v1 = v0 + input.correction.powerD;
      const hL = hmm;
      const s0 = (-hL * v0) / 1000, s1 = (-hL * v1) / 1000;
      const dist = 12 + P_FRONT_MM;
      hP = hL + s1 * dist;
      pre = [[20, Y0 - (hL - s0 * ((lensX - 20) / KX)) * KY], [lensX, Y0 - hL * KY], [xP, Y0 - hP * KY]];
    } else {
      const s = (-hP * r.value.vergenceAtEyeD) / 1000;
      pre = [[20, Y0 - (hP - s * ((xP - 20) / KX)) * KY], [xP, Y0 - hP * KY]];
    }
    const endX = Math.max(retinaX, Math.min(imgX, retinaX + 60));
    const yAt = (x: number) => Y0 - hP * (1 - (x - xP) / KX / zImgMm) * KY;
    const pts = [...pre, [retinaX, yAt(retinaX)]] as [number, number][];
    paths.push({ d: pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' '), dashed: false });
    if (endX > retinaX) paths.push({ d: `M${retinaX},${yAt(retinaX).toFixed(1)} L${endX.toFixed(1)},${yAt(endX).toFixed(1)}`, dashed: true });
  }
  return <g>
    {paths.map((p, i) => <path key={i} d={p.d} className="sv-ray" strokeDasharray={p.dashed ? '4 4' : undefined} opacity={p.dashed ? 0.6 : 1} />)}
    <circle cx={Math.min(imgX, 990)} cy={Y0} r={5} fill="#ff6b6b" />
  </g>;
}

function Visual(props: VisualProps) {
  const { params: p, labels, lang } = props;
  const al = Number(p.al), retinaX = X0 + al * KX, acc = Number(p.acc);
  const lensHalf = (1.8 + acc * 0.06) * KX; // illustrative thickening only
  const r = solveEye(eyeInput(p));
  const focus = r.ok ? r.value.focus : 'on-retina';
  const focusText = { 'on-retina': { id: 'Fokus di retina', en: 'Focus on retina' }, 'in-front': { id: 'Fokus di depan retina', en: 'Focus in front of retina' }, behind: { id: 'Fokus di belakang retina', en: 'Focus behind retina' } }[focus];
  const obj = String(p.obj);
  return (
    <svg viewBox="0 0 1000 440" role="img" aria-label={tr(focusText, lang)}>
      <line x1={10} y1={Y0} x2={995} y2={Y0} className="sv-axis" />
      <ellipse cx={(X0 + retinaX) / 2} cy={Y0} rx={(retinaX - X0) / 2} ry={12 * KX * 0.62} fill="#16222b" stroke="#4b5f6c" strokeWidth={2} />
      <path d={`M${X0 + 8},${Y0 - 120} Q${X0 - 14},${Y0} ${X0 + 8},${Y0 + 120}`} fill="none" stroke="#9fd8df" strokeWidth={4} />
      <ellipse cx={X0 + 5.5 * KX} cy={Y0} rx={lensHalf} ry={78} fill="#e9dcb5" opacity={0.55} stroke="#d9c98f" />
      <line x1={retinaX} y1={Y0 - 115} x2={retinaX} y2={Y0 + 115} stroke="#e5916e" strokeWidth={4} />
      {p.corr && <g><rect x={X0 - 12 * KX - 4} y={Y0 - 110} width={8} height={220} rx={3} fill={Number(p.lens) < 0 ? '#8ab6f0' : '#f0b78a'} opacity={0.8} />
        {labels && <text x={X0 - 12 * KX} y={Y0 - 122} textAnchor="middle" className="sv-small">{fmtD(Number(p.lens))} · 12 mm</text>}</g>}
      <Rays p={p} />
      <g transform={`translate(34 ${Y0})`}><path d="M0,0 L0,-46 M-8,-36 L0,-48 L8,-36" stroke="#cfe6d9" strokeWidth={3} fill="none" />
        <text x={0} y={22} textAnchor="middle" className="sv-small">{obj === 'inf' ? '∞' : `${obj} m`}</text></g>
      {labels && <g>
        <text x={X0 - 6} y={Y0 - 132} className="sv-label" textAnchor="middle">{lang === 'id' ? 'Kornea' : 'Cornea'}</text>
        <text x={X0 + 5.5 * KX} y={Y0 + 104} className="sv-label" textAnchor="middle">{lang === 'id' ? 'Lensa' : 'Lens'}</text>
        <text x={retinaX + 8} y={Y0 - 120} className="sv-label">Retina</text>
        <text x={retinaX} y={Y0 + 140} className="sv-small" textAnchor="middle">{lang === 'id' ? 'Panjang aksial' : 'Axial length'} {al.toFixed(1)} mm</text>
        <text x={500} y={30} className="sv-title" textAnchor="middle">{tr(focusText, lang).toUpperCase()}</text>
      </g>}
    </svg>
  );
}

function Controls({ params: p, setParam, lang }: VisualProps) {
  const id = lang === 'id';
  const rx = refraction(Number(p.al));
  const r = solveEye(eyeInput(p));
  const demand = accommodationDemand({ axialLengthMm: Number(p.al), objectDistanceM: objM(String(p.obj)), correction: p.corr ? { powerD: Number(p.lens), vertexMm: 12 } : null });
  return <>
    <label className="tctl">{id ? 'Jarak objek' : 'Object distance'}<select value={String(p.obj)} onChange={e => setParam('obj', e.target.value)}>{OBJECTS.map(o => <option key={o} value={o}>{o === 'inf' ? '∞ (jauh)' : `${o} m`}</option>)}</select></label>
    <label className="tctl">{id ? 'Panjang aksial' : 'Axial length'} <output>{Number(p.al).toFixed(1)} mm</output><input type="range" min={21} max={28} step={0.1} value={Number(p.al)} onChange={e => setParam('al', Number(e.target.value))} /></label>
    <label className="tctl">{id ? 'Akomodasi' : 'Accommodation'} <output>{Number(p.acc).toFixed(2)} D</output><input type="range" min={0} max={10} step={0.25} value={Number(p.acc)} onChange={e => setParam('acc', Number(e.target.value))} /></label>
    <label className="tctl">{id ? 'Lensa kacamata' : 'Spectacle lens'} <output>{p.corr ? fmtD(Number(p.lens)) : (id ? 'tidak dipakai' : 'none')}</output>
      <input type="range" min={-10} max={10} step={0.25} value={Number(p.lens)} onChange={e => { setParam('lens', Number(e.target.value)); setParam('corr', true); }} />
      <span><button type="button" className="tbtn" onClick={() => { if (rx.ok) { setParam('lens', Math.round(rx.value.spectacleD * 4) / 4); setParam('corr', true); } }}>{id ? 'Koreksi penuh' : 'Full correction'}</button> <button type="button" className="tbtn" onClick={() => setParam('corr', false)}>{id ? 'Lepas' : 'Remove'}</button></span>
    </label>
    <div className="readout" aria-live="polite">
      {rx.ok && <>{id ? 'Refraksi mata' : 'Ocular refraction'} <b>{fmtD(rx.value.ocularD)}</b> · {id ? 'resep kacamata (12 mm)' : 'spectacle Rx (12 mm)'} <b>{fmtD(rx.value.spectacleD)}</b><br />
        {rx.value.farPointM !== null ? `${id ? 'Titik jauh' : 'Far point'} ${(rx.value.farPointM * 100).toFixed(0)} cm` : (id ? 'Titik jauh di/lewat tak hingga' : 'Far point at/beyond infinity')}<br /></>}
      {r.ok && (() => { const gap = r.value.imageFromVertexMm - r.value.retinaFromVertexMm; const side = gap < 0 ? (id ? 'di depan' : 'in front of') : (id ? 'di belakang' : 'behind'); return <>{id ? 'Bayangan' : 'Image'} {r.value.focus === 'on-retina' ? <b>{id ? 'di retina' : 'on the retina'}</b> : <b>{`${Math.abs(gap).toFixed(2)} mm ${side} retina`}</b>}{r.value.focus === 'on-retina' && Math.abs(gap) >= 0.005 ? ` (${id ? 'sisa' : 'residual'} ${Math.abs(gap).toFixed(2)} mm, ≤0,125 D)` : ''}<br /></>; })()}
      {demand.ok && <>{id ? 'Akomodasi dibutuhkan' : 'Accommodation needed'} <b>{demand.value < 0 ? (id ? 'tidak cukup: perlu relaksasi' : 'cannot relax enough') : fmtD(demand.value)}</b></>}
      {!r.ok && <span className="sv-warn">{id ? 'Input di luar domain model' : 'Input outside model domain'}</span>}
    </div>
  </>;
}

const C = { opt: ['C-OPT-001', 'C-OPT-002'], err: ['C-OPT-003', 'C-OPT-004'], corr: ['C-OPT-005', 'C-OPT-006'], acc: ['C-OPT-007'] };

export const opticsScene: SceneDef = {
  id: 'optics',
  group: 'optics',
  title: { id: 'Meja optik: refraksi, akomodasi, koreksi', en: 'Optical bench: refraction, accommodation, correction' },
  short: { id: 'Meja optik', en: 'Optical bench' },
  objective: { id: 'Menjelaskan letak fokus relatif retina dari panjang aksial, jarak objek, akomodasi, dan lensa koreksi.', en: 'Explain where focus falls relative to the retina from axial length, object distance, accommodation and corrective lens.' },
  question: { id: 'Mata 1 mm lebih panjang: berapa kira-kira lensa kacamata yang dibutuhkan?', en: 'An eye 1 mm longer: roughly what spectacle lens is needed?' },
  reveal: { id: 'Sekitar −2,7 D pada model ini (aturan praktis ±3 D per mm).', en: 'About −2.7 D in this model (rule of thumb ~3 D per mm).' },
  misconception: { id: 'Miopia bukan "lensa terlalu lemah": pada miopia aksial daya optik normal tetapi retina terlalu jauh.', en: 'Myopia is not a "weak lens": in axial myopia optical power is normal but the retina is too far back.' },
  representation: 'quantitative-model',
  cue: { id: 'Model paraksial Gullstrand-LeGrand · sumbu horizontal berskala (17 px/mm), tinggi sinar diperbesar, jarak objek tidak berskala', en: 'Paraxial Gullstrand-LeGrand model · horizontal to scale (17 px/mm), ray heights exaggerated, object distance not to scale' },
  params: {
    obj: { kind: 'enum', values: OBJECTS, default: 'inf' },
    al: { kind: 'number', min: 21, max: 28, step: 0.1, default: 24.2 },
    acc: { kind: 'number', min: 0, max: 10, step: 0.25, default: 0 },
    lens: { kind: 'number', min: -10, max: 10, step: 0.25, default: 0 },
    corr: { kind: 'bool', default: false },
  },
  steps: [
    { id: 'emmetropia', title: { id: 'Emetropia', en: 'Emmetropia' }, body: { id: `Mata acuan (aksial ${EMMETROPIC_AXIAL_MM.toFixed(1)} mm, daya 59,94 D) memfokuskan cahaya sejajar tepat di retina tanpa akomodasi.`, en: `The reference eye (axial ${EMMETROPIC_AXIAL_MM.toFixed(1)} mm, 59.94 D) focuses parallel light on the retina without accommodating.` }, claims: C.opt, set: { obj: 'inf', al: 24.2, acc: 0, corr: false, lens: 0 } },
    { id: 'axial-myopia', title: { id: 'Miopia aksial', en: 'Axial myopia' }, body: { id: 'Panjang aksial bertambah 1 mm, daya optik tetap.', en: 'Axial length grows by 1 mm; optical power is unchanged.' }, claims: C.err, set: { obj: 'inf', al: 25.2, acc: 0, corr: false, lens: 0 },
      prediction: { question: { id: 'Di mana fokus cahaya sejajar sekarang?', en: 'Where does parallel light focus now?' }, options: [{ id: 'Di depan retina', en: 'In front of the retina' }, { id: 'Di retina', en: 'On the retina' }, { id: 'Di belakang retina', en: 'Behind the retina' }], answer: 0, reveal: { id: 'Di depan retina: retina terlalu jauh dari titik fokus. Akomodasi justru menambah daya, jadi tidak menolong.', en: 'In front: the retina sits beyond the focal point. Accommodating adds power, so it cannot help.' } } },
    { id: 'minus-correction', title: { id: 'Koreksi lensa minus', en: 'Minus-lens correction' }, body: { id: 'Lensa kacamata 12 mm di depan kornea memindahkan fokus kembali ke retina.', en: 'A spectacle lens 12 mm in front of the cornea moves focus back to the retina.' }, claims: C.corr, set: { obj: 'inf', al: 25.2, acc: 0, corr: true, lens: -2.75 },
      prediction: { question: { id: 'Lensa apa yang mengoreksi mata ini?', en: 'Which lens corrects this eye?' }, options: [{ id: 'Plus (konveks)', en: 'Plus (convex)' }, { id: 'Minus (konkaf)', en: 'Minus (concave)' }], answer: 1, reveal: { id: 'Minus: lensa menyebarkan cahaya sehingga vergensi yang tiba di mata negatif. Model menghitung −2,67 D di bidang kacamata; tampilan dibulatkan ke 0,25 D.', en: 'Minus: it diverges light so the vergence reaching the eye is negative. The model gives −2.67 D at the spectacle plane; display rounds to 0.25 D.' } } },
    { id: 'hyperopia', title: { id: 'Hiperopia aksial', en: 'Axial hyperopia' }, body: { id: 'Mata 1 mm lebih pendek, tanpa akomodasi.', en: 'An eye 1 mm shorter, accommodation relaxed.' }, claims: C.err, set: { obj: 'inf', al: 23.2, acc: 0, corr: false, lens: 0 },
      prediction: { question: { id: 'Tanpa kacamata, apa yang bisa dilakukan mata muda?', en: 'Without glasses, what can a young eye do?' }, options: [{ id: 'Tidak ada', en: 'Nothing' }, { id: 'Berakomodasi', en: 'Accommodate' }, { id: 'Menyipitkan pupil saja', en: 'Only constrict the pupil' }], answer: 1, reveal: { id: 'Berakomodasi: menambah daya hingga fokus jatuh di retina (hiperopia fakultatif). Biayanya akomodasi tidak tersisa banyak untuk dekat.', en: 'Accommodate: adding power until focus lands on the retina (facultative hyperopia), at the cost of reserve for near work.' } } },
    { id: 'hyperopia-accommodation', title: { id: 'Hiperopia diatasi akomodasi', en: 'Hyperopia offset by accommodation' }, body: { id: 'Akomodasi ±2,8 D membawa fokus ke retina untuk objek jauh.', en: 'About 2.8 D of accommodation brings distant focus onto the retina.' }, claims: [...C.err, ...C.acc], set: { obj: 'inf', al: 23.2, acc: 2.75, corr: false, lens: 0 } },
    { id: 'near-object', title: { id: 'Objek dekat', en: 'Near object' }, body: { id: 'Emetrop membaca pada 40 cm. Naikkan akomodasi sampai fokus di retina.', en: 'An emmetrope reads at 40 cm. Raise accommodation until focus lands on the retina.' }, claims: [...C.opt, ...C.acc], set: { obj: '0.4', al: 24.2, acc: 0, corr: false, lens: 0 },
      prediction: { question: { id: 'Berapa akomodasi yang dibutuhkan?', en: 'How much accommodation is needed?' }, options: [{ id: '≈0,4 D', en: '≈0.4 D' }, { id: '≈2,5 D', en: '≈2.5 D' }, { id: '≈10 D', en: '≈10 D' }], answer: 1, reveal: { id: '≈2,5 D: vergensi objek pada 0,4 m = −1/0,4 m. Model menghitung 2,49 D (jarak diukur ke bidang prinsipal).', en: '≈2.5 D: object vergence at 0.4 m is −1/0.4 m. The model gives 2.49 D (distance measured to the principal plane).' } } },
  ],
  Visual,
  Controls,
};
