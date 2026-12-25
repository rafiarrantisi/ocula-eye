import { describe, expect, it } from 'vitest';
import * as G from '../../lib/domain/eye/glaucoma.ts';

const focal = (angle: number, width: number, loss: number, diffuse = 0): G.NerveDamage => ({ lesions: [{ angle, width, loss }], diffuse });
describe('normal structure reproduces the published values', () => {
  it('RNFL quadrant means (Alasil 2013) and global mean', () => {
    for (const q of ['inferior', 'superior', 'nasal', 'temporal'] as const) { let s = 0, n = 0; for (let a = -179.5; a < 180; a++) if (G.quadrantOf(a) === q) { s += G.normalRnfl(a); n++; } expect(s / n, q).toBeCloseTo(G.QUADRANT[q][0], 0); }
    expect(G.meanOver(G.normalRnfl)).toBeCloseTo(97.3, 0);
  });
  it('RNFL peaks lie superotemporal and inferotemporal, the inferior one higher', () => { expect(G.normalRnfl(G.PEAKS.inferior)).toBeGreaterThan(G.normalRnfl(G.PEAKS.superior)); expect(G.normalRnfl(G.PEAKS.superior)).toBeGreaterThan(G.normalRnfl(60)); });
  it('disc and cup diameters (Jonas 1988) and rim order inferior > superior > nasal > temporal', () => {
    expect(G.discRadius(0) * 2).toBeCloseTo(1.76, 2); expect(G.discRadius(90) * 2).toBeCloseTo(1.92, 2); expect((G.normalCupRadius(0) + G.normalCupRadius(180)) / 1.76).toBeCloseTo(0.39, 2); expect(G.verticalCupDisc(G.HEALTHY)).toBeCloseTo(0.34, 2);
    const [i, s, n, t] = [-90, 90, 0, 180].map(a => G.rimWidth(G.HEALTHY, a)); expect(i).toBeGreaterThan(s); expect(s).toBeGreaterThan(n); expect(n).toBeGreaterThan(t);
  });
});
describe('loss of axons drives structure and function together', () => {
  it('half the axons gone is about -3 dB; a tenth left is -10 dB (Hood & Kardon 2007)', () => { expect(G.totalDeviation(focal(0, 1, 0, .5), { x: -9, y: 9 })).toBeCloseTo(-3.01, 1); expect(G.totalDeviation(focal(0, 1, 0, .9), { x: -9, y: 9 })).toBeCloseTo(-10, 1); });
  it('RNFL falls to one third of normal and no further', () => { for (const a of [-101, 110, 0]) expect(G.rnfl(focal(0, 1, 0, 1), a) / G.normalRnfl(a)).toBeCloseTo(1 / 3, 6); });
  it('independent check: 36 % fewer axons gave -22 % RNFL and -38 % rim width in monkeys (Fortune 2016)', () => {
    const d = focal(0, 1, 0, .36); expect(1 - G.meanOver(a => G.rnfl(d, a)) / G.meanOver(G.normalRnfl)).toBeGreaterThan(.18); expect(1 - G.meanOver(a => G.rnfl(d, a)) / G.meanOver(G.normalRnfl)).toBeLessThan(.27); expect(1 - G.rimWidth(d, -90) / G.rimWidth(G.HEALTHY, -90)).toBeCloseTo(.36, 2);
  });
  it('an inferotemporal lesion gives a superior arcuate defect that respects the horizontal meridian', () => {
    const d = focal(-105, 16, 1), up = G.GRID_24_2.filter(p => p.y > 0 && !G.isBlindSpotPoint(p)).map(p => G.totalDeviation(d, p)), low = G.GRID_24_2.filter(p => p.y < 0 && !G.isBlindSpotPoint(p)).map(p => G.totalDeviation(d, p));
    expect(Math.min(...up)).toBeLessThan(-20); expect(Math.min(...low)).toBeGreaterThan(-0.5); expect(G.totalDeviation(d, { x: 3, y: 3 })).toBeGreaterThan(-3); // fixation spared
    expect(G.rimWidth(d, -105)).toBeLessThan(.2 * G.rimWidth(G.HEALTHY, -105)); expect(G.rimWidth(d, 90)).toBeCloseTo(G.rimWidth(G.HEALTHY, 90), 6);
  });
  it('mirror rule: superior loss of axons harms the lower field', () => { const d = focal(107, 16, 1); expect(G.totalDeviation(d, { x: -9, y: -9 })).toBeLessThan(-10); expect(G.totalDeviation(d, { x: -9, y: 9 })).toBeGreaterThan(-.5); });
  it('loss close to the temporal edge threatens fixation', () => { const d = focal(-155, 22, 1); expect(G.totalDeviation(d, { x: -3, y: 3 })).toBeLessThan(-8); });
  it('24-2 has 54 locations, two of them at the blind spot, and the disc is blind', () => { expect(G.GRID_24_2.length).toBe(54); expect(G.GRID_24_2.filter(G.isBlindSpotPoint).length).toBe(2); expect(G.inBlindSpot({ x: 15, y: -1 })).toBe(true); expect(G.inBlindSpot({ x: 0, y: 0 })).toBe(false); });
  it('field, rim, RNFL and axon count worsen monotonically along the modelled course', () => {
    let last = { db: 1, cdr: 0, lost: -1, rn: 1e9 }; for (let t = 0; t <= 1.0001; t += .1) { const d = G.course(t), now = { db: G.fieldSummary(d).meanDb, cdr: G.verticalCupDisc(d), lost: G.axonsLost(d), rn: G.meanOver(a => G.rnfl(d, a)) }; expect(now.db).toBeLessThanOrEqual(last.db + 1e-6); expect(now.cdr).toBeGreaterThanOrEqual(last.cdr - 1e-6); expect(now.lost).toBeGreaterThanOrEqual(last.lost); expect(now.rn).toBeLessThanOrEqual(last.rn + 1e-6); last = now; }
    expect(last.cdr).toBeLessThan(1); expect(last.cdr).toBeGreaterThan(.8);
  });
});
