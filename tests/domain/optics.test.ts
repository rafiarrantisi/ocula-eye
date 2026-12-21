import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { solveEye, refraction, accommodationDemand, EMMETROPIC_AXIAL_MM, transferVergence } from '../../lib/domain/optics/eyeModel.ts';

// Fixture produced by scripts/qa/optics_handcalc.py (independent Gaussian-imaging
// derivation). Tolerances were fixed in that file before these tests were written.
interface RefCase { id: string; axialLengthMm: number; vertexMm: number; ocularD: number; spectacleD: number }
interface ImgCase { id: string; axialLengthMm: number; objectDistanceM: number | null; accommodationD: number; imageFromVertexMm: number }
interface CorrCase { id: string; axialLengthMm: number; objectDistanceM: number | null; lensPowerD: number; vertexMm: number; imageFromVertexMm: number }
const hand = JSON.parse(readFileSync('tests/fixtures/optics/handcalc.json', 'utf8')) as { tolerance: { D: number; mm: number }; refraction: RefCase[]; image: ImgCase[]; corrected: CorrCase[] };
const TOL_D = hand.tolerance.D, TOL_MM = hand.tolerance.mm;
const ok = <T,>(r: { ok: true; value: T } | { ok: false }) => { if (!r.ok) throw new Error('unexpected domain error'); return r.value; };

describe('optics model vs independent hand calculation', () => {
  it.each(hand.refraction)('$id', (c: RefCase) => {
    const r = ok(refraction(c.axialLengthMm, c.vertexMm));
    expect(Math.abs(r.ocularD - c.ocularD)).toBeLessThanOrEqual(TOL_D);
    expect(Math.abs(r.spectacleD - c.spectacleD)).toBeLessThanOrEqual(TOL_D);
  });
  it.each(hand.image)('$id', (c: ImgCase) => {
    const r = ok(solveEye({ axialLengthMm: c.axialLengthMm, accommodationD: c.accommodationD, objectDistanceM: c.objectDistanceM, correction: null }));
    expect(Math.abs(r.imageFromVertexMm - c.imageFromVertexMm)).toBeLessThanOrEqual(TOL_MM);
  });
  it.each(hand.corrected)('$id', (c: CorrCase) => {
    const r = ok(solveEye({ axialLengthMm: c.axialLengthMm, accommodationD: 0, objectDistanceM: c.objectDistanceM, correction: { powerD: c.lensPowerD, vertexMm: c.vertexMm } }));
    expect(Math.abs(r.imageFromVertexMm - c.imageFromVertexMm)).toBeLessThanOrEqual(TOL_MM);
  });
});

describe('optics model behaviour', () => {
  it('emmetropic axial length focuses infinity on the retina', () => {
    expect(EMMETROPIC_AXIAL_MM).toBeCloseTo(24.197, 2);
    expect(ok(solveEye({ axialLengthMm: EMMETROPIC_AXIAL_MM, accommodationD: 0, objectDistanceM: null, correction: null })).focus).toBe('on-retina');
  });
  it('long eye focuses in front of the retina (myopia), short eye behind (hyperopia)', () => {
    expect(ok(solveEye({ axialLengthMm: 25.5, accommodationD: 0, objectDistanceM: null, correction: null })).focus).toBe('in-front');
    expect(ok(solveEye({ axialLengthMm: 23, accommodationD: 0, objectDistanceM: null, correction: null })).focus).toBe('behind');
    expect(ok(refraction(25.5)).kind).toBe('myopia');
    expect(ok(refraction(23)).kind).toBe('hyperopia');
  });
  it('full correction restores focus on the retina', () => {
    const rx = ok(refraction(25.5)).spectacleD;
    expect(ok(solveEye({ axialLengthMm: 25.5, accommodationD: 0, objectDistanceM: null, correction: { powerD: rx, vertexMm: 12 } })).focus).toBe('on-retina');
  });
  it('a near object needs accommodation equal to its vergence in an emmetrope', () => {
    expect(ok(accommodationDemand({ axialLengthMm: EMMETROPIC_AXIAL_MM, objectDistanceM: 0.4, correction: null }))).toBeCloseTo(1 / 0.401595, 3);
  });
  it('axial sensitivity is near the ~3 D/mm rule of thumb (C-OPT-004), within 20%', () => {
    const a = ok(refraction(24)).spectacleD, b = ok(refraction(25)).spectacleD;
    expect(Math.abs(a - b)).toBeGreaterThan(2.4);
    expect(Math.abs(a - b)).toBeLessThan(3.6);
  });
  it('rejects out-of-domain input without producing numbers', () => {
    const r = solveEye({ axialLengthMm: 40, accommodationD: -1, objectDistanceM: 0.01, correction: { powerD: 50, vertexMm: 12 } });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.map(e => e.field).sort()).toEqual(['accommodationD', 'axialLengthMm', 'lensPowerD', 'objectDistanceM']);
    expect(refraction(Number.NaN).ok).toBe(false);
  });
  it('vergence transfer through zero distance is identity', () => {
    expect(transferVergence(-2.5, 0)).toBe(-2.5);
  });
});
