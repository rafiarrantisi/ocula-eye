import type { SceneDef } from '../types';
import { opticsScene } from './optics';
import { tearScene, pupilScene, photoScene, circuitScene, aqueousScene } from './physiology';

/** Navigation order: only finished scenes are listed (unfinished material stays out). */
export const allScenes: SceneDef[] = [opticsScene, aqueousScene, tearScene, pupilScene, photoScene, circuitScene];
