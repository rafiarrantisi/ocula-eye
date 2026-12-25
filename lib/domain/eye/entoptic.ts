// Geometry behind the demonstrations people can try on their own eyes. No physiology is
// simulated here: the viewer's eye does that. These functions only place the stimulus.
import { DISC_DEG } from './nerveFibre.ts';

const RAD = Math.PI / 180;
/** Angle of the middle of the blind spot from fixation, degrees, in the same eye model as the visual field. */
export const BLIND_SPOT_DEG = DISC_DEG.x;
/** Distance (cm) at which a separation on the screen (cm) falls on the blind spot. */
export const blindSpotDistance = (separationCm: number): number => separationCm / Math.tan(BLIND_SPOT_DEG * RAD);
/** Size on the screen (cm) of something `deg` wide lying at the blind spot for a viewer at that distance. */
export const sizeAt = (deg: number, distanceCm: number): number => distanceCm * (Math.tan((BLIND_SPOT_DEG + deg / 2) * RAD) - Math.tan((BLIND_SPOT_DEG - deg / 2) * RAD));
/** Where the slowly travelling dot is, as a share of its path 0..1: out and back with a rest at each end. */
export function sweep(t: number, period = 24): number { const u = ((t / period) % 1 + 1) % 1, a = u < .5 ? u * 2 : 2 - u * 2; return a * a * (3 - 2 * a); }
/**
 * Spacing between a letter and its neighbours below which the letter can no longer be named, as a share of
 * its distance from fixation. Geometric mean of five modern studies (Kurzawski 2023); people differ widely.
 */
export const BOUMA = 0.3;
/** Letter height against eccentricity used here: well above the acuity limit, so only the neighbours matter. */
export const LETTER = 0.13;
/** Colours that adapt the eye so that a grey picture afterwards looks naturally coloured: each channel is moved to the other side of its own luminance. */
export function adaptingColour(r: number, g: number, b: number, k = 1.25): [number, number, number] { const y = .2126 * r + .7152 * g + .0722 * b, f = (c: number) => Math.max(0, Math.min(1, y - (c - y) * k)); return [f(r), f(g), f(b)]; }
