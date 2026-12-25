import { describe, expect, it } from 'vitest';
import { afferentLogLoss, diameterFor, HEALTHY_PUPILS, latency, pooledFlux, PupilSim, steadyPupils, swingDifference, unifiedPupil, type PupilPatient } from '../../lib/domain/eye/pupil.ts';

const at = (p: PupilPatient, R: number, L = R, near = false) => steadyPupils(p, { lux: { R, L }, near });
const course = (s: PupilSim, ms: number, every = 2) => { const out: { t: number; R: number; L: number }[] = []; for (let i = 0; i < ms; i += every) { s.advance(every); out.push({ t: i + every, ...s.d }); } return out; };

describe('steady state against numbers printed by Watson & Yellott 2012', () => {
  it('equation 23: 0.174 cd/m², 20° field, age 20, two eyes gives 7.33 mm', () => expect(unifiedPupil(.174, 100 * Math.PI, 20, 2)).toBeCloseTo(7.33, 2));
  it('equals the simplified equation 27 for ages of 20 and over', () => {
    for (const [L, y] of [[.01, 20], [1, 45], [100, 60], [4000, 83]]) { const f = (L * 900 * Math.PI) ** .41; expect(unifiedPupil(L, 900 * Math.PI, y, 2)).toBeCloseTo((18.5172 + .122165 * f - .105569 * y + .000138645 * f * y) / (2 + .0630635 * f), 1); }
  });
  it('stays between 2 and 8 mm for adults, shrinks with light, and age matters most in the dark', () => {
    for (const age of [20, 40, 80]) for (const F of [0, 10, 1e4, 1e7]) { const d = diameterFor(F, age); expect(d).toBeGreaterThan(1.9); expect(d).toBeLessThan(8.3); }
    expect(diameterFor(1e4, 30)).toBeLessThan(diameterFor(10, 30)); expect(diameterFor(0, 20) - diameterFor(0, 80)).toBeGreaterThan(5 * Math.abs(diameterFor(1e7, 20) - diameterFor(1e7, 80)));
  });
  it('pooling of the two eyes reproduces both published cases', () => { expect(pooledFlux(700, 700)).toBeCloseTo(700, 6); expect(pooledFlux(700, 0)).toBeCloseTo(70, 6); expect(pooledFlux(0, 700)).toBeCloseTo(70, 6); });
});

describe('time course', () => {
  it('latency shortens with brightness', () => { expect(latency(1)).toBeGreaterThan(latency(100)); expect(latency(100)).toBeGreaterThan(latency(1000) - 1e-9); expect(latency(1000)).toBeGreaterThanOrEqual(.18); });
  it('a 0.8 s flash lands near 50 healthy adults (Kamal 2024: 4.2 → 2.8 mm, 0.2 s, 3.8 mm/s, 1.0 s)', () => {
    const s = new PupilSim({ ...HEALTHY_PUPILS, age: 33 }, { lux: { R: 3, L: 3 }, near: false }), d0 = s.d.R; s.set({ lux: { R: 1000, L: 3 }, near: false }); const a = course(s, 800); s.set({ lux: { R: 3, L: 3 }, near: false }); const c = [...a, ...course(s, 1500).map(p => ({ ...p, t: p.t + 800 }))];
    const min = c.reduce((x, y) => (y.R < x.R ? y : x)), start = c.find(p => d0 - p.R > .03)!, peak = Math.max(...c.slice(1).map((p, i) => (c[i].R - p.R) / .002));
    expect(d0).toBeGreaterThan(3.9); expect(d0).toBeLessThan(4.6); expect(min.R).toBeGreaterThan(2.6); expect(min.R).toBeLessThan(3.0); expect(start.t).toBeGreaterThan(170); expect(start.t).toBeLessThan(260); expect(peak).toBeGreaterThan(3); expect(peak).toBeLessThan(4.9); expect(min.t).toBeGreaterThan(850); expect(min.t).toBeLessThan(1200);
  });
  it('constricts faster than it redilates', () => {
    const s = new PupilSim(HEALTHY_PUPILS, { lux: { R: 1, L: 1 }, near: false }), d0 = s.d.R; s.set({ lux: { R: 1000, L: 1000 }, near: false }); const down = course(s, 6000), d1 = s.d.R, half = (d0 + d1) / 2, tDown = down.find(p => p.R < half)!.t; s.set({ lux: { R: 1, L: 1 }, near: false }); const tUp = course(s, 12000).find(p => p.R > half)!.t; expect(tUp).toBeGreaterThan(tDown * 1.7);
  });
  it('does not depend on the frame rate and comes to rest', () => {
    const run = (dt: number) => { const s = new PupilSim(HEALTHY_PUPILS, { lux: { R: 1, L: 1 }, near: false }); s.set({ lux: { R: 500, L: 1 }, near: false }); for (let t = 0; t < 1200; t += dt) s.advance(dt); return s; };
    expect(run(4).d.R).toBeCloseTo(run(24).d.R, 6); const s = run(16); expect(s.idle).toBe(false); s.advance(9000); expect(s.idle).toBe(true);
  });
  it('a pulse shorter than the latency still gives one response', () => { const s = new PupilSim(HEALTHY_PUPILS, { lux: { R: 1, L: 1 }, near: false }), d0 = s.d.L; s.set({ lux: { R: 1000, L: 1 }, near: false }); s.advance(100); s.set({ lux: { R: 1, L: 1 }, near: false }); const c = course(s, 3000); expect(d0 - Math.min(...c.map(p => p.L))).toBeGreaterThan(.15); expect(c.at(-1)!.L).toBeCloseTo(d0, 0); });
});

describe('lesions', () => {
  it('light in one eye constricts both equally', () => { const d = at(HEALTHY_PUPILS, 1000, 0); expect(d.R).toBeCloseTo(d.L, 9); expect(d.L).toBeLessThan(at(HEALTHY_PUPILS, 0).L - 2); });
  it('an afferent defect never causes anisocoria, but both pupils redilate when the light swings to that eye', () => {
    const p = { ...HEALTHY_PUPILS, afferent: { R: .4, L: 1 } }, d = at(p, 1000, 1); expect(d.R).toBeCloseTo(d.L, 9); expect(swingDifference(p, 1000, 1)).toBeGreaterThan(.2); expect(swingDifference(HEALTHY_PUPILS, 1000, 1)).toBeCloseTo(0, 9); expect(swingDifference({ ...p, afferent: { R: 1, L: .4 } }, 1000, 1)).toBeLessThan(-.2);
  });
  it('53 % fibre loss dims the light by 0.6 log unit and a quarter by less than 0.3 (Kerrison 2001)', () => { expect(afferentLogLoss(1 - .533)).toBeCloseTo(.6, 6); expect(afferentLogLoss(1 - .26)).toBeLessThan(.3); expect(afferentLogLoss(1)).toBeCloseTo(0, 9); });
  it('a third-nerve lesion leaves that pupil large to light in either eye', () => { const p = { ...HEALTHY_PUPILS, sphincter: { R: 0, L: 1 } }, d = at(p, 1000); expect(d.R).toBeGreaterThan(7); expect(d.L).toBeLessThan(3); expect(at(p, 1000, 1000, true).R).toBeGreaterThan(7); });
  it('Horner: anisocoria is larger in the dark, reacts to light, and the greatest difference is about 1.1 mm (Disse 2024)', () => {
    const p = { ...HEALTHY_PUPILS, age: 50, dilator: { R: 0, L: 1 } }, dark = at(p, 0), lit = at(p, 1000); expect(dark.L - dark.R).toBeGreaterThan(.4); expect(lit.L - lit.R).toBeLessThan(.15); expect(dark.R - lit.R).toBeGreaterThan(2);
    const s = new PupilSim(p, { lux: { R: 1000, L: 1000 }, near: false }); s.set({ lux: { R: 0, L: 0 }, near: false }); const c = course(s, 15000, 20), max = Math.max(...c.map(q => q.L - q.R)); expect(max).toBeGreaterThan(.9); expect(max).toBeLessThan(1.3); expect(max).toBeGreaterThan(dark.L - dark.R + .3);
  });
  it('tonic pupil: no light response, near response present but slow to release', () => {
    const p = { ...HEALTHY_PUPILS, tonic: { R: 1, L: 0 } }, lit = at(p, 100); expect(lit.R).toBeGreaterThan(7); expect(at(p, 100, 100, true).R).toBeLessThan(lit.R - 1.5);
    const s = new PupilSim(p, { lux: { R: 100, L: 100 }, near: true }); s.set({ lux: { R: 100, L: 100 }, near: false }); s.advance(4000); expect(at(p, 100).R - s.d.R).toBeGreaterThan(2);
  });
});
