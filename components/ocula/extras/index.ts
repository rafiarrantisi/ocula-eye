import type { SceneDef } from '../../../content/scenes/types';
import type { ParamValues } from '../../../lib/domain/teach/sceneState';
import type { SceneInput } from '../engine/host';
import type { Strings } from '../strings';
/** Props for topic-specific inserts (visual-field plots, the structure list …). */
export interface ExtraProps { input: SceneInput; def: SceneDef; set: (p: ParamValues) => void; select: (id: string | null) => void; visit: (id: string, search?: string, step?: number) => void; t: Strings }
