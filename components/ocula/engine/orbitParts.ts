import * as THREE from 'three';
import { tissue, C } from './materials';
import { merge, surface, tube, ellipsoid, type V3 } from './geometry';
import { part, type Parts } from './parts';
import { LACRIMAL, muscles, TROCHLEA, type Muscle } from '../../../lib/anatomy/orbit';

/** A flat, slightly curved strap with rounded edges following the muscle path. */
export function strap(m: Muscle, seg = 72, ring = 26) {
  const P = m.path, n = P.length - 1, lerp = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  return surface((u, v) => {
    const q = Math.min(n - 1e-6, u * n), k = Math.floor(q), t = q - k, a = P[k], b = P[k + 1], p = lerp(a.p, b.p, t), nn = lerp(a.n, b.n, t), s = lerp(a.s, b.s, t), wr = a.wrap + (b.wrap - a.wrap) * t, an = v * Math.PI * 2, c = Math.cos(an), d = Math.sin(an), end = Math.min(1, u * 40 + .15, (1 - u) * 60 + .25), w = m.width(u) * Math.sign(c) * Math.pow(Math.abs(c), .72) * end, h = m.thick(u) * Math.sign(d) * Math.pow(Math.abs(d), .8) * end, R = 12.4;
    const ang = w / R, x = wr > 0 ? w * (1 - wr) + R * Math.sin(ang) * wr : w, drop = wr * R * (1 - Math.cos(ang)); return [p[0] + s[0] * x + nn[0] * (h - drop), p[1] + s[1] * x + nn[1] * (h - drop), p[2] + s[2] * x + nn[2] * (h - drop)];
  }, seg, ring);
}
export function buildMuscles(root: THREE.Object3D, ps: Parts, only?: string[]) {
  for (const m of muscles()) { if (only && !only.includes(m.id)) continue; const mat = tissue({ ...C.muscle, len: 40 }); mat.u.uTend.value.set(...m.tendon); part(ps, root, m.id).mesh(strap(m), mat); }
  if (!only || only.includes('oblique-superior')) { const t = new THREE.TorusGeometry(1.35, .5, 10, 24); t.rotateY(1.2); t.rotateZ(.5); t.translate(...TROCHLEA); part(ps, root, 'oblique-superior').mesh(t, tissue({ color: '#dfe3da', color2: '#c3cbc4', rough: .35, sss: .3 })); }
}
export function buildLacrimal(root: THREE.Object3D, ps: Parts, gland?: THREE.BufferGeometry) {
  const mu = tissue(C.mucosa), L = LACRIMAL; if (gland) part(ps, root, 'lacrimal-gland').mesh(gland, tissue({ ...C.gland, vertexAO: true }));
  part(ps, root, 'puncta').mesh(merge([L.punctaUp, L.punctaDown].map(p => { const g = new THREE.TorusGeometry(.42, .2, 10, 20); g.rotateX(Math.PI / 2); g.translate(...p); return g; })), tissue({ color: '#b8504a', rough: .35 }));
  part(ps, root, 'canaliculi').mesh(merge([tube(L.up, .42, 10, 26), tube(L.down, .42, 10, 26), tube(L.common.slice(0, 1).concat(L.common.slice(2)), .5, 10, 10)]), mu);
  part(ps, root, 'lacrimal-sac').mesh(tube(L.sac, u => 1.55 * Math.pow(Math.sin(Math.PI * Math.min(.93, u * .86 + .07)), .55), 18, 30), tissue({ ...C.mucosa, color: '#d08a92' }));
  part(ps, root, 'nasolacrimal').mesh(tube(L.duct, u => 1.25 - .15 * u, 16, 30), tissue({ ...C.mucosa, color: '#c9767e' }));
}
/** Upper and lower lashes as fine tapered curves on the lid margins. */
export function lashes(upper: boolean) {
  const gs: THREE.BufferGeometry[] = [], n = upper ? 44 : 28; for (let i = 0; i < n; i++) { const z = -10.5 + 24 * (i + .5) / n, w = Math.max(0, 1 - ((z - .3) / 14.6) ** 2), y = upper ? 5.0 * w ** .62 * (1 + .1 * (z - .3) / 14) : -5.3 * w ** .72 * (1 - .1 * (z - .3) / 14), g = 15.6, x = -.14 + Math.sqrt(Math.max(1, g * g - y * y - z * z)), k = (upper ? 1 : .62) * (.8 + .3 * Math.sin(i * 7.3)), s = upper ? 1 : -1, o = (z - .5) * .055; gs.push(tube([[x - .3, y + .15 * s, z], [x + 1.3 * k, y - .45 * s, z + o], [x + 2.7 * k, y + .1 * s * k, z + o * 2.2], [x + 3.7 * k, y + 1.35 * s * k, z + o * 3.2]], u => .075 * (1 - .85 * u), 4, 9)); }
  return merge(gs);
}
/** `soft` lets the skin fade out towards the orbital margin instead of ending in a hard oval. */
export const lidMaterial = (soft = false) => tissue({ ...C.skin, vertexAO: true, pattern: soft ? 'skin' : 'none' });
export { ellipsoid };
