'use client';
import { meanOver, normalRnfl, QUADRANT, quadrantOf, RESIDUAL, rnfl, toDecibel } from '../../../lib/domain/eye/glaucoma';
import { damageOf } from '../../../content/scenes/glaucoma';
import type { ExtraProps } from './index';

const W = 520, H = 330, L = 52, R = 508, T = 16, B = 286, X = (t: number) => L + (t / 360) * (R - L), Y = (v: number) => B - (v / 200) * (B - T);
/** TSNIT order: angle counted from temporal through superior, nasal and inferior. */
const toDisc = (t: number) => 180 - t;
const path = (f: (t: number) => number) => Array.from({ length: 181 }, (_, i) => `${i ? 'L' : 'M'}${X(i * 2).toFixed(1)},${Y(f(i * 2)).toFixed(1)}`).join('');
const area = (hi: (t: number) => number, lo: (t: number) => number) => `${path(hi)}${Array.from({ length: 181 }, (_, i) => `L${X(360 - i * 2).toFixed(1)},${Y(lo(360 - i * 2)).toFixed(1)}`).join('')}Z`;
const NORMAL = path(t => normalRnfl(toDisc(t))), FLOOR = path(t => normalRnfl(toDisc(t)) * RESIDUAL), QUADS = ['temporal', 'superior', 'nasal', 'inferior'] as const, NAME = { temporal: { id: 'Temporal', en: 'Temporal' }, superior: { id: 'Superior', en: 'Superior' }, nasal: { id: 'Nasal', en: 'Nasal' }, inferior: { id: 'Inferior', en: 'Inferior' } };

function Profile({ input }: ExtraProps) {
  const id = input.lang === 'id', d = damageOf(input.params, input.step), now = (t: number) => rnfl(d, toDisc(t));
  const mean = (q: string) => { let s = 0, n = 0; for (let a = -179.5; a < 180; a++) if (quadrantOf(a) === q) { s += rnfl(d, a); n++; } return s / n; };
  return <figure className="oc-chart"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={id ? 'Tebal RNFL pada lingkaran pindai' : 'RNFL thickness on the scan circle'}>
    {[0, 50, 100, 150, 200].map(v => <g key={v}><path className="grid" d={`M${L},${Y(v)}H${R}`} /><text x={L - 9} y={Y(v) + 4.5} textAnchor="end">{v}</text></g>)}
    <path className="void" d={area(t => normalRnfl(toDisc(t)) * RESIDUAL, () => 0)} /><path className="gone" d={area(t => normalRnfl(toDisc(t)), now)} />
    <path className="normal" d={NORMAL} /><path className="floor" d={FLOOR} /><path className="now" d={path(now)} />
    {[['T', 0], ['S', 90], ['N', 180], ['I', 270], ['T', 360]].map(([n, t], i) => <text key={i} x={X(Number(t))} y={B + 24} textAnchor="middle" className="tick">{n}</text>)}
    <text x={L} y={B + 40} className="unit">µm</text></svg>
    <ul className="oc-key2"><li data-k="normal">{id ? 'Rata-rata normal' : 'Normal average'}</li><li data-k="now">{id ? 'Mata ini' : 'This eye'}</li><li data-k="floor">{id ? 'Bukan akson' : 'Not axons'}</li></ul>
    <dl className="oc-quads">{QUADS.map(q => { const v = mean(q), n = QUADRANT[q][0]; return <div key={q} className={v < n - QUADRANT[q][1] * 1.645 ? 'low' : ''}><dt>{NAME[q][input.lang]}</dt><dd>{Math.round(v)}<small> / {Math.round(n)}</small></dd></div>; })}</dl></figure>;
}
function When({ input }: ExtraProps) {
  const id = input.lang === 'id', loss = Number(input.params.loss), ang = Number(input.params.ang), n = normalRnfl(ang), x = (v: number) => 62 + v * 440, ya = (v: number) => 150 - v * 126, yb = (v: number) => 196 + (-v / 30) * 120, share = RESIDUAL + (1 - RESIDUAL) * (1 - loss), db = toDecibel(1 - loss), curve = Array.from({ length: 101 }, (_, i) => `${i ? 'L' : 'M'}${x(i / 100).toFixed(1)},${yb(toDecibel(1 - i / 100)).toFixed(1)}`).join('');
  const num = (v: number, k = 0) => { const s = v.toFixed(k).replace('-', '−'); return id ? s.replace('.', ',') : s; };
  return <figure className="oc-chart"><svg viewBox="0 0 520 356" role="img" aria-label={id ? 'RNFL dan sensitivitas terhadap akson yang hilang' : 'RNFL and sensitivity against axons lost'}>
    {[0, .5, 1].map(v => <g key={v}><path className="grid" d={`M62,${ya(v)}H502`} /><text x={52} y={ya(v) + 4.5} textAnchor="end">{v * 100}%</text></g>)}{[0, -10, -20, -30].map(v => <g key={v}><path className="grid" d={`M62,${yb(v)}H502`} /><text x={52} y={yb(v) + 4.5} textAnchor="end">{num(v)}</text></g>)}
    <rect className="void" x={62} y={ya(RESIDUAL)} width={440} height={ya(0) - ya(RESIDUAL)} /><path className="now" d={`M${x(0)},${ya(1)}L${x(1)},${ya(RESIDUAL)}`} /><path className="now field" d={curve} />
    <path className="cursor" d={`M${x(loss)},${ya(1)}V${yb(-30)}`} /><circle className="pt" cx={x(loss)} cy={ya(share)} r={6.5} /><circle className="pt field" cx={x(loss)} cy={yb(db)} r={6.5} />
    <text className="val" x={x(loss) + (loss > .6 ? -14 : 14)} y={ya(share) - 9} textAnchor={loss > .6 ? 'end' : 'start'}>{num(n * share)} µm</text><text className="val field" x={x(loss) + (loss > .6 ? -14 : 14)} y={yb(db) + (loss > .6 ? 20 : -9)} textAnchor={loss > .6 ? 'end' : 'start'}>{num(db, Math.abs(db) < 10 ? 1 : 0)} dB</text>
    <text className="name" x={502} y={ya(1) - 9} textAnchor="end">{id ? 'Tebal RNFL di berkas ini' : 'RNFL thickness in this bundle'}</text><text className="name" x={70} y={yb(-30) - 9}>{id ? 'Sensitivitas lapang pandang' : 'Field sensitivity'}</text>
    {[0, .25, .5, .75, 1].map(v => <text key={v} x={x(v)} y={338} textAnchor="middle">{v * 100}%</text>)}<text x={282} y={354} textAnchor="middle" className="unit">{id ? 'Akson hilang di berkas ini' : 'Axons lost in this bundle'}</text></svg></figure>;
}
function Inset(p: ExtraProps) {
  if (p.input.step !== 3 && p.input.step !== 4) return null; if (p.input.step === 4 && !p.input.revealed) return null;
  return <div className="oc-inset oc-right">{p.input.step === 3 ? <Profile {...p} /> : <When {...p} />}</div>;
}
void meanOver;
const extras = { Inset };
export default extras;
