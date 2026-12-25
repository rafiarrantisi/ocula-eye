import { describe, expect, it } from 'vitest';
import { adaptingColour, blindSpotDistance, BLIND_SPOT_DEG, sizeAt, sweep } from '../../lib/domain/eye/entoptic.ts';
import { inBlindSpot } from '../../lib/domain/eye/glaucoma.ts';

describe('own-eyes demonstrations', () => {
  it('a mark 13.4 cm from the cross disappears at half a metre', () => expect(blindSpotDistance(13.4)).toBeCloseTo(50, 0));
  it('separation and distance grow together, so every seat has its own moment', () => expect(blindSpotDistance(140) / blindSpotDistance(14)).toBeCloseTo(10, 6));
  it('the dot is small enough to vanish: a 3 degree dot lies wholly inside the blind spot of the eye model', () => { for (let a = 0; a < 360; a += 30) expect(inBlindSpot({ x: BLIND_SPOT_DEG + 1.5 * Math.cos(a * Math.PI / 180), y: -1.2 + 1.5 * Math.sin(a * Math.PI / 180) })).toBe(true); expect(sizeAt(3, 50)).toBeCloseTo(2.8, 1); });
  it('the dot moves smoothly and returns', () => { expect(sweep(0)).toBe(0); expect(sweep(12)).toBeCloseTo(1, 6); expect(sweep(24)).toBeCloseTo(0, 6); let last = 0; for (let t = 0; t < 12; t += .1) { const v = sweep(t); expect(v).toBeGreaterThanOrEqual(last); expect(v - last).toBeLessThan(.02); last = v; } });
  it('adapting colours keep the luminance and turn the hue over', () => { const [r, g, b] = adaptingColour(.8, .5, .3), y = (a: number, c: number, d: number) => .2126 * a + .7152 * c + .0722 * d; expect(y(r, g, b)).toBeCloseTo(y(.8, .5, .3), 2); expect(r).toBeLessThan(g); expect(adaptingColour(.4, .4, .4)).toEqual([.4, .4, .4].map(v => expect.closeTo(v, 6))); });
});
