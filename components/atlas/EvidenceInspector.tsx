'use client';
import { useEffect, useRef } from 'react';
import { X, ExternalLink } from 'lucide-react';
import { evidenceRegistry } from '../../content/evidence/registry';
import { claimsForStructure, sourceById, type Lang, type Representation, type Uncertainty, type ReviewStatus } from '../../lib/domain/evidence/schema';

// Dismissible evidence drawer anchored to the inspector. It never touches the
// 3D scene state, so opening and closing it leaves the camera where it was.

const T = {
  id: {
    title: 'Sumber', close: 'Tutup sumber', locator: 'Lokasi', read: 'Dibaca', abstract: 'abstrak', full: 'teks penuh',
    gap: 'Celah sumber pendukung', scope: 'Cakupan', registry: 'Registry',
    footer: 'Diperiksa terhadap sumber oleh tim pengembang. Belum direview dokter spesialis mata (SpM).',
  },
  en: {
    title: 'Sources', close: 'Close sources', locator: 'Locator', read: 'Read', abstract: 'abstract', full: 'full text',
    gap: 'Corroboration gap', scope: 'Scope', registry: 'Registry',
    footer: 'Checked against sources by the development team. Not yet reviewed by an ophthalmologist.',
  },
} as const;

const REPRESENTATION: Record<Representation, Record<Lang, string>> = {
  measured: { id: 'terukur', en: 'measured' },
  representative: { id: 'representatif', en: 'representative' },
  schematic: { id: 'skematik', en: 'schematic' },
  qualitative: { id: 'kualitatif', en: 'qualitative' },
};
const UNCERTAINTY: Record<Uncertainty, Record<Lang, string>> = {
  low: { id: 'ketidakpastian rendah', en: 'low uncertainty' },
  moderate: { id: 'ketidakpastian sedang', en: 'moderate uncertainty' },
  high: { id: 'ketidakpastian tinggi', en: 'high uncertainty' },
};
const REVIEW: Record<ReviewStatus, Record<Lang, string>> = {
  draft: { id: 'draf', en: 'draft' },
  'source-checked': { id: 'cek sumber', en: 'source-checked' },
  'spm-approved': { id: 'disetujui SpM', en: 'ophthalmologist-approved' },
};

export function hasEvidence(structure: string) {
  return claimsForStructure(evidenceRegistry, structure).length > 0;
}

export interface EvidenceInspectorProps {
  /** Atlas structure whose linked claims are shown. */
  structure?: string;
  /** Explicit claim IDs (teaching steps); takes precedence over `structure`. */
  claimIds?: string[];
  structureName: string;
  lang: Lang;
  onClose: () => void;
}

export function claimsByIds(ids: string[]) {
  return ids.map(id => evidenceRegistry.claims.find(c => c.id === id)).filter((c): c is NonNullable<typeof c> => Boolean(c));
}

export default function EvidenceInspector({ structure, claimIds, structureName, lang, onClose }: EvidenceInspectorProps) {
  const t = T[lang];
  const claims = claimIds ? claimsByIds(claimIds) : claimsForStructure(evidenceRegistry, structure ?? '');
  const panel = useRef<HTMLElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  useEffect(() => {
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); closeRef.current(); } };
    const onDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (panel.current && target && !panel.current.contains(target) && !target.closest('[data-evidence-toggle]')) closeRef.current();
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('pointerdown', onDown, true);
    return () => { window.removeEventListener('keydown', onKey, true); window.removeEventListener('pointerdown', onDown, true); };
  }, []);

  return (
    <section ref={panel} className="evidence-drawer" role="dialog" aria-modal="false" aria-labelledby="evidence-title" tabIndex={-1} data-testid="evidence-drawer">
      <header>
        <div><span className="eyebrow">{t.registry} v{evidenceRegistry.version}</span><h3 id="evidence-title">{t.title} · {structureName}</h3></div>
        <button type="button" className="evidence-close" onClick={onClose} aria-label={t.close} title={t.close}><X size={16} /></button>
      </header>
      <ol className="evidence-claims">
        {claims.map(c => (
          <li key={c.id} id={`claim-${c.id}`} data-claim={c.id}>
            <p className="evidence-text">{c.text[lang]}</p>
            <div className="evidence-tags">
              <span>{c.id}</span><span>{REPRESENTATION[c.representation][lang]}</span><span>{UNCERTAINTY[c.uncertainty][lang]}</span><span>{REVIEW[c.review][lang]}</span>
            </div>
            {c.refs.map(r => {
              const s = sourceById(evidenceRegistry, r.sourceId);
              if (!s) return null;
              return (
                <div className="evidence-ref" key={r.sourceId + r.locator}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer">{s.authors} ({s.year}). {s.title}<ExternalLink size={12} aria-hidden /></a>
                  <span className="evidence-locator">{t.locator}: {r.locator}</span>
                  <q>{r.quote}</q>
                  <span className="evidence-read">{t.read} {s.accessed} · {s.accessScope === 'abstract' ? t.abstract : t.full}{s.doi ? ` · doi:${s.doi}` : ''}</span>
                </div>
              );
            })}
            {c.corroborationGap && <p className="evidence-gap"><strong>{t.gap}:</strong> {c.corroborationGap}</p>}
          </li>
        ))}
      </ol>
      <footer>{t.footer}</footer>
    </section>
  );
}
