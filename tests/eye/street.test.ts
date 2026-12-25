import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { pixels, theta2, veil } from '../../scripts/assets/street/veil.js';

const DIR = 'public/scene/', json = JSON.parse(readFileSync(`${DIR}street.json`, 'utf8'));
interface Spot { az: number; el: number; u: number; v: number; distance: number }

describe('veiling luminance of the street pictures', () => {
  it('a point source gives s * E / theta^2', () => {
    const w = 64, h = 36, t = Math.tan(32 * Math.PI / 180), p = pixels(w, h, t, t * 9 / 16), L = new Float32Array(w * h * 3), at = 18 * w + 32; L[at * 3 + 1] = 1000; const E = 1000 * p.o[at], out = veil([{ ...p, L, w, h }], p) as Float32Array;
    for (const k of [at + 4, at + 14, at - 25, at - 9 * w, at + 12 * w + 20]) { const c = [0, 1, 2].reduce((s, i) => s + p.d[at * 3 + i] * p.d[k * 3 + i], 0), deg = Math.acos(c) * 180 / Math.PI; expect(out[k * 3 + 1] / (E / deg ** 2)).toBeCloseTo(1, 2); }
    expect(out[at * 3 + 1]).toBeCloseTo(E / .25, 1); expect(out[at * 3]).toBe(0);
  });
  it('a uniform disc of 10 degrees gives 2 pi (ln(theta/floor) + 1/2) L in degree units', () => {
    const n = 240, t = Math.tan(12 * Math.PI / 180), p = pixels(n, n, t, t), L = new Float32Array(n * n * 3); for (let k = 0; k < n * n; k++) if (Math.acos(-p.d[k * 3 + 2]) * 180 / Math.PI < 10) L.fill(1, k * 3, k * 3 + 3);
    const v = veil([{ ...p, L, w: n, h: n }], { d: new Float32Array([0, 0, -1]) }) as Float32Array; expect(v[0] / (2 * Math.PI * (Math.log(10 / .5) + .5) * (Math.PI / 180) ** 2)).toBeCloseTo(1, 1);
  });
  it('the chord form of the angle is accurate', () => { for (const a of [1, 10, 30, 60]) expect(Math.sqrt(theta2((2 * Math.sin(a * Math.PI / 360)) ** 2)) / a).toBeCloseTo(1, 2); });
});

describe('street scene files', () => {
  it('describes the camera and stays inside the picture', () => {
    expect(json.camera).toMatchObject({ hfov: 64, pitch: -4, eyeHeight: 1.32 }); expect(json.veil.day).toBeGreaterThan(0); expect(json.veil.night).toBeGreaterThan(0);
    const spots: Spot[] = [json.points.menu, json.points.trafficLight, ...json.points.headlights, json.walkPath.from, json.walkPath.to]; for (const s of spots) { expect(s.u).toBeGreaterThan(-.1); expect(s.u).toBeLessThan(1.1); expect(s.v).toBeGreaterThan(0); expect(s.v).toBeLessThan(1); expect(s.distance).toBeGreaterThan(.3); }
    expect(json.points.menu.distance).toBeLessThan(.7);
  });
  it('keeps every file light', () => {
    const max: Record<string, number> = { 'street-day.webp': 420, 'street-night.webp': 420, 'street-depth.webp': 90, 'street-veil-day.webp': 40, 'street-veil-night.webp': 40, 'walker-day.webp': 130, 'walker-night.webp': 130 };
    for (const [f, kb] of Object.entries(max)) if (existsSync(DIR + f)) expect(statSync(DIR + f).size / 1024, f).toBeLessThan(kb); expect(existsSync(`${DIR}street-day.webp`)).toBe(true);
  });
});
