import { describe, expect, it } from 'vitest';
import { STRUCTURES, STRUCTURE_IDS, type StructureId } from '../../content/structures.ts';
import { evidenceRegistry } from '../../content/evidence/registry.ts';

// Guards the inspector text against the registry claims C-EOM-002/003 and C-ORBIT-001.
const text = (id: StructureId) => { const s = STRUCTURES[id]; return `${s.lead.id} ${s.fn.id} ${s.rel.id} ${s.clin.id}`; };

describe('orbital anatomy text matches registry claims', () => {
  it('C-EOM-002: innervation follows NBK519565, not the swapped NBK482428 sentence', () => {
    expect(text('rectus-lateral')).toMatch(/CN VI/);
    expect(text('oblique-superior')).toMatch(/CN IV/);
    for (const id of ['rectus-superior', 'rectus-inferior', 'rectus-medial', 'oblique-inferior', 'levator'] as const) expect(text(id)).toMatch(/CN III/);
  });

  it('C-EOM-003: primary actions', () => {
    expect(text('rectus-superior')).toMatch(/elevasi/i);
    expect(text('rectus-inferior')).toMatch(/depresi/i);
    expect(text('rectus-medial')).toMatch(/adduksi/i);
    expect(text('rectus-lateral')).toMatch(/abduksi/i);
    expect(text('oblique-superior')).toMatch(/intorsi.*depresi.*abduksi/i);
    expect(text('oblique-inferior')).toMatch(/ekstorsi.*elevasi/i);
  });

  it('C-ORBIT-001: lacrimal drainage order is represented', () => {
    const ids = STRUCTURE_IDS.filter(id => STRUCTURES[id].group === 'lacrimal');
    expect(ids).toEqual(['lacrimal-gland', 'puncta', 'canaliculi', 'lacrimal-sac', 'nasolacrimal']);
    expect(text('lacrimal-gland')).toMatch(/berbeda dari aqueous/);
  });
});

describe('structure texts', () => {
  const known = new Set(evidenceRegistry.claims.map(c => c.id));
  it('are bilingual and cite existing claims', () => { for (const id of STRUCTURE_IDS) { const s = STRUCTURES[id]; for (const t of [s.name, s.lead, s.fn, s.rel, s.clin]) expect(t.id.length > 2 && t.en.length > 2, id).toBe(true); expect(s.claims.length, id).toBeGreaterThan(0); for (const c of s.claims) expect(known.has(c), `${id}: ${c}`).toBe(true); } });
});
