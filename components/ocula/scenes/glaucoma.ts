import * as THREE from 'three';
import { mmToDeg, type Point } from '../../../lib/domain/eye/coords';
import { bundleAtMm, retinaToPolar } from '../../../lib/domain/eye/nerveFibre';
import { GRID_24_2, isBlindSpotPoint, totalDeviation, inBlindSpot, type NerveDamage } from '../../../lib/domain/eye/glaucoma';
import { DISC_AT } from '../../../lib/anatomy/retina';
import { damageOf } from '../../../content/scenes/glaucoma';
import { box, type PointerInput, type SceneFactory } from '../engine/host';
import type { V3 } from '../engine/geometry';
import { fieldPlate, fundusPlate, NerveTable } from '../engine/nervePlate';
import { circlePts } from '../engine/plate';
import { OVERLAY_LAYER, type LabelSpec } from '../engine/Stage';
import { DiscModel } from './disc3d';

// Left: the retina or the disc. Right: the visual field (or room for a chart). One damage
// table feeds all of them. The field is 30.6 degrees across its radius.
const R = 7.9, CX = 1.55, CY = .1, GAP = 8.75, FIELD = 30.6 / R, SCALE = 3.42;
type Zone = 'fundus' | 'field' | null;
export const create: SceneFactory = async (ctx, first) => {
  const [base, bare] = await Promise.all([ctx.texture('/fundus/fundus-normal.webp'), ctx.texture('/fundus/disc-bare.webp')]), root = new THREE.Group(), table = new NerveTable(); let damage: NerveDamage = damageOf(first.params, first.step), step = first.step; table.set(damage, true);
  let LX = -GAP, LY = 0, RX = GAP, RY = 0, tall = false; const { mesh: fundus, u } = fundusPlate(base, table, R, [CX, CY]), field = fieldPlate(table, R, u), disc = new DiscModel(bare, table), stand = new THREE.Group(); stand.add(disc.root); stand.scale.setScalar(SCALE); root.add(fundus, field, stand); let yaw = -.30, pitch = -.58;
  /* 24-2 values, written on one transparent sheet */
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d')!, ntex = new THREE.CanvasTexture(cv); ntex.colorSpace = THREE.SRGBColorSpace; ntex.anisotropy = 4; const nums = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2), new THREE.MeshBasicMaterial({ map: ntex, transparent: true, depthWrite: false, toneMapped: false })); nums.position.z = .05; nums.userData.id = ''; nums.userData.soft = true; nums.renderOrder = 6; root.add(nums);
  const write = () => { g.clearRect(0, 0, 1024, 1024); g.font = '600 31px "Plus Jakarta Sans Variable",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const p of GRID_24_2) { if (isBlindSpotPoint(p)) continue; const db = totalDeviation(damage, p), x = 512 + p.x / 30.6 * 512, y = 512 - p.y / 30.6 * 512; g.fillStyle = db < -8 ? '#fff' : '#17211f'; g.fillText(db > -.5 ? '0' : String(Math.round(db)).replace('-', '−'), x, y); } ntex.needsUpdate = true; };
  /* linked markers */
  const dot = () => { const m = new THREE.Mesh(new THREE.RingGeometry(.15, .29, 40), new THREE.MeshBasicMaterial({ color: '#12b3bd', toneMapped: false, depthTest: false, transparent: true })), c = new THREE.Mesh(new THREE.CircleGeometry(.15, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, depthTest: false, transparent: true })); m.add(c); m.traverse(o => { o.layers.set(OVERLAY_LAYER); o.renderOrder = 30; }); m.visible = false; root.add(m); return m; }, da = dot(), db = dot(); let probe: Point | null = null, held = false, idle = 0, tour = 0, px = 0, py = 0, grow = -1, sent = 0;
  /** Field position under the pointer, whichever picture it is over. */
  const locate = (e: PointerInput): { zone: Zone; f: Point; mm: Point } | null => { const o = e.ray.origin, d = e.ray.direction, t = -o.z / d.z, x = o.x + d.x * t, y = o.y + d.y * t; if (Math.hypot(x - LX, y - LY) < R * .97) { const mm = { x: x - LX + CX, y: y - LY + CY }, r = mmToDeg(mm); return { zone: 'fundus', mm, f: { x: r.x, y: -r.y } }; } if (Math.hypot(x - RX, y - RY) < R * .985) { const f = { x: (x - RX) * FIELD, y: (y - RY) * FIELD }; return { zone: 'field', f, mm: { x: f.x * .3, y: -f.y * .3 } }; } return null; };
  const show = (f: Point | null) => {
    if (!f) { u.uHover.value.w = 0; da.visible = db.visible = false; return; } const mm = { x: f.x * .3, y: -f.y * .3 }, on = Math.hypot(mm.x - CX, mm.y - CY) < R * .97 && step < 2, b = bundleAtMm(mm), r = retinaToPolar(mmToDeg(mm)).r; u.uHover.value.set(b, r, 0, on && !inBlindSpot(f) ? 1 : 0); da.position.set(LX + mm.x - CX, LY + mm.y - CY, .1); db.position.set(RX + f.x / FIELD, RY + f.y / FIELD, .1); da.visible = on; db.visible = step < 3 || step === 5; if (Math.hypot(f.x, f.y) > 30) db.visible = false;
  };
  const place = () => { stand.quaternion.setFromEuler(new THREE.Euler(pitch, yaw, 0, 'XYZ')); };
  /** Side by side, or one above the other on a tall screen. */
  const arrange = () => { const { w, h } = ctx.stage.size; tall = w < h * .92; LX = tall ? 0 : -GAP; LY = tall ? GAP : 0; RX = tall ? 0 : GAP; RY = tall ? -GAP : 0; fundus.position.set(LX, LY, 0); stand.position.set(LX, LY, 0); field.position.set(RX, RY, 0); nums.position.set(RX, RY, .05); };
  return {
    overlay: true, responsive: true,
    update(i, prev) {
      const was = step; step = i.step; arrange(); damage = damageOf(i.params, step); table.set(damage, !prev || ctx.reduced || (was !== step)); const three = step === 2; fundus.visible = !three; stand.visible = three; if (three && (was !== step || !prev || ctx.reduced)) disc.build(); if (three && was !== step) { yaw = -.30; pitch = -.58; } place();
      const chart = step === 3 || step === 4; field.visible = !chart; u.uHide.value = i.revealed ? 0 : 1; nums.visible = Boolean(i.params.db) && (step === 1 || step === 5) && i.revealed; if (nums.visible) write(); u.uRed.value = step === 3 || step === 4 || (step < 2 && i.params.rf) ? 1 : 0; u.uEdit.value = step === 1 || step === 4 || step === 5 ? 1 : 0; u.uRing.value = step === 3 ? 1 : 0; u.uFib.value = step === 0 ? 1.25 : 1; u.uPulse.value = i.playing ? 1 : 0; u.uDark.value = ctx.theme() === 'dark' ? 1 : 0; if (step > 1) { probe = null; } show(probe);
    },
    panes: () => ({ panes: [{ root }] }), bounds: () => (tall ? box([-8, -17, -3], [8, 17, 3]) : box([-17, -8, -3], [17, 8, 3])),
    fit: () => ({ points: [...circlePts(R).map(p => new THREE.Vector3(p.x + LX, p.y + LY, 0)), ...circlePts(R).map(p => new THREE.Vector3(p.x + RX, p.y + RY, 0))], dir: [0, 0, 1], rotate: false, margin: .015, key: tall ? 'stack' : 'pair' }),
    pointer(e, i) {
      if (e.phase === 'leave') { probe = null; idle = 0; show(null); ctx.relabel(); return; }
      if (step === 2) { const h = locate(e); if (e.phase === 'down' && h?.zone === 'fundus') { held = true; px = e.x; py = e.y; return true; } if (e.phase === 'move' && held) { yaw += (e.x - px) * .008; pitch = Math.max(-1.45, Math.min(.1, pitch + (e.y - py) * .008)); px = e.x; py = e.y; place(); ctx.stage.touch(true); return true; } if (e.phase === 'up') held = false; return held; }
      const h = locate(e); idle = 0;
      if (e.phase === 'hover') { if (step === 0 || (step === 1 && i.revealed) || step === 5) { probe = h && Math.hypot(h.f.x, h.f.y) < 30 ? h.f : null; show(probe); ctx.relabel(); } return; }
      if (step === 1 && i.revealed) { if (e.phase === 'down') { if (!h) return false; held = true; } if (held && h) { const near = Math.hypot(h.mm.x - DISC_AT.x, h.mm.y - DISC_AT.y) < 1.3, a = near ? Math.atan2(h.mm.y - DISC_AT.y, h.mm.x - DISC_AT.x) * 180 / Math.PI : bundleAtMm(h.mm); probe = null; show(null); if (e.phase === 'up') held = false; return { ang: Math.round(a), ...(Number(i.params.loss) < .1 ? { loss: .9 } : {}) }; } if (e.phase === 'up') held = false; return held; }
      return false;
    },
    trigger(name) { if (name === 'grow') { grow = 0; sent = -1; } },
    tick(dt) { const m = table.step(dt); if (m && step === 2) disc.build(); return m; },
    overlayTick(dt, i) { u.uTime.value += dt / 1000; idle += dt; if (grow >= 0) { if (step !== 5) grow = -1; else { grow = Math.min(1, grow + dt / 14000); const t = Math.round(grow * 50) / 50; if (t !== sent) { sent = t; ctx.set({ t }); } if (grow >= 1) grow = -1; } } if (step === 0 && !probe && idle > 1600 && i.playing) { tour += dt / 1000; const q = tour * .34, rr = 12 + 5 * Math.sin(q * 1.7); show({ x: -4 + rr * Math.cos(q) * 1.15, y: rr * Math.sin(q) }); } return step !== 2 && i.playing !== false || !!probe; },
    labels(i) {
      const id = i.lang === 'id', L = (k: string, a: string, b: string, at: V3, p: number, side: 'left' | 'right', o: Partial<LabelSpec> = {}): LabelSpec => ({ id: k, text: id ? a : b, at, priority: p, side, always: true, ...o }), F = (x: number, y: number): V3 => [LX + x - CX, LY + y - CY, .1], V = (x: number, y: number): V3 => [RX + x / FIELD, RY + y / FIELD, .1], D = (x: number, y: number): V3 => { const v = disc.root.localToWorld(new THREE.Vector3(x, y, disc.z(x, y) + .03)); return [v.x, v.y, v.z]; }, out: LabelSpec[] = [];
      disc.root.updateWorldMatrix(true, false);
      if (step === 2) { const a = Number(i.params.ang) * Math.PI / 180, hit = Number(i.params.loss) > .15, cr = table.at(Number(i.params.ang)).cup; out.push(L('rim', 'Rim neuroretina', 'Neuroretinal rim', D(-.12, .72), 8, 'left'), L('cup', 'Cup', 'Cup', D(-.10, .08), 8, 'left'), L('ves', 'Pembuluh menekuk', 'Vessel kink', D(-.42, 1.35), 6, 'left')); if (hit) out.push(L('notch', 'Rim menipis', 'Thinned rim', D(Math.cos(a) * (cr + .05), Math.sin(a) * (cr + .05)), 11, 'left', { tone: 'lesion' }), L('rnfl', 'RNFL menipis', 'Thinned RNFL', D(Math.cos(a) * 1.5, Math.sin(a) * 1.5), 9, 'left', { tone: 'lesion' })); }
      else { out.push(L('fovea', 'Fovea', 'Fovea', F(0, 0), 8, 'left'), L('disc', 'Diskus optik', 'Optic disc', F(4.0, .75), 7, 'left')); if (step === 0) out.push(L('raphe', 'Rafe horizontal', 'Horizontal raphe', F(-3.6, -.05), 7, 'left'), L('arc', 'Berkas arkuata', 'Arcuate bundle', F(-.4, -3.0), 6, 'left')); if (step === 1 || step === 4) out.push(L('hit', 'Berkas rusak', 'Damaged bundle', hitPoint(Number(i.params.ang)), 9, 'left', { tone: 'lesion' })); if (step === 3) out.push(L('ring', 'Lingkaran pindai 3,46 mm', 'Scan circle, 3.46 mm', F(4.5 - 1.73 * .8, .35 - 1.73 * .6), 9, 'left')); }
      if (step < 3 || step === 5) { out.push(L('bs', 'Bintik buta', 'Blind spot', V(15.2, -1.4), 8, 'right'), L('fix', 'Titik fiksasi', 'Fixation', V(0, 0), 7, 'right')); if (i.revealed && step !== 0) { const w = worst(); if (w) out.push(L('defect', 'Sensitivitas hilang', 'Sensitivity lost', V(w.x, w.y), 9, 'right', { tone: 'lesion' })); } if (probe && db.visible) { const v = inBlindSpot(probe) ? null : totalDeviation(damage, probe); out.push(L('probe', v === null ? 'Tanpa fotoreseptor' : v > -.5 ? 'Titik ini: normal' : `Titik ini: ${v.toFixed(0).replace('-', '−')} dB`, v === null ? 'No photoreceptors' : v > -.5 ? 'This point: normal' : `This point: ${v.toFixed(0).replace('-', '−')} dB`, V(probe.x, probe.y), 12, 'right', { tone: 'flow' })); } }
      return out;
    },
    dispose() { table.dispose(); ntex.dispose(); },
  };
  /** Where the damaged bundle is easiest to point at. */
  function hitPoint(ang: number): V3 { const a = ang * Math.PI / 180, r = 2.2; return [LX + DISC_AT.x + Math.cos(a) * r * 1.02 - CX, LY + DISC_AT.y + Math.sin(a) * r - CY, .1]; }
  function worst(): Point | null { let best: Point | null = null, v = -3; for (const p of GRID_24_2) { if (isBlindSpotPoint(p) || p.x < -21) continue; const t = totalDeviation(damage, p) + p.x * .12; if (t < v) { v = t; best = p; } } return best; }
};
