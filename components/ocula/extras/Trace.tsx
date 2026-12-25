'use client';
import { useEffect, useRef } from 'react';
import { signals } from '../engine/signals';

interface TraceProps { name: string; lang: 'id' | 'en'; width?: number; height?: number }
/** Strip chart of a running simulation: newest sample at the right edge, drawn straight to a canvas. */
export function Trace({ name, lang, width = 300, height = 104 }: TraceProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let raf = 0, seen = -1, last: unknown = null; const cv = ref.current!, g = cv.getContext('2d')!;
    const draw = () => {
      raf = requestAnimationFrame(draw); const s = signals.get(name); if (!s) return; const st = getComputedStyle(cv), theme = st.getPropertyValue('--ink'); if (s.version === seen && last === s && cv.dataset.theme === theme) return; seen = s.version; last = s; cv.dataset.theme = theme;
      const k = cv.clientWidth / width || 1, d = Math.min(2, devicePixelRatio || 1) * k, W = Math.round(width * d), H = Math.round(height * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, width, height);
      const c = (n: string) => st.getPropertyValue(`--${n}`).trim(), tone = { ink: c('ink'), accent: c('accent'), lesion: c('lesion'), flow: c('flow'), muted: c('ink-3') }, { spec } = s, L = 30, R = width - 4, T = 6, B = height - 6, X = (t: number) => R - (s.now - t) / spec.seconds * (R - L), Y = (v: number) => B - (v - spec.min) / (spec.max - spec.min) * (B - T);
      g.font = '500 11px "Plus Jakarta Sans Variable",system-ui,sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.lineWidth = 1; for (const v of spec.ticks ?? [spec.min, spec.max]) { g.strokeStyle = c('hair'); g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(R, Y(v)); g.stroke(); g.fillStyle = tone.muted; g.fillText(lang === 'id' ? String(v).replace('.', ',') : String(v), L - 6, Y(v)); }
      g.save(); g.beginPath(); g.rect(L, 0, R - L + 2, height); g.clip(); g.lineJoin = 'round'; spec.channels.forEach((ch, i) => { g.strokeStyle = tone[ch.tone]; g.lineWidth = 2.2; g.setLineDash(ch.dash ? [5, 4] : []); g.beginPath(); let on = false; s.each((t, v) => { const x = X(t), y = v(i); if (x < L - 6 || Number.isNaN(y)) { on = on && !Number.isNaN(y); return; } if (on) g.lineTo(x, Y(y)); else { g.moveTo(x, Y(y)); on = true; } }); g.stroke(); }); g.restore();
    };
    draw(); return () => cancelAnimationFrame(raf);
  }, [name, lang, width, height]);
  const spec = signals.get(name)?.spec;
  return <figure className="oc-trace">{spec && <figcaption><b>{spec.title[lang]}</b><small>{spec.unit}</small>{spec.channels.length > 1 && spec.channels.map(c => <i key={c.label.id} data-tone={c.tone} data-dash={c.dash || undefined}>{c.label[lang]}</i>)}</figcaption>}<canvas ref={ref} style={{ width: `calc(${width}px*var(--k))`, height: `calc(${height}px*var(--k))` }} role="img" aria-label={spec?.title[lang]} /></figure>;
}
