'use client';
import { bestDiameter, coneThreshold, DARK, midget, spotResponse, threshold, type Adapter } from '../../../lib/domain/eye/retinaCells';
import { STEPS } from '../../../content/scenes/live-retina';
import type { ExtraProps } from './index';
import { Trace } from './Trace';

const F = midget(), BEST = bestDiameter(F);
const pathOf = (n: number, f: (t: number) => [number, number]) => Array.from({ length: n + 1 }, (_, i) => { const [x, y] = f(i / n); return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`; }).join('');

function AreaCurve({ input }: ExtraProps) {
  const id = input.lang === 'id', d = Number(input.params.size), top = spotResponse(F, BEST), X = (v: number) => 40 + (v / 400) * 284, Y = (v: number) => 150 - v * 118, r = spotResponse(F, d), end = d > 250;
  return <figure className="oc-chart"><svg viewBox="0 0 330 196" role="img" aria-label={id ? 'Respons sel ON terhadap garis tengah bintik' : 'ON cell response against spot diameter'}>
    <text className="name" x={0} y={12}>{id ? 'Respons menurut ukuran bintik' : 'Response by spot size'}</text>{[0, .5, 1].map(v => <g key={v}><path className="grid" d={`M40,${Y(v)}H324`} /><text x={33} y={Y(v) + 4.5} textAnchor="end">{v * 100}%</text></g>)}
    <path className="normal" d={pathOf(160, t => [X(t * 400), Y(1 - Math.exp(-((t * 200) ** 2) / (2 * F.sc * F.sc)))])} /><path className="now" d={pathOf(200, t => [X(t * 400), Y(spotResponse(F, t * 400))])} />
    <path className="cursor" d={`M${X(d)},${Y(1)}V${Y(0)}`} /><circle className="pt" cx={X(d)} cy={Y(r)} r={6} /><text className="val" x={X(d) + (end ? -11 : 11)} y={Y(r) + 35} textAnchor={end ? 'end' : 'start'}>{Math.round((r / top) * 100)}%</text>
    {[0, 200, 400].map(v => <text key={v} x={X(v)} y={168} textAnchor="middle">{v}</text>)}<text x={182} y={188} textAnchor="middle" className="unit">{id ? 'Garis tengah bintik (µm)' : 'Spot diameter (µm)'}</text></svg>
    <ul className="oc-key2"><li>{id ? 'Pusat dan sekitar' : 'Centre and surround'}</li><li data-k="normal">{id ? 'Pusat saja' : 'Centre only'}</li></ul></figure>;
}
const EYES: Adapter[] = ['young', 'older', 'amd'], POWER: Record<number, { id: string; en: string }> = { 1: { id: '10', en: '10' }, [-1]: { id: '0,1', en: '0.1' }, [-3]: { id: '0,001', en: '0.001' }, [-5]: { id: '0,00001', en: '0.00001' } };
function DarkCurve({ input }: ExtraProps) {
  const id = input.lang === 'id', who = String(input.params.who) as Adapter, t = Number(input.params.t), X = (m: number) => 74 + (m / 40) * 426, Y = (l: number) => 34 + ((1.7 - l) / 6.8) * 286, now = threshold(who, t), c = DARK[who], line = (w: Adapter, from = 0, to = 40) => pathOf(200, q => { const m = from + (to - from) * q; return [X(m), Y(threshold(w, m).log)]; });
  return <figure className="oc-chart"><svg viewBox="0 0 520 372" role="img" aria-label={id ? 'Ambang cahaya selama adaptasi gelap' : 'Light threshold during dark adaptation'}>
    {[1, -1, -3, -5].map(v => <g key={v}><path className="grid" d={`M74,${Y(v)}H500`} /><text x={64} y={Y(v) + 4.5} textAnchor="end">{POWER[v][input.lang]}</text></g>)}
    {input.revealed && <>{EYES.filter(w => w !== who).map(w => <path key={w} className="floor" d={line(w)} />)}
    <path className="normal" d={pathOf(80, q => { const m = c.rcb + (40 - c.rcb) * q; return [X(m), Y(coneThreshold(c, m))]; })} /><path className="now field" d={line(who, 0, c.rcb)} /><path className="now" d={line(who, c.rcb, 40)} />
    <path className="cursor" d={`M${X(t)},${Y(1.7)}V${Y(-5)}`} /><circle className={now.by === 'cone' ? 'pt field' : 'pt'} cx={X(t)} cy={Y(now.log)} r={6.5} /></>}
    <text className="name" x={74} y={16}>{id ? 'Cahaya paling redup yang terlihat (cd/m²)' : 'Dimmest visible light (cd/m²)'}</text>{input.revealed && <><text className="tick" x={X(Math.min(c.rcb * .5, 6))} y={Y(-1.9) + 30} textAnchor="middle" style={{ fill: 'var(--lesion)' }}>{id ? 'Kerucut' : 'Cones'}</text><text className="tick" x={X(Math.min(33, c.rcb + 13))} y={Y(threshold(who, Math.min(33, c.rcb + 13)).log) - 13} style={{ fill: 'var(--accent)' }}>{id ? 'Batang' : 'Rods'}</text></>}
    {[0, 10, 20, 30, 40].map(v => <text key={v} x={X(v)} y={342} textAnchor="middle">{v}</text>)}<text x={287} y={364} textAnchor="middle" className="unit">{id ? 'Menit dalam gelap' : 'Minutes in the dark'}</text></svg></figure>;
}
function Inset(p: ExtraProps) {
  const { input } = p, s = input.step, l = input.lang, id = l === 'id'; if (s === STEPS.image) return null; if (s === STEPS.dark) return <div className="oc-inset oc-right"><DarkCurve {...p} /></div>;
  return <div className="oc-inset lr-side">
    {s === STEPS.cone && <><Trace key={`c${l}`} name="lr-cone" lang={l} width={330} height={132} /><Trace key={`b${l}`} name="lr-bip" lang={l} width={330} height={112} /></>}
    {s === STEPS.onoff && input.revealed && <><Trace key={`r1${l}`} name="lr-both" lang={l} width={330} height={136} /><Trace key={`s1${l}`} name="lr-both-spikes" lang={l} width={330} height={56} /></>}
    {s === STEPS.map && <><Trace key={`r2${l}`} name="lr-one" lang={l} width={330} height={136} /><Trace key={`s2${l}`} name="lr-one-spikes" lang={l} width={330} height={34} /></>}
    {s === STEPS.size && input.revealed && <><AreaCurve {...p} /><Trace key={`r3${l}`} name="lr-one" lang={l} width={330} height={92} /></>}
    {s === STEPS.fatigue && <Trace key={`f${l}`} name="lr-slow" lang={l} width={330} height={190} />}
    <ul className="lr-state"><li>{s === STEPS.map ? (id ? 'Laju naik' : 'Rate rises') : id ? 'Lebih positif, lebih aktif' : 'More positive, more active'}</li><li>{s === STEPS.map ? (id ? 'Laju turun' : 'Rate falls') : id ? 'Lebih negatif, lebih tenang' : 'More negative, quieter'}</li></ul></div>;
}
const extras = { Inset };
export default extras;
