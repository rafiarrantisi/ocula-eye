'use client';
import { ALL_QUADRANTS, classify, fieldLoss, key, type Eye, type LesionSite } from '../../../lib/domain/neuro/visualPathway';
import { DEFECT } from '../../../content/scenes/visual-pathway';
import type { ExtraProps } from './index';

const FIELD = { left: ['#3f8fd8', '#1f4f9c'], right: ['#efa03a', '#b9501a'] };
/** Normal extent of the monocular field in degrees (temporal wider than nasal). */
const EXTENT = { temporal: 95, nasal: 60, up: 60, down: 74 };
function outline(eye: Eye) { const t = eye === 'OD' ? 1 : -1, pts: string[] = []; for (let k = 0; k <= 72; k++) { const a = k / 72 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), rx = c * t > 0 ? EXTENT.temporal : EXTENT.nasal, ry = s > 0 ? EXTENT.down : EXTENT.up, e = 2 / 2.35; pts.push(`${(Math.sign(c) * Math.abs(c) ** e * rx).toFixed(1)},${(Math.sign(s) * Math.abs(s) ** e * ry).toFixed(1)}`); } return `M${pts.join('L')}Z`; }
/** One visual field drawn as the patient sees it. */
export function FieldPlot({ eye, loss, lang, big, tint }: { eye: Eye; loss: Map<string, boolean>; lang: 'id' | 'en'; big?: boolean; tint?: boolean }) {
  const o = outline(eye), id = `vf-${eye}${big ? 'b' : ''}`, bx = eye === 'OD' ? 15 : -15;
  return <figure><svg viewBox="-100 -80 200 160" role="img" aria-label={`${eye}: ${ALL_QUADRANTS.filter(q => q.eye === eye && loss.get(key(q))).length} / 4 ${lang === 'id' ? 'kuadran hilang' : 'quadrants lost'}`}><defs><clipPath id={id}><path d={o} /></clipPath></defs><path className="vf-ok" d={o} />
    <g clipPath={`url(#${id})`}>{tint && ALL_QUADRANTS.filter(q => q.eye === eye).map(q => <rect key={key(q)} fill={FIELD[q.hemi][q.vert === 'upper' ? 0 : 1]} opacity={.62} x={q.hemi === 'left' ? -100 : 0} y={q.vert === 'upper' ? -80 : 0} width={100} height={80} />)}{ALL_QUADRANTS.filter(q => q.eye === eye).map(q => <rect key={key(q)} data-quadrant={key(q)} data-lost={loss.get(key(q)) ? 1 : 0} className="vf-lost" style={{ opacity: loss.get(key(q)) ? 1 : 0, transition: 'opacity .35s' }} x={q.hemi === 'left' ? -100 : 0} y={q.vert === 'upper' ? -80 : 0} width={100} height={80} />)}{[30, 60, 90].map(r => <circle key={r} r={r} className="vf-line" />)}<path className="vf-line" d="M-100,0H100M0,-80V80" /></g><ellipse className="vf-spot" cx={bx} cy={1.5} rx={3} ry={4} /><path className="vf-edge" d={o} />
    {big && <><text x={eye === 'OD' ? 62 : -62} y={-4} fontSize={6} textAnchor="middle">temporal</text><text x={eye === 'OD' ? -42 : 42} y={-4} fontSize={6} textAnchor="middle">nasal</text><text x={bx + 7} y={15} fontSize={6}>{lang === 'id' ? 'bintik buta' : 'blind spot'}</text>{[30, 60].map(r => <text key={r} x={2} y={-r + 6} fontSize={4.6}>{r}°</text>)}</>}</svg>
    <figcaption>{eye === 'OD' ? (lang === 'id' ? 'Mata kanan' : 'Right eye') : (lang === 'id' ? 'Mata kiri' : 'Left eye')}</figcaption></figure>;
}
function Inset({ input, def }: ExtraProps) {
  const l = input.lang; if (def.id === 'imaging') return input.step === 2 ? <div className="oc-inset oc-fields big" style={{ left: '69%', top: '50%', transform: 'translate(-50%,-52%)' }}><FieldPlot eye="OD" loss={new Map()} lang={l} big /></div> : null;
  const loss = fieldLoss(String(input.params.lesion) as LesionSite), c = classify(loss), side = c.side ? (l === 'id' ? (c.side === 'left' ? ' kiri' : ' kanan') : ` (${c.side})`) : '';
  return <div className="oc-inset" data-floor style={{ left: 24, bottom: 'max(62px, calc(var(--dock,60px) + 34px))' }}>{input.params.show !== 'field' && <ul className="oc-key"><li style={{ color: '#dd6b20' }}><span>{l === 'id' ? 'Retina nasal, menyilang' : 'Nasal retina, crossing'}</span></li><li style={{ color: '#2f6fbf' }}><span>{l === 'id' ? 'Retina temporal, tidak menyilang' : 'Temporal retina, uncrossed'}</span></li></ul>}<div className="oc-fields"><FieldPlot eye="OS" loss={loss} lang={l} tint={input.params.show === 'field'} /><FieldPlot eye="OD" loss={loss} lang={l} tint={input.params.show === 'field'} /></div><p className={input.revealed && c.name !== 'normal' ? 'oc-defect' : 'cap'} style={{ marginTop: 8 }}>{input.revealed ? DEFECT[c.name][l] + side : l === 'id' ? 'Baca polanya, lalu tebak lokasi lesi.' : 'Read the pattern, then place the lesion.'}</p></div>;
}
const extras = { Inset };
export default extras;
