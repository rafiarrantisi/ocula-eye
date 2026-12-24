import { describe, expect, it } from 'vitest';
import { BUNDLES, LESION_AT, SEGMENTS, segmentStates, siteOf, strand, V1 } from '../../lib/anatomy/pathway.ts';
import { fieldLoss, LESIONS, type LesionSite } from '../../lib/domain/neuro/visualPathway.ts';

// Independent oracle, written from the referenced texts (C-VP-001..003), not from the code:
// quadrants lost per lesion as eye + patient-side + vertical half.
const U = 'upper', L = 'lower', q = (eye: string, h: string, ...v: string[]) => v.map(x => `${eye}:${h}:${x}`), hom = (h: string, ...v: string[]) => [...q('OD', h, ...v), ...q('OS', h, ...v)];
const ORACLE: Record<LesionSite, string[]> = { none: [], 'optic-nerve-R': [...q('OD', 'left', U, L), ...q('OD', 'right', U, L)], 'optic-nerve-L': [...q('OS', 'left', U, L), ...q('OS', 'right', U, L)], chiasm: [...q('OD', 'right', U, L), ...q('OS', 'left', U, L)], 'optic-tract-R': hom('left', U, L), 'optic-tract-L': hom('right', U, L), 'meyer-R': hom('left', U), 'meyer-L': hom('right', U), 'parietal-R': hom('left', L), 'parietal-L': hom('right', L), 'occipital-R': hom('left', U, L), 'occipital-L': hom('right', U, L) };

describe('lesion → field table against an independent oracle', () => { for (const l of LESIONS) it(l, () => { const lost = [...fieldLoss(l)].filter(([, v]) => v).map(([k]) => k).sort(); expect(lost).toEqual([...ORACLE[l]].sort()); }); });
describe('drawn fibres agree with the computed field loss', () => {
  it('a bundle is interrupted exactly when its quadrant is lost, and stays intact otherwise', () => { for (const l of LESIONS) for (const b of BUNDLES) { const s = segmentStates(b, l), broken = SEGMENTS.some(x => s[x] !== 'intact'); expect(broken, `${l} ${b.id}`).toBe(ORACLE[l].includes(b.id)); } });
  it('a left tract lesion spares half of each optic nerve', () => { for (const eye of [1, -1]) { const n = BUNDLES.filter(b => b.eyeSide === eye), hit = n.filter(b => segmentStates(b, 'optic-tract-L').nerve !== 'intact'); expect(hit).toHaveLength(2); expect(n).toHaveLength(4); } });
});
describe('anatomical course', () => {
  const S = BUNDLES.flatMap(b => [[.1, .1], [.5, .5], [.9, .9]].map(([a, c]) => ({ b, ...strand(b, a, c) })));
  it('nasal retina is medial and crosses; temporal retina is lateral and does not', () => { for (const { b, pts } of S) { const off = (pts[0][0] - 31 * b.eyeSide) * b.eyeSide; expect(off < 0, b.id).toBe(b.crosses); expect(Math.sign(pts.at(-1)![0]) === b.eyeSide, b.id).toBe(!b.crosses); } });
  it('inferior retina takes Meyer’s loop to the lower bank, superior retina the parietal route to the upper bank', () => { for (const { b, pts } of S) { const end = pts.at(-1)![1], mid = (V1(1, 'upper')[1] + V1(1, 'lower')[1]) / 2; expect(end > mid, b.id).toBe(b.superiorRetina); expect(siteOf(b, 'radiation')!.startsWith('parietal')).toBe(b.superiorRetina); } });
  it('Meyer’s loop swings forward and its tip lies 24–47 mm behind the temporal pole (C-GEO-006)', () => { const pole = -42; for (const { b, pts, cuts } of S) { if (b.superiorRetina) continue; const tip = Math.min(...pts.slice(cuts[2] + 1, cuts[3] + 1).map(p => p[2])); expect(tip).toBeLessThan(4); expect(tip - pole).toBeGreaterThan(24); expect(tip - pole).toBeLessThan(47); } });
  it('lesion markers sit on the structure and side they are named after', () => { for (const l of LESIONS) { if (l === 'none') continue; const x = LESION_AT[l].p[0]; if (l === 'chiasm') expect(x).toBe(0); else expect(Math.sign(x)).toBe(l.endsWith('R') ? 1 : -1); } });
});
