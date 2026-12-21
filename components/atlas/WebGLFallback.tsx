'use client';
import type { StructureId } from './types';

// Shown when WebGL is unavailable (GOAL 06): a labelled sagittal schematic that
// follows the atlas selection, plus links to the 2D teaching scenes that need
// no GPU. Labels sit in two outer columns with leader lines so nothing covers
// the anatomy. Schematic proportions; anterior to the right as in the atlas.
type Label = { id: StructureId; text: string; anchor: [number, number]; side: 'L' | 'R'; y: number };
const LABELS: Label[] = [
  { id: 'sclera', text: 'Sklera', anchor: [186, 82], side: 'L', y: 70 },
  { id: 'choroid', text: 'Koroid', anchor: [166, 116], side: 'L', y: 112 },
  { id: 'retina', text: 'Retina', anchor: [152, 154], side: 'L', y: 154 },
  { id: 'optic', text: 'Saraf optik', anchor: [112, 214], side: 'L', y: 214 },
  { id: 'vitreous', text: 'Vitreus', anchor: [270, 280], side: 'L', y: 300 },
  { id: 'trabecular', text: 'Trabekular meshwork', anchor: [462, 100], side: 'R', y: 52 },
  { id: 'ciliary', text: 'Badan siliaris', anchor: [446, 114], side: 'R', y: 88 },
  { id: 'iris', text: 'Iris', anchor: [452, 152], side: 'R', y: 124 },
  { id: 'zonules', text: 'Zonula', anchor: [426, 146], side: 'R', y: 160 },
  { id: 'cornea', text: 'Kornea', anchor: [496, 186], side: 'R', y: 196 },
  { id: 'anterior', text: 'Bilik anterior', anchor: [470, 214], side: 'R', y: 232 },
  { id: 'lens', text: 'Lensa', anchor: [414, 250], side: 'R', y: 268 },
  { id: 'posterior', text: 'Bilik posterior', anchor: [440, 268], side: 'R', y: 304 },
];
const LX = 92, RX = 560;

export default function WebGLFallback({ selected, onSelect }: { selected: StructureId; onSelect: (id: StructureId) => void }) {
  const on = (id: StructureId) => selected === id;
  const tint = (id: StructureId, base: string) => (on(id) ? '#ffd166' : base);
  return (
    <div className="webgl-fallback" role="region" aria-label="Diagram mata berlabel (tanpa WebGL)">
      <p className="webgl-fallback-note"><strong>Mode tanpa WebGL.</strong> Model 3D diganti diagram potongan sagital berlabel; daftar struktur dan inspektor tetap berfungsi.</p>
      <svg viewBox="0 0 680 380" className="webgl-fallback-svg">
        <circle cx={300} cy={200} r={170} fill="none" stroke={tint('sclera', '#d9d8cd')} strokeWidth={11} />
        <circle cx={300} cy={200} r={160} fill="none" stroke={tint('choroid', '#915043')} strokeWidth={7} />
        <circle cx={300} cy={200} r={153} fill={on('vitreous') ? '#253340' : '#16212a'} stroke={tint('retina', '#e5916e')} strokeWidth={5} />
        <rect x={98} y={186} width={34} height={28} rx={4} fill={tint('optic', '#e9d9b0')} />
        <path d="M458,86 Q532,200 458,314" fill="none" stroke={tint('cornea', '#9fd8df')} strokeWidth={7} strokeLinecap="round" />
        <path d="M436,100 L462,120 M436,300 L462,280" stroke={tint('ciliary', '#b07278')} strokeWidth={14} strokeLinecap="round" />
        <path d="M452,130 L452,176 M452,224 L452,270" stroke={tint('iris', '#6f8a63')} strokeWidth={8} strokeLinecap="round" />
        <ellipse cx={412} cy={200} rx={28} ry={66} fill={on('lens') ? '#f5e3a5' : '#e9dcb5'} opacity={0.9} />
        <path d="M412,134 L440,112 M412,266 L440,288" stroke={tint('zonules', '#dfd3ad')} strokeWidth={2} />
        <path d="M456,178 Q492,200 456,222 Z" fill={on('anterior') ? '#4a97a3' : '#24515a'} opacity={0.75} />
        <path d="M444,136 L444,172 L432,172 Z M444,264 L444,228 L432,228 Z" fill={on('posterior') ? '#8676c4' : '#3c3460'} opacity={0.8} />
        <rect x={458} y={94} width={8} height={10} rx={2} fill={tint('trabecular', '#c49a5e')} />
        {LABELS.map(l => {
          const tx = l.side === 'L' ? LX : RX;
          const sel = on(l.id);
          return <g key={l.id} className={`fallback-label ${sel ? 'on' : ''}`} role="button" tabIndex={0} aria-pressed={sel} onClick={() => onSelect(l.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(l.id); } }}>
            <polyline points={`${l.anchor.join(',')} ${l.side === 'L' ? tx + 8 : tx - 8},${l.y} ${tx},${l.y}`} fill="none" />
            <circle cx={l.anchor[0]} cy={l.anchor[1]} r={3} />
            <text x={l.side === 'L' ? tx - 6 : tx + 6} y={l.y + 4} textAnchor={l.side === 'L' ? 'end' : 'start'}>{l.text}</text>
          </g>;
        })}
      </svg>
      <nav className="webgl-fallback-links" aria-label="Scene 2D tanpa WebGL">
        <span>Tanpa WebGL:</span><a href="/ajar?scene=pupil-block&v=1">Blok pupil</a><a href="/ajar?scene=aqueous-balance&v=1">Aqueous</a><a href="/ajar?scene=optics&v=1">Meja optik</a><a href="/ajar?scene=visual-pathway&v=1">Jalur visual</a>
      </nav>
    </div>
  );
}
