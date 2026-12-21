import type { EvidenceRegistry } from '../../../lib/domain/evidence/schema.ts';
import { evidenceRegistry } from '../../../content/evidence/registry.ts';

// Deep copies so the real registry is never mutated by a fixture.
const clone = (): EvidenceRegistry => JSON.parse(JSON.stringify(evidenceRegistry));

/** Acceptance 01-3: one claim ID broken in the structure link. */
export function brokenClaimLink(): EvidenceRegistry {
  const reg = clone();
  reg.structures = reg.structures.map(s => s.structure === 'cornea'
    ? { ...s, claims: s.claims.map(id => (id === 'C-CORNEA-007' ? 'C-CORNEA-099' : id)) }
    : s);
  return reg;
}

/** A claim pointing at a source that is not in the registry. */
export function brokenSourceRef(): EvidenceRegistry {
  const reg = clone();
  reg.claims = reg.claims.map(c => c.id === 'C-CORNEA-002'
    ? { ...c, refs: [{ ...c.refs[0], sourceId: 'missing-source' }] }
    : c);
  return reg;
}

/** Repository content may not claim specialist sign-off. */
export function forgedApproval(): EvidenceRegistry {
  const reg = clone();
  reg.claims = reg.claims.map(c => c.id === 'C-CORNEA-001' ? { ...c, review: 'spm-approved' as const } : c);
  return reg;
}

/** Single-source claim that hides its corroboration gap. */
export function hiddenCorroborationGap(): EvidenceRegistry {
  const reg = clone();
  reg.claims = reg.claims.map(c => c.id === 'C-CORNEA-004' ? { ...c, corroborationGap: undefined } : c);
  return reg;
}
