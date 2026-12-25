'use client';
import { useEffect, useState } from 'react';
import { chartOf, modeOf } from '../../../content/scenes/eye-movement';
import type { TeachLang } from '../../../lib/domain/teach/sceneState';
import { measured } from './measured';
import { Trace } from './Trace';
import type { ExtraProps } from './index';

const CENTRED: React.CSSProperties = { left: '50%', transform: 'translateX(-50%)', bottom: 'calc(var(--dock,60px) + 30px)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 'calc(34px*var(--k))' };
const fmt = (x: number, l: TeachLang, d = 0) => { const s = x.toFixed(d); return l === 'id' ? s.replace('.', ',') : s; };

/** Size, peak speed and duration of the last saccade, measured on the simulated eye. */
function LastSaccade({ lang }: { lang: TeachLang }) {
  const [, set] = useState(0); useEffect(() => { const t = window.setInterval(() => set(measured.version), 160); return () => window.clearInterval(t); }, []);
  const rows: [string, string][] = lang === 'id' ? [['Lompatan', `${fmt(measured.amplitude, lang, 1)}°`], ['Kecepatan puncak', `${fmt(measured.peak, lang)} °/detik`], ['Lama', `${fmt(measured.duration, lang)} ms`]] : [['Jump', `${fmt(measured.amplitude, lang, 1)}°`], ['Peak speed', `${fmt(measured.peak, lang)} °/s`], ['Duration', `${fmt(measured.duration, lang)} ms`]];
  return <dl className="oc-reads" style={{ margin: 0, width: 'calc(150px*var(--k))', flex: 'none' }} aria-live="polite">{rows.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{measured.amplitude ? b : '—'}</dd></div>)}</dl>;
}

const S = 2.05, X = (x: number) => x * S, Y = (y: number) => -y * S;
/** Where one eye points while the other holds each corner of a 15° square, as on a Hess screen; the patient's view. */
function HessPlot({ eye, points, lang, weak }: { eye: 'R' | 'L'; points: ReturnType<typeof chartOf>['R']; lang: TeachLang; weak: boolean }) {
  const c = (i: number) => points[i].eye, ring = [0, 1, 2, 5, 8, 7, 6, 3], path = `M${ring.map(i => `${X(c(i).x).toFixed(1)},${Y(c(i).y).toFixed(1)}`).join('L')}Z`, name = lang === 'id' ? (eye === 'R' ? 'Mata kanan' : 'Mata kiri') : eye === 'R' ? 'Right eye' : 'Left eye';
  return <figure className="oc-trace" style={{ width: 'calc(168px*var(--k))', flex: 'none' }}><figcaption><b style={{ color: weak ? 'var(--lesion)' : undefined }}>{name}</b></figcaption><svg viewBox="-74 -58 148 116" width="100%" role="img" aria-label={`${name}: ${points.map(p => `${p.target.x},${p.target.y} → ${p.eye.x.toFixed(0)},${p.eye.y.toFixed(0)}`).join('; ')}`} style={{ display: 'block', overflow: 'visible' }}>
    {[-30, -15, 0, 15, 30].map(v => <path key={v} d={`M${X(v)},-52V52${Math.abs(v) < 30 ? `M-70,${Y(v)}H70` : ''}`} fill="none" stroke="var(--hair)" strokeWidth={v ? 1 : 1.6} />)}
    <path d={`M${X(-15)},${Y(15)}H${X(15)}V${Y(-15)}H${X(-15)}Z`} fill="none" stroke="var(--ink-3)" strokeWidth={1.2} strokeDasharray="4 3" /><path d={path} fill={weak ? 'var(--lesion)' : 'var(--accent)'} fillOpacity={.14} stroke={weak ? 'var(--lesion)' : 'var(--accent)'} strokeWidth={2.2} strokeLinejoin="round" style={{ transition: 'd .3s' }} />
    {points.map((p, i) => <circle key={i} cx={X(p.eye.x)} cy={Y(p.eye.y)} r={2.7} fill={weak ? 'var(--lesion)' : 'var(--accent)'} />)}</svg></figure>;
}

/** Time traces and charts below a running simulation; the eyes stay the main subject. */
function Inset({ input, def }: ExtraProps) {
  const w = typeof window === 'undefined' ? 1440 : window.innerWidth, small = w < 760, l = input.lang, shell = (children: React.ReactNode) => <div className="oc-inset" data-floor={small || undefined} style={small ? { left: 16 } : CENTRED}>{children}</div>, wide = small ? 300 : Math.min(620, w - 90), half = small ? 300 : Math.min(400, (w - 330) / 2), high = small ? 80 : 122;
  if (def.id === 'pupil-dynamics') return shell(<Trace key={`pupil${l}`} name="pupil" lang={l} width={wide} height={high} />);
  const m = modeOf(input.step), pos = (width: number) => <Trace key={`p${m}${l}${input.params.beat}`} name="eye-position" lang={l} width={width} height={high} />, speed = (width: number) => <Trace key={`v${m}${l}`} name="eye-velocity" lang={l} width={width} height={high} />;
  if (m === 'muscles') return null; if (m === 'saccade') return shell(small ? pos(300) : <>{pos(half)}{speed(half)}<LastSaccade lang={l} /></>); if (m === 'track') return shell(small ? pos(300) : <>{pos(half)}{speed(half)}</>);
  if (m === 'palsy') { const c = input.revealed ? chartOf(input.params) : null, weak = String(input.params.lesion) === 'none' ? '' : String(input.params.side); return shell(<>{!small && pos(Math.min(430, w - 480))}{c && <><HessPlot eye="L" points={c.L} lang={l} weak={weak === 'L'} /><HessPlot eye="R" points={c.R} lang={l} weak={weak === 'R'} /></>}</>); }
  return shell(pos(wide));
}
const extras = { Inset };
export default extras;
