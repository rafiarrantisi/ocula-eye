// One retinal coordinate system for every living-eye module.
//  retina (mm):  X nasal, Y superior, origin at the fovea, as in lib/anatomy/retina and the fundus plates
//  retina (deg): the same axes in degrees of visual angle
//  field (deg):  x temporal, y up, what the eye sees; the optics turn the image upside down and left to right
// Everything is written for a RIGHT eye; a left eye is its mirror image, so x keeps its nasal/temporal meaning.
import { DISC_AT } from '../../anatomy/retina.ts';

export interface Point { x: number; y: number }

/**
 * Millimetres of retina per degree, set so that this eye's disc (4.5 mm from the fovea) lies at 15 degrees,
 * the position assumed by the nerve-fibre model. Published values near the posterior pole are close to 0.29.
 */
export const MM_PER_DEG = DISC_AT.x / 15;

export const mmToDeg = (p: Point): Point => ({ x: p.x / MM_PER_DEG, y: p.y / MM_PER_DEG });
export const degToMm = (p: Point): Point => ({ x: p.x * MM_PER_DEG, y: p.y * MM_PER_DEG });
/** Retinal position (deg) that images a field position (deg), and back: the same reflection both ways. */
export const fieldToRetina = (p: Point): Point => ({ x: p.x, y: -p.y });
export const retinaToField = fieldToRetina;
