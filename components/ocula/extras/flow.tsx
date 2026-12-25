'use client';
import { useEffect, useRef, useState } from 'react';
import type { Phase } from '../../../lib/domain/eye/flow';
import { flowClock, fromStrip, STRIP_SAMPLES, T0, toStrip } from '../scenes/flowClock';
import type { ExtraProps } from './index';

const W = 860, H = 92, TOP = 20, BASE = 70, PHASE: Record<Phase, { id: string; en: string }> = { before: { id: 'Belum tiba', en: 'Not arrived' }, choroidal: { id: 'Koroid', en: 'Choroid' }, arterial: { id: 'Arteri', en: 'Arterial' }, arteriovenous: { id: 'Arteriovena', en: 'Arteriovenous' }, venous: { id: 'Vena', en: 'Venous' }, late: { id: 'Fase lambat', en: 'Late' } }, TICKS = [10, 12, 15, 20, 30, 60, 120, 300, 600];
const line = (v: Float32Array, k = 1) => { let d = ''; for (let i = 0; i < STRIP_SAMPLES; i++) d += `${i ? 'L' : 'M'}${(i / (STRIP_SAMPLES - 1) * W).toFixed(1)},${(BASE - Math.min(1.06, v[i] * k) * (BASE - TOP)).toFixed(1)}`; return d; };
const clock = (t: number, id: boolean) => (t < 100 ? `${t.toFixed(1).replace('.', id ? ',' : '.')} ${id ? 'detik' : 's'}` : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')} ${id ? 'menit' : 'min'}`);

/** Time strip of the angiogram: dye curves at one place, the named phases, and a playhead that can be dragged. */
function Strip({ input, set }: ExtraProps) {
  const id = input.lang === 'id', svg = useRef<SVGSVGElement>(null), head = useRef<SVGGElement>(null), done = useRef<SVGRectElement>(null), text = useRef<HTMLElement>(null), phase = useRef<HTMLElement>(null), drag = useRef(false), [, redraw] = useState(0);
  useEffect(() => { let raf = 0, seen = -1, last = ''; const f = () => { raf = requestAnimationFrame(f); const c = flowClock; if (c.version !== seen) { seen = c.version; redraw(c.version); } const x = toStrip(c.t) * W; head.current?.setAttribute('transform', `translate(${x.toFixed(1)},0)`); done.current?.setAttribute('width', x.toFixed(1)); const s = clock(c.t, id); if (s !== last && text.current) { last = s; text.current.textContent = s; let p: Phase = 'before'; for (const q of c.phases) if (c.t >= q.from) p = q.phase; if (phase.current) phase.current.textContent = PHASE[p][id ? 'id' : 'en']; } }; f(); return () => cancelAnimationFrame(raf); }, [id]);
  const seek = (e: React.PointerEvent) => { const r = svg.current!.getBoundingClientRect(); flowClock.t = fromStrip((e.clientX - r.left) / r.width); }, c = flowClock, show = c.lesion, ph = c.phases, blocked = Math.abs(c.flow - c.normal) > .4, num = (v: number) => v.toFixed(v < 10 ? 1 : 0).replace('.', id ? ',' : '.');
  const key = (e: React.KeyboardEvent) => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; flowClock.t = fromStrip(toStrip(flowClock.t) + (e.key === 'ArrowLeft' ? -.02 : .02)); e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); };
  return <div className="oc-inset oc-strip">
    <div className="oc-strip-top"><b ref={text}>{clock(c.t, id)}</b><span ref={phase} /><i />{show ? <em data-tone="lesion">{id ? 'Terang lesi' : 'Lesion brightness'}</em> : <><em data-tone="artery">{id ? 'Arteri' : 'Artery'}</em><em data-tone="cell">{id ? 'Kapiler' : 'Capillaries'}</em><em data-tone="vein">{id ? 'Vena' : 'Vein'}</em></>}{blocked && input.revealed && <span className="q">{id ? `Aliran retina ${num(c.flow)} dari ${num(c.normal)} µL/menit` : `Retinal flow ${num(c.flow)} of ${num(c.normal)} µL/min`}</span>}</div>
    <svg ref={svg} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="slider" tabIndex={0} aria-label={id ? 'Waktu sejak suntikan' : 'Time since injection'} aria-valuemin={0} aria-valuemax={600} aria-valuenow={Math.round(c.t)} onKeyDown={key} onPointerDown={e => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); seek(e); }} onPointerMove={e => { if (drag.current) seek(e); }} onPointerUp={() => { drag.current = false; set({ t: Math.round(Math.max(T0, flowClock.t) * 10) / 10 }); }}>
      <rect className="bed" x={0} y={TOP - 4} width={W} height={BASE - TOP + 4} rx={6} /><rect ref={done} className="run" x={0} y={TOP - 4} height={BASE - TOP + 4} />
      {ph.slice(1).map(p => <path key={p.phase} className="cut" d={`M${toStrip(p.from) * W},${TOP - 4}V${BASE}`} />)}
      {show ? <path className="c lesion" d={line(show)} /> : <><path className="c vein" d={line(c.curves.vein)} /><path className="c cell" d={line(c.curves.cell)} /><path className="c artery" d={line(c.curves.artery)} /></>}
      <g ref={head}><path className="head" d={`M0,${TOP - 10}V${BASE + 3}`} /></g></svg>
    <div className="oc-strip-axis">{ph.map((p, i) => { const a = toStrip(p.from), b = i + 1 < ph.length ? toStrip(ph[i + 1].from) : 1; return b - a > .045 && <span key={p.phase} className="ph" style={{ left: `${(a + b) * 50}%` }}>{PHASE[p.phase][id ? 'id' : 'en']}</span>; })}{TICKS.map(t => <span key={t} className="tk" style={{ left: `${toStrip(t) * 100}%` }}>{t < 60 ? `${t} ${id ? 'dtk' : 's'}` : `${t / 60} ${id ? 'mnt' : 'min'}`}</span>)}</div>
  </div>;
}
function Inset(p: ExtraProps) { if (p.input.step === 0) return null; return <Strip {...p} />; }
const extras = { Inset };
export default extras;
