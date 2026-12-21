import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { evidenceRegistry } from '../../content/evidence/registry.ts';
import { validateRegistry, claimsForStructure, registryRows, toCsv, bibliographyMarkdown, BUKTI_COLUMNS } from '../../lib/domain/evidence/schema.ts';
import { brokenClaimLink, brokenSourceRef, forgedApproval, hiddenCorroborationGap } from '../fixtures/evidence/broken.ts';

const codes = (reg: Parameters<typeof validateRegistry>[0]) => validateRegistry(reg).map(i => i.code);

describe('evidence registry', () => {
  it('accepts the real registry', () => {
    expect(validateRegistry(evidenceRegistry)).toEqual([]);
  });

  it('rejects a broken claim ID in a structure link and orphans the real claim', () => {
    expect(codes(brokenClaimLink())).toEqual(expect.arrayContaining(['link-claim-missing', 'claim-orphan']));
  });

  it('rejects a claim that cites an unknown source', () => {
    expect(codes(brokenSourceRef())).toContain('claim-source-missing');
  });

  it('refuses specialist approval asserted in the repository', () => {
    expect(codes(forgedApproval())).toContain('claim-review');
  });

  it('requires single-source claims to declare their corroboration gap', () => {
    expect(codes(hiddenCorroborationGap())).toContain('claim-corroboration');
  });

  it('does not mutate the real registry when fixtures break copies', () => {
    brokenClaimLink();
    expect(validateRegistry(evidenceRegistry)).toEqual([]);
  });

  it('links every cornea claim and keeps each mapped file in the repo', () => {
    const claims = claimsForStructure(evidenceRegistry, 'cornea');
    expect(claims.length).toBeGreaterThanOrEqual(7);
    for (let i = 1; i <= 7; i++) expect(claims.map(c => c.id)).toContain(`C-CORNEA-00${i}`);
    for (const c of claims) for (const p of [...c.code, ...c.test]) expect(existsSync(p.split('#')[0]), p).toBe(true);
  });

  it('exports CSV rows in the BUKTI.csv column order with formula guarding', () => {
    const rows = registryRows(evidenceRegistry);
    expect(rows.every(r => r.length === BUKTI_COLUMNS.length)).toBe(true);
    expect(toCsv([['=1+1', 'a,b']])).toBe("'=1+1,\"a,b\"\n");
  });

  it('builds a bibliography that lists every source', () => {
    const md = bibliographyMarkdown(evidenceRegistry);
    for (const s of evidenceRegistry.sources) expect(md).toContain(`[${s.id}]`);
  });
});
