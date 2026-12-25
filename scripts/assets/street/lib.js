// Geometry kit for the street scene: a triangle builder with material ids, a few
// solids, and signed-distance modelling meshed with surface nets for people and vehicles.
export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: a => Math.hypot(a[0], a[1], a[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
export const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Growing float buffer. */
class Buf { constructor(n = 1 << 16) { this.a = new Float32Array(n); this.n = 0; } push(...v) { if (this.n + v.length > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; } for (const x of v) this.a[this.n++] = x; } get out() { return this.a.subarray(0, this.n); } }

/** Collects triangles in world space. `at` pushes a transform: o = origin, basis x/y/z, scale. */
export class Mesh {
  constructor() { this.p = new Buf(); this.q = new Buf(); this.u = new Buf(); this.tris = 0; this.stack = [{ o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], s: 1 }]; this.m = 0; }
  get t() { return this.stack[this.stack.length - 1]; }
  at(o, { yaw = 0, pitch = 0, roll = 0, scale = 1 } = {}, f) { const c = this.t, w = p => V.add(c.o, V.add(V.add(V.mul(c.x, p[0] * c.s), V.mul(c.y, p[1] * c.s)), V.mul(c.z, p[2] * c.s))), d = p => V.add(V.add(V.mul(c.x, p[0]), V.mul(c.y, p[1])), V.mul(c.z, p[2])); const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll); const rot = v => { let [x, y, z] = v; [x, y] = [x * cr - y * sr, x * sr + y * cr]; [y, z] = [y * cp - z * sp, y * sp + z * cp]; [x, z] = [x * cy + z * sy, -x * sy + z * cy]; return [x, y, z]; }; this.stack.push({ o: w(o), x: d(rot([1, 0, 0])), y: d(rot([0, 1, 0])), z: d(rot([0, 0, 1])), s: c.s * scale }); f(this); this.stack.pop(); return this; }
  P(p) { const c = this.t; return [c.o[0] + c.s * (c.x[0] * p[0] + c.y[0] * p[1] + c.z[0] * p[2]), c.o[1] + c.s * (c.x[1] * p[0] + c.y[1] * p[1] + c.z[1] * p[2]), c.o[2] + c.s * (c.x[2] * p[0] + c.y[2] * p[1] + c.z[2] * p[2])]; }
  D(p) { const c = this.t; return [c.x[0] * p[0] + c.y[0] * p[1] + c.z[0] * p[2], c.x[1] * p[0] + c.y[1] * p[1] + c.z[1] * p[2], c.x[2] * p[0] + c.y[2] * p[1] + c.z[2] * p[2]]; }
  mat(m) { this.m = m; return this; }
  tri(a, b, c, na, nb, nc, ua = [0, 0], ub = [0, 0], uc = [0, 0]) { if (!na) na = nb = nc = V.norm(V.cross(V.sub(b, a), V.sub(c, a))); for (const [p, n, u] of [[a, na, ua], [b, nb, ub], [c, nc, uc]]) { this.p.push(...this.P(p)); this.q.push(...this.D(n), this.m); this.u.push(u[0], u[1]); } this.tris++; }
  quad(a, b, c, d, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) { this.tri(a, b, c, null, null, null, uv[0], uv[1], uv[2]); this.tri(a, c, d, null, null, null, uv[0], uv[2], uv[3]); return this; }
  /** Axis-aligned box from min to max corner; bevel cuts edges so they catch light. */
  box(a, b, bevel = 0) {
    const [x0, y0, z0] = a, [x1, y1, z1] = b;
    if (!bevel) { const c = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]; for (const [i, j, k, l] of [[4, 5, 6, 7], [1, 0, 3, 2], [0, 4, 7, 3], [5, 1, 2, 6], [7, 6, 2, 3], [0, 1, 5, 4]]) this.quad(c[i], c[j], c[k], c[l]); return this; }
    const r = Math.min(bevel, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2), S = bevel >= .025 ? 2 : 1, C = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], H = [(x1 - x0) / 2 - r, (y1 - y0) / 2 - r, (z1 - z0) / 2 - r];
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) { const u = (ax + 1) % 3, v = (ax + 2) % 3; const steps = []; for (let i = 0; i <= S; i++) steps.push([-1, Math.tan((-Math.PI / 4) * (1 - i / S))]); for (let i = 0; i <= S; i++) steps.push([1, Math.tan((Math.PI / 4) * (i / S))]); const pt = (i, j) => { const n = [0, 0, 0]; n[ax] = sg; n[u] = steps[i][1]; n[v] = steps[j][1]; const q = V.norm(n), p = [0, 0, 0]; p[ax] = C[ax] + sg * H[ax] + q[ax] * r; p[u] = C[u] + steps[i][0] * H[u] + q[u] * r; p[v] = C[v] + steps[j][0] * H[v] + q[v] * r; return [p, q]; }; const N = steps.length; for (let i = 0; i < N - 1; i++) for (let j = 0; j < N - 1; j++) { const A = pt(i, j), B = pt(i + 1, j), D = pt(i + 1, j + 1), E = pt(i, j + 1); if (sg > 0) { this.tri(A[0], B[0], D[0], A[1], B[1], D[1]); this.tri(A[0], D[0], E[0], A[1], D[1], E[1]); } else { this.tri(A[0], D[0], B[0], A[1], D[1], B[1]); this.tri(A[0], E[0], D[0], A[1], E[1], D[1]); } } }
    return this;
  }
  /** Surface of revolution about y from [r, y] points; smooth unless `hard`. */
  lathe(pts, seg = 32, arc = [0, Math.PI * 2]) {
    const n = pts.length, nr = pts.map((_, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; }), P = (i, j) => { const t = arc[0] + (arc[1] - arc[0]) * j / seg, c = Math.cos(t), s = Math.sin(t); return [[pts[i][0] * c, pts[i][1], pts[i][0] * s], [nr[i][0] * c, nr[i][1], nr[i][0] * s], [j / seg, i / (n - 1)]]; };
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const A = P(i, j), B = P(i + 1, j), C = P(i + 1, j + 1), D = P(i, j + 1); this.tri(A[0], B[0], C[0], A[1], B[1], C[1], A[2], B[2], C[2]); this.tri(A[0], C[0], D[0], A[1], C[1], D[1], A[2], C[2], D[2]); } return this;
  }
  cyl(r, y0, y1, seg = 24, caps = true) { this.lathe([[r, y0], [r, y1]], seg); if (caps) for (const [y, s] of [[y1, 1], [y0, -1]]) for (let j = 0; j < seg; j++) { const a = j / seg * 6.28319, b = (j + 1) / seg * 6.28319, A = [r * Math.cos(a), y, r * Math.sin(a)], B = [r * Math.cos(b), y, r * Math.sin(b)]; if (s > 0) this.tri([0, y, 0], B, A); else this.tri([0, y, 0], A, B); } return this; }
  sphere(c, r, w = 20, h = 12) { const R = typeof r === 'number' ? [r, r, r] : r, P = (i, j) => { const t = Math.PI * i / h, f = 2 * Math.PI * j / w, n = [Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)]; return [[c[0] + n[0] * R[0], c[1] + n[1] * R[1], c[2] + n[2] * R[2]], V.norm([n[0] / R[0], n[1] / R[1], n[2] / R[2]])]; }; for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) { const A = P(i, j), B = P(i + 1, j), C = P(i + 1, j + 1), D = P(i, j + 1); if (i < h - 1) this.tri(A[0], C[0], B[0], A[1], C[1], B[1]); if (i > 0) this.tri(A[0], D[0], C[0], A[1], D[1], C[1]); } return this; }
  /** Round rod along points with radius function. */
  rod(pts, r, seg = 10) { const f = typeof r === 'function' ? r : () => r, n = pts.length; let up = Math.abs(V.norm(V.sub(pts[1], pts[0]))[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; const rings = pts.map((p, i) => { const d = V.norm(V.sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])), x = V.norm(V.cross(up, d)), y = V.cross(d, x); up = y; const R = f(i / (n - 1)); return Array.from({ length: seg + 1 }, (_, j) => { const a = j / seg * 2 * Math.PI, m = V.add(V.mul(x, Math.cos(a)), V.mul(y, Math.sin(a))); return [V.add(p, V.mul(m, R)), m]; }); }); for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const A = rings[i][j], B = rings[i + 1][j], C = rings[i + 1][j + 1], D = rings[i][j + 1]; this.tri(A[0], C[0], B[0], A[1], C[1], B[1]); this.tri(A[0], D[0], C[0], A[1], D[1], C[1]); } return this; }
  /** Triangles from an indexed smooth mesh {p, n, i}. */
  soup(g) { const { p, n, i } = g; for (let k = 0; k < i.length; k += 3) { const [a, b, c] = [i[k] * 3, i[k + 1] * 3, i[k + 2] * 3], s = (A, q) => [A[q], A[q + 1], A[q + 2]]; this.tri(s(p, a), s(p, b), s(p, c), s(n, a), s(n, b), s(n, c)); } return this; }
  /** Text or picture on a quad centred at the origin of the current transform, facing +z. */
  panel(w, h, z = 0) { return this.quad([-w / 2, -h / 2, z], [w / 2, -h / 2, z], [w / 2, h / 2, z], [-w / 2, h / 2, z]); }
}

/* ── signed distance modelling ── */
export const sd = {
  smin: (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; }, smax: (a, b, k) => -sd.smin(-a, -b, k),
  capsule: (p, a, b, r0, r1 = r0) => { const pa = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], ba = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], h = clamp((pa[0] * ba[0] + pa[1] * ba[1] + pa[2] * ba[2]) / (ba[0] ** 2 + ba[1] ** 2 + ba[2] ** 2), 0, 1); return Math.hypot(pa[0] - ba[0] * h, pa[1] - ba[1] * h, pa[2] - ba[2] * h) - (r0 + (r1 - r0) * h); },
  ell: (p, c, r) => { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], k = Math.hypot(x, y, z), k2 = Math.hypot(x / r[0], y / r[1], z / r[2]); return k2 < 1e-9 ? -Math.min(...r) : k * (k - 1) / k2; },
  box: (p, c, h, r = 0) => { const x = Math.abs(p[0] - c[0]) - h[0] + r, y = Math.abs(p[1] - c[1]) - h[1] + r, z = Math.abs(p[2] - c[2]) - h[2] + r; return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0) - r; },
  cylX: (p, c, r, h, e = .01) => { const d = Math.hypot(p[1] - c[1], p[2] - c[2]) - r + e, w = Math.abs(p[0] - c[0]) - h + e; return Math.min(Math.max(d, w), 0) + Math.hypot(Math.max(d, 0), Math.max(w, 0)) - e; },
  cylZ: (p, c, r, h, e = .01) => { const d = Math.hypot(p[0] - c[0], p[1] - c[1]) - r + e, w = Math.abs(p[2] - c[2]) - h + e; return Math.min(Math.max(d, w), 0) + Math.hypot(Math.max(d, 0), Math.max(w, 0)) - e; },
};
/** Naive surface nets with normals from the field itself. */
export function surfaceNets(f, lo, hi, h) {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, g = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), p = [], n = [], idx = [], K = (x, y, z) => x + nx * (y + ny * z);
  // coarse culling: evaluate every 4th sample first and skip blocks far from the surface
  const B = 4, far = new Uint8Array(Math.ceil(nx / B) * Math.ceil(ny / B) * Math.ceil(nz / B)), bx = Math.ceil(nx / B), by = Math.ceil(ny / B); for (let z = 0; z < nz; z += B) for (let y = 0; y < ny; y += B) for (let x = 0; x < nx; x += B) { const v = f([lo[0] + (x + 1.5) * h, lo[1] + (y + 1.5) * h, lo[2] + (z + 1.5) * h]); far[x / B + bx * (y / B + by * (z / B))] = v > h * B * 2.4 ? 1 : v < -h * B * 2.4 ? 2 : 0; }
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const b = far[(x / B | 0) + bx * ((y / B | 0) + by * (z / B | 0))]; g[K(x, y, z)] = b === 1 ? 1 : b === 2 ? -1 : f([lo[0] + x * h, lo[1] + y * h, lo[2] + z * h]); }
  const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const v = []; let m = 0; for (let c = 0; c < 8; c++) { const q = g[K(x + (c & 1), y + (c >> 1 & 1), z + (c >> 2 & 1))]; v.push(q); if (q < 0) m |= 1 << c; } if (m === 0 || m === 255) continue; let s = [0, 0, 0], k = 0;
    for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); s[0] += (a & 1) + ((b & 1) - (a & 1)) * t; s[1] += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; s[2] += (a >> 2 & 1) + ((b >> 2 & 1) - (a >> 2 & 1)) * t; k++; }
    const q = [lo[0] + (x + s[0] / k) * h, lo[1] + (y + s[1] / k) * h, lo[2] + (z + s[2] / k) * h], e = h * .5, N = V.norm([f([q[0] + e, q[1], q[2]]) - f([q[0] - e, q[1], q[2]]), f([q[0], q[1] + e, q[2]]) - f([q[0], q[1] - e, q[2]]), f([q[0], q[1], q[2] + e]) - f([q[0], q[1], q[2] - e])]);
    id[K(x, y, z)] = p.length / 3; p.push(...q); n.push(...N);
  }
  const face = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, d, c, a, c, b); else idx.push(a, b, c, a, c, d); };
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const a = g[K(x, y, z)] < 0; if (y && z && x < nx - 1 && a !== (g[K(x + 1, y, z)] < 0)) face(id[K(x, y - 1, z - 1)], id[K(x, y, z - 1)], id[K(x, y, z)], id[K(x, y - 1, z)], !a);
    if (x && z && a !== (g[K(x, y + 1, z)] < 0)) face(id[K(x - 1, y, z - 1)], id[K(x - 1, y, z)], id[K(x, y, z)], id[K(x, y, z - 1)], !a);
    if (x && y && a !== (g[K(x, y, z + 1)] < 0)) face(id[K(x - 1, y - 1, z)], id[K(x, y - 1, z)], id[K(x, y, z)], id[K(x - 1, y, z)], !a);
  }
  return { p, n, i: idx };
}
