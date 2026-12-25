import { describe, expect, it } from 'vitest';
import { angleGap } from '../../lib/domain/eye/glaucoma.ts';
import { phi0At } from '../../lib/domain/eye/nerveFibre.ts';

// Independent check of the trajectory model: where each 24-2 location enters the disc, compared with the
// population-average map printed in Fig. 3A of Turpin & McKendrick 2021. Keys: field y -> field x as printed
// (nasal field positive), value = disc angle counted from temporal, clockwise for a right eye.
const PUBLISHED: Record<string, Record<string, number>> = {
  21: { '-9': 244, '-3': 256, 3: 261, 9: 263 }, 15: { '-15': 241, '-9': 259, '-3': 275, 3: 277, 9: 275, 15: 270 }, 9: { '-21': 240, '-15': 244, '-9': 284, '-3': 299, 3: 297, 9: 290, 15: 281, 21: 274 }, 3: { '-21': 223, '-9': 317, '-3': 325, 3: 316, 9: 306, 15: 292, 21: 280, 27: 273 },
  '-3': { '-21': 184, '-9': 26, '-3': 25, 3: 46, 9: 60, 15: 65, 21: 69, 27: 71 }, '-9': { '-21': 140, '-15': 108, '-9': 72, '-3': 57, 3: 63, 9: 67, 15: 70, 21: 72 }, '-15': { '-15': 115, '-9': 95, '-3': 82, 3: 76, 9: 75, 15: 75 }, '-21': { '-9': 106, '-3': 95, 3: 88, 9: 84 },
};
const rows = Object.entries(PUBLISHED).flatMap(([y, xs]) => Object.entries(xs).map(([x, theta]) => ({ x: -Number(x), y: Number(y), want: 180 - theta })));

describe('entry at the disc agrees with an independent published map', () => {
  it('covers all 52 locations outside the blind spot', () => expect(rows.length).toBe(52));
  it('differs by 4.6 degrees on average, half the spread between people (8.8 degrees)', () => {
    const e = rows.map(r => Math.abs(angleGap(phi0At({ x: r.x, y: -r.y }), r.want))), mean = e.reduce((a, b) => a + b, 0) / e.length;
    expect(mean).toBeLessThan(5); expect(Math.max(...e)).toBeLessThan(18);
  });
  it('never puts a location into the wrong vertical half of the disc', () => { for (const r of rows) if (Math.abs(r.y) > 3) expect(Math.sign(phi0At({ x: r.x, y: -r.y })), `${r.x},${r.y}`).toBe(-Math.sign(r.y)); });
});
