'use client';
import { useRef } from 'react';

/** Points are stored in 0..1 stage coordinates so strokes survive resize. */
export type Stroke = [number, number][];

export function AnnotationLayer({ active, strokes, onChange }: { active: boolean; strokes: Stroke[]; onChange: (s: Stroke[]) => void }) {
  const svg = useRef<SVGSVGElement>(null);
  const drawing = useRef<Stroke | null>(null);
  const point = (e: React.PointerEvent): [number, number] => {
    const r = svg.current!.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };
  if (!active && strokes.length === 0) return null;
  return (
    <svg ref={svg} className={`annotation-layer ${active ? 'drawing' : ''}`} viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden={!active} role={active ? 'img' : undefined} aria-label={active ? 'Lapisan anotasi sementara' : undefined}
      onPointerDown={e => { if (!active) return; (e.target as Element).setPointerCapture(e.pointerId); drawing.current = [point(e)]; onChange([...strokes, drawing.current]); }}
      onPointerMove={e => { if (!active || !drawing.current) return; drawing.current = [...drawing.current, point(e)]; onChange([...strokes.slice(0, -1), drawing.current]); }}
      onPointerUp={() => { drawing.current = null; }}>
      {strokes.map((s, i) => <polyline key={i} points={s.map(p => p.join(',')).join(' ')} vectorEffect="non-scaling-stroke" />)}
    </svg>
  );
}
