// Layer thickness of the central retina (µm) against position on the fundus.
// X = mm nasal of the fovea, Y = mm superior (right eye). The profile is schematic:
// layer order, foveal pit, parafoveal crest and the interruption at the disc are
// claimed (C-RETINA-001, C-MRET-001); exact micrometres are representative.
export const LAYERS = ['ilm', 'nfl', 'gcl', 'ipl', 'inl', 'opl', 'onl', 'elm', 'pr', 'rpe'] as const;
export type RetinaLayer = (typeof LAYERS)[number];
export const DISC_AT = { x: 4.5, y: 0.35, rx: 0.88, ry: 0.96 };
const g = (d: number, s: number) => Math.exp(-((d / s) ** 2));

export function discDistance(x: number, y: number) { return Math.hypot((x - DISC_AT.x) / DISC_AT.rx, (y - DISC_AT.y) / DISC_AT.ry); }
/** Thickness per layer; every layer except the nerve fibres stops at the disc margin. */
export function layerThickness(x: number, y: number): Record<RetinaLayer, number> {
  const r = Math.hypot(x, y), pit = 1 - g(r, .62), crest = 1 + .42 * g(r - 1.15, .62), dd = Math.hypot(x - DISC_AT.x, y - DISC_AT.y), e = discDistance(x, y), off = e < 1 ? 0 : Math.min(1, (e - 1) / .12);
  const nfl = (14 + 95 * Math.exp(-Math.max(0, dd - 1) / 1.5)) * Math.min(1, pit * 1.15) * (e < 1 ? Math.max(.15, e * e) : 1);
  return { ilm: 3, nfl, gcl: 36 * pit * crest * off, ipl: 36 * pit * crest * off, inl: 34 * (.10 + .90 * pit) * crest * off, opl: 24 * (.35 + .65 * pit) * off, onl: (52 + 46 * g(r, .6)) * off, elm: 3 * off, pr: (44 + 26 * g(r, .5)) * off, rpe: 14 * off };
}
export function totalThickness(x: number, y: number) { return Object.values(layerThickness(x, y)).reduce((a, b) => a + b, 0); }
