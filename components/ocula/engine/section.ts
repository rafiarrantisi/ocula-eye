import * as THREE from 'three';
import { layerThickness, LAYERS, type RetinaLayer } from '../../../lib/anatomy/retina';
import { merge, surface, type V3 } from './geometry';
import { tissue, type Tissue } from './materials';

export const LAYER_COLOR: Record<RetinaLayer | 'bruch' | 'cc' | 'choroid', string> = { ilm: '#e9e2cf', nfl: '#e6cf9d', gcl: '#7fa6cf', ipl: '#ecd9c6', inl: '#8fbfae', opl: '#efe0cf', onl: '#a99fd3', elm: '#e4dccb', pr: '#d8a076', rpe: '#4d3226', bruch: '#d9cfae', cc: '#b5453a', choroid: '#8d3d30' };
export interface SectionOptions { x0: number; x1: number; y: number; depth: number; /** Vertical exaggeration: scene units per µm. */ v: number; h?: number; n?: number; drusen?: number }
/** A slab of layered retina along a scan line; +y vitreous. Each layer is a closed ribbon with real depth. */
export function layeredSlab(o: SectionOptions) {
  const n = o.n ?? 150, h = o.h ?? 1, group = new THREE.Group(), mats: Record<string, Tissue> = {}, L = [...LAYERS], at = (t: number, dz: number) => { const x = o.x0 + (o.x1 - o.x0) * t, th = layerThickness(x, o.y + dz * .55); return { x, th }; };
  const top = (k: number, t: number, z: number) => { const { th } = at(t, z / h); let y = 0; for (let i = L.length - 1; i >= k; i--) y += th[L[i]] * o.v; return y; };
  const put = (id: string, a: (t: number, z: number) => number, b: (t: number, z: number) => number, color: string) => { const X = (t: number) => (o.x0 + (o.x1 - o.x0) * t) * h, d = o.depth, gs = [surface((u, w): V3 => [X(u), a(u, -d * w), -d * w], n, 5, false), surface((u, w): V3 => { const p = a(u, 0), q = b(u, 0); return [X(u), p + (q - p) * w, 0]; }, n, 4, true), surface((u, w): V3 => { const t = 1, p = a(t, -d * u), q = b(t, -d * u); return [X(1), p + (q - p) * w, -d * u]; }, 5, 4, true), surface((u, w): V3 => { const p = a(0, -d * (1 - u)), q = b(0, -d * (1 - u)); return [X(0), p + (q - p) * w, -d * (1 - u)]; }, 5, 4, true)]; const m = (mats[id] = tissue({ color, color2: color, mix: 0, rough: .62, sss: .22, sssColor: '#ffffff', bump: .02, bumpScale: 6, scale: 5, double: true })), x = new THREE.Mesh(merge(gs), m); x.userData.id = id; x.castShadow = x.receiveShadow = true; group.add(x); };
  L.forEach((id, k) => put(id, (t, z) => top(k, t, z), (t, z) => (k === L.length - 1 ? 0 : top(k + 1, t, z)), LAYER_COLOR[id])); const bt = 7 * o.v, cc = 20 * o.v, ch = 120 * o.v; put('bruch', () => 0, () => -bt, LAYER_COLOR.bruch); put('cc', () => -bt, () => -bt - cc, LAYER_COLOR.cc); put('choroid', () => -bt - cc, () => -bt - cc - ch, LAYER_COLOR.choroid); mats.choroid.u.uMix.value = .5; mats.choroid.u.uCol2.value.set('#5f231c'); mats.choroid.u.uScale.value = 7;
  return { group, mats, yOf: (id: RetinaLayer, t: number) => { const k = L.indexOf(id); return (top(k, t, 0) + (k === L.length - 1 ? 0 : top(k + 1, t, 0))) / 2; }, xOf: (mm: number) => mm * h, tOf: (mm: number) => (mm - o.x0) / (o.x1 - o.x0) };
}
