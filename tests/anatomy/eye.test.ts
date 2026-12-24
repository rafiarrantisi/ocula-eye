import { describe, expect, it } from 'vitest';
import * as E from '../../lib/anatomy/eye.ts';
import { CENTRE, INSERTION_MM, LACRIMAL, LIMBUS_ANGLE, muscles, TROCHLEA } from '../../lib/anatomy/orbit.ts';

const dist = (a: readonly number[], b: readonly number[]) => Math.hypot(...a.map((v, i) => v - b[i]));
const xAt = (p: E.Pt[], r: number) => { for (let i = 1; i < p.length; i++) if ((p[i - 1][1] - r) * (p[i][1] - r) <= 0) { const t = (r - p[i - 1][1]) / (p[i][1] - p[i - 1][1] || 1); return p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t; } return NaN; };
const states: [string, E.AnteriorState][] = [['rest', E.ANTERIOR], ['bombé', { ...E.ANTERIOR, bow: 1, gap: .012 }], ['bowed', { ...E.ANTERIOR, bow: .5, gap: .012 }], ['miosis', { ...E.ANTERIOR, pupilR: 1 }], ['mydriasis', { ...E.ANTERIOR, pupilR: 3.5 }], ['accommodated', { ...E.ANTERIOR, acc: 1 }], ['shallow', { ...E.ANTERIOR, chamberDepth: 2.1, bow: 1, gap: .012, pupilR: 2.7 }]];

describe('measured dimensions', () => {
  it('cornea: central thickness 0.535 mm, thicker at the periphery, 11.7 mm wide (C-CORNEA-007, C-GEO-001)', () => { const c = E.cornea(), n = c.a.length - 1; expect(c.a[0][0] - c.b[0][0]).toBeCloseTo(.535, 3); expect(dist(c.a[n], c.b[n])).toBeGreaterThan(.6); expect(2 * c.a[n][1]).toBeCloseTo(11.7, 1); });
  it('globe is about 24 mm across and the axial length parameter is the vertex–retina distance (C-GLOBE-001)', () => { const s = E.sclera(24); expect(2 * Math.max(...s.a.map(p => p[1]))).toBeCloseTo(24, 0); for (const al of [21, 24, 24.2, 28]) expect(E.EYE.corneaApex - E.retina(al).b.at(-1)![0]).toBeCloseTo(al, 1); });
  it('sclera: thin at the equator, thickest at the posterior pole (C-GEO-002)', () => { const s = E.sclera(), th = s.a.map((p, i) => dist(p, s.b[i])), eq = th[s.a.findIndex(p => p[0] < E.EYE.globeC)]; expect(eq).toBeGreaterThan(.36); expect(eq).toBeLessThan(.5); expect(th.at(-1)).toBeGreaterThan(.85); expect(th.at(-1)).toBeLessThan(1.05); });
  it('lens: diameter within one SD of 9.58 mm; 8 D thickens it by about 0.06 mm/D (C-GEO-003)', () => { expect(2 * E.EYE.lensR).toBeGreaterThan(9.58 - .49); expect(2 * E.EYE.lensR).toBeLessThan(9.58 + .49); const a = E.lensPoles(E.ANTERIOR), b = E.lensPoles({ ...E.ANTERIOR, acc: 1 }); expect((b.th - a.th) / 8).toBeGreaterThan(.05); expect((b.th - a.th) / 8).toBeLessThan(.075); expect((b.front - a.front) / 8).toBeCloseTo(.04, 2); });
  it('disc lies nasal to the fovea at a measured distance; ciliary processes reach 0.5–0.8 mm (C-GEO-005, C-MCIL-001)', () => { const d = E.DISC3(), f = E.onRetina(0, 0), chord = dist(d, f); expect(d[2]).toBeLessThan(f[2]); expect(chord).toBeGreaterThan(3.76); expect(chord).toBeLessThan(5.1); const h = Math.max(...Array.from({ length: 100 }, (_, i) => E.processHeight(i / 100))); expect(h).toBeGreaterThan(.5); expect(h).toBeLessThan(.8); });
});
describe('tissue never interpenetrates', () => {
  for (const [name, s] of states) it(name, () => {
    const ir = E.iris(s), co = E.cornea(), wall = E.innerWall(); void wall;
    for (let r = s.pupilR + .1; r < 5.4; r += .2) { const back = xAt(ir.b, r), front = xAt(ir.a, r); expect(front, `iris thickness r=${r}`).toBeGreaterThan(back); if (r < E.EYE.lensR - .3) expect(back, `iris behind lens front r=${r}`).toBeGreaterThan(E.lensFrontX(r, s) - .03); if (r < 5.2) expect(front, `iris through cornea r=${r}`).toBeLessThan(xAt(co.b, r)); }
  });
});
describe('aqueous stays inside its chambers (C-AQ-002)', () => {
  for (const [name, s] of states) it(name, () => {
    const ir = E.iris(s), r = E.aqueousRoutes(s); for (const [x, y] of r.behind.slice(1, -1)) if (y > s.pupilR + .1) expect(x, `behind iris at r=${y}`).toBeLessThan(xAt(ir.b, y) + .01);
    for (const [x, y] of r.front.slice(1, -4)) { if (y > s.pupilR + .05) expect(x, `front of iris at r=${y}`).toBeGreaterThan(xAt(ir.a, y) - .02); expect(x, `inside cornea at r=${y}`).toBeLessThan(xAt(E.cornea().b, y) + .01); }
    expect(r.front.at(-1)).toEqual(E.angleMarks().schlemm);
  });
  it('leaves by the pupil unless an iridotomy is open', () => { const s = E.ANTERIOR; expect(E.aqueousRoutes(s).behind.at(-1)![1]).toBeLessThan(s.pupilR); expect(E.aqueousRoutes(s, 'iridotomy').behind.at(-1)![1]).toBeGreaterThan(4); });
  it('bombé narrows the angle recess', () => { const w = (b: number) => { const a = E.anteriorChamber({ ...E.ANTERIOR, bow: b, gap: b ? .012 : .11 }), k = 42; return a.a[k][0] - a.b[k][0]; }; expect(w(1)).toBeLessThan(w(0) * .45); });
});
describe('orbit', () => {
  it('rectus insertions follow the spiral of Tillaux (C-EOM-001)', () => { for (const m of muscles()) { if (!(m.id in INSERTION_MM)) continue; const p = m.path.at(-1)!.p, v = p.map((x, i) => x - CENTRE[i]), ang = Math.acos(v[0] / Math.hypot(...v)); expect((ang - LIMBUS_ANGLE) * 12, m.id).toBeCloseTo(INSERTION_MM[m.id as keyof typeof INSERTION_MM], 1); } });
  it('no muscle path enters the globe', () => { for (const m of muscles()) for (const s of m.path) expect(dist(s.p, CENTRE), m.id).toBeGreaterThan(11.95); });
  it('sides and turns: lateral temporal, medial nasal, superior oblique via the trochlea, both obliques insert behind the equator', () => { const M = Object.fromEntries(muscles().map(m => [m.id, m])); expect(M['rectus-lateral'].path.at(-1)!.p[2]).toBeGreaterThan(8); expect(M['rectus-medial'].path.at(-1)!.p[2]).toBeLessThan(-8); expect(Math.min(...M['oblique-superior'].path.map(s => dist(s.p, TROCHLEA)))).toBeLessThan(1); for (const id of ['oblique-superior', 'oblique-inferior']) { const p = M[id].path.at(-1)!.p; expect(p[0]).toBeLessThan(CENTRE[0]); expect(p[2]).toBeGreaterThan(0); } expect(M['oblique-inferior'].path[0].p[0]).toBeGreaterThan(0); });
  it('tears run from puncta medially to the sac and down the duct (C-ORBIT-001)', () => { expect(LACRIMAL.punctaUp[2]).toBeGreaterThan(LACRIMAL.sac[0][2]); expect(LACRIMAL.duct.at(-1)![1]).toBeLessThan(LACRIMAL.sac[0][1] - 15); });
});
