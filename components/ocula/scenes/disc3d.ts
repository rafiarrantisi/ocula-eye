import * as THREE from 'three';
import { DISC_AT } from '../../../lib/anatomy/retina';
import { discRadius, normalRnfl, RESIDUAL } from '../../../lib/domain/eye/glaucoma';
import { merge, tube, type V3 } from '../engine/geometry';
import type { NerveTable } from '../engine/nervePlate';
import { tissue } from '../engine/materials';

// Optic nerve head as a relief: x nasal, y superior (mm from the disc centre), z towards the vitreous.
// Rim width, cup edge and fibre-layer height come from the same damage table as the visual field;
// heights are exaggerated and the depth of the cup follows the mean loss only qualitatively.
export const EDGE = 2.15;
const NR = 96, NA = 200, LIFT = 2.1, RAD = Math.PI / 180, ramp = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ARTERIES: [V3[], number][] = [[[[-.02, .08, 0], [.05, .75, 0], [-.55, 2.0, 0], [-1.5, 2.65, 0]], .064], [[[-.03, -.06, 0], [0, -.85, 0], [-.6, -2.1, 0], [-1.5, -2.7, 0]], .066], [[[.04, .55, 0], [.5, 1.35, 0], [1.4, 2.55, 0]], .048], [[[.02, -.6, 0], [.5, -1.4, 0], [1.4, -2.55, 0]], .046], [[[.10, .06, 0], [1.2, .27, 0], [2.9, .55, 0]], .034], [[[-.12, .02, 0], [-1.0, .30, 0], [-2.0, .42, 0]], .022]];
const VEINS: [V3[], number][] = [[[[-.10, .05, 0], [-.25, 1.0, 0], [-1.15, 2.4, 0], [-1.7, 2.9, 0]], .082], [[[-.11, -.05, 0], [-.3, -1.1, 0], [-1.15, -2.55, 0], [-1.6, -2.95, 0]], .086], [[[-.05, .6, 0], [.7, 1.4, 0], [2.0, 2.25, 0]], .060], [[[-.06, -.6, 0], [.8, -1.35, 0], [2.1, -2.15, 0]], .058], [[[.12, -.05, 0], [1.3, -.23, 0], [2.9, -.47, 0]], .040]];

export class DiscModel {
  root = new THREE.Group(); private surf: THREE.Mesh; private skirt: THREE.Mesh; private art: THREE.Mesh; private vei: THREE.Mesh; private meanLoss = 0;
  constructor(private map: THREE.Texture, private table: NerveTable) {
    const m = tissue({ color: '#fff', map, pattern: 'disc', rough: .52, coat: .2, sss: .07, sssColor: '#b8683f', bump: .012, bumpScale: 11 }), mk = (g: THREE.BufferGeometry, mat: THREE.Material, id: string) => { const x = new THREE.Mesh(g, mat); x.userData.id = id; x.castShadow = x.receiveShadow = true; this.root.add(x); return x; };
    this.surf = mk(new THREE.BufferGeometry(), m, 'disc'); this.skirt = mk(new THREE.BufferGeometry(), tissue({ color: '#fff', pattern: 'none', rough: .7, vertexAO: false, bump: .02, bumpScale: 5, double: true }), 'coats');
    this.art = mk(new THREE.BufferGeometry(), tissue({ color: '#b3261e', rough: .28, coat: .5, sss: .3, bump: 0 }), 'vessels'); this.vei = mk(new THREE.BufferGeometry(), tissue({ color: '#5c2338', rough: .3, coat: .5, sss: .25, bump: 0 }), 'vessels');
    const bands: [number, number, string][] = [[.10, -.10, '#d79a78'], [-.10, -.15, '#4d3226'], [-.15, -.45, '#7d2f24'], [-.45, -1.05, '#ddd3c0']]; this.skirt.visible = false;
    for (const [a, b, c] of bands) { const g = new THREE.CylinderGeometry(EDGE, EDGE, a - b, 160, 1, true); g.rotateX(Math.PI / 2); g.translate(0, 0, (a + b) / 2); mk(g, tissue({ color: c, color2: c, mix: 0, rough: .7, bump: .02, bumpScale: 6 }), 'coats'); } const bot = new THREE.CircleGeometry(EDGE, 96); bot.rotateY(Math.PI); bot.translate(0, 0, -1.05); mk(bot, tissue({ color: '#ddd3c0' }), 'coats');
    this.build();
  }
  /** Height of the inner surface above the plane of the disc margin. */
  z(x: number, y: number): number {
    const r = Math.hypot(x, y), a = Math.atan2(y, x) / RAD, n = this.table.at(a), L = this.meanLoss, th = normalRnfl(a) / 1000 * LIFT * (RESIDUAL + (1 - RESIDUAL) * (1 - n.loss)), D = discRadius(a);
    const crest = .10 + th * Math.exp(-Math.max(0, r - D) / 1.5) * (1 - ramp(EDGE - .7, EDGE, r)), floor = -.26 - .50 * L - .07 * (1 - (r / Math.max(.2, n.cup)) ** 2), w = ramp(n.cup - .20 - .10 * L, n.cup + .15, r); return floor + (crest - floor) * w;
  }
  build() {
    let s = 0; for (let a = -175; a < 180; a += 10) s += this.table.at(a).loss; this.meanLoss = s / 36; const N = (NR + 1) * (NA + 1), pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2), col = new Float32Array(N * 3), W = NA + 1, H = 3.2; let k = 0;
    for (let i = 0; i <= NR; i++) { const u = i / NR, r = EDGE * (u < .62 ? u / .62 * .46 : .46 + (u - .62) / .38 * .54); for (let j = 0; j <= NA; j++, k++) { const a = j / NA * 360 - 180, c = Math.cos(a * RAD), q = Math.sin(a * RAD), x = r * c, y = r * q, n = this.table.at(a), D = discRadius(a), z = this.z(x, y); pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; uv[k * 2] = .5 + x / (2 * H); uv[k * 2 + 1] = .5 + y / (2 * H);
      const inside = 1 - ramp(D * .97, D * 1.05, r), cup = (1 - ramp(n.cup - .20, n.cup - .02, r)) * inside, sheen = normalRnfl(a) / 165 * (1 - n.loss) * ramp(D * 1.02, D * 1.2, r) * Math.exp(-Math.max(0, r - D) / 2.2); col[k * 3] = inside > .001 ? inside : -sheen; col[k * 3 + 1] = cup; col[k * 3 + 2] = ramp(.10, .55, this.meanLoss + (n.cup / D - .45)) * cup; } }
    for (let i = 0; i <= NR; i++) for (let j = 0; j <= NA; j++) { const a = Math.max(0, i - 1) * W + j, b = Math.min(NR, i + 1) * W + j, c = i * W + (j ? j - 1 : NA - 1), d = i * W + (j < NA ? j + 1 : 1), ux = pos[b * 3] - pos[a * 3], uy = pos[b * 3 + 1] - pos[a * 3 + 1], uz = pos[b * 3 + 2] - pos[a * 3 + 2], vx = pos[d * 3] - pos[c * 3], vy = pos[d * 3 + 1] - pos[c * 3 + 1], vz = pos[d * 3 + 2] - pos[c * 3 + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-9) { nx = ny = 0; nz = 1; } else { nx /= l; ny /= l; nz /= l; } nor.set([nx, ny, nz], (i * W + j) * 3); }
    const g = this.surf.geometry; if (!g.index) { const ix = new Uint16Array(NR * NA * 6); let q = 0; for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const a = i * W + j, b = a + W; ix.set([a, b, b + 1, a, b + 1, a + 1], q); q += 6; } g.setIndex(new THREE.BufferAttribute(ix, 1)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeBoundingSphere();
    for (const [mesh, set] of [[this.art, ARTERIES], [this.vei, VEINS]] as const) { mesh.geometry.dispose(); mesh.geometry = merge(set.map(([p, r]) => this.vessel(p, r))); }
  }
  /** A vessel climbs from the trunk in the cup, bends over the rim and runs on the retina: the kink follows the cup wall. */
  private vessel(p: V3[], r: number): THREE.BufferGeometry {
    const c = new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q)), false, 'centripetal'), pts: V3[] = [[p[0][0] * .6, p[0][1] * .6, -.95]]; let last = -9;
    for (let i = 0; i <= 44; i++) { const q = c.getPoint(i / 44), rr = Math.hypot(q.x, q.y); if (rr > EDGE - .03) break; const z = this.z(q.x, q.y) + r * .8; if (Math.hypot(rr - last, 0) < .02 && i) continue; last = rr; pts.push([q.x, q.y, z]); }
    return outward(tube(pts, u => r * 1.12 * (1 - .28 * u), 12, 90));
  }
  dispose() { this.map.dispose(); }
}
/** tube() winds its triangles inwards; thick vessels seen from close by need them the other way round. */
function outward(g: THREE.BufferGeometry): THREE.BufferGeometry { const a = g.index!.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } return g; }
export const discOrigin: V3 = [DISC_AT.x, DISC_AT.y, 0];
