import * as THREE from 'three';
import { OVERLAY_LAYER } from './Stage';

// A fundus plate: one quad that composites the base texture and any number of
// lesion layers in the shader, clipped to the circular field of the camera.
export interface PlateLayer { tex: THREE.Texture; on: number }
export class Plate {
  mesh: THREE.Mesh; mat: THREE.ShaderMaterial; private n: number;
  constructor(base: THREE.Texture, layers: THREE.Texture[], public half: number, public centre: [number, number], o: { square?: boolean; vignette?: number } = {}) {
    this.n = layers.length; const decl = layers.map((_, i) => `uniform sampler2D l${i};uniform float o${i};`).join(''), mix = layers.map((_, i) => `{vec4 q=texture2D(l${i},vUv);c=mix(c,q.rgb,q.a*o${i});h=max(h,q.a*o${i});}`).join('');
    this.mat = new THREE.ShaderMaterial({ transparent: true, toneMapped: false, uniforms: { base: { value: base }, hi: { value: 0 }, vg: { value: o.vignette ?? .34 }, rad: { value: o.square ? 2 : .985 }, ...Object.fromEntries(layers.flatMap((t, i) => [[`l${i}`, { value: t }], [`o${i}`, { value: 0 }]])) },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 vUv;uniform sampler2D base;uniform float hi,vg,rad;${decl}void main(){vec2 p=vUv*2.-1.;float r=length(p);float a=1.-smoothstep(rad-.012,rad,r);if(a<=0.)discard;vec3 c=texture2D(base,vUv).rgb;float h=0.;${mix}
        float g=dot(c,vec3(.3,.59,.11));vec3 dim=mix(vec3(g),c,.35)*.55;c=mix(c,mix(dim,c*1.12,smoothstep(.08,.4,h)),hi);c*=1.12-vg*smoothstep(.4,1.,r);c+=min(vec3(.04),c*.5);gl_FragColor=vec4(c,a);}` });
    const g = new THREE.PlaneGeometry(half * 2, half * 2); this.mesh = new THREE.Mesh(g, this.mat); this.mesh.castShadow = this.mesh.receiveShadow = false; this.mesh.userData.id = 'plate';
    const ring = new THREE.Mesh(new THREE.CircleGeometry(half * 1.012, 96), new THREE.MeshBasicMaterial({ color: '#0b0d0e', toneMapped: false })); ring.position.z = -.05; ring.userData.id = ''; ring.castShadow = false; if (!o.square) this.mesh.add(ring);
  }
  set(i: number, v: number) { this.mat.uniforms[`o${i}`].value = v; }
  highlight(v: number) { this.mat.uniforms.hi.value = v; }
  /** Fundus millimetres (X nasal, Y superior; right eye, examiner view) → plate position. */
  at(x: number, y: number): [number, number, number] { return [x - this.centre[0], y - this.centre[1], .05]; }
}
export const circlePts = (r: number) => Array.from({ length: 24 }, (_, i) => new THREE.Vector3(r * Math.cos(i / 24 * 6.2832), r * Math.sin(i / 24 * 6.2832), 0));
/** Thin outline used to point out a finding on a plate. */
export function ringMark(x: number, y: number, r: number, color = '#ffffff') { const m = new THREE.Mesh(new THREE.RingGeometry(r * .965, r, 64), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .95, toneMapped: false, depthTest: false })); m.position.set(x, y, .06); m.renderOrder = 30; m.layers.set(OVERLAY_LAYER); return m; }
