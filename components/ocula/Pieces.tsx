'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight, Check, ChevronDown, X } from 'lucide-react';
import { tr, type ControlDef, type SceneDef, type L10n } from '../../content/scenes/types';
import type { ParamValues, TeachLang } from '../../lib/domain/teach/sceneState';
import type { Strings } from './strings';

export function IconButton({ label, keys, active, expanded, onClick, children, className = '', disabled }: { label: string; keys?: string; active?: boolean; expanded?: boolean; onClick: () => void; children: ReactNode; className?: string; disabled?: boolean }) {
  return <button type="button" className={`oc-ib ${className}`} aria-label={label} title={keys ? `${label} (${keys})` : label} aria-pressed={active} aria-expanded={expanded} onClick={onClick} disabled={disabled}>{children}</button>;
}
export function Controls({ specs, defs, params, step, lang, set, trigger, visit }: { specs: SceneDef['params']; defs: ControlDef[]; params: ParamValues; step: number; lang: TeachLang; set: (p: ParamValues) => void; trigger?: (name: string) => void; visit?: (scene: string, search: string, step?: number) => void }) {
  return <>{defs.map((c, i) => {
    if (c.when && !c.when(params, step)) return null;
    const t = tr(c.label, lang);
    if (c.kind === 'action') return <button type="button" key={i} className="oc-act" onClick={() => set(c.run(params))}>{t}</button>;
    if (c.kind === 'trigger') return <button type="button" key={i} className="oc-act" onClick={() => trigger?.(c.name)}>{t}</button>;
    if (c.kind === 'link') return <button type="button" key={i} className="oc-act oc-link" onClick={() => { const to = c.to(params, step); visit?.(to.scene, linkSearch(to), to.step); }}>{t}<ArrowUpRight aria-hidden="true" /></button>;
    if (c.kind === 'toggle') return <button type="button" key={i} className="oc-tgl" aria-pressed={Boolean(params[c.param])} onClick={() => set({ [c.param]: !params[c.param] })}>{t}</button>;
    if (c.kind === 'range') return <RangeControl spec={specs[c.param]} key={i} def={c} label={t} value={Number(params[c.param])} max={c.max?.(params)} lang={lang} set={set} />;
    const val = params[c.param], pick = (v: string) => { const o = c.options.find(x => String(x.value) === v)!; set({ [c.param]: o.value }); };
    if (c.kind === 'select') return <label key={i}><span className="nm">{t}</span><select value={String(val)} onChange={e => pick(e.target.value)}>{c.options.map(o => <option key={o.value} value={String(o.value)}>{tr(o.label, lang)}</option>)}</select></label>;
    return <div key={i} className="oc-seg" role="group" aria-label={t}>{c.options.map(o => <button type="button" key={o.value} aria-pressed={o.value === val} onClick={() => pick(String(o.value))}>{tr(o.label, lang)}</button>)}</div>;
  })}</>;
}
/** The state another topic opens with, in the same form as a shared link. */
export function linkSearch({ scene, step, params }: { scene: string; step?: number; params: ParamValues }): string { const q = new URLSearchParams({ scene }); if (step) q.set('step', String(step)); for (const [k, v] of Object.entries(params)) q.set(`p.${k}`, typeof v === 'boolean' ? (v ? '1' : '0') : String(typeof v === 'number' ? Number(v.toFixed(4)) : v)); q.set('v', '1'); return `?${q}`; }
function RangeControl({ spec, def, label, value: raw, max, lang, set }: { spec: SceneDef['params'][string] | undefined; def: Extract<ControlDef, { kind: 'range' }>; label: string; value: number; max?: number; lang: TeachLang; set: (p: ParamValues) => void }) {
  if (spec?.kind !== 'number') return null; const top = max ?? spec.max, value = Math.min(raw, top), p = (value - spec.min) / (top - spec.min) * 100;
  return <label><span className="nm">{label}</span><input type="range" aria-label={label} min={spec.min} max={top} step={spec.step} value={value} style={{ '--p': `${p}%` } as React.CSSProperties} onChange={e => set({ ...(def.set ?? {}), [def.param]: Number(e.target.value) })} /><output>{def.format ? def.format(value, lang) : value}</output></label>;
}
export function Fold({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) { return <details className="oc-fold" open={open}><summary>{title}<ChevronDown /></summary><div className="bd">{children}</div></details>; }
export function Sheet({ title, sub, left, onClose, close, children }: { title: string; sub?: string; left?: boolean; onClose: () => void; close: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null); useEffect(() => { ref.current?.querySelector<HTMLElement>('.oc-ib')?.focus({ preventScroll: true }); }, []);
  return <aside ref={ref} className={`oc-sheet ${left ? 'left' : ''}`} role="dialog" aria-label={title}><header><div><h2>{title}</h2>{sub && <p className="lat">{sub}</p>}</div><IconButton label={close} keys="Esc" onClick={onClose}><X /></IconButton></header><div className="oc-scroll">{children}</div></aside>;
}
export function MenuItem({ icon, on, children, onClick }: { icon?: ReactNode; on?: boolean; children: ReactNode; onClick: () => void }) { return <button type="button" role="menuitemradio" aria-checked={!!on} onClick={onClick}>{icon}{children}{on && <Check className="chk" />}</button>; }

export type Stroke = [number, number][];
export type Pointer = 'none' | 'pen' | 'laser' | 'spot';
export function Annotation({ tool, strokes, onChange }: { tool: Pointer; strokes: Stroke[]; onChange: (s: Stroke[]) => void }) {
  const svg = useRef<SVGSVGElement>(null), cur = useRef<Stroke | null>(null), on = tool === 'pen', pt = (e: React.PointerEvent): [number, number] => { const r = svg.current!.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  return <svg ref={svg} className={`oc-ann ${on ? 'on' : ''}`} viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"
    onPointerDown={e => { if (!on) return; e.currentTarget.setPointerCapture(e.pointerId); cur.current = [pt(e)]; onChange([...strokes, cur.current]); }} onPointerMove={e => { if (!cur.current) return; cur.current = [...cur.current, pt(e)]; onChange([...strokes.slice(0, -1), cur.current]); }} onPointerUp={() => { cur.current = null; }}>{strokes.map((s, i) => <polyline key={i} points={s.map(p => p.join(',')).join(' ')} />)}</svg>;
}
export function Laser() { const [p, set] = useState<[number, number] | null>(null); useEffect(() => { const f = (e: PointerEvent) => set([e.clientX, e.clientY]); window.addEventListener('pointermove', f); return () => window.removeEventListener('pointermove', f); }, []); return p && <div className="oc-laser" style={{ left: p[0], top: p[1] }} />; }
export function Spot() { const r = useRef<HTMLDivElement>(null); useEffect(() => { const f = (e: PointerEvent) => { r.current?.style.setProperty('--mx', `${e.clientX}px`); r.current?.style.setProperty('--my', `${e.clientY}px`); }; window.addEventListener('pointermove', f); return () => window.removeEventListener('pointermove', f); }, []); return <div ref={r} className="oc-spot" />; }
