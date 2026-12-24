import * as THREE from 'three';
import type { Pt, Strip } from '../../../lib/anatomy/eye';

export type V3 = [number, number, number];
export const v3 = (p: V3) => new THREE.Vector3(p[0], p[1], p[2]);

/** Grid surface from a function; normals come from finite differences so seams never show. */
export function surface(fn: (u: number, v: number) => V3, nu: number, nv: number, flip = false) {
  const N = (nu + 1) * (nv + 1), pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), e = 1e-3; let k = 0;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++, k++) {
    const u = i / nu, v = j / nv, p = fn(u, v); pos.set(p, k * 3); uv.set([u, v], k * 2);
    const u0 = fn(Math.max(0, u - e), v), u1 = fn(Math.min(1, u + e), v), v0 = fn(u, v - e), v1 = fn(u, v + e);
    a.set(u1[0] - u0[0], u1[1] - u0[1], u1[2] - u0[2]); b.set(v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]); a.cross(b);
    if (a.lengthSq() < 1e-16) a.set(i === 0 ? 1 : -1, 0, 0); a.normalize().multiplyScalar(flip ? -1 : 1); nor.set([a.x, a.y, a.z], k * 3);
  }
  return grid(pos, nor, uv, nu, nv, flip);
}
function grid(pos: Float32Array, nor: Float32Array, uv: Float32Array, nu: number, nv: number, flip: boolean) {
  const idx = new (pos.length / 3 > 65535 ? Uint32Array : Uint16Array)(nu * nv * 6); let q = 0;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.set(flip ? [a, a + 1, b, a + 1, b + 1, b] : [a, b, a + 1, a + 1, b, b + 1], q); q += 6; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
}

/** Like `surface`, but one evaluation per vertex: for shapes rebuilt every frame while they move. */
export function surfaceFast(fn: (u: number, v: number) => V3, nu: number, nv: number, flip = false) {
  const N = (nu + 1) * (nv + 1), pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2); let k = 0; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++, k++) { pos.set(fn(i / nu, j / nv), k * 3); uv.set([i / nu, j / nv], k * 2); }
  const s = flip ? -1 : 1, w = nv + 1; k = 0; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++, k++) { const a = (Math.max(0, i - 1) * w + j) * 3, b = (Math.min(nu, i + 1) * w + j) * 3, c = (i * w + Math.max(0, j - 1)) * 3, d = (i * w + Math.min(nv, j + 1)) * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[d] - pos[c], vy = pos[d + 1] - pos[c + 1], vz = pos[d + 2] - pos[c + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1; nor.set([x / l * s, y / l * s, z / l * s], k * 3); }
  return grid(pos, nor, uv, nu, nv, flip);
}
export const at = (p: Pt[], u: number): Pt => { const t = Math.max(0, Math.min(1, u)) * (p.length - 1), k = Math.min(p.length - 2, Math.floor(t)), f = t - k; return [p[k][0] + (p[k + 1][0] - p[k][0]) * f, p[k][1] + (p[k + 1][1] - p[k][1]) * f]; };
const tangent = (p: Pt[], i: number): Pt => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };

export interface Arc { start: number; sweep: number; seg: number }
/** θ is measured from +y towards +z. HALF keeps the nasal half (z ≤ 0): the cut face looks temporally. */
export const HALF: Arc = { start: Math.PI, sweep: Math.PI, seg: 96 };
export const FULL: Arc = { start: 0, sweep: Math.PI * 2, seg: 160 };

/** Revolves one polyline [x, r] about the visual axis. `out` = +1 when the profile's left side is outward. */
export function revolve(p: Pt[], arc: Arc, out: 1 | -1) {
  const nu = p.length - 1, nv = arc.seg, N = (nu + 1) * (nv + 1), pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2); let k = 0;
  for (let i = 0; i <= nu; i++) { const [tx, tr] = tangent(p, i), nx = -tr * out, nr = tx * out;
    for (let j = 0; j <= nv; j++, k++) { const t = arc.start + arc.sweep * j / nv, c = Math.cos(t), s = Math.sin(t); pos.set([p[i][0], p[i][1] * c, p[i][1] * s], k * 3); nor.set([nx, nr * c, nr * s], k * 3); uv.set([i / nu, t / (2 * Math.PI)], k * 2); } }
  return grid(pos, nor, uv, nu, nv, out > 0);
}
/** Flat cut face of a strip at angle θ. uv: u along the tissue, v across it (0 = side a). */
export function cap(s: Strip, theta: number, face: 1 | -1, m = 6) {
  const n = s.a.length - 1, N = (n + 1) * (m + 1), pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2), c = Math.cos(theta), q = Math.sin(theta); let k = 0;
  const nn: V3 = [0, q * face, -c * face];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++, k++) { const f = j / m, x = s.a[i][0] + (s.b[i][0] - s.a[i][0]) * f, r = s.a[i][1] + (s.b[i][1] - s.a[i][1]) * f; pos.set([x, r * c, r * q], k * 3); nor.set(nn, k * 3); uv.set([i / n, f], k * 2); }
  return grid(pos, nor, uv, n, m, face > 0);
}
/** Edge band closing a strip at u = 0 or u = 1. */
export function rim(s: Strip, end: 0 | 1, arc: Arc, out: 1 | -1) { const i = end ? s.a.length - 1 : 0; return revolve([s.a[i], s.b[i]], arc, out); }

export function capsOf(s: Strip, arc: Arc, m?: number) { return arc.sweep >= Math.PI * 2 - 1e-6 ? [] : [cap(s, arc.start, 1, m), cap(s, arc.start + arc.sweep, -1, m)]; }

export function merge(gs: THREE.BufferGeometry[]) {
  let nv = 0, ni = 0; for (const g of gs) { nv += g.attributes.position.count; ni += g.index!.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni); let v = 0, i = 0;
  for (const g of gs) { pos.set(g.attributes.position.array, v * 3); nor.set(g.attributes.normal.array, v * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, v * 2); const x = g.index!.array; for (let k = 0; k < x.length; k++) idx[i + k] = x[k] + v; v += g.attributes.position.count; i += x.length; g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
}

/** Tapered tube with rounded ends along a point list; radius may vary with u. */
export function tube(points: V3[], radius: number | ((u: number) => number), sides = 8, segs?: number, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map(v3), closed, 'centripetal'), n = segs ?? Math.max(6, points.length * 5), rf = typeof radius === 'number' ? () => radius : radius;
  const fr = curve.computeFrenetFrames(n, closed), P = curve.getSpacedPoints(n);
  const pos = new Float32Array((n + 1) * (sides + 1) * 3), nor = new Float32Array(pos.length), uv = new Float32Array((n + 1) * (sides + 1) * 2); let k = 0;
  for (let i = 0; i <= n; i++) { const r = rf(i / n); for (let j = 0; j <= sides; j++, k++) { const t = j / sides * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), N = fr.normals[i], B = fr.binormals[i], x = c * N.x + s * B.x, y = c * N.y + s * B.y, z = c * N.z + s * B.z; pos.set([P[i].x + r * x, P[i].y + r * y, P[i].z + r * z], k * 3); nor.set([x, y, z], k * 3); uv.set([i / n, j / sides], k * 2); } }
  return grid(pos, nor, uv, n, sides, false);
}
export function ellipsoid(c: V3, r: V3, w = 32, h = 20): THREE.BufferGeometry { const g: THREE.BufferGeometry = new THREE.SphereGeometry(1, w, h); g.scale(...r); g.translate(...c); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) { const x = n.getX(i) / r[0], y = n.getY(i) / r[1], z = n.getZ(i) / r[2], l = Math.hypot(x, y, z); n.setXYZ(i, x / l, y / l, z / l); } return g; }
export const rng = (seed: number) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
