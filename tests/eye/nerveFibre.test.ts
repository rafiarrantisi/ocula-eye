import { describe, expect, it } from 'vitest';
import { bundleTable, coefficients, phi, phi0At, polarToRetina, retinaToPolar, trajectory } from '../../lib/domain/eye/nerveFibre.ts';

describe('nerve fibre bundle trajectories (Jansonius 2009)', () => {
  it('c rises from about 0.5 nasally to about 3 (superior) and 1.5 (inferior) temporally, as the paper states', () => {
    expect(coefficients(60).c).toBeCloseTo(0.5, 1); expect(coefficients(180).c).toBeGreaterThan(2.9);
    expect(coefficients(-60).c).toBeLessThan(0.65); expect(coefficients(-180).c).toBeCloseTo(1.5, 1);
  });
  it('the printed minus sign would throw superior fibres off the retina; the sign used does not', () => {
    const printed = (p: number, r: number) => p + Math.exp(-1.9 + 3.9 * Math.tanh(-(p - 121) / 14)) * (r - 4) ** (1.9 + 1.4 * Math.tanh(-(p - 121) / 14));
    expect(printed(75, 15)).toBeGreaterThan(1000);
    for (const p of [60, 75, 90, 120, 150, 170]) expect(phi(p, 15)).toBeLessThan(181);
  });
  it('bundles keep their order: phi grows with phi0 at every distance', () => {
    for (const r of [5, 8, 12, 16, 20, 26]) for (const s of [1, -1]) { let last = -1; for (let p = 0; p <= 180; p += 2) { const a = Math.abs(phi(s * p, r)); if (a > 180) break; expect(a, `${s * p} at ${r}`).toBeGreaterThanOrEqual(last - 1e-9); last = a; } }
  });
  it('phi0At inverts the trajectories', () => {
    for (const p of [-170, -140, -110, -80, -30, 20, 70, 100, 130, 160, 176]) for (const r of [6, 10, 14]) { const a = phi(p, r); if (Math.abs(a) >= 180) continue; expect(phi0At(polarToRetina(r, a))).toBeCloseTo(p, 3); }
  });
  it('coordinate transform round-trips and the fovea lies on the raphe, temporal to the disc', () => {
    for (const q of [{ x: 3, y: 9 }, { x: -12, y: -4 }, { x: 22, y: 10 }]) { const { r, phi: a } = retinaToPolar(q), b = polarToRetina(r, a); expect(b.x).toBeCloseTo(q.x, 6); expect(b.y).toBeCloseTo(q.y, 6); }
    expect(Math.abs(retinaToPolar({ x: 0, y: 0 }).phi)).toBeCloseTo(180, 6);
  });
  it('fibres from just above and below the temporal raphe enter opposite poles of the disc', () => {
    const up = phi0At({ x: -9, y: 1 }), down = phi0At({ x: -9, y: -1 });
    expect(up).toBeGreaterThan(90); expect(down).toBeLessThan(-90); expect(up - down).toBeGreaterThan(150);
  });
  it('the arcuate fibres curve around the fovea', () => { const t = trajectory(-110), low = Math.min(...t.map(p => p.y)); expect(low).toBeLessThan(-9); expect(t[t.length - 1].x).toBeLessThan(-8); });
  it('the shader table agrees with the direct solution', () => {
    const t = bundleTable(); for (const [x, y] of [[-10, 8], [4, -9], [20, 12], [-18, -6]]) { const { r, phi: a } = retinaToPolar({ x, y }), j = Math.round(r / t.rMax * (t.nr - 1)), i = Math.floor((a + 180) / 360 * t.na), rr = j / (t.nr - 1) * t.rMax, aa = (i + .5) / t.na * 360 - 180; expect(t.data[j * t.na + i] * 180).toBeCloseTo(phi0At(polarToRetina(rr, aa)), 0); }
  });
});
