import { describe, expect, it } from 'vitest';
import { motility, worstGaze, NINE_GAZES, type Side } from '../../lib/domain/neuro/motility.ts';

const base = { headTilt: 'none' as const, pupilInvolved: false };
const other = (s: Side): Side => (s === 'R' ? 'L' : 'R');
const toward = (s: Side) => (s === 'R' ? 1 : -1) as 1 | -1;

describe.each(['R', 'L'] as Side[])('palsies on side %s (independent expectations per side)', side => {
  it('normal: both eyes follow all nine gaze targets', () => {
    for (const g of NINE_GAZES) { const m = motility({ palsy: 'none', side, gaze: g, ...base }); expect([m.R.x, m.R.y, m.L.x, m.L.y]).toEqual([g.x, g.y, g.x, g.y]); }
  });
  it('CN VI: esotropia largest when looking toward the affected side (C-MOT-002)', () => {
    const towards = motility({ palsy: 'cn6', side, gaze: { x: toward(side), y: 0 }, ...base });
    const away = motility({ palsy: 'cn6', side, gaze: { x: -toward(side) as 1 | -1, y: 0 }, ...base });
    expect(towards.eso).toBeGreaterThan(0.9);
    expect(Math.abs(away.eso)).toBeLessThan(0.2);
    expect(worstGaze({ palsy: 'cn6', side, ...base }).x).toBe(toward(side));
  });
  it('CN III: affected eye down and out with ptosis; pupil only if involved (C-MOT-003, C-PUPIL-003)', () => {
    const m = motility({ palsy: 'cn3', side, gaze: { x: 0, y: 0 }, headTilt: 'none', pupilInvolved: true });
    const a = m[side];
    expect(a.y).toBeLessThan(0);
    expect(a.x * toward(side)).toBeGreaterThan(0); // temporal = out
    expect(a.ptosis && a.pupilDilated).toBe(true);
    expect(m[other(side)]).toMatchObject({ x: 0, y: 0, ptosis: false });
    expect(motility({ palsy: 'cn3', side, gaze: { x: 0, y: 0 }, ...base })[side].pupilDilated).toBe(false);
  });
  it('CN IV: hypertropia rises in opposite gaze and with head tilt to the same side (C-MOT-004)', () => {
    const opp = { x: -toward(side) as 1 | -1, y: 0 as const };
    const same = { x: toward(side), y: 0 as const };
    const h = (gaze: { x: -1 | 0 | 1; y: -1 | 0 | 1 }, headTilt: 'none' | Side = 'none') => motility({ palsy: 'cn4', side, gaze, headTilt, pupilInvolved: false }).hypertropia;
    expect(h(opp)).toBeGreaterThan(h(same));
    expect(h({ x: 0, y: 0 }, side)).toBeGreaterThan(h({ x: 0, y: 0 }, other(side)));
    expect(motility({ palsy: 'cn4', side, gaze: { x: 0, y: 0 }, ...base })[side].y).toBeGreaterThan(0);
  });
});
