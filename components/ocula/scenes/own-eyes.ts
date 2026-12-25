import * as THREE from 'three';
import { box, corners, type SceneFactory } from '../engine/host';

// The stimuli are plain vector drawings (extras/own.tsx) so letters and lines stay sharp on any
// projector. The stage only keeps time; simulated seconds stop with the pause key.
export const clock = { t: 0, running: true, event: 0, name: '' };
export const create: SceneFactory = async () => {
  const root = new THREE.Group(), b = box([-1, -1, -1], [1, 1, 1]); clock.t = 0;
  return { overlay: true, update(i) { clock.running = i.playing; }, trigger(name) { clock.name = name; clock.event++; }, overlayTick(dt, i) { clock.running = i.playing; if (i.playing) clock.t += dt / 1000; return i.playing; }, panes: () => ({ panes: [{ root }] }), bounds: () => b, fit: () => ({ points: corners(b), dir: [0, 0, 1], rotate: false, pan: false, key: 'own' }), labels: () => [] };
};
