import { describe, expect, it } from 'vitest';
import fundus from '../../content/fundus.json';
import { DISC_AT, discDistance, layerThickness, LAYERS, totalThickness } from '../../lib/anatomy/retina.ts';

const { centre, half } = fundus.macula, dr = fundus.dr, inside = ([x, y]: number[]) => Math.hypot(x - centre[0], y - centre[1]) < half * .97, quad = ([x, y]: number[]) => `${x > fundus.disc[0] ? 'N' : 'T'}${y > 0 ? 'S' : 'I'}`;
describe('synthetic fundus geometry (right eye, examiner view)', () => {
  it('disc is nasal, slightly superior, 4.5 mm from the fovea (C-GEO-005)', () => { expect(fundus.disc[0]).toBeGreaterThan(0); expect(fundus.disc[1]).toBeGreaterThan(0); expect(Math.hypot(...fundus.disc)).toBeGreaterThan(3.76); expect([DISC_AT.x, DISC_AT.y]).toEqual(fundus.disc); });
  it('every lesion lies inside the displayed field', () => { for (const p of [...dr.ma, ...dr.blot_mod, ...dr.blot_sev, ...dr.flame_mod, ...dr.flame_sev, ...dr.cws, ...dr.cws_sev, ...dr.irma, ...dr.beads, dr.he, dr.nve, dr.nvd, dr.pre]) expect(inside(p), String(p)).toBe(true); });
  it('severe NPDR meets the 4-2-1 rule: haemorrhages in four quadrants, beading in two, IRMA in one (C-DR-003)', () => { expect(new Set([...dr.blot_mod, ...dr.blot_sev, ...dr.flame_sev].map(quad)).size).toBe(4); expect(new Set(dr.beads.map(quad)).size).toBeGreaterThanOrEqual(2); expect(dr.irma.length).toBeGreaterThanOrEqual(1); });
  it('new vessels at the disc sit on the disc; those elsewhere are more than one disc diameter away', () => { expect(discDistance(dr.nvd[0], dr.nvd[1])).toBeLessThan(1); expect(Math.hypot(dr.nve[0] - fundus.disc[0], dr.nve[1] - fundus.disc[1])).toBeGreaterThan(1.8); });
  it('cotton-wool spots and flame haemorrhages stay in the nerve-fibre-rich posterior pole', () => { for (const p of [...dr.cws, ...dr.flame_mod]) expect(Math.hypot(p[0] - fundus.disc[0], p[1] - fundus.disc[1])).toBeLessThan(5.5); });
});
describe('layer table (C-MRET-001, C-RETINA-001)', () => {
  it('has the ten layers in order', () => expect(LAYERS).toEqual(['ilm', 'nfl', 'gcl', 'ipl', 'inl', 'opl', 'onl', 'elm', 'pr', 'rpe']));
  it('thins at the fovea with inner layers displaced but photoreceptors kept', () => { const f = layerThickness(0, 0), p = layerThickness(-1.2, 0); expect(f.gcl).toBeLessThan(1); expect(f.pr).toBeGreaterThan(p.pr); expect(totalThickness(0, 0)).toBeLessThan(totalThickness(-1.2, 0) * .75); });
  it('has no photoreceptors at the disc while nerve fibres thicken towards it', () => { const d = layerThickness(DISC_AT.x, DISC_AT.y); expect(d.pr + d.onl + d.rpe).toBe(0); expect(layerThickness(3.3, .3).nfl).toBeGreaterThan(layerThickness(-3, .3).nfl * 2); });
});
