import { describe, expect, it } from 'vitest';
import { pupilBlockState, irisBow, type CausalStage } from '../../lib/domain/clinical/pupilBlock.ts';

describe('relative pupillary block causal chain (C-PACG-001)', () => {
  it('progresses apposition → pressure difference → bombé → closure', () => {
    const s = ([0, 1, 2, 3] as CausalStage[]).map(stage => pupilBlockState({ stage, iridotomy: false, nonPupillaryMechanism: false }));
    expect(s.map(x => x.angle)).toEqual(['open', 'open', 'narrowing', 'closed']);
    expect(s.map(x => x.pressureDifference)).toEqual(['none', 'none', 'posterior>anterior', 'posterior>anterior']);
    expect(s.map(x => irisBow(x))).toEqual([0, 0, 0.5, 1]);
    expect(s[3].trabecularAccess).toBe('blocked');
  });

  it('never reports a numeric pressure, always carries the direction-only caveat', () => {
    for (const stage of [0, 1, 2, 3] as CausalStage[]) {
      const st = pupilBlockState({ stage, iridotomy: false, nonPupillaryMechanism: false });
      expect(Object.values(st).some(v => typeof v === 'number')).toBe(false);
      expect(st.caveats[0]).toMatch(/bukan nilai TIO/);
    }
  });

  it('C-PACG-003: iridotomy removes the pressure difference and reopens a pure pupil-block angle', () => {
    const st = pupilBlockState({ stage: 3, iridotomy: true, nonPupillaryMechanism: false });
    expect(st).toMatchObject({ pressureDifference: 'none', irisProfile: 'flat', angle: 'open', aqueousRoute: 'iridotomy' });
  });

  it('C-PACG-002: does not promise normalisation when another mechanism exists', () => {
    const st = pupilBlockState({ stage: 3, iridotomy: true, nonPupillaryMechanism: true });
    expect(st.angle).toBe('narrow-unresolved');
    expect(st.caveats.join(' ')).toMatch(/tidak dimodelkan/);
  });
});
