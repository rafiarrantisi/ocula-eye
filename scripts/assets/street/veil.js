// Veiling luminance of an extended scene for straylight parameter s = 1:
//   L_veil(x) = sum over the scene of L(x') * dOmega(x') / theta(x, x')^2      theta in degrees
// i.e. the definition of the straylight parameter, s = theta^2 * L_eq / E_gl, applied to every element of the scene.
// Angles are taken between true directions on the sphere, not on the flat picture, and never below `floor` degrees.
const DEG2 = (180 / Math.PI) ** 2;
/** Unit directions and solid angles of the pixels of a flat picture; tanX, tanY = half extents at unit distance. Row 0 is the top. */
export function pixels(w, h, tanX, tanY) {
  const d = new Float32Array(w * h * 3), o = new Float32Array(w * h), a = (4 * tanX * tanY) / (w * h);
  for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k++) { const u = ((x + .5) / w * 2 - 1) * tanX, v = (1 - (y + .5) / h * 2) * tanY, r = Math.sqrt(1 + u * u + v * v); d[k * 3] = u / r; d[k * 3 + 1] = v / r; d[k * 3 + 2] = -1 / r; o[k] = a / (r * r * r); }
  return { d, o };
}
/** Squared angle in degrees from the squared chord between two unit vectors (error below 0.3 % up to 60 degrees). */
export const theta2 = c2 => c2 * (1 + c2 * (1 / 12 + c2 * (1 / 90 + c2 / 560))) * DEG2;
/**
 * src: { d, o, L (rgb per pixel), w, h }[]; dst: { d }. Returns rgb per target.
 * Blocks of 8 x 8 source pixels farther than `near` degrees act from their brightness-weighted centre; closer ones are summed pixel by pixel.
 */
export function veil(src, dst, floor = .5, near = 9) {
  const n = dst.d.length / 3, out = new Float32Array(n * 3), f2 = floor * floor, nc = (2 * Math.sin(near / 2 * Math.PI / 180)) ** 2, B = 8;
  for (const { d, o, L, w, h } of src) {
    const E = new Float32Array(o.length * 3); for (let i = 0; i < o.length; i++) for (let c = 0; c < 3; c++) E[i * 3 + c] = L[i * 3 + c] * o[i];
    const blocks = []; for (let by = 0; by < h; by += B) for (let bx = 0; bx < w; bx += B) { const e = [0, 0, 0], q = [0, 0, 0]; let s = 0; for (let y = by; y < Math.min(h, by + B); y++) for (let x = bx; x < Math.min(w, bx + B); x++) { const k = (y * w + x) * 3, t = E[k] + E[k + 1] + E[k + 2]; s += t; for (let c = 0; c < 3; c++) { e[c] += E[k + c]; q[c] += d[k + c] * t; } } if (s > 0) { const r = Math.hypot(...q); blocks.push([q[0] / r, q[1] / r, q[2] / r, e[0], e[1], e[2], bx, by]); } }
    const F = Float32Array.from(blocks.flat()), m = blocks.length;
    for (let i = 0; i < n; i++) {
      const x = dst.d[i * 3], y = dst.d[i * 3 + 1], z = dst.d[i * 3 + 2]; let r = 0, g = 0, b = 0;
      for (let k = 0, j = 0; k < m; k++, j += 8) {
        const p = F[j] - x, q = F[j + 1] - y, s = F[j + 2] - z, c = p * p + q * q + s * s;
        if (c > nc) { const u = 1 / theta2(c); r += F[j + 3] * u; g += F[j + 4] * u; b += F[j + 5] * u; continue; }
        const X = Math.min(w, F[j + 6] + B), Y = Math.min(h, F[j + 7] + B); for (let v = F[j + 7]; v < Y; v++) for (let q2 = (v * w + F[j + 6]) * 3, e = (v * w + X) * 3; q2 < e; q2 += 3) { const p2 = d[q2] - x, q3 = d[q2 + 1] - y, s2 = d[q2 + 2] - z, t = theta2(p2 * p2 + q3 * q3 + s2 * s2), u = 1 / (t < f2 ? f2 : t); r += E[q2] * u; g += E[q2 + 1] * u; b += E[q2 + 2] * u; }
      }
      out[i * 3] += r; out[i * 3 + 1] += g; out[i * 3 + 2] += b;
    }
  }
  return out;
}
