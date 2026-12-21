import type { ComponentType } from 'react';
import type { ParamSpecs, ParamValues, TeachLang } from '../../lib/domain/teach/sceneState';

export type L10n = Record<TeachLang, string>;

export interface Prediction {
  question: L10n;
  options: L10n[];
  answer: number;
  reveal: L10n;
}

export interface StepDef {
  id: string;
  title: L10n;
  /** One or two sentences; shown on demand, never over the visual. */
  body: L10n;
  prediction?: Prediction;
  /** Registry claim IDs supporting this step ("Sumber"). */
  claims: string[];
  /** Parameter values the step applies when entered (deterministic replay). */
  set?: ParamValues;
  /** Which lecturer controls stay usable in this step. */
  controls?: string[];
}

export interface VisualProps {
  step: number;
  params: ParamValues;
  labels: boolean;
  lang: TeachLang;
  /** Illustrative animation phase in [0,1); not a clinical time course. */
  phase: number;
  setParam: (key: string, value: number | string | boolean) => void;
  /** True once the current step's prediction was revealed (or it has none). */
  revealed: boolean;
}

export type Representation = 'schematic' | 'quantitative-model' | 'qualitative-animation' | 'synthetic-image' | 'geometric-section';

export interface SceneDef {
  id: string;
  group: 'optics' | 'physiology' | 'clinical' | 'neuro';
  title: L10n;
  short: L10n;
  objective: L10n;
  question: L10n;
  reveal: L10n;
  misconception: L10n;
  representation: Representation;
  /** Shown permanently in a corner: scale, synthetic-image and model cues. */
  cue: L10n;
  params: ParamSpecs;
  paramLabels?: Record<string, L10n>;
  steps: StepDef[];
  Visual: ComponentType<VisualProps>;
  /** Optional lecturer controls rendered in the control strip. */
  Controls?: ComponentType<VisualProps>;
  /** Animated scenes loop phase while playing. */
  animated?: boolean;
}

export const tr = (t: L10n, lang: TeachLang) => t[lang] ?? t.id;
