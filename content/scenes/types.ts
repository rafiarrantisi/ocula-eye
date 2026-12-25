import type { ParamSpecs, ParamValues, TeachLang } from '../../lib/domain/teach/sceneState.ts';

export type L10n = Record<TeachLang, string>;
export const tr = (t: L10n, lang: TeachLang) => t[lang] ?? t.id;

export interface Prediction { question: L10n; options: L10n[]; answer: number; reveal: L10n }
export interface StepDef {
  id: string; title: L10n;
  /** One or two sentences; shown on demand, never over the visual. */
  body: L10n;
  prediction?: Prediction;
  /** Registry claim IDs supporting this step. */
  claims: string[];
  /** Structure selected on entry (guided tours). */
  select?: string;
  /** Parameter values applied when the step is entered (deterministic replay). */
  set?: ParamValues;
}
export type Representation = 'anatomical' | 'schematic' | 'quantitative-model' | 'qualitative-animation' | 'synthetic-image' | 'geometric-section' | 'perception' | 'demonstration';
export type Group = 'living' | 'anatomy' | 'micro' | 'optics' | 'physiology' | 'clinical' | 'neuro';

type When = (p: ParamValues, step: number) => boolean;
export type ControlDef =
  | { kind: 'range'; param: string; label: L10n; /** Lower upper limit in some states. */ max?: (p: ParamValues) => number; format?: (v: number, lang: TeachLang) => string; when?: When; set?: ParamValues }
  | { kind: 'segment' | 'select'; param: string; label: L10n; options: { value: string | number; label: L10n }[]; when?: When }
  | { kind: 'toggle'; param: string; label: L10n; when?: When }
  | { kind: 'action'; label: L10n; run: (p: ParamValues) => ParamValues; when?: When }
  /** Fires a one-off event in the running simulation (inject dye, flash a light); never stored in the URL. */
  | { kind: 'trigger'; name: string; label: L10n; when?: When }
  /** Opens another topic with the same physiological state, e.g. this eye's damage seen through the patient's eyes. */
  | { kind: 'link'; label: L10n; to: (p: ParamValues, step: number) => { scene: string; step?: number; params: ParamValues }; when?: When };
export interface Readout { label: L10n; value: string | L10n; tone?: 'main' | 'warn' }

export interface SceneDef {
  id: string; group: Group; title: L10n; short: L10n;
  objective: L10n; question: L10n; reveal: L10n; misconception: L10n;
  representation: Representation;
  /** Model scope and limits, always reachable from the representation tag. */
  cue: L10n;
  params: ParamSpecs; steps: StepDef[]; controls?: ControlDef[];
  /** Hidden while a prediction on the current step is unanswered (would give it away). */
  guard?: boolean;
  readout?: (p: ParamValues, step: number) => Readout[];
  /** Overrides the step title for a parameter state. */
  titleFor?: (p: ParamValues, step: number) => L10n | null;
  /** Names of the two panes (default: normal and disease). */
  paneNames?: (p: ParamValues, step: number) => [L10n, L10n];
  /** Has moving content that play/pause controls. */
  animated?: boolean;
  /** Offers normal-versus-changed comparison (param `cmp`). */
  compare?: When;
}
