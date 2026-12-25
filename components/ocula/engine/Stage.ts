import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { V3 } from './geometry';
import type { PointerInput } from './host';
import { STUDIO } from './materials';

// The single WebGL stage every Ocula topic is shown on. Rendering is on demand:
//  live   – one MSAA pass while the camera or tissue moves (60 fps target)
//  refine – once still, jittered samples accumulate into soft area shadows,
//           ambient occlusion and supersampled edges, then the GPU goes idle
//  overlay – flow particles keep moving over the finished still at low cost

export interface Fit { points: THREE.Vector3[]; dir: V3; up?: V3; margin?: number; rotate?: boolean; pan?: boolean; min?: number; max?: number; azimuth?: number; /** Two panes: labels on the outer edges (default) or on the left of both. */ gutter?: 'outer' | 'left' }
export interface Pane { root: THREE.Object3D; title?: string }
export type PaneMode = 'single' | 'side' | 'wipe';
export interface LabelSpec { id: string; text: string; sub?: string; at: V3 | THREE.Vector3; priority?: number; side?: 'left' | 'right'; pane?: number; /** Structure whose visibility gates the label. */ pick?: string; tone?: 'lesion' | 'flow'; always?: boolean }
export interface Insets { left: number; top: number; right: number; bottom: number }
export interface CameraPose { position: V3; target: V3 }
export interface StageStats { fps: number; samples: number; draws: number; triangles: number; geometries: number; textures: number; programs: number }

const LIVE = 1, OVER = 2, SAMPLES = 40;
const quadVS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const halton = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const ease = (t: number) => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export class Stage {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(22, 1, 1, 4000);
  controls: OrbitControls; panes: Pane[] = []; mode: PaneMode = 'single'; wipe = .5;
  key = new THREE.DirectionalLight('#fff4e6', 2.15); dome = new THREE.DirectionalLight('#eaf2ff', 1.0); rim = new THREE.DirectionalLight('#dfeaff', .8);
  onResize?: () => void;
  /** Offers pointer gestures to the subject first; true = taken, the camera ignores it. */
  onPointer?: (e: PointerInput) => boolean; private grabbed = false;
  onPose?: (p: CameraPose, user: boolean) => void; onPick?: (id: string | null) => void; onHover?: (id: string | null) => void; onFrame?: () => void; onIdle?: () => void;
  /** Return true while something in the scene is still changing. */
  tick?: (dt: number, now: number) => boolean; overlayTick?: (dt: number, now: number) => boolean;
  reduced = false; size = { w: 1, h: 1 }; /** Horizontal span shared by two panes (open sheets are excluded). */ region = { l: 0, r: 0 }; insets: Insets = { left: 0, top: 0, right: 0, bottom: 0 };
  private insetNow: Insets = { left: 0, top: 0, right: 0, bottom: 0 }; private fitSpec: Fit | null = null; private free = false;
  private raf = 0; private last = 0; private stillAt = 0; private sample = 0; private dirty = true; private shadowDirty = true; private disposed = false;
  private rtL!: THREE.WebGLRenderTarget; private rtS!: THREE.WebGLRenderTarget; private rtA!: THREE.WebGLRenderTarget; private rtB!: THREE.WebGLRenderTarget; private rtId!: THREE.WebGLRenderTarget;
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private qScene = new THREE.Scene(); private qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private mAcc: THREE.ShaderMaterial; private mOut: THREE.ShaderMaterial; private depthMat = new THREE.MeshBasicMaterial({ colorWrite: false });
  private tween: { from: THREE.Vector3; to: THREE.Vector3; tf: THREE.Vector3; tt: THREE.Vector3; t: number; d: number } | null = null;
  private ids: string[] = []; private idBuf: [Uint8Array, Uint8Array] = [new Uint8Array(0), new Uint8Array(0)]; private idW = 0; private idH = 0; idsReady = false;
  private frames: number[] = []; private slow = 0; private scale = 1; samplesDone = 0; private down: { x: number; y: number } | null = null; private lastPick = '';
  private ro: ResizeObserver;

  constructor(public canvas: HTMLCanvasElement, private host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance', stencil: true });
    const r = this.renderer; r.setClearColor(0, 0); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.localClippingEnabled = true; r.info.autoReset = false;
    
    for (const l of [this.key, this.dome]) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.autoUpdate = false; l.shadow.bias = -.0006; l.shadow.radius = 2.2; }
    for (const l of [this.key, this.dome, this.rim]) { l.layers.enableAll(); this.scene.add(l, l.target); }
    this.camera.layers.enable(LIVE); this.camera.layers.enable(OVER);
    this.pointerFirst(canvas);
    this.controls = new OrbitControls(this.camera, canvas); const c = this.controls; c.enableDamping = true; c.dampingFactor = .085; c.rotateSpeed = .75; c.zoomSpeed = .8; c.panSpeed = .9; c.zoomToCursor = true;
    c.addEventListener('start', () => { this.tween = null; this.free = true; this.wake(); }); c.addEventListener('change', () => { this.stillAt = performance.now(); this.dirty = true; this.wake(); });
    c.addEventListener('end', () => this.onPose?.(this.pose(), true));
    this.mAcc = new THREE.ShaderMaterial({ vertexShader: quadVS, fragmentShader: 'uniform sampler2D a,b;uniform float k;varying vec2 vUv;void main(){gl_FragColor=mix(texture2D(a,vUv),texture2D(b,vUv),k);}', uniforms: { a: { value: null }, b: { value: null }, k: { value: 1 } }, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
    this.mOut = new THREE.ShaderMaterial({ vertexShader: quadVS, fragmentShader: 'uniform sampler2D a;varying vec2 vUv;void main(){vec4 c=texture2D(a,vUv);gl_FragColor=vec4(c.a>0.?c.rgb/c.a:vec3(0.),c.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor.rgb*=gl_FragColor.a;}', uniforms: { a: { value: null } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    this.quad.frustumCulled = false; this.qScene.add(this.quad);
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host); this.resize();
    canvas.addEventListener('pointerdown', e => { this.down = { x: e.clientX, y: e.clientY }; });
    canvas.addEventListener('pointerup', e => { const d = this.down; this.down = null; if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) this.click(e.clientX, e.clientY); });
    canvas.addEventListener('pointermove', e => { if (!this.down && e.pointerType === 'mouse') this.onHover?.(this.pickAt(e.clientX, e.clientY)); }); canvas.addEventListener('pointerleave', () => this.onHover?.(null));
    canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { this.touch(true); });
  }

  /** Capture-phase listeners so a scene can claim a drag before the orbit controls see it. */
  private pointerFirst(canvas: HTMLCanvasElement) {
    const ray = new THREE.Raycaster(), send = (phase: PointerInput['phase'], e: PointerEvent) => { if (!this.onPointer) return false; const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, side = this.mode === 'side', W = this.paneW(), pane = side && x - this.region.l > W ? 1 : 0; if (side) this.paneOffset(pane); this.camera.updateMatrixWorld(); ray.setFromCamera(new THREE.Vector2(((x - (side ? this.region.l + pane * W : 0)) / W) * 2 - 1, 1 - (y / this.size.h) * 2), this.camera); const out = { phase, x, y, ray: ray.ray.clone(), pane }; if (side) this.paneOffset(0); return this.onPointer(out); };
    canvas.addEventListener('pointerdown', e => { if (e.button !== 0 || !e.isPrimary) return; if (send('down', e)) { this.grabbed = true; canvas.setPointerCapture(e.pointerId); e.stopImmediatePropagation(); } }, true);
    canvas.addEventListener('pointermove', e => { if (this.grabbed) { send('move', e); e.stopImmediatePropagation(); } else if (!e.buttons) send('hover', e); }, true);
    const up = (e: PointerEvent) => { if (!this.grabbed) return; this.grabbed = false; send('up', e); e.stopImmediatePropagation(); }; canvas.addEventListener('pointerup', up, true); canvas.addEventListener('pointercancel', up, true); canvas.addEventListener('pointerleave', e => { if (!this.grabbed) send('leave', e); }, true);
  }

  /* ── content ── */
  setPanes(panes: Pane[], mode: PaneMode = 'single') {
    for (const p of this.panes) if (!panes.some(q => q.root === p.root)) this.scene.remove(p.root);
    for (const p of panes) { this.shown.add(p.root); if (p.root.parent !== this.scene) this.scene.add(p.root); } this.panes = panes; this.mode = panes.length < 2 ? 'single' : mode; this.touch(true); this.updateOffset();
  }
  private shown = new Set<THREE.Object3D>();
  /** Frees every subject shown since the last call, including ones no longer on screen. */
  disposeShown() { for (const r of this.shown) { this.scene.remove(r); disposeTree(r); } this.shown.clear(); this.panes = []; }
  setWipe(x: number) { this.wipe = Math.max(.04, Math.min(.96, x)); this.touch(false); }
  /** Something changed: redraw, and refresh shadows when geometry moved. */
  touch(shadows = false) { this.dirty = true; if (shadows) this.shadowDirty = true; this.stillAt = performance.now(); this.sample = 0; this.idsReady = false; this.wake(); }
  hold = false;
  /** The clock restarts only from rest: resetting it between frames would make every heavy frame count as 1 ms. */
  wake() { if (this.raf || this.disposed || this.hold) return; if (!this.awake) { this.awake = true; this.last = performance.now(); } this.raf = requestAnimationFrame(this.loop); }
  private awake = false;

  /* ── camera ── */
  pose(): CameraPose { const r = (v: THREE.Vector3) => v.toArray().map(x => Math.round(x * 100) / 100) as V3; return { position: r(this.camera.position), target: r(this.controls.target) }; }
  setPose(p: CameraPose, ms = 900) { this.free = true; this.go(new THREE.Vector3(...p.position), new THREE.Vector3(...p.target), ms); }
  fit(f: Fit, ms = 900) {
    this.fitSpec = f; this.free = false; this.gutter = f.gutter ?? 'outer'; const c = this.controls; c.enableRotate = f.rotate !== false; c.enablePan = true; c.mouseButtons.LEFT = f.rotate === false ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE; c.touches.ONE = f.rotate === false ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
    const { pos, tgt, dist } = this.solveFit(f); c.minDistance = f.min ?? dist * .12; c.maxDistance = f.max ?? dist * 2.6; this.camera.near = dist * .02; this.camera.far = dist * 6; this.go(pos, tgt, ms);
  }
  refit(ms = 500) { if (this.fitSpec && !this.free) this.fit(this.fitSpec, ms); }
  zoom(k: number) { const o = this.camera.position.clone().sub(this.controls.target), d = Math.max(this.controls.minDistance, Math.min(this.controls.maxDistance, o.length() * k)); this.free = true; this.go(this.controls.target.clone().add(o.setLength(d)), this.controls.target.clone(), 260); }
  private viewport() { const { w, h } = this.size, i = this.insets, W = this.paneW(); const side = this.mode === 'side', il = i.left, ir = i.right; void side; void w; return { W, H: h, w: Math.max(80, W - il - ir), h: Math.max(80, h - i.top - i.bottom) }; }
  private paneW() { return this.mode === 'side' ? (this.size.w - this.region.l - this.region.r) / 2 : this.size.w; }
  private solveFit(f: Fit) {
    const v = this.viewport(), m = 1 - (f.margin ?? .06), tH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)), th = tH * v.h / v.H * m, tw = tH * v.w / v.H * m;
    const z = new THREE.Vector3(...f.dir).normalize(), up = new THREE.Vector3(...(f.up ?? [0, 1, 0])), x = new THREE.Vector3().crossVectors(up, z).normalize(), y = new THREE.Vector3().crossVectors(z, x);
    let cx = 0, cy = 0, D = 1; const P = f.points.map(p => [p.dot(x), p.dot(y), p.dot(z)]); const cz = P.reduce((s, p) => s + p[2], 0) / P.length; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } cx = (x0 + x1) / 2; cy = (y0 + y1) / 2;
    for (let it = 0; it < 6; it++) { D = 1; for (const p of P) D = Math.max(D, Math.abs(p[0] - cx) / tw + p[2] - cz, Math.abs(p[1] - cy) / th + p[2] - cz); let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of P) { const k = D - (p[2] - cz); a = Math.min(a, (p[0] - cx) / k); b = Math.max(b, (p[0] - cx) / k); c = Math.min(c, (p[1] - cy) / k); d = Math.max(d, (p[1] - cy) / k); } cx += (a + b) / 2 * D; cy += (c + d) / 2 * D; }
    const tgt = new THREE.Vector3().addScaledVector(x, cx).addScaledVector(y, cy).addScaledVector(z, cz); return { tgt, pos: tgt.clone().addScaledVector(z, D), dist: D };
  }
  private go(to: THREE.Vector3, tt: THREE.Vector3, ms: number) {
    if (this.reduced || ms <= 0 || !this.camera.userData.ready) { this.camera.position.copy(to); this.controls.target.copy(tt); this.camera.userData.ready = true; this.tween = null; this.controls.update(); this.touch(); return; }
    this.tween = { from: this.camera.position.clone(), to, tf: this.controls.target.clone(), tt, t: 0, d: ms }; this.touch();
  }
  setInsets(i: Insets, region = { l: 0, r: 0 }, ms = 420) { const s = JSON.stringify(i) !== JSON.stringify(this.insets) || region.l !== this.region.l || region.r !== this.region.r; this.region = region; this.insets = i; if (!this.camera.userData.ready || this.reduced) this.insetNow = { ...i }; if (s) { this.refit(ms); this.touch(); } this.updateOffset(); }
  gutter: 'outer' | 'left' = 'outer';
  private updateOffset(pane = 0) {
    const { h } = this.size, W = this.paneW(), i = this.insetNow; this.camera.aspect = W / h;
    this.camera.setViewOffset(W, h, -(i.left - i.right) / 2 * (pane && this.gutter === 'outer' ? -1 : 1), -(i.top - i.bottom) / 2, W, h); this.camera.updateProjectionMatrix();
  }
  private resize() {
    const w = Math.max(1, this.host.clientWidth), h = Math.max(1, this.host.clientHeight); if (w === this.size.w && h === this.size.h) return; this.size = { w, h };
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3.7e6 / (w * h))); this.renderer.setPixelRatio(dpr); this.renderer.setSize(w, h, false);
    const W = Math.round(w * dpr), H = Math.round(h * dpr); this.full = { W, H }; this.scale = 1; for (const t of [this.rtL, this.rtS, this.rtA, this.rtB, this.rtId]) t?.dispose();
    const o = { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter } as const;
    this.rtL = new THREE.WebGLRenderTarget(W, H, { ...o, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, stencilBuffer: true, samples: 4, resolveDepthBuffer: false, resolveStencilBuffer: false }); // depth is never read back; resolving it cost 60–90 % of a frame on an integrated GPU
    this.rtS = new THREE.WebGLRenderTarget(W, H, { ...o, stencilBuffer: true }); this.rtA = new THREE.WebGLRenderTarget(W, H, { ...o, type: THREE.FloatType, depthBuffer: false }); this.rtB = this.rtA.clone();
    this.idW = Math.round(w / 2); this.idH = Math.round(h / 2); this.rtId = new THREE.WebGLRenderTarget(this.idW, this.idH, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, stencilBuffer: true }); this.idBuf = [new Uint8Array(this.idW * this.idH * 4), new Uint8Array(this.idW * this.idH * 4)];
    this.updateOffset(); this.refit(0); this.touch(); this.onResize?.();
  }

  /* ── loop ── */
  private loop = (now: number) => {
    this.raf = 0; if (this.disposed) return; const dt = Math.max(1, Math.min(64, now - this.last || 16)); this.last = now;
    let moving = false;
    if (this.tween) { const t = this.tween; t.t += dt; const k = ease(Math.min(1, t.t / t.d)); arcLerp(this.camera.position, t, k); this.controls.target.lerpVectors(t.tf, t.tt, k); if (t.t >= t.d) this.tween = null; moving = true; }
    const i = this.insetNow, j = this.insets; let di = 0; for (const k of ['left', 'top', 'right', 'bottom'] as const) { const d = j[k] - i[k]; di = Math.max(di, Math.abs(d)); i[k] = Math.abs(d) < .5 ? j[k] : i[k] + d * Math.min(1, dt / 110); } if (di > .5) { this.updateOffset(); moving = true; }
    this.controls.update();
    if (this.tick?.(dt, now)) { moving = true; this.shadowDirty = true; }
    if (moving) { this.stillAt = now; this.dirty = true; this.sample = 0; this.idsReady = false; }
    const flows = this.overlayTick?.(dt, now) ?? false, idle = now - this.stillAt > 130;
    this.renderer.info.reset();
    if (this.dirty && !idle) { this.sample = 0; this.idsReady = false; this.live(); this.measure(dt); this.adapt(dt); this.onFrame?.(); }
    else if (this.sample < SAMPLES) { if (this.sample === 0) { this.readIds(); this.dirty = false; this.onFrame?.(); this.onIdle?.(); } const n = this.slow > 45 ? 1 : 2; for (let k = 0; k < n && this.sample < SAMPLES; k++) this.refine(); this.slow = this.slow * .7 + dt * .3; if (dt > 400 && this.sample < 3) this.sample = SAMPLES; this.present(flows); }
    else if (flows) { this.present(true); this.measure(dt); }
    this.samplesDone = this.sample;
    if (moving || flows || this.dirty || this.sample < SAMPLES || this.tween) this.wake();
    this.awake = this.raf !== 0;
  };
  private full = { W: 1, H: 1 };
  /** While things move, trade resolution for frame rate; the still is always full resolution. */
  private adapt(dt: number) { this.pace = this.pace * .85 + Math.min(dt, 80) * .15; if (++this.held < 14) return; const s = this.pace > 21 && this.scale > (this.pace > 29 ? .42 : .55) ? this.scale - .15 : this.pace < 13 && this.scale < 1 ? Math.min(1, this.scale + .1) : this.scale; if (s !== this.scale) { this.scale = s; this.held = 0; this.rtL.setSize(Math.round(this.full.W * s), Math.round(this.full.H * s)); } }
  private pace = 16; private held = 0;
  private measure(dt: number) { this.frames.push(dt); if (this.frames.length > 90) this.frames.shift(); }
  get fps() { const a = this.frames.slice().sort((x, y) => x - y); return a.length ? Math.round(1000 / a[Math.floor(a.length / 2)]) : 0; }
  stats(): StageStats { const i = this.renderer.info; return { fps: this.fps, samples: this.samplesDone, draws: i.render.calls, triangles: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs?.length ?? 0 }; }

  private aim(l: THREE.DirectionalLight, d: THREE.Vector3) { const R = this.radius, c = this.centre; l.position.copy(c).addScaledVector(d, R * 2.4); l.target.position.copy(c); l.target.updateMatrixWorld(); l.updateMatrixWorld(); const s = l.shadow.camera; s.left = s.bottom = -R; s.right = s.top = R; s.near = R * .9; s.far = R * 3.9; s.updateProjectionMatrix(); l.shadow.normalBias = R * .0035; }
  centre = new THREE.Vector3(); radius = 20;
  setBounds(b: THREE.Box3) { const s = b.getBoundingSphere(new THREE.Sphere()); this.centre.copy(s.center); this.radius = Math.max(.1, s.radius); }
  private basis() { const e = this.camera.matrixWorld.elements; return { x: new THREE.Vector3(e[0], e[1], e[2]), y: new THREE.Vector3(e[4], e[5], e[6]), z: new THREE.Vector3(e[8], e[9], e[10]) }; }
  private dir(x: number, y: number, z: number) { const b = this.basis(); return b.x.multiplyScalar(x).addScaledVector(b.y, y).addScaledVector(b.z, z).normalize(); }
  private live() {
    this.camera.updateMatrixWorld(); this.aim(this.key, this.dir(-.52, .72, .62)); this.aim(this.dome, this.dir(.25, .55, .75)); this.aim(this.rim, this.dir(.7, .35, -.75));
    // A shadow sampler without a depth map makes the driver reject every draw, so the dome's map is drawn once even though live frames ignore it.
    this.key.shadow.needsUpdate = true; this.dome.shadow.needsUpdate = !this.dome.shadow.map; this.key.shadow.intensity = .82; this.dome.shadow.intensity = 0; STUDIO.uEnvK.value = 1; STUDIO.uLive.value = 1; this.shadowDirty = false;
    this.camera.layers.enable(OVER); this.renderer.setRenderTarget(this.rtL); this.renderer.clear(); this.drawPanes(this.rtL);
    this.renderer.setRenderTarget(null); this.renderer.clear(); this.mOut.uniforms.a.value = this.rtL.texture; this.pass(this.mOut, null);
  }
  /** Starts compiling the shared tissue shader while the first subject is still being built. */
  prewarm(mats: THREE.Material[]) { const g = new THREE.Group(), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2)); for (const m of mats) { const x = new THREE.Mesh(geo, m); x.receiveShadow = true; g.add(x); } this.scene.add(g); this.renderer.setRenderTarget(this.rtS); void this.renderer.compileAsync(this.scene, this.camera).finally(() => { if (this.disposed) return; this.scene.remove(g); }); this.renderer.setRenderTarget(null); }
  /** Compiles every program for the current content off the main thread before it is shown. */
  async warm() { this.camera.updateMatrixWorld(); for (const l of [this.key, this.dome]) l.shadow.intensity = 1; this.renderer.setRenderTarget(this.rtS); const vis = this.panes.map(p => p.root.visible); this.panes.forEach(p => { p.root.visible = true; }); const w = this.renderer.compileAsync(this.scene, this.camera); this.renderer.setRenderTarget(null); this.panes.forEach((p, i) => { p.root.visible = vis[i]; }); await w; }
  private refine() {
    const n = this.sample, a = halton(n + 1, 2), b = halton(n + 1, 3), c = halton(n + 1, 5), d = halton(n + 1, 7), e = halton(n + 1, 11), f = halton(n + 1, 13);
    this.camera.updateMatrixWorld(); const r = Math.sqrt(c) * .30, t = d * 6.2832; this.aim(this.key, this.dir(-.52 + r * Math.cos(t), .72 + r * Math.sin(t) * .6, .62));
    const cz = Math.sqrt(1 - e * .94), sz = Math.sqrt(Math.max(0, 1 - cz * cz)), p = f * 6.2832; this.aim(this.dome, this.dir(sz * Math.cos(p), sz * Math.sin(p) + .28, cz)); this.aim(this.rim, this.dir(.7, .35, -.75));
    for (const l of [this.key, this.dome]) { l.shadow.needsUpdate = true; l.shadow.intensity = 1; } STUDIO.uEnvK.value = .66; STUDIO.uLive.value = 0; const di = this.dome.intensity; this.dome.intensity = di * 1.55;
    STUDIO.uSeed.value = n + 1; const v = this.camera.view!, ox = v.offsetX, oy = v.offsetY; this.camera.setViewOffset(v.fullWidth, v.fullHeight, ox + a - .5, oy + b - .5, v.width, v.height); this.jx = a - .5;
    this.camera.layers.disable(OVER); this.renderer.setRenderTarget(this.rtS); this.renderer.clear(); this.drawPanes(this.rtS); this.camera.layers.enable(OVER);
    this.jx = 0; this.camera.setViewOffset(v.fullWidth, v.fullHeight, ox, oy, v.width, v.height); this.dome.intensity = di;
    this.mAcc.uniforms.a.value = this.rtA.texture; this.mAcc.uniforms.b.value = this.rtS.texture; this.mAcc.uniforms.k.value = 1 / (n + 1); this.pass(this.mAcc, this.rtB); [this.rtA, this.rtB] = [this.rtB, this.rtA]; this.sample++;
  }
  private pass(m: THREE.ShaderMaterial, t: THREE.WebGLRenderTarget | null) { this.quad.material = m; const r = this.renderer; r.setRenderTarget(t); if (t) { r.setViewport(0, 0, t.width, t.height); r.setScissorTest(false); } else { r.setViewport(0, 0, this.size.w, this.size.h); r.setScissorTest(false); } const sh = r.shadowMap.enabled; r.render(this.qScene, this.qCam); r.shadowMap.enabled = sh; }
  /** Shows the accumulated still, then moving overlay content depth-tested against the scene. */
  private present(flows: boolean) {
    const r = this.renderer, ac = r.autoClear; r.autoClear = false; r.setRenderTarget(null); r.clear(); this.mOut.uniforms.a.value = this.rtA.texture; this.pass(this.mOut, null);
    if (flows || this.hasOverlay) { this.camera.layers.set(0); this.scene.overrideMaterial = this.depthMat; this.drawPanes(null, false); this.scene.overrideMaterial = null; this.camera.layers.set(OVER); this.drawPanes(null, false); this.camera.layers.enableAll(); }
    r.autoClear = ac;
  }
  private paneOffset(i: number) { if (this.gutter !== 'outer') return; const v = this.camera.view!, want = -(this.insetNow.left - this.insetNow.right) / 2 * (i ? -1 : 1) + this.jx; if (v.offsetX !== want) { this.camera.setViewOffset(v.fullWidth, v.fullHeight, want, v.offsetY, v.width, v.height); this.camera.updateMatrixWorld(); } }
  private jx = 0;
  hasOverlay = false;
  private drawPanes(t: THREE.WebGLRenderTarget | null, _clear = true) {
    const r = this.renderer, { w, h } = this.size, k = t ? t.width / w : 1, set = (x: number, W: number, vx = x, vw = W) => { if (t) { t.viewport.set(vx * k, 0, vw * k, h * k); t.scissor.set(x * k, 0, W * k, h * k); t.scissorTest = true; r.setRenderTarget(t); } else { r.setViewport(vx, 0, vw, h); r.setScissor(x, 0, W, h); r.setScissorTest(true); } };
    const ac = r.autoClear; r.autoClear = false;
    if (this.mode === 'single') { this.panes.forEach((p, i) => { p.root.visible = i === 0; }); set(0, w); r.render(this.scene, this.camera); }
    else for (let i = 0; i < 2; i++) { this.panes.forEach((p, j) => { p.root.visible = i === j; }); if (this.mode === 'side') { const pw = this.paneW(); set(this.region.l + i * pw, pw); this.paneOffset(i); } else { const x = Math.round(w * this.wipe); if (i) set(x, w - x, 0, w); else set(0, x, 0, w); } for (const l of [this.key, this.dome]) l.shadow.needsUpdate = l.shadow.intensity > 0 || !l.shadow.map; r.render(this.scene, this.camera); }
    if (this.mode === 'side') this.paneOffset(0);
    if (t) { t.viewport.set(0, 0, t.width, t.height); t.scissor.set(0, 0, t.width, t.height); t.scissorTest = false; } else r.setScissorTest(false); r.autoClear = ac;
  }

  /* ── picking and occlusion via an id buffer (no CPU raycasts) ── */
  private readIds() {
    const swap: [THREE.Mesh, THREE.Material | THREE.Material[], boolean][] = []; this.ids = ['']; const mats: THREE.Material[] = []; const idx = new Map<string, number>();
    this.scene.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh && !(o as THREE.Line).isLine) return; const id = pickId(o), soft = !!m.userData.soft, mat = m.material as THREE.Material; if (!m.isMesh || o.layers.mask !== 1) { swap.push([m, m.material, m.visible]); m.visible = false; return; }
      let n = 0; if (id) { n = idx.get(id) ?? this.ids.push(id) - 1; idx.set(id, n); } const b = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB((n & 255) / 255, (n >> 8) / 255, 1, THREE.LinearSRGBColorSpace), side: mat.side, toneMapped: false, clippingPlanes: mat.clippingPlanes }); b.userData.soft = soft; mats.push(b); swap.push([m, m.material, m.visible]); m.material = b; if (!mat.visible) m.visible = false; });
    const r = this.renderer, sh = r.shadowMap.enabled; r.shadowMap.enabled = false;
    for (const pass of [0, 1]) { for (const [m, , vis] of swap) if (vis) { const b = m.material as THREE.Material; if (b.userData.soft !== undefined && pass === 0) m.visible = !b.userData.soft && m.visible; else if (b.userData.soft !== undefined) m.visible = true; } r.setRenderTarget(this.rtId); r.clear(); this.drawPanes(this.rtId); r.readRenderTargetPixels(this.rtId, 0, 0, this.idW, this.idH, this.idBuf[pass]); }
    for (const [m, mat, vis] of swap) { m.material = mat; m.visible = vis; } mats.forEach(m => m.dispose()); r.shadowMap.enabled = sh; this.idsReady = true;
  }
  private idAt(px: number, py: number, buf: 0 | 1) { const x = Math.floor(px / 2), y = this.idH - 1 - Math.floor(py / 2); if (x < 0 || y < 0 || x >= this.idW || y >= this.idH) return ''; const k = (y * this.idW + x) * 4, b = this.idBuf[buf]; return this.ids[b[k] + (b[k + 1] << 8)] ?? ''; }
  pickAt(cx: number, cy: number): string | null { if (!this.idsReady) return null; const r = this.canvas.getBoundingClientRect(); return this.idAt(cx - r.left, cy - r.top, 0) || this.idAt(cx - r.left, cy - r.top, 1) || null; }
  private click(cx: number, cy: number) { if (!this.idsReady) return; const r = this.canvas.getBoundingClientRect(), a = this.idAt(cx - r.left, cy - r.top, 0), b = this.idAt(cx - r.left, cy - r.top, 1); const id = (a && a !== this.lastPick ? a : b || a) || ''; this.lastPick = id; this.onPick?.(id || null); }
  /** Is structure `id` really visible within a few pixels of this stage position? */
  seen(id: string, x: number, y: number, rad = 5) { if (!this.idsReady) return true; for (let dy = -rad; dy <= rad; dy += 2.5) for (let dx = -rad; dx <= rad; dx += 2.5) if (this.idAt(x + dx, y + dy, 0) === id || this.idAt(x + dx, y + dy, 1) === id) return true; return false; }
  /** Does any opaque tissue lie under this stage rectangle? */
  covers(x: number, y: number, w: number, h: number) { if (!this.idsReady) return false; for (const fx of [.04, .35, .65, .96]) for (const fy of [.2, .8]) if (this.idAt(x + w * fx, y + h * fy, 1)) return true; return false; }
  project(p: V3 | THREE.Vector3, pane = 0) { if (this.mode === 'side') this.paneOffset(pane); const v = (p instanceof THREE.Vector3 ? p.clone() : new THREE.Vector3(...p)).project(this.camera), side = this.mode === 'side', W = this.paneW(); if (side && pane) this.paneOffset(0); return { x: (v.x * .5 + .5) * W + (side ? this.region.l + pane * W : 0), y: (-v.y * .5 + .5) * this.size.h, z: v.z }; }

  dispose() { this.disposed = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.controls.dispose(); for (const t of [this.rtL, this.rtS, this.rtA, this.rtB, this.rtId]) t.dispose(); this.quad.geometry.dispose(); this.mAcc.dispose(); this.mOut.dispose(); this.depthMat.dispose(); this.renderer.dispose(); }
}

function arcLerp(out: THREE.Vector3, t: { from: THREE.Vector3; to: THREE.Vector3; tf: THREE.Vector3; tt: THREE.Vector3 }, k: number) {
  const c = new THREE.Vector3().lerpVectors(t.tf, t.tt, k), a = t.from.clone().sub(t.tf), b = t.to.clone().sub(t.tt), la = a.length(), lb = b.length(); a.normalize(); b.normalize();
  const w = Math.acos(Math.max(-1, Math.min(1, a.dot(b)))); const d = w < 1e-3 || w > 3.1 ? a.lerp(b, k).normalize() : a.multiplyScalar(Math.sin((1 - k) * w) / Math.sin(w)).addScaledVector(b, Math.sin(k * w) / Math.sin(w)); out.copy(c).addScaledVector(d, la + (lb - la) * k);
}
export function pickId(o: THREE.Object3D | null): string { while (o) { if (o.userData.id !== undefined) return o.userData.id as string; o = o.parent; } return ''; }

export function disposeTree(root: THREE.Object3D) { const seen = new Set<unknown>(); root.traverse(o => { const m = o as THREE.Mesh; if (m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); } const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []; for (const x of mats) if (!seen.has(x)) { seen.add(x); x.dispose(); } if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose(); }); }
export const OVERLAY_LAYER = OVER;
