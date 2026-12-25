// Both eyes for one conjugate command: nerve palsies, single-muscle weakness and an
// internuclear lesion, solved with the six-muscle mechanics. Static (no time).
// Head frame, degrees: x towards the PATIENT'S right, y up. t = extorsion of each eye.
import { commandFor, GEOMETRY, AREA, gazeOf, HEALTHY, listing, MUSCLES, settle, type Command, type Muscle, type Paresis, type Strength, type Vec } from './muscles.ts';

export type Side = 'R' | 'L';
export const PALSIES = ['none', 'cn3', 'cn4', 'cn6', 'ino', ...MUSCLES] as const;
/** A cranial-nerve palsy, an internuclear lesion, or one weak muscle. */
export type Palsy = (typeof PALSIES)[number];
export interface Direction { x: number; y: number }
export interface HeadPosition extends Direction { t: number }
export interface PalsyInput { palsy: Palsy; side: Side; /** 0 = healthy, 1 = complete. */ severity: number }

const SUPPLY: Record<'cn3' | 'cn4' | 'cn6', readonly Muscle[]> = { cn3: ['mr', 'sr', 'ir', 'io'], cn4: ['so'], cn6: ['lr'] };
export const weakMuscles = (p: Palsy): readonly Muscle[] => (p === 'none' ? [] : p === 'ino' ? ['mr'] : p in SUPPLY ? SUPPLY[p as 'cn3'] : [p as Muscle]);
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** Strength of the six muscles of the affected eye. An internuclear lesion leaves the muscle itself healthy. */
export function paresisOf({ palsy, severity }: PalsyInput): Paresis {
  const s = clamp01(severity); if (palsy === 'ino') return { strength: HEALTHY, medialDrive: 1 - s };
  const strength = Object.fromEntries(MUSCLES.map(m => [m, weakMuscles(palsy).includes(m) ? 1 - s : 1])) as Strength; return { strength };
}
/** Nasal/temporal eye coordinates against head coordinates: a left eye is mirrored. */
const mirror = (side: Side) => (side === 'R' ? 1 : -1);
/** Settled position of the affected eye when both eyes are told to look at `g`. `warm` speeds up repeated calls. */
export function affectedEye(input: PalsyInput, g: Direction, warm?: { command: Command; rotation: Vec }): HeadPosition & { command: Command; rotation: Vec } {
  const m = mirror(input.side), command = commandFor(g.x * m, g.y, warm?.command), rotation = settle(command, paresisOf(input), warm?.rotation ?? listing(g.x * m, g.y)), p = gazeOf(rotation); return { x: p.h * m, y: p.v, t: p.t, command, rotation };
}
const LIMIT = 50;
/**
 * Command direction that brings the AFFECTED eye onto `target` (secondary deviation: the healthy
 * eye receives the same command and overshoots). Stops at the 50° limit when the eye cannot get there.
 */
export function commandToFixateWith(input: PalsyInput, target: Direction): Direction {
  let g = { ...target }, warm: { command: Command; rotation: Vec } | undefined;
  for (let i = 0; i < 60; i++) { const p = affectedEye(input, g, warm); warm = p; const ex = target.x - p.x, ey = target.y - p.y; if (Math.hypot(ex, ey) < .01) break; g = { x: Math.max(-LIMIT, Math.min(LIMIT, g.x + ex * .9)), y: Math.max(-LIMIT, Math.min(LIMIT, g.y + ey * .9)) }; }
  return g;
}
export interface Alignment {
  R: HeadPosition; L: HeadPosition;
  /** Affected (or non-fixating) eye minus fixating eye. */
  h: number; v: number; t: number;
  /** Where the second image appears relative to the true object: opposite to the deviation. */
  image: { x: number; y: number; /** Tilt of the second image in degrees, clockwise as the patient sees it. */ tilt: number };
}
/**
 * Angular deviation between the eyes while one of them fixates `gaze`.
 * Primary deviation: the healthy eye fixates (default). Secondary: the affected eye does.
 */
export function deviation(input: PalsyInput & { gaze: Direction; fixating?: Side }): Alignment {
  const other: Side = input.side === 'R' ? 'L' : 'R', fix = input.fixating ?? other, none = input.palsy === 'none' || input.severity <= 0;
  const command = none || fix === other ? input.gaze : commandToFixateWith(input, input.gaze), bad = none ? { ...command, t: 0 } : affectedEye(input, command), good: HeadPosition = { ...command, t: 0 }, eyes = { [input.side]: { x: bad.x, y: bad.y, t: bad.t }, [other]: good } as Record<Side, HeadPosition>;
  const F = eyes[fix], N = eyes[fix === 'R' ? 'L' : 'R'], h = N.x - F.x, v = N.y - F.y, t = N.t - F.t, second: Side = fix === 'R' ? 'L' : 'R';
  // An extorted right eye rolls its top to the patient's right; the world it sees rolls the other way.
  return { ...eyes, h, v, t, image: { x: -h, y: -v, tilt: -t * mirror(second) } };
}
export const prismDioptres = (deg: number) => 100 * Math.tan(Math.abs(deg) * Math.PI / 180);

/** Hess-type chart: where the other eye points while `fixating` holds each target of a 3×3 or 5×5 grid. */
export function hessChart(input: PalsyInput, fixating: Side, spacing = 15, rings: 1 | 2 = 1): { target: Direction; eye: HeadPosition }[] {
  const out: { target: Direction; eye: HeadPosition }[] = [], k = Array.from({ length: rings * 2 + 1 }, (_, i) => (i - rings) * spacing);
  for (const y of [...k].reverse()) for (const x of k) { const target = { x, y }, d = deviation({ ...input, gaze: target, fixating }); out.push({ target, eye: d[fixating === 'R' ? 'L' : 'R'] }); } return out;
}
/** Share of the normal pulse torque left when a paretic eye moves in head direction (dx, dy): the pulse acts through the agonists. */
export function pulseShare(input: PalsyInput, dx: number, dy: number): number {
  const p = paresisOf(input), n = Math.hypot(dx, dy); if (n < 1e-6) return 1; const h = dx / n * mirror(input.side), v = dy / n; let all = 0, left = 0;
  for (const m of MUSCLES) { const a = GEOMETRY[m].axis, pull = Math.max(0, a[1] * h - a[0] * v) * AREA[m]; all += pull; left += pull * p.strength[m] * (m === 'mr' ? p.medialDrive ?? 1 : 1); } return all ? left / all : 1;
}
