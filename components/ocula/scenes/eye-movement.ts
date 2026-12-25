import * as THREE from 'three';
import { box, corners, type SceneFactory } from '../engine/host';

export const create: SceneFactory = async () => { const root = new THREE.Group(), b = box([-1, -1, -1], [1, 1, 1]); return { update() { /* draft */ }, panes: () => ({ panes: [{ root }] }), bounds: () => b, fit: () => ({ points: corners(b), dir: [0, 0, 1], key: 'draft' }), labels: () => [] }; };
