import { describe, expect, it } from 'vitest';
import { accommodationAt, blurDisc, defocusAt, streetPupil, extraStraylight, focusFor, logStraylight, LOG_S_YOUNG, dbLost } from '../../lib/domain/eye/perception.ts';
import { afferent, binocular, healthyEye, sensitivity, type EyeState } from '../../lib/domain/eye/living.ts';

describe('blur and focus', () => {
  it('a 4 mm pupil and 3 D of defocus give a blur disc of about 0.69 degrees', () => expect(blurDisc(4, 3)).toBeCloseTo(0.6875, 3));
  it('a myope of -3 D sees 33 cm sharply without effort and never the distance', () => { const m = { error: -3, amplitude: 8 }; expect(focusFor(m, 3)).toBe(3); expect(defocusAt(m, 0, 0)).toBe(-3); });
  it('a hyperope sees the distance by accommodating, a presbyope loses the near card', () => { expect(defocusAt({ error: 2, amplitude: 8 }, 0, 0)).toBe(0); expect(defocusAt({ error: 0, amplitude: 1 }, 1.8, 1.8)).toBeCloseTo(.8, 6); expect(defocusAt({ error: 0, amplitude: 1 }, 0, 0)).toBe(0); });
});
describe('ageing', () => {
  it('objective accommodation follows Anderson 2008', () => { for (const [age, d] of [[20, 6.9], [30, 6.1], [40, 3.3], [50, .7]]) expect(accommodationAt(age)).toBeCloseTo(d, 1); });
  it('pupil on a day street is small at every age and shrinks with age at night', () => { expect(streetPupil(25, false)).toBeGreaterThan(2); expect(streetPupil(25, false)).toBeLessThan(2.8); expect(streetPupil(25, true)).toBeGreaterThan(5); expect(streetPupil(70, true)).toBeLessThan(4.7); });
});
describe('straylight', () => { it('doubles by 65 and triples by 77 years (van den Berg 2007)', () => { expect(10 ** (logStraylight(65) - LOG_S_YOUNG)).toBeCloseTo(2, 6); expect(10 ** (logStraylight(77) - LOG_S_YOUNG)).toBeCloseTo(2.97, 1); expect(extraStraylight(LOG_S_YOUNG)).toBe(0); }); });
describe('one state read by several examinations', () => {
  const sick: EyeState = { eye: 'OD', nerve: { lesions: [{ angle: -105, width: 20, loss: 1 }], diffuse: 0 }, pathway: 'none' }, well = healthyEye('OS');
  it('a healthy fellow eye covers the scotoma, which is why patients miss it', () => { const p = { x: -9, y: 9 }; expect(sensitivity(sick, p)).toBeLessThan(.05); expect(binocular(sick, well, p.x, p.y)).toBe(1); });
  it('a homonymous lesion is not covered by the other eye', () => { const r: EyeState = { ...healthyEye('OD'), pathway: 'occipital-L' }, l: EyeState = { ...healthyEye('OS'), pathway: 'occipital-L' }; expect(binocular(r, l, 10, 5)).toBe(0); expect(binocular(r, l, -10, 5)).toBe(1); });
  it('the pupil signal falls with the field and is zero behind a cut optic nerve', () => { expect(afferent(well)).toBeCloseTo(1, 6); expect(afferent(sick)).toBeLessThan(1); expect(afferent(sick)).toBeGreaterThan(.7); expect(afferent({ ...healthyEye('OD'), pathway: 'optic-nerve-R' })).toBe(0); });
  it('dB lost is the inverse of the linear scale', () => { expect(dbLost(.5)).toBeCloseTo(3.01, 2); expect(dbLost(0)).toBe(30); });
});
