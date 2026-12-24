'use client';
import { Eye, EyeOff, Focus } from 'lucide-react';
import { GROUP_NAMES, STRUCTURES, STRUCTURE_IDS, ORBITAL, type StructureId, type StructureText } from '../../../content/structures';
import { claimsOf, EXTRA_CONTROLS } from '../../../content/scenes/atlas';
import { tr } from '../../../content/scenes/types';
import { Controls, Fold } from '../Pieces';
import type { ExtraProps } from './index';
import type { ParamValues } from '../../../lib/domain/teach/sceneState';

const T = { fn: { id: 'Fungsi', en: 'Function' }, rel: { id: 'Hubungan anatomi', en: 'Relations' }, clin: { id: 'Korelasi klinis', en: 'Clinical correlation' }, micro: { id: 'Detail mikro', en: 'Micro detail' }, hide: { id: 'Sembunyikan', en: 'Hide' }, show: { id: 'Tampilkan', en: 'Show' }, iso: { id: 'Tampilkan sendiri', en: 'Show alone' }, all: { id: 'Tampilkan semua', en: 'Show everything' }, cam: { id: 'Arah pandang', en: 'Viewpoint' }, ana: { id: 'Lapisan dan ukuran', en: 'Layers and dimensions' }, sec: { id: 'Potongan bebas', en: 'Free section' } };
const MICRO: Partial<Record<StructureId, string>> = { cornea: 'micro-cornea', trabecular: 'micro-angle', schlemm: 'micro-angle', lens: 'micro-lens', iris: 'micro-ciliary', ciliary: 'micro-ciliary', retina: 'micro-retina', optic: 'micro-onh' };
const split = (v: unknown) => String(v).split(',').filter(Boolean), toggle = (v: unknown, id: string) => { const s = new Set(split(v)); if (s.has(id)) s.delete(id); else s.add(id); return [...s].sort().join(','); };

function Panel({ input, def, set, select, visit }: ExtraProps) {
  const l = input.lang, hidden = new Set(split(input.params.hidden)), iso = split(input.params.iso), sel = input.selected as StructureId | null, orbit = input.params.ctx === 'orbit';
  return <>
    <div className="oc-ctl"><Controls specs={def.params} defs={EXTRA_CONTROLS.camera} params={input.params} step={input.step} lang={l} set={set} />
      {sel && <button type="button" className="oc-act" onClick={() => set({ iso: iso.includes(sel) ? '' : sel })}><Focus size={16} style={{ verticalAlign: -3, marginRight: 8 }} />{iso.length ? T.all[l] : `${T.iso[l]}: ${STRUCTURES[sel].name[l]}`}</button>}{!sel && (iso.length > 0 || hidden.size > 0) && <button type="button" className="oc-act" onClick={() => set({ iso: '', hidden: '', peel: 0 })}>{T.all[l]}</button>}
      {sel && MICRO[sel] && <button type="button" className="oc-act" onClick={() => visit(MICRO[sel]!)}>{T.micro[l]}</button>}</div>
    {(Object.keys(GROUP_NAMES) as StructureText['group'][]).filter(g => orbit || !['muscle', 'cover', 'lacrimal'].includes(g) || (sel && STRUCTURES[sel].group === g) || true).map(g => <Fold key={g} title={tr(GROUP_NAMES[g], l)} open={sel ? STRUCTURES[sel].group === g : g === 'coat' || g === 'anterior'}><div className="oc-list">{STRUCTURE_IDS.filter(id => STRUCTURES[id].group === g).map(id => <div key={id} className={`oc-row ${hidden.has(id) ? 'off' : ''}`}><button type="button" aria-current={sel === id || undefined} onClick={() => { if (ORBITAL.has(id)) set({ ctx: 'orbit' }); if (hidden.has(id)) set({ hidden: toggle(input.params.hidden, id) }); select(sel === id ? null : id); }}>{STRUCTURES[id].name[l]}</button><button type="button" aria-label={`${hidden.has(id) ? T.show[l] : T.hide[l]} ${STRUCTURES[id].name[l]}`} onClick={() => set({ hidden: toggle(input.params.hidden, id) })}>{hidden.has(id) ? <EyeOff /> : <Eye />}</button></div>)}</div></Fold>)}
    <Fold title={T.ana[l]}><div className="oc-ctl"><Controls specs={def.params} defs={EXTRA_CONTROLS.anatomy} params={input.params} step={input.step} lang={l} set={set} /></div></Fold><Fold title={T.sec[l]} open={Boolean(input.params.sec)}><div className="oc-ctl"><Controls specs={def.params} defs={EXTRA_CONTROLS.section} params={input.params} step={input.step} lang={l} set={set} /></div></Fold>
  </>;
}
const extras = { Panel, onSelect: (id: string | null): ParamValues => (id && ORBITAL.has(id) ? { ctx: 'orbit' } : {}), known: STRUCTURE_IDS as readonly string[], about: ({ input }: Pick<ExtraProps, 'input'>) => { const s = input.selected && (STRUCTURES as Record<string, StructureText>)[input.selected]; if (!s) return null; const l = input.lang; return { title: s.name[l], sub: s.latin, lead: s.lead[l], folds: [{ title: T.fn[l], text: s.fn[l] }, { title: T.rel[l], text: s.rel[l] }, { title: T.clin[l], text: s.clin[l] }], claims: claimsOf(input.selected as StructureId) }; } };
export default extras;
