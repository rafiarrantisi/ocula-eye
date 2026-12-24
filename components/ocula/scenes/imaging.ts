import * as THREE from 'three';
import { box, type SceneFactory } from '../engine/host';
import { Plate } from '../engine/plate';
import { layeredSlab } from '../engine/section';
import { disposeTree, OVERLAY_LAYER, type LabelSpec } from '../engine/Stage';
import type { V3 } from '../engine/geometry';
import { DISC_AT, discDistance } from '../../../lib/anatomy/retina';

const X0 = -5.4, X1 = 7.6, H = 1.32, V = .021, SX = 11.6, SY = -2.4;
export const create: SceneFactory = async ctx => {
  const root = new THREE.Group(), sec = new THREE.Group(), base = await ctx.texture('/fundus/fundus-normal.webp'), plate = new Plate(base, [], 7.9, [1.55, .1]); plate.mesh.position.set(-9.4, 0, 0); root.add(plate.mesh);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(1, .085), new THREE.MeshBasicMaterial({ color: '#5fe0f0', toneMapped: false })), arrow = new THREE.Mesh(new THREE.ConeGeometry(.22, .5, 20), new THREE.MeshBasicMaterial({ color: '#5fe0f0', toneMapped: false })); for (const m of [line, arrow]) { m.layers.set(OVERLAY_LAYER); m.renderOrder = 20; sec.add(m); } root.add(sec); arrow.rotation.z = -Math.PI / 2; let slab: ReturnType<typeof layeredSlab> | null = null, last = NaN, Y = 0;
  return {
    overlay: true,
    update(i) { Y = -Number(i.params.scan) * 6; if (Y !== last) { last = Y; if (slab) { sec.remove(slab.group); disposeTree(slab.group); } slab = layeredSlab({ x0: X0, x1: X1, y: Y, depth: 2.4, v: V, h: H, n: 170 }); slab.group.position.set(SX - (X0 + X1) / 2 * H, SY, 0); sec.add(slab.group); } sec.visible = i.step < 2; const p = plate.at(0, Y), half = Math.sqrt(Math.max(0, 7.6 ** 2 - (Y - .1) ** 2)); line.position.set(-9.4, p[1], .1); line.scale.x = half * 2; arrow.position.set(-9.4 + half - .3, p[1], .12); },
    panes: () => ({ panes: [{ root }] }), bounds: () => box([-18, -8, -3], [21, 8, 1]), fit: i => ({ points: [[-17.4, 8, 0], [-17.4, -8, 0], [20.6, 6, 0], [20.6, -7, 0]].map(p => new THREE.Vector3(...(p as V3))), dir: [0, .10, 1], margin: .02, key: i.step < 2 ? 'fundus' : 'field' }),
    labels(i) { if (!slab) return []; const id = i.lang === 'id', S = slab, P = (mm: number, y: number): V3 => [S.group.position.x + S.xOf(mm), SY + y, .05], Q = (x: number, y: number): V3 => { const p = plate.at(x, y); return [p[0] - 9.4, p[1], .1]; }, L = (k: string, a: string, b: string, at: V3, p: number, side: 'left' | 'right', o: Partial<LabelSpec> = {}): LabelSpec => ({ id: k, text: id ? a : b, at, priority: p, side, always: true, ...o }), only = [L('fov', 'Fovea', 'Fovea', Q(0, 0), 8, 'left'), L('dsc', 'Diskus optik, di sisi nasal retina', 'Optic disc, on the nasal retina', Q(4.3, -.3), 9, 'left', { tone: 'flow' })], lay = (l: Parameters<typeof S.yOf>[0], mm: number) => P(mm, S.yOf(l, S.tOf(mm))), far = X1 - .1, out = [L('fov', 'Fovea', 'Fovea', Q(0, 0), 8, 'left'), L('dsc', 'Diskus optik', 'Optic disc', Q(4.3, -.3), 7, 'left'), L('scan', 'Garis pindai', 'Scan line', Q(-5.6, Y), 9, 'left', { tone: 'flow' }), L('nfl', 'Lapisan serabut saraf', 'Nerve fibre layer', lay('nfl', far), 8, 'right'), L('onl', 'Lapisan inti luar', 'Outer nuclear layer', lay('onl', far), 7, 'right'), L('pr', 'Segmen fotoreseptor', 'Photoreceptor segments', lay('pr', far), 6, 'right'), L('rpe', 'RPE', 'RPE', lay('rpe', far), 8, 'right'), L('cho', 'Koroid', 'Choroid', P(far, -2), 6, 'right')]; if (Math.abs(Y) < .55) out.push(L('pit', 'Lekuk fovea', 'Foveal pit', P(0, S.yOf('nfl', S.tOf(0))), 9, 'right')); if (discDistance(DISC_AT.x, Y) < .9) out.push(L('gap', 'Diskus: tanpa fotoreseptor', 'Disc: no photoreceptors', P(DISC_AT.x, .5), 9, 'right', { tone: 'lesion' })); return i.step === 2 ? only : out; },
  };
};
