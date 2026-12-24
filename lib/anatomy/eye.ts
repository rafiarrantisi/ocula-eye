// Parametric right eye in millimetres. Pure maths: no Three.js, no DOM.
// Axes: +x anterior (visual axis), +y superior, +z temporal. Axisymmetric parts
// are described as strips: two polylines [x, r] of equal length, outer and inner.

export type Pt = [number, number];
export interface Strip { a: Pt[]; b: Pt[] }

/** Reference adult dimensions (mm). `src` = evidence claim that carries each value. */
export const EYE = {
  corneaApex: 12.535, cct: 0.535,          // C-CORNEA-007
  corneaFrontR: 7.8, corneaBackR: 6.5,     // C-GEO-001
  limbusR: 5.85,                           // C-GEO-001 (11.7 mm horizontal diameter)
  globeC: -0.84, globeR: 12,               // C-GLOBE-001
  lensThickness: 4.0, lensR: 4.7, lensFrontR: 10, lensBackR: 6, // C-GEO-003
  chamberDepth: 3.0,                       // endothelium → anterior lens pole
  pupilR: 1.8, irisRootR: 5.95, irisRootX: 8.42,
  ora: 59 * Math.PI / 180,                 // angle from the anterior axis at the globe centre
  choroid: 0.28, retina: 0.24,
  foveaZ: 1.25, foveaY: -0.3,              // fovea is temporal and slightly inferior to the pole
  discFromFovea: 4.5, discAbove: 0.35,     // C-GEO-005
  axialLength: 24.0,
} as const;

export interface AnteriorState {
  pupilR: number;
  /** 0 flat … 1 bombé with irido-trabecular contact. */
  bow: number;
  /** 0 relaxed … 1 accommodated. */
  acc: number;
  lensThickness: number;
  chamberDepth: number;
  /** Plateau configuration: anteriorly placed ciliary processes hold the iris root forward. */
  plateau: number;
  /** Clearance between the pupil margin and the lens (mm); ~0 = apposition. */
  gap: number;
}
export const ANTERIOR: AnteriorState = { pupilR: EYE.pupilR, bow: 0, acc: 0, lensThickness: EYE.lensThickness, chamberDepth: EYE.chamberDepth, plateau: 0, gap: .11 };

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const smooth = (t: number) => { const u = clamp01(t); return u * u * (3 - 2 * u); };
export const ramp = (a: number, b: number, x: number) => smooth((x - a) / (b - a));

/** Natural resampled Catmull–Rom through control points. */
export function spline(points: Pt[], n: number): Pt[] {
  const p = [points[0], ...points, points[points.length - 1]], out: Pt[] = [], seg = points.length - 1;
  for (let i = 0; i <= n; i++) {
    const t = Math.min(seg - 1e-9, i / n * seg), k = Math.floor(t), u = t - k, [a, b, c, d] = [p[k], p[k + 1], p[k + 2], p[k + 3]];
    out.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u)) as Pt);
  }
  return resample(out, n);
}
export function resample(p: Pt[], n: number): Pt[] {
  const d = [0]; for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const L = d[d.length - 1], out: Pt[] = []; let k = 0;
  for (let i = 0; i <= n; i++) { const s = L * i / n; while (k < p.length - 2 && d[k + 1] < s) k++; const u = d[k + 1] === d[k] ? 0 : (s - d[k]) / (d[k + 1] - d[k]); out.push([lerp(p[k][0], p[k + 1][0], u), lerp(p[k][1], p[k + 1][1], u)]); }
  return out;
}

const sphereX = (r: number, R: number, apex: number) => apex - (R - Math.sqrt(Math.max(0, R * R - r * r)));

export interface CorneaShape { apexThickness?: number; cone?: number; oedema?: number }
/** Cornea, u: apex → limbus. `cone` 0..1 adds a paracentral ectasia (profile-level only). */
export function cornea({ apexThickness = EYE.cct }: CorneaShape = {}, n = 44): Strip {
  const a: Pt[] = [], b: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n, rf = EYE.limbusR * s, xf = sphereX(rf, EYE.corneaFrontR, EYE.corneaApex);
    const th = lerp(apexThickness, 0.70, Math.pow(s, 2.4)); // thicker towards the periphery
    const nx = Math.sqrt(1 - (rf / EYE.corneaFrontR) ** 2), nr = rf / EYE.corneaFrontR;
    a.push([xf, rf]); b.push([xf - th * nx, Math.max(0, rf - th * nr)]);
  }
  return { a, b };
}

const globe = (R: number, ang: number): Pt => [EYE.globeC + R * Math.cos(ang), R * Math.sin(ang)];
/** Posterior stretch so that corneal vertex → inner retina equals `al` (mm); the anterior segment stays fixed. */
const RETINA_X = -11.278; // inner retinal surface at the posterior pole before stretching
export const stretch = (x: number, al: number) => (x < 3 ? 3 + (x - 3) * ((3 - (EYE.corneaApex - al)) / (3 - RETINA_X)) : x);
const stretched = (p: Pt[], al: number): Pt[] => p.map(([x, r]) => [stretch(x, al), r * (x < 3 ? 1 - 0.0065 * (al - 24) * Math.min(1, (3 - x) / 8) : 1)]);

/** Scleral thickness (mm) against the angle from the anterior pole: C-GEO-002 (0.50 limbus, 0.42 equator, 0.94 posterior pole; slightly fuller at the limbus so the canal has room). */
const scleraT = (ang: number) => { const d = ang * 180 / Math.PI; return d < 45 ? lerp(0.66, 0.43, smooth((d - 28) / 17)) : d < 95 ? 0.43 : lerp(0.43, 0.94, smooth((d - 95) / 75)); };
const LIMB = 28.6 * Math.PI / 180;

export function sclera(al = 24, n = 100): Strip {
  const a: Pt[] = [], b: Pt[] = [];
  for (let i = 0; i <= n; i++) { const t = lerp(LIMB, Math.PI, i / n), th = scleraT(t); a.push(globe(EYE.globeR, t)); b.push(globe(EYE.globeR - th, t)); }
  // blend into the corneal stroma at the limbus
  const c = cornea(), e = c.a[c.a.length - 1], f = c.b[c.b.length - 1];
  a[0] = [e[0], e[1]]; b[0] = [f[0], f[1]]; for (let k = 1; k < 4; k++) { const w = 1 - k / 4; b[k] = [lerp(b[k][0], f[0], w * .55), lerp(b[k][1], f[1], w * .55)]; }
  return { a: stretched(a, al), b: stretched(b, al) };
}
const shell = (from: number, outer: (t: number) => number, th: (t: number) => number, al: number, n: number): Strip => {
  const a: Pt[] = [], b: Pt[] = [];
  for (let i = 0; i <= n; i++) { const t = lerp(from, Math.PI, i / n), o = outer(t); a.push(globe(o, t)); b.push(globe(o - th(t), t)); }
  return { a: stretched(a, al), b: stretched(b, al) };
};
export const choroid = (al = 24, n = 90) => shell(EYE.ora - .02, t => EYE.globeR - scleraT(t) - .015, t => EYE.choroid * (.75 + .5 * ramp(2, 3.1, t)), al, n);
export const retinaOuter = (t: number) => EYE.globeR - scleraT(t) - .015 - EYE.choroid * (.75 + .5 * ramp(2, 3.1, t)) - .012;
export const retina = (al = 24, n = 90) => shell(EYE.ora, retinaOuter, t => EYE.retina * (.45 + .55 * ramp(1.05, 1.5, t)), al, n);
export const retinaInner = (t: number) => retinaOuter(t) - EYE.retina * (.45 + .55 * ramp(1.05, 1.5, t));

export function lensPoles(s: AnteriorState) {
  const th = s.lensThickness + s.acc * 0.55, front = EYE.corneaApex - EYE.cct - s.chamberDepth + s.acc * 0.32;
  return { front, back: front - th, th, R: EYE.lensR - s.acc * 0.28 };
}
/** Lens, u: axis → equator. a = anterior, b = posterior surface. */
export function lens(s: AnteriorState = ANTERIOR, n = 48): Strip {
  const { front, back, th, R } = lensPoles(s), a: Pt[] = [], b: Pt[] = [], eq = front - th * .43;
  const cf = lerp(1.0, 1.28, s.acc);
  for (let i = 0; i <= n; i++) {
    const w = Math.sin(i / n * Math.PI / 2), r = R * w, edge = Math.sqrt(Math.max(0, 1 - w * w));
    a.push([eq + (front - eq) * Math.pow(edge, .92 / cf ** .3), r]); b.push([eq - (eq - back) * Math.pow(edge, .86), r]);
  }
  return { a, b };
}
export function lensFrontX(r: number, s: AnteriorState) {
  const { front, th, R } = lensPoles(s), w = Math.min(1, r / R), eq = front - th * .43; return eq + (front - eq) * Math.pow(Math.sqrt(1 - w * w), .92 / lerp(1, 1.28, s.acc) ** .3);
}

/** Iris, u: pupil margin → root. a = anterior, b = posterior surface. */
export function iris(s: AnteriorState = ANTERIOR, n = 56): Strip {
  const a: Pt[] = [], b: Pt[] = [], { pupilR: p, bow, plateau } = s;
  const touch = lensFrontX(p, s) + s.gap, root = EYE.irisRootX + plateau * .22, R = EYE.irisRootR;
  for (let i = 0; i <= n; i++) {
    const u = i / n, r = lerp(p, R, u);
    // the iris drapes over the lens, then runs to the root; bombé lifts the mid-periphery
    const base = Math.max(lerp(touch, root, ramp(0, 1, u)) + .16 * Math.sin(Math.PI * u) * (1 - .4 * u), r < EYE.lensR ? lensFrontX(r, s) + s.gap : -9);
    const lift = bow * 1.02 * Math.sin(Math.PI * Math.pow(u, 1.32)) + bow * .16 * ramp(.75, .97, u) * (1 - ramp(.97, 1, u));
    const flat = plateau * .30 * ramp(.45, .92, u) * (1 - ramp(.95, 1, u));
    const xb = base + lift + flat;
    // thickness: pupillary ruff, thick collarette, thin root
    const th = .10 + .30 * ramp(0, .06, u) + .13 * Math.exp(-(((u - .30) / .13) ** 2)) - .14 * ramp(.72, 1, u) - .05 * bow;
    a.push([xb + th, r]); b.push([xb, r]);
  }
  a[0] = [(a[0][0] + b[0][0]) / 2 + .02, a[0][1] - .05]; b[0] = [(a[0][0] + b[0][0]) / 2 - .02, b[0][1] - .05];
  // the bowed iris cannot pass through the meshwork: limit it to the inner corneoscleral wall
  const lim = innerWall(); for (const q of a) { const x = wallX(lim, q[1]); if (q[0] > x - .02) { const d = q[0] - (x - .02); q[0] -= d; } }
  for (let i = 0; i <= n; i++) if (b[i][0] > a[i][0] - .10) b[i][0] = a[i][0] - .10 - (i ? .05 : 0);
  return { a, b };
}
let wallCache: Pt[] | null = null;
export function innerWall(): Pt[] { return (wallCache ??= [...cornea().b.slice(20), ...sclera().b.slice(1, 6)]); }
function wallX(w: Pt[], r: number) { for (let i = 1; i < w.length; i++) if (w[i][1] >= r) { const t = (r - w[i - 1][1]) / Math.max(1e-6, w[i][1] - w[i - 1][1]); return lerp(w[i - 1][0], w[i][0], t); } return 99; }

/** Landmarks of the drainage angle, measured along the inner wall. */
export function angleMarks() {
  const spur: Pt = [8.62, 6.18], schwalbe: Pt = [9.42, 5.52];
  return { spur, schwalbe, schlemm: [9.10, 6.12] as Pt, recess: [8.44, 6.02] as Pt };
}
/** Trabecular meshwork wedge between Schwalbe's line and the scleral spur. */
export function meshwork(n = 14): Strip {
  const { spur, schwalbe } = angleMarks(), a: Pt[] = [], b: Pt[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(schwalbe[0], spur[0], t), r = lerp(schwalbe[1], spur[1], t), w = .22 * Math.pow(Math.sin(Math.PI * Math.min(1, t * .62 + .02)), 1.1); a.push([x + w * .64, r + w * .77]); b.push([x - .02, r - .02]); }
  return { a, b };
}
/** Ciliary body, u: scleral spur → ora serrata. a = scleral side, b = vitreous/aqueous side. */
export function ciliary(s: AnteriorState = ANTERIOR, n = 60): Strip {
  const k = s.acc, a: Pt[] = [], ang0 = 33.4 * Math.PI / 180;
  for (let i = 0; i <= n; i++) { const t = lerp(ang0, EYE.ora, i / n); a.push(globe(EYE.globeR - scleraT(t) - .02, t)); }
  a[0] = [8.60, 6.22];
  const b = spline([[8.42, 5.98], [8.20 + .16 * k, 5.92 - .10 * k], [7.88 + .22 * k + .3 * s.plateau, 5.86 - .22 * k], [7.50 + .24 * k + .3 * s.plateau, 6.14 - .24 * k], [6.98 + .16 * k, 6.94 - .16 * k], [6.48 + .06 * k, 7.80 - .05 * k], [5.95, 8.42], [5.62, 9.16], [5.30, 9.86]], n);
  return { a, b };
}
/** Tip radius of the ciliary processes along the plicata (same u as `ciliary`), before angular modulation. */
export const processHeight = (u: number) => .74 * ramp(.07, .17, u) * (1 - ramp(.27, .43, u));

export function vitreous(s: AnteriorState = ANTERIOR, al = 24, n = 90): Pt[] {
  const L = lens(s, 30), back = L.b.map(([x, r]) => [x - .03, r] as Pt).filter(p => p[1] < 4.3), wall = retina(al, 80).b;
  return resample([...back, [6.35, 5.2], [5.75, 7.2], [5.25, 9.1], ...wall.map(([x, r]) => [x, r - .03] as Pt).slice(1, -1), [wall[wall.length - 1][0] + .03, 0]], n);
}

/** Point on the inner retina from fundus coordinates (mm from the fovea; X nasal, Y superior; RIGHT eye). */
export function onRetina(X: number, Y: number, al = 24, lift = 0): [number, number, number] {
  const px = X - EYE.foveaZ, py = Y + EYE.foveaY; // shift fovea → posterior pole
  const d = Math.hypot(px, py), t = Math.PI - d / 11.2, R = retinaInner(Math.max(t, EYE.ora)) - lift;
  const rr = R * Math.sin(t), c = d ? 1 / d : 0; return [stretch(EYE.globeC + R * Math.cos(t), al), rr * py * c, -rr * px * c];
}
export const DISC3 = () => onRetina(EYE.discFromFovea, EYE.discAbove);

/** Aqueous space behind the iris: a = iris back surface, b = lens face, zonules and ciliary processes. */
export function posteriorChamber(s: AnteriorState, n = 40): Strip {
  const ir = iris(s).b, a: Pt[] = [], b: Pt[] = [];
  for (let i = 0; i <= n; i++) { const r = lerp(ir[1][1], 5.62, i / n); let k = 1; while (k < ir.length - 1 && ir[k][1] < r) k++; const t = (r - ir[k - 1][1]) / Math.max(1e-6, ir[k][1] - ir[k - 1][1]), xi = lerp(ir[k - 1][0], ir[k][0], clamp01(t)) - .015; a.push([xi, r]); const back = r < 4.35 ? lensFrontX(r, s) + .01 : lerp(lensFrontX(4.35, s) + .01, 7.95, ramp(4.35, 5.62, r)); b.push([Math.min(back, xi - .01), r]); }
  return { a, b };
}
/** Aqueous space in front of the iris and pupil, bounded by the endothelium. */
export function anteriorChamber(s: AnteriorState, n = 48): Strip {
  const ir = iris(s).a, w = innerWall(), c = cornea().b, a: Pt[] = [], b: Pt[] = [];
  for (let i = 0; i <= n; i++) { const r = 5.92 * i / n; const cx = r < c[c.length - 1][1] ? c.reduce((m, q, k) => (k && c[k - 1][1] <= r && q[1] >= r ? lerp(c[k - 1][0], q[0], (r - c[k - 1][1]) / Math.max(1e-6, q[1] - c[k - 1][1])) : m), c[0][0]) : wallX(w, r); let x = r < s.pupilR ? lensFrontX(r, s) : 0; if (r >= s.pupilR) { let k = 1; while (k < ir.length - 1 && ir[k][1] < r) k++; x = lerp(ir[k - 1][0], ir[k][0], clamp01((r - ir[k - 1][1]) / Math.max(1e-6, ir[k][1] - ir[k - 1][1]))); } a.push([Math.max(cx - .01, x + .01), r]); b.push([x + .01, r]); }
  return { a, b };
}
export type Route = 'pupil' | 'iridotomy';
/** Aqueous centre-lines in the section plane, from the ciliary processes to the pupil/iridotomy, then to the meshwork. */
export function aqueousRoutes(s: AnteriorState, route: Route = 'pupil') {
  const pc = posteriorChamber(s), ac = anteriorChamber(s), mid = (st: Strip, r: number, f = .5): Pt => { let k = 1; while (k < st.a.length - 1 && st.a[k][1] < r) k++; const t = clamp01((r - st.a[k - 1][1]) / Math.max(1e-6, st.a[k][1] - st.a[k - 1][1])), xa = lerp(st.a[k - 1][0], st.a[k][0], t), xb = lerp(st.b[k - 1][0], st.b[k][0], t); return [lerp(xb, xa, f), r]; };
  const p = s.pupilR, src: Pt = [7.72, 5.22], m = angleMarks(), hole = lerp(p, EYE.irisRootR, .822), tm: Pt[] = [[9.06, 5.70], [9.08, 5.92], m.schlemm];
  const behind: Pt[] = route === 'pupil' ? [src, mid(pc, 4.9), mid(pc, 4.1), mid(pc, 3.2), mid(pc, 2.4), mid(pc, p + .14), [lensFrontX(p - .4, s) + .22, p - .30]] : [src, [7.98, hole - .02], mid(pc, hole, .7)];
  const lead: Pt = behind[behind.length - 1];
  const front: Pt[] = route === 'pupil' ? [lead, mid(ac, Math.max(.5, p - .75), .42), mid(ac, p - .1, .60), mid(ac, p + 1.1, .62), mid(ac, 4.3, .55), mid(ac, 5.15, .5), ...tm] : [lead, mid(ac, hole + .02, .35), mid(ac, hole - .25, .7), mid(ac, 5.42, .62), ...tm];
  return { behind, front, conventional: [...tm.slice(1), [9.42, 6.42], [9.52, 6.86], [8.9, 7.36], [7.8, 8.42]] as Pt[], uveoscleral: [mid(ac, 5.5, .3), [8.36, 6.16], [7.6, 6.95], [6.5, 8.25], [5.3, 9.75], [3.4, 10.75], [1.2, 11.18]] as Pt[], pupil: lead };
}
