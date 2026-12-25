import { describe, expect, it } from 'vitest';
import { commandFor, gazeOf, GEOMETRY, HEALTHY, listing, netForce, pairInnervation, settle, tensions } from '../../lib/domain/eye/muscles.ts';
import { deviation, hessChart, prismDioptres, pulseShare, type Palsy } from '../../lib/domain/eye/alignment.ts';
import { HEALTHY_STATE, mainSequence, Oculomotor, type OculoState } from '../../lib/domain/eye/oculomotor.ts';
import { def as movement } from '../../content/scenes/eye-movement.ts';

const dev = (palsy: Palsy, x = 0, y = 0, severity = 1, side: 'R' | 'L' = 'R') => deviation({ palsy, side, severity, gaze: { x, y } });
const sim = (s: Partial<OculoState>, look = { x: 0, y: 0 }) => { const o = new Oculomotor({ ...HEALTHY_STATE, ...s }); o.settleNow(look); return o; };

describe('six muscles (Robinson 1975 as restated by Clement 1985)', () => {
  it('geometry gives the textbook actions: SR up-in-intorts, IR down-in-extorts, SO down-out-intorts, IO up-out-extorts', () => {
    const a = (m: keyof typeof GEOMETRY) => { const v = GEOMETRY[m].axis; return { out: v[1], up: -v[0], intort: v[2] }; };
    expect(a('lr').out).toBeGreaterThan(.99); expect(a('mr').out).toBeLessThan(-.99);
    const sr = a('sr'), ir = a('ir'), so = a('so'), io = a('io'); expect(sr.up).toBeGreaterThan(.8); expect(sr.out).toBeLessThan(0); expect(sr.intort).toBeGreaterThan(.2); expect(ir.up).toBeLessThan(-.8); expect(ir.out).toBeLessThan(0); expect(ir.intort).toBeLessThan(-.2);
    expect(so.up).toBeLessThan(-.4); expect(so.out).toBeGreaterThan(0); expect(so.intort).toBeGreaterThan(Math.abs(so.up)); expect(io.up).toBeGreaterThan(.4); expect(io.intort).toBeLessThan(-io.up);
  });
  it('reciprocal innervation keeps the published product and primary-position tension near 10 g', () => { for (const d of [-2, 0, 1.3]) { const [p, q] = pairInnervation(d); expect((p + 9.7) * (q + 9.7)).toBeCloseTo(13.7 ** 2, 6); } const T = tensions([0, 0, 0], commandFor(0, 0), { strength: HEALTHY }); expect(T.lr).toBeGreaterThan(8); expect(T.lr).toBeLessThan(16); expect(T.mr).toBeGreaterThan(8); });
  it('a healthy eye goes exactly where it is told, without torsion, over the whole range', () => { for (const h of [-40, -20, 0, 25, 40]) for (const v of [-30, 0, 30]) { const c = commandFor(h, v), p = gazeOf(settle(c, { strength: HEALTHY })); expect(p.h).toBeCloseTo(h, 2); expect(p.v).toBeCloseTo(v, 2); expect(p.t).toBeCloseTo(0, 2); expect(Math.hypot(...netForce(listing(h, v), c, { strength: HEALTHY }))).toBeLessThan(1e-3); } });
});

describe('palsies emerge from the mechanics', () => {
  it('CN VI: esotropia, greatest looking to the weak side, inside the measured 5–40 prism dioptres (Kemanetzoglou 2024)', () => {
    const p = dev('cn6').h, side = dev('cn6', 15).h, away = dev('cn6', -15).h; expect(p).toBeLessThan(-5); expect(side).toBeLessThan(p); expect(away).toBeGreaterThan(p); expect(prismDioptres(p)).toBeGreaterThan(5); expect(prismDioptres(p)).toBeLessThan(40); expect(Math.abs(dev('cn6').v)).toBeLessThan(1.5);
  });
  it('CN IV: hypertropia worse in adduction and down-gaze, with extorsion of a few degrees as in Clement’s charts', () => {
    const p = dev('cn4'), add = dev('cn4', -15), abd = dev('cn4', 15), down = dev('cn4', -15, -15); expect(p.v).toBeGreaterThan(1.5); expect(add.v).toBeGreaterThan(p.v); expect(abd.v).toBeLessThan(p.v); expect(down.v).toBeGreaterThan(add.v); expect(p.t).toBeGreaterThan(2);
    const so30 = dev('cn4', 0, -15, .7); expect(so30.t).toBeGreaterThan(3); expect(so30.t).toBeLessThan(8); // printed predictions: 5–8° depending on version
  });
  it('CN III: the eye rests out, cannot rise or adduct, and intorts on attempted down-gaze (the trochlear nerve still works)', () => { const p = dev('cn3'); expect(p.h).toBeGreaterThan(10); expect(dev('cn3', 0, 15).v).toBeLessThan(-10); expect(dev('cn3', -15).h).toBeGreaterThan(20); expect(dev('cn3', 0, -15).t).toBeLessThan(p.t - 2); });
  it('INO: straight ahead and abduction are normal, only adduction falls short', () => { expect(Math.abs(dev('ino').h)).toBeLessThan(.5); expect(Math.abs(dev('ino', 15).h)).toBeLessThan(.5); expect(dev('ino', -15).h).toBeGreaterThan(5); });
  it('left and right lesions are mirror images and severity grades the deviation', () => { expect(dev('cn6', -15, 5, 1, 'L').h).toBeCloseTo(-dev('cn6', 15, 5).h, 6); expect(dev('cn4', 0, 0, 1, 'L').image.tilt).toBeCloseTo(-dev('cn4').image.tilt, 6); expect(Math.abs(dev('cn6', 0, 0, .5).h)).toBeLessThan(Math.abs(dev('cn6').h)); expect(dev('cn6', 0, 0, 0).h).toBe(0); expect(dev('none').h).toBe(0); });
  it('secondary deviation exceeds primary (Hering)', () => { for (const palsy of ['cn6', 'cn4'] as const) { const a = deviation({ palsy, side: 'R', severity: .6, gaze: { x: 0, y: 0 } }), b = deviation({ palsy, side: 'R', severity: .6, gaze: { x: 0, y: 0 }, fixating: 'R' }); expect(Math.hypot(b.h, b.v)).toBeGreaterThan(Math.hypot(a.h, a.v) * (palsy === 'cn6' ? 1.2 : 1)); } });
  it('the second image lies opposite to the deviation: uncrossed in esotropia, below for the higher eye', () => { expect(dev('cn6').image.x).toBeGreaterThan(5); expect(dev('cn4').image.y).toBeLessThan(-1); });
  it('the chart of the weak eye is the smaller one', () => { const span = (fix: 'R' | 'L') => { const c = hessChart({ palsy: 'cn6', side: 'R', severity: .5 }, fix), x = c.map(q => q.eye.x); return Math.max(...x) - Math.min(...x); }; expect(span('L')).toBeLessThan(span('R')); });
  it('only the agonist share of the pulse is lost', () => { const i = { palsy: 'cn6', side: 'R', severity: 1 } as const; expect(pulseShare(i, 1, 0)).toBeLessThan(.15); expect(pulseShare(i, -1, 0)).toBeGreaterThan(.99); });
});

describe('movement in time', () => {
  it('saccades follow the human main sequence (Guadron 2023) within 10 % from 10 to 30 degrees and 20 % at 5', () => { for (const A of [5, 10, 20, 30]) { const o = sim({}); o.target = { x: A, y: 0 }; o.advance(700); expect(o.last!.amplitude).toBeGreaterThan(A * .9); expect(Math.abs(o.last!.peak / mainSequence(A) - 1)).toBeLessThan(A < 10 ? .2 : .1); expect(o.saccades).toBe(1); } });
  it('comes to rest on the target, waits one latency, and does not depend on the frame rate', () => { const run = (dt: number) => { const o = sim({}); o.target = { x: 12, y: 6 }; for (let t = 0; t < 960; t += dt) o.advance(dt); return o; }; const o = run(16); expect(Math.hypot(o.error().x, o.error().y)).toBeLessThan(.5); expect(o.busy).toBe(false); expect(run(4).eyes.R.x).toBeCloseTo(run(32).eyes.R.x, 6); const q = sim({}); q.target = { x: 12, y: 0 }; q.advance(195); expect(Math.abs(q.eyes.R.x)).toBeLessThan(.1); });
  it('pursuit catches a 15 deg/s target with one catch-up saccade and then nearly matches its speed', () => { const o = sim({}); o.targetV = { x: 15, y: 0 }; o.advance(1000); expect(o.eyes.R.vx).toBeGreaterThan(13); expect(o.eyes.R.vx).toBeLessThan(16); expect(o.saccades).toBeLessThanOrEqual(2); });
  it('head impulse: the eyes stay on target with a working canal; with the canal lost they are carried along and catch up', () => {
    const turn = (R: number) => { const o = sim({ canal: { R, L: 1 } }); for (let i = 0; i < 170; i++) { const u = i / 170; o.headV = { x: 15 * 30 * u * u * (1 - u) ** 2 / .17, y: 0 }; o.advance(1); } o.headV = { x: 0, y: 0 }; const lag = Math.abs(o.error().x); o.advance(600); return { lag, end: Math.abs(o.error().x), saccades: o.saccades }; };
    const ok = turn(1), lost = turn(0); expect(ok.lag).toBeLessThan(3); expect(lost.lag).toBeGreaterThan(8); expect(lost.saccades).toBeGreaterThan(0); expect(lost.end).toBeLessThan(1);
  });
  const drift = (s: Partial<OculoState>, x: number) => { const o = sim(s, { x, y: 0 }); o.advance(2000); const v: number[] = [], n0 = o.saccades; for (let i = 0; i < 3000; i++) { o.advance(1); if (Math.abs(o.eyes.R.vx) < 25) v.push(o.eyes.R.vx); } v.sort((a, b) => a - b); return { slow: v[v.length >> 1], beats: (o.saccades - n0) / 3 }; };
  it('a leaky integrator makes nystagmus only in eccentric gaze, with a decaying centripetal drift', () => {
    const s = { integrator: 2, pursuit: 0 }; expect(drift(s, 0).beats).toBe(0); const r = drift(s, 20), l = drift(s, -20); expect(r.slow).toBeLessThan(-7); expect(l.slow).toBeGreaterThan(7); expect(r.beats).toBeGreaterThan(1.5);
    const o = sim({ ...s, light: false }, { x: 4, y: 0 }); o.advance(600); const v0 = Math.abs(o.eyes.R.vx); o.advance(1000); expect(Math.abs(o.eyes.R.vx)).toBeCloseTo(v0 * Math.exp(-1 / 2), 1);
  });
  it('unequal vestibular tone: constant drift, faster looking towards the quick phase (Alexander), weaker with fixation', () => { const s = { bias: { x: -8, y: 0 }, integrator: 8, light: false }, toward = drift(s, 20), mid = drift(s, 0), away = drift(s, -20); expect(mid.beats).toBeGreaterThan(.8); expect(Math.abs(toward.slow)).toBeGreaterThan(Math.abs(mid.slow)); expect(Math.abs(mid.slow)).toBeGreaterThan(Math.abs(away.slow)); expect(Math.abs(drift({ ...s, light: true }, 0).slow)).toBeLessThan(Math.abs(mid.slow) * .7); });
  it('published infantile-nystagmus parameters make the same burst cells oscillate at 2–4 Hz', () => { const o = sim({}); o.configure({ ...HEALTHY_STATE, infantile: true }); o.advance(2000); let up = 0, prev = o.eyes.R.vx, lo = 9, hi = -9; for (let i = 0; i < 4000; i++) { o.advance(1); if (prev < 40 && o.eyes.R.vx >= 40) up++; prev = o.eyes.R.vx; lo = Math.min(lo, o.eyes.R.x); hi = Math.max(hi, o.eyes.R.x); } expect(up / 4).toBeGreaterThan(1.8); expect(up / 4).toBeLessThan(4.5); expect(hi - lo).toBeGreaterThan(1.5); expect(hi - lo).toBeLessThan(6); });
  it('a weak lateral rectus slows only its own saccades; an INO slows adduction and lets the other eye overshoot', () => {
    const peak = (palsy: Palsy, x: number) => { const o = sim({ palsy, side: 'R', severity: 1, viewing: 'L' }); o.target = { x, y: 0 }; let R = 0, L = 0; for (let i = 0; i < 600; i++) { o.advance(1); R = Math.max(R, Math.abs(o.eyes.R.vx)); L = Math.max(L, Math.abs(o.eyes.L.vx)); } return { R, L }; };
    expect(peak('cn6', 15).R).toBeLessThan(peak('cn6', 15).L * .25); expect(peak('cn6', -15).R).toBeGreaterThan(peak('cn6', -15).L * .85); const ino = peak('ino', -15); expect(ino.L / ino.R).toBeGreaterThan(1.12);
  });
  it('covering the healthy eye turns the primary into the larger secondary deviation', () => { const s = { palsy: 'cn6', side: 'R', severity: .6, viewing: 'L' } as const, o = sim(s), before = Math.abs(o.eyes.R.x - o.eyes.L.x); o.configure({ ...HEALTHY_STATE, ...s, viewing: 'R' }); o.advance(3000); expect(Math.abs(o.eyes.R.x)).toBeLessThan(.6); expect(Math.abs(o.eyes.L.x - o.eyes.R.x)).toBeGreaterThan(before); });
  it('gives no angle for a secondary deviation that a paralysed eye cannot command', () => {
    const at = (sev: number) => movement.readout!({ lesion: 'cn6', side: 'R', sev, cover: 'L', gx: 0, gy: 0 }, 4); expect(at(.8)[0].value).toMatch(/°/); expect(at(.8)).toHaveLength(2); expect(at(1)).toHaveLength(1); expect(at(1)[0].tone).toBe('warn');
  });
});
