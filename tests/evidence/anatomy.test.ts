import { describe, expect, it } from 'vitest';
import { orbitalStructures } from '../../components/atlas/orbitContent.ts';

// Guards the inspector text against the registry claims C-EOM-002/003 and C-ORBIT-001.
const text = (id: string) => {
  const s = orbitalStructures.find(x => x.id === id);
  if (!s) throw new Error(`missing ${id}`);
  return `${s.description} ${s.relation}`;
};

describe('orbital anatomy text matches registry claims', () => {
  it('C-EOM-002: innervation follows NBK519565, not the swapped NBK482428 sentence', () => {
    expect(text('rectus-lateral')).toMatch(/CN VI/);
    expect(text('oblique-superior')).toMatch(/CN IV/);
    for (const id of ['rectus-superior', 'rectus-inferior', 'rectus-medial', 'oblique-inferior', 'levator']) expect(text(id)).toMatch(/CN III/);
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
    const ids = orbitalStructures.filter(s => s.group === 'Sistem lakrimal').map(s => s.id);
    expect(ids).toEqual(['lacrimal-gland', 'puncta', 'canaliculi', 'lacrimal-sac', 'nasolacrimal']);
    expect(text('lacrimal-gland')).toMatch(/bukan sumber aqueous/);
  });
});
