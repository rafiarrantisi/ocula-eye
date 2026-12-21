import type { SceneDef } from '../types';
import { opticsScene } from './optics';
import { tearScene, pupilScene, photoScene, circuitScene, aqueousScene } from './physiology';
import { pupilBlockScene, pathologyScene, imagingScene, interventionsScene } from './clinical';
import { pathwayScene, motilityScene } from './neuro';

/** Navigation order: only finished scenes are listed (unfinished material stays out). */
export const allScenes: SceneDef[] = [opticsScene, aqueousScene, tearScene, pupilScene, photoScene, circuitScene, pupilBlockScene, pathologyScene, imagingScene, interventionsScene, pathwayScene, motilityScene];
