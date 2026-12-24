'use client';
import { evidenceRegistry } from '../../content/evidence/registry';
import { tr, type L10n } from '../../content/scenes/types';
import type { TeachLang } from '../../lib/domain/teach/sceneState';
import type { Strings } from './strings';

const UNC: Record<string, L10n> = { low: { id: 'rendah', en: 'low' }, moderate: { id: 'sedang', en: 'moderate' }, high: { id: 'tinggi', en: 'high' } };
/** Academic references: author, year, title, source, DOI/URL, locator and what each one supports. Internal ids stay in the registry. */
export default function References({ claims, lang, t }: { claims: string[]; lang: TeachLang; t: Strings }) {
  const cs = [...new Set(claims)].map(id => evidenceRegistry.claims.find(c => c.id === id)).filter(c => c !== undefined), bySource = new Map<string, { loc: Set<string>; txt: string[] }>();
  for (const c of cs) for (const r of c.refs) { const e = bySource.get(r.sourceId) ?? { loc: new Set(), txt: [] }; e.loc.add(r.locator); e.txt.push(c.text[lang]); bySource.set(r.sourceId, e); }
  const unsure = cs.filter(c => c.uncertainty !== 'low');
  return <><ol>{[...bySource].map(([id, e]) => { const s = evidenceRegistry.sources.find(x => x.id === id); if (!s) return null; return <li className="oc-ref" key={id}><p className="t">{s.title}</p><p className="m">{s.authors} ({s.year}). {s.container.replace(/; last update.*$/, '').replace(/\. Read for .*$/, '')}. <a href={s.doi ? `https://doi.org/${s.doi}` : s.url} target="_blank" rel="noreferrer">{s.doi ? `doi:${s.doi}` : new URL(s.url).hostname.replace(/^www\./, '')}</a></p><p className="m">{t.locator}: {[...e.loc].join('; ')}</p><ul>{[...new Set(e.txt)].map(x => <li key={x}>{x}</li>)}</ul></li>; })}</ol>
    {unsure.length > 0 && <p className="oc-fine">{t.uncertain}: {unsure.map(c => `${c.structure.replace('scene:', '')} ${tr(UNC[c.uncertainty], lang)}`).filter((x, i, a) => a.indexOf(x) === i).join(', ')}. {[...new Set(unsure.map(c => c.scope))].slice(0, 3).join(' ')}</p>}
    <p className="oc-fine">{t.review}</p></>;
}
