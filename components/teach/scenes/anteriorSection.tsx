'use client';
import { irisBow, type PupilBlockState } from '../../../lib/domain/clinical/pupilBlock';
import type { TeachLang } from '../../../lib/domain/teach/sceneState';

// Meridional half-section of the anterior segment, anterior up, visual axis at
// the right edge. Proportions are schematic (declared in the scene cue); the
// same drawing is reused for baseline and affected panels so scale is locked.
const NAMES: Record<string, Record<TeachLang, string>> = {
  ciliary: { id: 'Badan siliaris', en: 'Ciliary body' },
  posterior: { id: 'Bilik posterior', en: 'Posterior chamber' },
  pupil: { id: 'Pupil', en: 'Pupil' },
  anterior: { id: 'Bilik anterior', en: 'Anterior chamber' },
  tm: { id: 'TM → kanal Schlemm', en: 'TM → Schlemm canal' },
  iris: { id: 'Iris', en: 'Iris' },
  lens: { id: 'Lensa', en: 'Lens' },
  cornea: { id: 'Kornea', en: 'Cornea' },
};
const MARKERS: [string, number, number][] = [['ciliary', 70, 318], ['posterior', 205, 300], ['pupil', 336, 292], ['anterior', 260, 180], ['tm', 52, 222]];

export interface SectionProps {
  state: PupilBlockState;
  lang: TeachLang;
  labels: boolean;
  /** Quiz: numbers stay, names hidden until revealed. */
  quiz?: boolean;
  revealed?: boolean;
  phase: number;
  title?: string;
  x?: number;
  scale?: number;
}

export function AnteriorSection({ state, lang, labels, quiz, revealed, phase, title, x = 0, scale = 1 }: SectionProps) {
  const bow = irisBow(state);
  const contact = state.apposition === 'increased';
  const tipY = contact ? 297 : 284;
  const rootY = 262 - bow * 26;
  const ctrlY = 268 - bow * 92;
  const pi = state.aqueousRoute === 'iridotomy';
  const blocked = state.aqueousRoute === 'impeded-at-pupil';
  const flowDash = `${(phase * 60) % 30}`;
  const showName = labels && (!quiz || revealed);
  return (
    <g transform={`translate(${x} 0) scale(${scale})`}>
      <defs><clipPath id={`as-clip-${x}`}><rect x={0} y={0} width={530} height={460} rx={14} /></clipPath></defs>
      {title && <text x={270} y={28} textAnchor="middle" className="sv-title">{title}</text>}
      <g clipPath={`url(#as-clip-${x})`}>
      <path d="M40,232 L22,330 L22,430" fill="none" stroke="#d9d8cd" strokeWidth={10} />
      <path d="M40,232 C110,70 380,42 520,48" fill="none" stroke="#9fd8df" strokeWidth={9} />
      <ellipse cx={485} cy={362} rx={185} ry={96} fill="#e9dcb5" opacity={0.6} stroke="#d9c98f" />
      <path d="M36,268 C58,262 86,276 96,300 C88,330 60,346 34,340 Z" fill="#b07278" />
      <path d={`M88,${rootY} Q200,${ctrlY} 336,${tipY} L336,${tipY + 9} Q200,${ctrlY + 16} 92,${rootY + 16} Z`} fill="#6f8a63" stroke="#4e6645" />
      {pi && <rect x={146} y={Math.min(ctrlY, rootY) + 16} width={14} height={30} fill="#0b1117" />}
      <rect x={44} y={218} width={18} height={20} fill="#c49a5e" opacity={state.trabecularAccess === 'blocked' ? 0.35 : 0.95} />
      <circle cx={40} cy={214} r={5} fill="#7ed3e8" opacity={0.85} />
      <path d={`M82,312 C140,330 260,318 ${pi ? 152 : 330},${pi ? Math.min(ctrlY, rootY) + 40 : 296}`} className="sv-flow" strokeDasharray="10 8" strokeDashoffset={flowDash} />
      {!blocked && <path d={`M${pi ? 153 : 338},${pi ? Math.min(ctrlY, rootY) + 8 : 280} C300,160 160,170 64,228`} className="sv-flow" strokeDasharray="10 8" strokeDashoffset={flowDash} opacity={state.trabecularAccess === 'blocked' ? 0.25 : 1} />}
      {blocked && <text x={330} y={318} textAnchor="middle" fontSize={22} fill="#e8918a">✕</text>}
      {state.pressureDifference === 'posterior>anterior' && [130, 200, 270].map(px => <path key={px} d={`M${px},${ctrlY + 52} l-9,12 M${px},${ctrlY + 52} l9,12`} stroke="#e7c27d" strokeWidth={3} fill="none" />)}
      {state.angle === 'closed' && <circle cx={62} cy={234} r={16} fill="none" stroke="#e8918a" strokeWidth={3} />}
      {labels && MARKERS.map(([k, mx, my], i) => <g key={k}><circle cx={mx} cy={my} r={11} fill="#0b1117" stroke="#9fd3bd" /><text x={mx} y={my + 4} textAnchor="middle" fontSize={12} fill="#e3ebef">{i + 1}</text>
        {showName && <text x={mx + 16} y={my + 4} className="sv-small">{NAMES[k][lang]}</text>}</g>)}
      {showName && <><text x={300} y={80} className="sv-small">{NAMES.cornea[lang]}</text><text x={470} y={380} className="sv-small">{NAMES.lens[lang]}</text><text x={150} y={(rootY + 2 * ctrlY + tipY) / 4 - 12} className="sv-small" fill="#cfe6c7">{NAMES.iris[lang]}</text></>}
      {state.pressureDifference === 'posterior>anterior' && showName && <text x={200} y={ctrlY + 84} textAnchor="middle" className="sv-small sv-warn">{lang === 'id' ? 'P posterior > P anterior (arah saja)' : 'P posterior > P anterior (direction only)'}</text>}
      </g>
    </g>
  );
}

export function MiniEye({ x, y }: { x: number; y: number }) {
  return <g transform={`translate(${x} ${y})`}>
    <circle cx={60} cy={60} r={55} fill="#16222b" stroke="#4b5f6c" strokeWidth={2} />
    <path d="M108,30 Q128,60 108,90" fill="none" stroke="#9fd8df" strokeWidth={4} />
    <rect x={78} y={8} width={46} height={52} fill="none" stroke="#ffd166" strokeWidth={2} strokeDasharray="4 3" />
  </g>;
}
