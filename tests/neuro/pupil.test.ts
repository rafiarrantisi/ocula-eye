import { describe, expect, it } from 'vitest';
import { pupilResponse, swingingFlashlight } from '../../lib/domain/neuro/pupil.ts';

// Expected outcomes written as an independent truth table from the clinical
// rules (C-PUPIL-001..003), one row per side, not derived from the code.
const TABLE: { light: 'R' | 'L'; lesion: 'none' | 'optic-R' | 'optic-L' | 'cn3-R' | 'cn3-L'; R: boolean; L: boolean }[] = [
  { light: 'R', lesion: 'none', R: true, L: true },
  { light: 'L', lesion: 'none', R: true, L: true },
  { light: 'R', lesion: 'optic-R', R: false, L: false },
  { light: 'L', lesion: 'optic-R', R: true, L: true },
  { light: 'L', lesion: 'optic-L', R: false, L: false },
  { light: 'R', lesion: 'optic-L', R: true, L: true },
  { light: 'R', lesion: 'cn3-R', R: false, L: true },
  { light: 'L', lesion: 'cn3-R', R: false, L: true },
  { light: 'L', lesion: 'cn3-L', R: true, L: false },
  { light: 'R', lesion: 'cn3-L', R: true, L: false },
];

describe('pupillary light reflex truth table (complete lesions)', () => {
  it.each(TABLE)('light $light, lesion $lesion', row => {
    const out = pupilResponse({ light: row.light, lesion: row.lesion, severity: 1 });
    expect(out.R > 0.5).toBe(row.R);
    expect(out.L > 0.5).toBe(row.L);
  });
  it('darkness gives no constriction', () => {
    expect(pupilResponse({ light: 'none', lesion: 'none', severity: 1 })).toEqual({ R: 0, L: 0, afferentDrive: 0 });
  });
  it('an afferent lesion never causes anisocoria; an efferent lesion does', () => {
    for (const light of ['R', 'L'] as const) {
      const a = pupilResponse({ light, lesion: 'optic-R', severity: 0.6 });
      expect(a.R).toBeCloseTo(a.L, 10);
      const e = pupilResponse({ light, lesion: 'cn3-L', severity: 0.6 });
      expect(e.R).toBeGreaterThan(e.L);
    }
  });
});

describe('swinging flashlight', () => {
  it('localises the RAPD to the side of a partial optic nerve lesion', () => {
    expect(swingingFlashlight('optic-R', 0.6).rapd).toBe('R');
    expect(swingingFlashlight('optic-L', 0.3).rapd).toBe('L');
  });
  it('shows no RAPD for efferent lesions or no lesion', () => {
    expect(swingingFlashlight('cn3-R', 1).rapd).toBeNull();
    expect(swingingFlashlight('none', 1).rapd).toBeNull();
  });
});
