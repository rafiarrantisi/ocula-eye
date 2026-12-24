import * as THREE from 'three';
import { BUNDLES, EYE_AT, EYE_R, LESION_AT, LGN, SEGMENTS, segmentStates, siteOf, strand, V1, type Bundle, type Segment, type V3 } from '../../../lib/anatomy/pathway';
import type { LesionSite } from '../../../lib/domain/neuro/visualPathway';
import { SITE_NAMES } from '../../../content/scenes/visual-pathway';
import { box, type SceneFactory, type SceneInput } from '../engine/host';
import { ellipsoid, merge, revolve, rng, tube, type Arc } from '../engine/geometry';
import { tissue, setFade, type Tissue } from '../engine/materials';
import { OVERLAY_LAYER, type LabelSpec } from '../engine/Stage';

/** Crossing versus uncrossed fibres, or left versus right visual field (upper/lower as light/deep). */
export const PALETTE = { cross: { nasal: '#e2560a', temporal: '#1565d8' }, field: { left: ['#2f8df0', '#0f3fa8'], right: ['#f39a12', '#b83c06'] } } as const;
export const colourOf = (b: Bundle, mode: string) => (mode === 'field' ? PALETTE.field[b.q.hemi][b.q.vert === 'upper' ? 0 : 1] : b.crosses ? PALETTE.cross.nasal : PALETTE.cross.temporal);
const N = 15;

export const create: SceneFactory = async ctx => {
  const root = new THREE.Group(), brain = await ctx.mesh('brain'), R = rng(12), glass = tissue({ color: '#d8c3b8', pattern: 'gyrus', glass: .50, rough: .55, sss: .2, bump: 0, env: .35 }); for (const h of ['right', 'left']) { const m = new THREE.Mesh(brain[h], glass); m.renderOrder = -2; m.userData.soft = true; m.userData.id = 'brain'; root.add(m); }
  const segs: { b: Bundle; s: Segment; pre: THREE.Mesh; post: THREE.Mesh; mPre: Tissue; mPost: Tissue }[] = [], curves: { b: Bundle; c: THREE.CatmullRomCurve3; ends: number[] }[] = [];
  for (const b of BUNDLES) {
    const parts: Record<string, THREE.BufferGeometry[]> = {}; for (let n = 0; n < N; n++) {
      const a = ((n * .618034 + R() * .04) % 1), c = (n + .5) / N, { pts, cuts } = strand(b, a, c), cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal'); cv.arcLengthDivisions = 260; const L = cv.getLengths(260), len = (i: number) => { const t = i / (pts.length - 1) * 260; return L[Math.min(260, Math.round(t))] / L[260]; }, ends = [0, ...cuts.map(len)]; if (n % 3 === 0) curves.push({ b, c: cv, ends });
      SEGMENTS.forEach((s, i) => { const u0 = ends[i], u1 = ends[i + 1], um = u0 + (u1 - u0) * .5; for (const [half, x, y] of [['pre', u0, um], ['post', um, u1]] as const) { const k = Math.max(5, Math.round((y - x) * 130)), q = Array.from({ length: k + 1 }, (_, j) => cv.getPointAt(Math.min(1, x + (y - x) * j / k)).toArray() as V3), rad = s === 'nerve' && half === 'pre' ? (u: number) => .16 + .15 * Math.min(1, u * 2) : .31; (parts[`${s}:${half}`] ??= []).push(tube(q, rad, 5, k * 2)); } });
    }
    for (const s of SEGMENTS) { const mk = () => tissue({ color: '#888', rough: .8, sss: .16, sssColor: '#c9b8ae', bump: 0, env: .10 }), mPre = mk(), mPost = mk(), mesh = (g: THREE.BufferGeometry[], m: Tissue, half = 13) => { const x = new THREE.Mesh(merge(g), m); x.castShadow = x.receiveShadow = true; x.renderOrder = half; x.userData.id = s === 'nerve' ? `nerve-${b.eyeSide}` : s === 'chiasm' ? 'chiasm' : s === 'tract' ? `tract-${b.hemi}` : s === 'radiation' ? `${b.superiorRetina ? 'parietal' : 'meyer'}-${b.hemi}` : `v1-${b.hemi}`; root.add(x); return x; }; segs.push({ b, s, pre: mesh(parts[`${s}:pre`], mPre), post: mesh(parts[`${s}:post`], mPost), mPre, mPost }); }
  }
  // eyes, geniculate bodies, striate cortex and pituitary
  const lens = tissue({ color: '#f2e9c8', rough: .2, sss: .3 }), white = tissue({ color: '#f3efe8', glass: .50, rough: .3, sss: .1 }), iris = tissue({ color: '#fff', pattern: 'iris', bump: .03 }), ring: Arc = { start: 0, sweep: Math.PI * 2, seg: 56 };
  for (const s of [1, -1] as const) {
    const g = new THREE.Group(); g.position.set(...EYE_AT(s)); g.rotation.y = Math.PI / 2; const p = Array.from({ length: 30 }, (_, k) => { const t = .47 + (Math.PI - .47) * k / 29; return [EYE_R * Math.cos(t), EYE_R * Math.sin(t)] as [number, number]; }), sc = new THREE.Mesh(revolve(p, ring, -1), white); sc.renderOrder = 8; sc.userData.soft = true; const co = new THREE.Mesh(revolve(Array.from({ length: 14 }, (_, k) => { const t = .75 * k / 13; return [5.0 + 7.8 * Math.cos(t), 7.8 * Math.sin(t)] as [number, number]; }), ring, -1), tissue({ color: '#cfe6ea', glass: .5, rough: .1 })); co.renderOrder = 9; co.userData.soft = true;
    const ir = new THREE.Mesh(revolve([[8.6, 1.9], [8.9, 3.2], [8.5, 5.4]], { ...ring, seg: 90 }, 1), iris), le = new THREE.Mesh(ellipsoid([6.4, 0, 0], [2, 4.4, 4.4]), lens); for (const m of [sc, co, ir, le]) { m.userData.id = `eye-${s}`; g.add(m); } root.add(g);
    const lg = new THREE.Mesh(ellipsoid(LGN(s), [4.6, 3.4, 5.6]), tissue({ color: '#d9b9a4', color2: '#c39c86', mix: .7, scale: 1.2, glass: .85, rough: .5, sss: .35 })); lg.renderOrder = 6; lg.userData.id = `lgn-${s}`; lg.userData.soft = true; root.add(lg);
    for (const bank of ['upper', 'lower'] as const) { const c = V1(s, bank), m = new THREE.Mesh(ellipsoid([c[0] + s * .6, c[1], c[2] + 1], [2.8, 4.9, 11.5]), tissue({ color: '#c98f7c', color2: '#b47765', mix: .6, scale: .6, glass: .75, rough: .55, sss: .3 })); m.renderOrder = 6; m.userData.id = `v1-${s}`; m.userData.soft = true; root.add(m); }
  }
  const pit = new THREE.Mesh(ellipsoid([0, -20.5, -26.5], [6.2, 5.2, 5]), tissue({ color: '#c86f62', color2: '#a9544c', mix: .7, scale: .7, rough: .45, sss: .4 })); pit.userData.id = 'pituitary'; pit.castShadow = true; root.add(pit);
  const les = new THREE.Mesh(ellipsoid([0, 0, 0], [1, 1, 1], 40, 28), tissue({ color: '#d2331c', color2: '#8f1a10', mix: .5, scale: 1.2, glass: .92, rough: .6, sss: .5, sssColor: '#ff5a3c', bump: 0, env: .3 })); les.renderOrder = 14; les.userData.soft = true; root.add(les);
  /* signal pulses: run the whole route when intact, stop at the lesion when not */
  const PER = 5, inst = new THREE.InstancedMesh(new THREE.SphereGeometry(.74, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), curves.length * PER); inst.layers.set(OVERLAY_LAYER); inst.frustumCulled = false; inst.renderOrder = 20; root.add(inst); let t = 0; const stops = curves.map(() => 1), dim = curves.map(() => false); const o = new THREE.Object3D(), col = new THREE.Color();
  const pulses = () => { curves.forEach((k, i) => { for (let j = 0; j < PER; j++) { const u = (t * .085 + j / PER + i * .037) % 1, stop = stops[i], ok = u < stop, e = Math.min(1, u * 14, (stop - u) * 14); if (ok) k.c.getPointAt(u, o.position); o.scale.setScalar(ok ? Math.max(0, e) * (dim[i] ? .7 : 1) : 0); o.updateMatrix(); inst.setMatrixAt(i * PER + j, o.matrix); } }); inst.instanceMatrix.needsUpdate = true; };
  const quiz = (i: SceneInput) => i.step > 0 && !i.revealed, lesion = (i: SceneInput) => String(i.params.lesion) as LesionSite;
  return {
    overlay: true,
    update(i) {
      const l = quiz(i) ? 'none' : lesion(i), mode = String(i.params.show), dark = ctx.theme() === 'dark'; glass.u.uGlass.value = dark ? .42 : .5;
      for (const g of segs) { const st = segmentStates(g.b, l)[g.s], hit = l !== 'none' && siteOf(g.b, g.s) === l, c = colourOf(g.b, mode); const paint = (m: Tissue, s: 'intact' | 'before' | 'after') => { m.u.uCol.value.set(c); m.u.uCol2.value.set(c); m.u.uGrey.value = s === 'intact' ? 0 : s === 'before' ? .62 : 1; setFade(m, s === 'intact' ? 1 : s === 'before' ? .75 : .20); m.transparent = true; m.depthWrite = s !== 'after'; }; paint(g.mPre, st === 'after' ? 'after' : st); paint(g.mPost, hit ? 'after' : st); }
      curves.forEach((k, n) => { const s = SEGMENTS.findIndex(x => l !== 'none' && siteOf(k.b, x) === l); stops[n] = s < 0 ? 1 : (k.ends[s] + k.ends[s + 1]) / 2; dim[n] = s >= 0; for (let j = 0; j < PER; j++) inst.setColorAt(n * PER + j, col.set(colourOf(k.b, mode)).lerp(new THREE.Color('#ffffff'), dark ? .55 : .35)); }); if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      les.visible = l !== 'none'; if (l !== 'none') { const a = LESION_AT[l]; les.position.set(...a.p); les.scale.set(...a.r); } pit.visible = l === 'chiasm'; pulses();
    },
    panes: () => ({ panes: [{ root }] }), bounds: () => box([-72, -34, -104], [72, 68, 98]),
    fit: i => (i.params.near ? { points: [[-38, -12, -82], [38, -12, -82], [-30, -8, 4], [30, -8, 4]].map(p => new THREE.Vector3(...(p as V3))), dir: [0, 1, .34], margin: .02, key: 'near' } : { points: [[-70, 5, 10], [70, 5, 10], [-66, 40, 10], [66, 40, 10], [0, 20, 96], [31, -20, -100], [-31, -20, -100], [0, 60, 30]].map(p => new THREE.Vector3(...(p as V3))), dir: [0, 1, .42], margin: .0, key: 'top' }),
    labels(i) {
      const id = i.lang === 'id', l = quiz(i) ? 'none' : lesion(i), L = (k: string, a: string, b: string, at: V3, p: number, sub?: string, o: Partial<LabelSpec> = {}): LabelSpec => ({ id: k, text: id ? a : b, sub, at, priority: p, always: true, ...o }), out = [
        L('eye-l', 'Mata kiri', 'Left eye', [-31, -9, -88], 7, 'OS'), L('eye-r', 'Mata kanan', 'Right eye', [31, -9, -88], 7, 'OD'), L('nasal', 'Retina nasal kanan', 'Right nasal retina', [22, -19, -79.5], 5, undefined, { side: 'right' }), L('temporal', 'Retina temporal kanan', 'Right temporal retina', [40, -19, -80.5], 5), L('nerve', 'N. optikus kiri', 'Left optic nerve', [-19, -14, -51], 7, 'N. opticus'), L('chiasm', 'Kiasma optikum', 'Optic chiasm', [2.5, -9, -28], 9, 'Chiasma opticum', { side: 'right' }), L('tract', 'Traktus optikus kiri', 'Left optic tract', [-15.8, -6.5, -9], 7, 'Tractus opticus'), L('lgn', 'Korpus genikulatum lateral', 'Lateral geniculate nucleus', [24.5, -1, 5], 8, 'Corpus geniculatum laterale'), L('meyer', 'Loop Meyer', 'Meyer’s loop', [41.5, -8, -6], 8), L('meyer-l', 'Loop Meyer kiri', 'Left Meyer’s loop', [-41.5, -8, -6], 3), L('parietal', 'Radiasio parietal', 'Parietal radiation', [-34, 15, 27], 7), L('v1', 'Korteks visual primer', 'Primary visual cortex', [7, 14, 86], 8, 'Area striata')];
      if (l === 'none') return out; const s = l.endsWith('-L') ? -1 : 1, clash: Record<string, string[]> = { 'optic-nerve-L': ['nerve'], chiasm: ['chiasm'], 'optic-tract-L': ['tract'], 'meyer-R': ['meyer'], 'meyer-L': ['meyer-l'], 'parietal-L': ['parietal'], 'occipital-R': ['v1'], 'occipital-L': ['v1'] }, a = LESION_AT[l]; return [...out.filter(x => !clash[l]?.includes(x.id)), { id: 'lesion', text: `${id ? 'Lesi' : 'Lesion'}: ${SITE_NAMES[l][i.lang]}`, at: [a.p[0], a.p[1] + a.r[1] * .6, a.p[2]] as V3, priority: 12, tone: 'lesion' as const, always: true, side: l === 'chiasm' ? 'left' as const : s < 0 ? 'left' as const : 'right' as const }, ...(l === 'chiasm' ? [L('pit', 'Hipofisis', 'Pituitary gland', [4.5, -17, -26], 6, undefined, { side: 'left' })] : [])];
    },
    overlayTick(dt) { t += dt / 1000; pulses(); return true; },
  };
};
