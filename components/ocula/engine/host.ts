import * as THREE from 'three';
import { Stage, type Fit, type LabelSpec, type Pane, type PaneMode, type CameraPose } from './Stage';
import { LabelLayer } from './LabelLayer';
import { ACCENT, tissue } from './materials';
import type { LabelMode, ParamValues, TeachLang } from '../../../lib/domain/teach/sceneState';

export interface SceneInput {
  step: number; params: ParamValues; lang: TeachLang; labels: LabelMode; selected: string | null; playing: boolean;
  /** False while the step's prediction is unanswered: views must not give the answer away. */
  revealed: boolean;
}
export interface SceneCtx { stage: Stage; texture(url: string, o?: { data?: boolean }): Promise<THREE.Texture>; mesh(name: string): Promise<Record<string, THREE.BufferGeometry>>; relabel(): void; /** Changes parameters from inside a running simulation, as a control would. */ set(p: ParamValues): void; reduced: boolean; theme(): 'light' | 'dark' }
/** Direct manipulation of the model. x, y are stage pixels; `ray` is in world space for the pane under the pointer. */
export interface PointerInput { phase: 'hover' | 'down' | 'move' | 'up' | 'leave'; x: number; y: number; ray: THREE.Ray; pane: number }
export interface SceneView {
  update(i: SceneInput, prev: SceneInput | null): void | Promise<void>;
  panes(i: SceneInput): { panes: Pane[]; mode?: PaneMode };
  fit(i: SceneInput): Fit & { key: string };
  bounds(i: SceneInput): THREE.Box3;
  labels(i: SceneInput): LabelSpec[];
  tick?(dt: number, i: SceneInput): boolean;
  overlayTick?(dt: number, i: SceneInput): boolean;
  overlay?: boolean;
  /** Arranges itself differently on tall screens: updated again whenever the stage changes shape. */
  responsive?: boolean;
  /** Numbers behind the picture, for automated checks. */
  probe?(): Record<string, unknown>;
  /** One-off events from `trigger` controls. */
  trigger?(name: string, i: SceneInput): void;
  /** Return true on 'down' to take the gesture (the camera stays put), or parameter changes to apply. */
  pointer?(e: PointerInput, i: SceneInput): boolean | ParamValues | void;
  /** Cursor while nothing pickable is under the pointer. */
  cursor?: string;
  dispose?(): void;
}
export type SceneFactory = (ctx: SceneCtx, i: SceneInput) => Promise<SceneView>;

/** Moves a set of numbers smoothly towards targets; deterministic end state. */
export class Eased<T extends Record<string, number>> {
  v: T; to: T; constructor(v: T, private rate = 5) { this.v = { ...v }; this.to = { ...v }; }
  set(t: Partial<T>, snap = false) { this.to = { ...this.to, ...t }; if (snap) this.v = { ...this.to }; }
  step(dt: number) { let moved = false; const k = 1 - Math.exp(-dt / 1000 * this.rate); for (const n in this.to) { const d = this.to[n] - this.v[n]; if (d === 0) continue; moved = true; (this.v as Record<string, number>)[n] = Math.abs(d) < .0015 ? this.to[n] : this.v[n] + d * k; } return moved; }
}

const cache = new Map<string, Promise<unknown>>();
async function loadMesh(name: string): Promise<Record<string, THREE.BufferGeometry>> {
  // gzip container written by scripts/assets/pack.py: JSON header + quantised buffers
  const res = await fetch(`/models/${name}.bin`); if (!res.ok || !res.body) throw new Error(`mesh ${name}: ${res.status}`);
  const b = new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), hl = new DataView(b.buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + hl))) as { name: string; v: number; i: number; w: number; min: number[]; scale: number; off: number }[], out: Record<string, THREE.BufferGeometry> = {};
  for (const m of head) {
    const { v, i: n, w } = m; let o = 4 + hl + m.off; const pos = new Float32Array(v * 3), nor = new Int8Array(v * 3), col = new Uint8Array(v * 3), idx = v > 65535 ? new Uint32Array(n) : new Uint16Array(n);
    for (let c = 0; c < 3; c++) { let a = 0; for (let k = 0; k < v; k++) { a = (a + b[o + c * v + k] + (b[o + (c + 3) * v + k] << 8)) & 65535; pos[k * 3 + c] = m.min[c] + a * m.scale; } } o += v * 6;
    for (let c = 0; c < 4; c++) { let a = 0; for (let k = 0; k < v; k++) { a = (a + b[o + c * v + k]) & 255; if (c < 3) nor[k * 3 + c] = ((a << 24) >> 24) * 2; else col[k * 3] = a * 2; } } o += v * 4;
    let hw = 0; for (let k = 0; k < n; k++) { let c = 0; for (let q = 0; q < w; q++) c |= b[o + q * n + k] << (8 * q); const x = hw - c; idx[k] = x; if (x + 1 > hw) hw = x + 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(col, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(v * 2), 2)); g.setIndex(new THREE.BufferAttribute(idx, 1)); out[m.name] = g;
  }
  return out;
}

export class SceneHost {
  stage: Stage; labels: LabelLayer; view: SceneView | null = null; private input: SceneInput | null = null; private key = ''; private token = 0; private textures = new Set<THREE.Texture>(); private boxPts: THREE.Vector3[] = [];
  onSelect?: (id: string | null) => void; onParams?: (p: ParamValues) => void; onReady?: (id: string) => void; onPose?: (p: CameraPose) => void; id = '';
  /** True while a step's picture is still being built. */
  busy = false;
  /** Opens an app link without reloading (set by the shell; also used by visual QA). */
  open?: (path: string, search: string) => void;
  constructor(canvas: HTMLCanvasElement, host: HTMLElement, private layer: HTMLElement) {
    this.stage = new Stage(canvas, host); const s = this.stage; s.prewarm([tissue({ color: '#fff' }), tissue({ color: '#fff', double: true })]); s.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; this.labels = new LabelLayer(layer, s); this.labels.body = () => this.body(); this.labels.onSelect = id => this.onSelect?.(id);
    s.onPick = id => this.onSelect?.(id); s.onFrame = () => this.labels.update(); s.onIdle = () => this.labels.update(true); s.onHover = id => { canvas.style.cursor = this.view?.cursor ?? (id ? 'pointer' : 'grab'); };
    s.onPointer = e => { if (!this.input || !this.view?.pointer) return false; const r = this.view.pointer(e, this.input); if (r && typeof r === 'object') { this.onParams?.(r); return true; } return r === true; }; s.onPose = (p, user) => { if (user) this.onPose?.(p); };
    s.onResize = () => { if (this.view?.responsive && this.input && !this.busy) void this.update(this.input); };
    s.tick = dt => { const m = this.view?.tick?.(dt, this.input!) ?? false; if (m && this.input) { s.setBounds(this.view!.bounds(this.input)); } return m; }; s.overlayTick = dt => (this.input?.playing !== false && this.view?.overlayTick?.(dt, this.input!)) || false;
  }
  theme: 'light' | 'dark' = 'light';
  setTheme(t: 'light' | 'dark') { this.theme = t; ACCENT.value.set(t === 'dark' ? '#4fd0cf' : '#0b8a92'); this.stage.touch(); }
  private ctx(): SceneCtx {
    return { stage: this.stage, reduced: this.stage.reduced, theme: () => this.theme, set: p => this.onParams?.(p), relabel: () => { if (this.view && this.input) { this.labels.set(this.view.labels(this.input), this.input.labels, this.input.selected); } },
      mesh: n => { const k = `mesh:${n}`; if (!cache.has(k)) cache.set(k, loadMesh(n).catch(e => { cache.delete(k); throw e; })); return (cache.get(k) as Promise<Record<string, THREE.BufferGeometry>>).then(r => Object.fromEntries(Object.entries(r).map(([a, g]) => [a, g.clone()]))); },
      texture: async (url, o) => { const t = await new THREE.TextureLoader().loadAsync(url); t.colorSpace = o?.data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8; this.textures.add(t); return t; } };
  }
  /** Swaps the subject on the same stage. Returns false when a newer request superseded this one. */
  async show(id: string, load: () => Promise<{ create: SceneFactory }>, input: SceneInput, pose?: CameraPose | null) {
    const t = ++this.token, cv = this.stage.canvas; const first = !this.view; if (!first) { cv.style.opacity = '0'; this.layer.style.opacity = '0'; }
    const [mod] = await Promise.all([load(), first || this.stage.reduced ? null : new Promise(r => setTimeout(r, 170))]); if (t !== this.token) return false;
    const old = this.view, oldTex = this.textures; this.textures = new Set(); performance.mark('ocula:code'); const view = await mod.create(this.ctx(), input); performance.mark('ocula:built'); if (t !== this.token) { view.dispose?.(); return false; }
    if (old) { this.stage.disposeShown(); old.dispose?.(); oldTex.forEach(x => x.dispose()); this.labels.set([], 'off', null); }
    this.id = id; this.view = view; this.input = null; this.key = ''; this.stage.camera.userData.ready = false; this.stage.hold = true; try { await this.update(input); performance.mark('ocula:updated'); await this.stage.warm(); performance.mark('ocula:warm'); } finally { this.stage.hold = false; } if (t !== this.token) return false; this.stage.touch(true); if (pose) this.stage.setPose(pose, 0); this.stage.hasOverlay = !!view.overlay; cv.style.opacity = '1'; this.layer.style.opacity = ''; this.onReady?.(id); return true;
  }
  async update(input: SceneInput) {
    const v = this.view; if (!v) return; const prev = this.input; this.input = input; this.busy = true;
    // The title changes at once; never leave the previous picture under it while a new one is being built.
    const cv = this.stage.canvas, wait = prev ? setTimeout(() => { if (this.input !== input) return; cv.style.opacity = '0'; this.layer.style.opacity = '0'; }, 50) : 0;
    try { await v.update(input, prev); } finally { clearTimeout(wait); if (this.input === input) this.busy = false; } if (this.view !== v || this.input !== input) return;
    if (prev) { cv.style.opacity = '1'; } this.layer.style.opacity = '';
    const { panes, mode } = v.panes(input); this.stage.setPanes(panes, mode); this.stage.setBounds(v.bounds(input)); const f = v.fit(input); this.boxPts = f.points; this.layer.parentElement?.style.setProperty('--outer', f.gutter === 'left' ? '1' : '-1'); if (f.key !== this.key) { this.key = f.key; this.stage.fit(f, prev ? 900 : 0); }
    this.labels.set(v.labels(input), input.labels, input.selected); this.stage.touch(true);
  }
  /** Runs a one-off event of the current simulation. */
  trigger(name: string) { if (this.view?.trigger && this.input) { this.view.trigger(name, this.input); this.stage.touch(); } }
  recentre() { if (this.view && this.input) { const f = this.view.fit(this.input); this.boxPts = f.points; this.stage.fit(f, 700); } }
  private body() { let l = 1e9, r = -1e9, t = 1e9, b = -1e9; for (const p of this.boxPts) { const q = this.stage.project(p, 0); l = Math.min(l, q.x); r = Math.max(r, q.x); t = Math.min(t, q.y); b = Math.max(b, q.y); } return { left: l, right: r, top: t, bottom: b }; }
  dispose() { this.token++; this.stage.disposeShown(); this.view?.dispose?.(); this.textures.forEach(t => t.dispose()); this.labels.dispose(); this.stage.dispose(); }
}
export const box = (a: [number, number, number], b: [number, number, number]) => new THREE.Box3(new THREE.Vector3(...a), new THREE.Vector3(...b));
/** Corner points of a box: enough for a tight fit of boxy subjects. */
export const corners = (b: THREE.Box3) => [0, 1, 2, 3, 4, 5, 6, 7].map(i => new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z));
/** Subsampled surface points of an object for silhouettes that are not boxy. */
export function hull(root: THREE.Object3D, every = 97) { root.updateMatrixWorld(true); const out: THREE.Vector3[] = []; root.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh || !m.visible || (m as unknown as THREE.InstancedMesh).isInstancedMesh) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i += every) out.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)); }); return out; }
