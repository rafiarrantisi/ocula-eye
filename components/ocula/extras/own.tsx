'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { adaptingColour, blindSpotDistance, BOUMA, LETTER, sizeAt, sweep } from '../../../lib/domain/eye/entoptic';
import { clock } from '../scenes/own-eyes';
import type { ExtraProps } from './index';

const LETTERS = 'CDEFHKNPRUVZ', pick = (n: number, not = '') => { const a = [...LETTERS].filter(c => !not.includes(c)); return a[Math.floor(n * a.length) % a.length]; };
function useSize() { const [s, set] = useState({ w: 0, h: 0 }); useEffect(() => { const f = () => set({ w: innerWidth, h: innerHeight }); f(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []); return s; }
/** Runs `f` on every frame with the simulation clock. */
function useFrame(f: () => void) { const r = useRef(f); useEffect(() => { r.current = f; }); useEffect(() => { let id = 0; const g = () => { r.current(); id = requestAnimationFrame(g); }; id = requestAnimationFrame(g); return () => cancelAnimationFrame(id); }, []); }
const Cross = ({ x, y, r = 15 }: { x: number; y: number; r?: number }) => <g className="own-cross"><path d={`M${x - r},${y}H${x + r}M${x},${y - r}V${y + r}`} /></g>;

/** Blind spot, with or without a line running through the gap. */
function BlindSpot({ input, w, h, line }: { input: ExtraProps['input']; w: number; h: number; line: boolean }) {
  const dot = useRef<SVGGElement>(null), left = useRef<SVGPathElement>(null), right = useRef<SVGPathElement>(null), out = useRef<HTMLParagraphElement>(null), s = input.params.eye === 'R' ? 1 : -1, y = h * .46, x0 = s > 0 ? w * .17 : w * .83, span = w * .63, cm = Number(input.params.w) / w, id = input.lang === 'id';
  useFrame(() => {
    const px = w * .16 + (span - w * .16) * sweep(clock.t), sep = px * cm, dist = blindSpotDistance(sep), r = Math.max(9, sizeAt(line ? 2.6 : 3, dist) / cm / 2), x = x0 + s * px; dot.current?.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${(r / 50).toFixed(4)})`);
    if (line) { left.current?.setAttribute('d', `M${x0 + s * w * .045},${y}H${(x - s * r).toFixed(1)}`); right.current?.setAttribute('d', `M${(x + s * r).toFixed(1)},${y}H${x0 + s * w * .72}`); }
    if (out.current) { const d = dist / 100, t = d >= 1 ? `${d.toFixed(1)} m` : `${Math.round(d * 100)} cm`; out.current.textContent = id ? `Sekarang hilang bagi mata yang berjarak ${t.replace('.', ',')} dari layar` : `Now vanishing for an eye ${t} from the screen`; }
  });
  return <><svg width={w} height={h} role="img" aria-label={id ? 'Tanda silang dan titik yang bergeser' : 'A cross and a moving dot'}>{line && <><path ref={left} className="own-line" /><path ref={right} className="own-line" /></>}<Cross x={x0} y={y} /><g ref={dot}><circle r={50} className="own-dot" /></g></svg><p ref={out} className="own-say" style={{ top: h * .46 + 92 }} /></>;
}
function Crowding({ input, w, h, seed }: { input: ExtraProps['input']; w: number; h: number; seed: number }) {
  const y = h * .46, x0 = w * .30, E = Math.min(w * .42, h * .62), size = E * LETTER, gap = Number(input.params.gap) * E, alone = Boolean(input.params.alone), R = (n: number) => { const v = Math.sin((seed + 1) * 127.1 + n * 311.7) * 43758.5; return v - Math.floor(v); }, a = pick(R(1)), b = pick(R(2), a), c = pick(R(3), a + b), id = input.lang === 'id', x = x0 + E, open = Number(input.params.gap) >= BOUMA;
  return <><svg width={w} height={h} role="img" aria-label={id ? 'Huruf di tepi pandang' : 'Letters in side vision'}><Cross x={x0} y={y} /><g className="own-letter" style={{ fontSize: size * 1.38 }}><text x={x} y={y}>{a}</text>{!alone && <><text x={x - gap} y={y}>{b}</text><text x={x + gap} y={y}>{c}</text></>}</g></svg>{!alone && <p className="own-say" style={{ top: y + size + 54 }}>{open ? (id ? 'Tetangga cukup jauh: huruf tengah umumnya terbaca' : 'Neighbours far enough: the middle letter can usually be read') : id ? 'Tetangga terlalu dekat: huruf tengah sulit dikenali' : 'Neighbours too close: the middle letter is hard to name'}</p>}</>;
}
function Countdown({ x, y, left, total }: { x: number; y: number; left: number; total: number }) { const r = 17, c = 2 * Math.PI * r; return <g className="own-count"><circle cx={x} cy={y} r={r} /><circle cx={x} cy={y} r={r} strokeDasharray={`${c * left / total} ${c}`} transform={`rotate(-90 ${x} ${y})`} /><circle cx={x} cy={y} r={4.5} className="own-fix" /></g>; }
/** Seconds since the last press of Start, in simulation time; null before it. */
function useRun(limit: number) { const [t, set] = useState<number | null>(null), from = useRef<number | null>(null), seen = useRef(clock.event); useFrame(() => { if (clock.event !== seen.current) { seen.current = clock.event; from.current = clock.t; } if (from.current === null) return; const v = Math.min(limit, clock.t - from.current); set(o => (o !== null && Math.abs(o - v) < .08 && v < limit ? o : v)); }); return t; }
const PATCH = [['#e9a7c9', 0], ['#9fd0e6', 60], ['#f0c48f', 120], ['#b7d9a4', 180], ['#c3b2ea', 240], ['#f2b3a7', 300]] as const;
function Fading({ w, h, lang }: { w: number; h: number; lang: 'id' | 'en' }) {
  const t = useRun(20), x = w / 2, y = h * .46, R = Math.min(w, h) * .27, done = t !== null && t >= 20;
  return <><svg width={w} height={h} role="img" aria-label={lang === 'id' ? 'Bercak warna lembut mengelilingi titik tengah' : 'Soft coloured patches around a central point'}><defs>{PATCH.map(([c], i) => <radialGradient key={c} id={`own-p${i}`}><stop offset="0" stopColor={c} stopOpacity=".62" /><stop offset=".45" stopColor={c} stopOpacity=".34" /><stop offset="1" stopColor={c} stopOpacity="0" /></radialGradient>)}</defs>{PATCH.map(([, a], i) => <circle key={a} cx={x + R * Math.cos(a * Math.PI / 180)} cy={y + R * Math.sin(a * Math.PI / 180)} r={R * .62} fill={`url(#own-p${i})`} />)}<Countdown x={x} y={y} left={t === null ? 20 : 20 - t} total={20} /></svg>{done && <p className="own-say" style={{ top: y + R + 96 }}>{lang === 'id' ? 'Sekarang gerakkan matamu' : 'Now move your eyes'}</p>}</>;
}
const HOLD = 20, SHOW = 9;
function Afterimage({ w, h, lang }: { w: number; h: number; lang: 'id' | 'en' }) {
  const a = useRef<HTMLCanvasElement>(null), t = useRun(HOLD + SHOW + 1), phase = t === null || t < HOLD ? 'adapt' : t < HOLD + SHOW ? 'grey' : 'true', [ready, setReady] = useState(false), px = useRef<Record<string, ImageData>>({}), W = 960, H = 540, bw = Math.min(w * .74, h * .60 * 16 / 9), bh = bw * 9 / 16;
  useEffect(() => { let off = false; const im = new Image(); im.src = '/scene/street-day.webp'; void im.decode().then(() => { if (off) return; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(im, 0, 0, W, H); const real = g.getImageData(0, 0, W, H), grey = new ImageData(W, H), adapt = new ImageData(W, H), d = real.data; for (let i = 0; i < d.length; i += 4) { const r = d[i] / 255, q = d[i + 1] / 255, b = d[i + 2] / 255, y = (.2126 * r + .7152 * q + .0722 * b) * 255, k = adaptingColour(r, q, b, 1.5); grey.data[i] = grey.data[i + 1] = grey.data[i + 2] = y; adapt.data[i] = k[0] * 255 * .72 + 58; adapt.data[i + 1] = k[1] * 255 * .72 + 58; adapt.data[i + 2] = k[2] * 255 * .72 + 58; grey.data[i + 3] = adapt.data[i + 3] = 255; } px.current = { true: real, grey, adapt }; setReady(true); }).catch(() => setReady(false)); return () => { off = true; }; }, []);
  useEffect(() => { const p = px.current[phase]; if (ready && p) a.current?.getContext('2d')?.putImageData(p, 0, 0); }, [ready, phase]);
  const y = h * .495, say = phase === 'grey' ? (lang === 'id' ? 'Gambar ini abu-abu' : 'This picture is grey') : phase === 'true' ? (lang === 'id' ? 'Warna aslinya' : 'Its real colours') : '';
  return <><canvas ref={a} width={W} height={H} className="own-pic" style={{ width: bw, height: bh, left: (w - bw) / 2, top: y - bh / 2 }} /><svg width={w} height={h} role="img" aria-label={lang === 'id' ? 'Gambar jalan dengan warna terbalik' : 'Street picture in reversed colours'}><Countdown x={w / 2} y={y} left={phase === 'adapt' ? HOLD - (t ?? 0) : 0} total={HOLD} /></svg>{say && <p className="own-say" style={{ top: y + bh / 2 + 16 }}>{say}</p>}</>;
}
function Inset({ input }: ExtraProps) {
  const { w, h } = useSize(), [seed, setSeed] = useState(3), seen = useRef(clock.event), s = input.step; useFrame(() => { if (s === 2 && clock.event !== seen.current) { seen.current = clock.event; setSeed(n => n + 1); } });
  const node = useMemo(() => { if (!w) return null; if (s < 2) return <BlindSpot input={input} w={w} h={h} line={s === 1} />; if (s === 2) return <Crowding input={input} w={w} h={h} seed={seed} />; return s === 3 ? <Fading w={w} h={h} lang={input.lang} /> : <Afterimage w={w} h={h} lang={input.lang} />; }, [w, h, s, input, seed]);
  return <div className="own-stage" key={s} data-ready={w ? 1 : 0}>{node}</div>;
}
const extras = { Inset };
export default extras;
