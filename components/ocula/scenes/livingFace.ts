import * as THREE from 'three';
import * as E from '../../../lib/anatomy/eye';
import { FULL, irisSurface } from '../engine/parts';
import { ellipsoid, merge, surface, type V3 } from '../engine/geometry';
import { C, tissue, type Tissue } from '../engine/materials';
import { lidMaterial } from '../engine/orbitParts';
import { faceEye, type FaceEye } from './faceEyes';

// The sculpted face eyes prepared for continuous motion seen close up: an iris that changes
// size on the GPU, skin that fades out smoothly instead of dithering, and moist conjunctiva
// in the corners of the lids.
export type Side = 'R' | 'L';
const KEYS = [1.0, 2.4, 4.0], UP = new THREE.Vector3(0, 1, 0);

/** One mesh per iris surface with three sculpted key shapes blended by morph weights. */
export class LiveIris {
  private meshes: THREE.Mesh[] = [];
  constructor(eye: FaceEye, seg = 96, q = .8) {
    eye.iris.clearMeshes(); const at = (r: number) => E.iris({ ...E.ANTERIOR, pupilR: r }), arc = { ...FULL, seg };
    for (const side of ['a', 'b'] as const) {
      const [small, g, large] = KEYS.map(r => irisSurface(at(r), side, arc, side === 'a' ? q : .4)), attr = (n: 'position' | 'normal') => [small, large].map(s => s.attributes[n] as THREE.BufferAttribute);
      g.morphAttributes.position = attr('position'); g.morphAttributes.normal = attr('normal');
      const m = side === 'a' ? tissue({ color: '#ffffff', pattern: 'iris', bump: .035, bumpScale: 9, rough: .62, sss: .18, sssColor: '#b0703c' }) : tissue({ color: '#241510', color2: '#38211a', mix: .5, scale: 3, rough: .9 }), x = new THREE.Mesh(g, m);
      x.userData.id = 'iris'; x.castShadow = x.receiveShadow = true; x.updateMorphTargets(); eye.iris.add(x); this.meshes.push(x);
    }
    this.set(2);
  }
  /** Pupil radius in millimetres. */
  set(r: number) { const small = Math.max(0, (KEYS[1] - r) / (KEYS[1] - KEYS[0])), large = Math.max(0, (r - KEYS[1]) / (KEYS[2] - KEYS[1])); for (const m of this.meshes) { m.morphTargetInfluences![0] = small; m.morphTargetInfluences![1] = large; } }
}

/** The lid skin with a true alpha edge; the shared skin dithers, which only settles in a still picture. */
function softSkin(): Tissue {
  const m = lidMaterial(true), build = m.onBeforeCompile; m.transparent = true; m.depthWrite = true;
  m.onBeforeCompile = (s, r) => { build.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('if(1.-smoothstep(.66,.93,se)<sh2)discard;', '').replace('diffuseColor.a*=uFade;', 'float soft=1.-smoothstep(.60,.88,length(vec2(vP.y/17.5,(vP.z+.8)/20.5)));if(soft<.02)discard;diffuseColor.a*=uFade*soft;'); };
  m.customProgramCacheKey = () => 'tissue-soft-skin'; return m;
}

/** Centre and squared radius of the globe in an eye's own frame (x nasal, y up, z towards the viewer). */
const GLOBE = { z: -.84, rr: 143.6 };
/** The larger of two heights, rounded over `k` so the surface has no crease where they meet. */
const smax = (a: number, b: number, k: number) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.max(a, b) + h * h * k / 4; };
/** Moist conjunctiva from the white of the eye to the corners of the lids. It leaves the globe tangentially; colour = (occlusion, height above the globe in mm, redness). */
function lining(): THREE.BufferGeometry {
  const globe = (x: number, y: number) => Math.sqrt(Math.max(0, GLOBE.rr - x * x - y * y)) + GLOBE.z;
  const patch = (s: 1 | -1) => surface((u, v): V3 => { const x = s * (7.4 + 7 * u), w = Math.max(0, 1 - ((x + .3) / 14.8) ** 2), end = (s > 0 ? .8 : .45) * (1 - u ** 6), hi = 6.4 * w ** .6 + end, lo = -6.7 * w ** .7 - end, y = lo + (hi - lo) * v; return [x, y, smax(globe(x, y) + .03, (s > 0 ? 6.15 : 5.7) - .9 * u * u - .012 * y * y, 2.4)]; }, 34, 18, s < 0);
  const g = merge([patch(1), patch(-1)]), at = g.attributes.position, c = new Float32Array(at.count * 3);
  for (let k = 0; k < at.count; k++) { const x = at.getX(k), y = at.getY(k), corner = E.ramp(10.4, 14.2, Math.abs(x)); c[k * 3] = 1 - (x > 0 ? .1 : .3) * corner - .16 * E.ramp(1.5, 5.5, y); c[k * 3 + 1] = at.getZ(k) - globe(x, y); c[k * 3 + 2] = x > 0 ? E.ramp(10.2, 13, x + .35 * Math.abs(y + .4)) : .3 * corner; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
/** Conjunctiva that fades into the sclera at its edge and makes way wherever the dome of the cornea (2.6 mm high, 29° wide) turns above it. */
function conjunctiva(): { material: Tissue; gaze: THREE.Vector3 } {
  const m = tissue({ ...C.sclera, vertexAO: true, double: true }), build = m.onBeforeCompile, gaze = new THREE.Vector3(0, 0, 1); m.transparent = true;
  m.onBeforeCompile = (s, r) => { build.call(m, s, r); s.uniforms.uGaze = { value: gaze }; s.fragmentShader = s.fragmentShader.replace('uniform int uPat;', 'uniform int uPat;uniform vec3 uGaze;').replace('diffuseColor.a*=uFade;', `diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.42,.36),vAO.z*.66);float dome=max(0.,2.6*(1.-7.7*(1.-dot(normalize(vP-vec3(0.,0.,${GLOBE.z.toFixed(2)})),uGaze)))),lid=smoothstep(dome+.03,dome+.5,vAO.y);if(lid<.01)discard;diffuseColor.a*=uFade*lid;`); };
  m.customProgramCacheKey = () => 'tissue-conjunctiva'; return { material: m, gaze };
}
/** The caruncle: a low, slightly lobed mound in the inner corner. */
const caruncleGeo = () => { const g = ellipsoid([0, 0, 0], [1.5, 1.2, .62], 36, 24), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), t = (x + 1.5) / 3, lobe = 1 + .045 * Math.sin(x * 3.4 + y * 2.1) + .035 * Math.sin(y * 4.3 - x * 2.6); p.setXYZ(k, x * lobe + 13.0, y * lobe * (1.12 - .5 * t) - .45 + .1 * x, p.getZ(k) * lobe + 5.12); } g.computeVertexNormals(); return g; };
export interface LivingEye { side: Side; face: FaceEye; iris: LiveIris; /** Everything that belongs to this eye, for placing it. */ root: THREE.Group; /** Upper lid drop in mm: 0 open. */ droop(mm: number): void; /** Swaps in the fully closed lid of a complete ptosis. */ closed(on: boolean): void }
/** Both eyes, sharing materials. Dispose `mats` with the scene. */
export function livingFace(lids: Record<string, THREE.BufferGeometry>, separation: number, mats: Map<string, THREE.Material>): Record<Side, LivingEye> {
  mats.set('skin', softSkin()); const flesh = tissue({ color: '#d9a196', color2: '#cf9084', mix: .6, scale: 1.1, rough: .36, coat: .5, sss: .5, bump: .05 }); mats.set('flesh', flesh); const depth = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, transparent: true }); mats.set('skinDepth', depth);
  const mk = (side: Side): LivingEye => {
    const face = faceEye(side, { lids, mats, irisSeg: 24, hair: true }), root = face.root; root.position.x = side === 'R' ? -separation : separation;
    // +x of an eye's own group is always the nasal side
    const conj = conjunctiva(), corners = new THREE.Mesh(lining(), conj.material), caruncle = new THREE.Mesh(caruncleGeo(), flesh); mats.set(`conjunctiva-${side}`, conj.material);
    corners.renderOrder = 1; corners.onBeforeRender = () => { conj.gaze.set(1, 0, 0).applyQuaternion(face.ball.quaternion).applyAxisAngle(UP, -Math.PI / 2); };
    for (const x of [corners, caruncle]) { x.castShadow = false; x.receiveShadow = true; root.add(x); }
    root.traverse(o => { o.userData.id = `eye-${side}`; const m = o as THREE.Mesh; if (m.isMesh && m.material === mats.get('skin')) { m.renderOrder = 7; m.userData.soft = false; } });
    // the lids overlap beyond the corners: laying their depth down first keeps the half-transparent skin from doubling there
    root.updateMatrixWorld(); const skins: THREE.Mesh[] = []; root.traverse(o => { if ((o as THREE.Mesh).material === mats.get('skin')) skins.push(o as THREE.Mesh); });
    for (const m of skins) { const d = new THREE.Mesh(m.geometry, depth); d.renderOrder = 6.5; d.userData.soft = true; m.add(d); }
    return { side, face, iris: new LiveIris(face), root, droop(mm) { if (face.upper) face.upper.position.y = -mm; }, closed(on) { if (face.upper) face.upper.visible = !on; if (face.ptosis) face.ptosis.visible = on; } };
  };
  return { R: mk('R'), L: mk('L') };
}
