// Teaching scene contract (GOAL 03–05): which scene, which step, scene
// parameters, labels, language and open drawer, all restorable from a URL in
// a fresh browser. Pure: no DOM; scenes declare their parameters as numeric
// ranges or enums so every value is validated and clamped on parse.

import { formatCameraView, parseCameraView, type CameraView } from '../sceneUrl.ts';

export const TEACH_URL_VERSION = 1;

export type TeachLang = 'id' | 'en';
export type TeachDrawer = 'none' | 'source' | 'notes' | 'info';
/** main = key structures, sel = selected structure only, all = every label, off = none. */
export type LabelMode = 'off' | 'main' | 'sel' | 'all';
const LABEL_CODE: Record<string, LabelMode> = { '0': 'off', '1': 'main', '2': 'all', '3': 'sel' };

export type ParamSpec =
  | { kind: 'number'; min: number; max: number; step: number; default: number }
  | { kind: 'enum'; values: readonly string[]; default: string }
  | { kind: 'bool'; default: boolean }
  /** Comma-separated subset of known ids, stored sorted. */
  | { kind: 'list'; values: readonly string[]; default: string };

export type ParamSpecs = Record<string, ParamSpec>;
export type ParamValues = Record<string, number | string | boolean>;

export interface TeachState {
  scene: string;
  step: number;
  params: ParamValues;
  labels: LabelMode;
  lang: TeachLang;
  drawer: TeachDrawer;
  /** Selected structure id, if any. */
  selected: string | null;
  /** Free camera pose saved by the lecturer; null = the scene's own framing. */
  view: CameraView | null;
}

/** stepSets[i] = parameter preset applied when step i is entered (URL = preset + overrides). */
export interface SceneShape { id: string; steps: number; params: ParamSpecs; stepSets?: ParamValues[] }

export function defaultParams(specs: ParamSpecs): ParamValues {
  return Object.fromEntries(Object.entries(specs).map(([k, s]) => [k, s.default]));
}

export function stepParams(scene: SceneShape, step: number): ParamValues {
  return { ...defaultParams(scene.params), ...(scene.stepSets?.[step] ?? {}) };
}

export function defaultState(scene: SceneShape, step = 0): TeachState {
  return { scene: scene.id, step, params: stepParams(scene, step), labels: 'main', lang: 'id', drawer: 'none', selected: null, view: null };
}

/** Coerces one raw value; returns undefined when it cannot be accepted. */
export function coerceParam(spec: ParamSpec, raw: string): number | string | boolean | undefined {
  if (spec.kind === 'bool') return raw === '1' ? true : raw === '0' ? false : undefined;
  if (spec.kind === 'list') { const ids = raw.split(',').filter(Boolean); return ids.every(i => spec.values.includes(i)) ? [...new Set(ids)].sort().join(',') : undefined; }
  if (spec.kind === 'enum') return spec.values.includes(raw) ? raw : undefined;
  if (raw.trim() === '') return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < spec.min || n > spec.max) return undefined;
  const decimals = (String(spec.step).split('.')[1] ?? '').length;
  return Number((Math.round(n / spec.step) * spec.step).toFixed(decimals));
}

const encodeParam = (v: number | string | boolean) => (typeof v === 'boolean' ? (v ? '1' : '0') : String(typeof v === 'number' ? Number(v.toFixed(4)) : v));

export function parseTeachUrl(search: string, scenes: readonly SceneShape[]): { state: TeachState; issues: string[] } {
  const q = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const issues: string[] = [];
  const fallback = scenes[0];
  if (q.get('v') !== null && q.get('v') !== String(TEACH_URL_VERSION)) return { state: defaultState(fallback), issues: ['unsupported version'] };
  const scene = scenes.find(s => s.id === q.get('scene')) ?? fallback;
  if (q.get('scene') && scene.id !== q.get('scene')) issues.push(`unknown scene ${q.get('scene')}`);
  const state = defaultState(scene);
  const step = Number(q.get('step') ?? '0');
  if (Number.isInteger(step) && step >= 0 && step < scene.steps) { state.step = step; state.params = stepParams(scene, step); }
  else issues.push('step out of range');
  for (const [key, spec] of Object.entries(scene.params)) {
    const raw = q.get(`p.${key}`);
    if (raw === null) continue;
    const v = coerceParam(spec, raw);
    if (v === undefined) issues.push(`param ${key}=${raw} rejected`);
    else state.params[key] = v;
  }
  state.labels = LABEL_CODE[q.get('labels') ?? '1'] ?? 'main';
  if (q.get('lang') === 'en') state.lang = 'en';
  const drawer = q.get('drawer');
  if (drawer === 'source' || drawer === 'notes' || drawer === 'info') state.drawer = drawer;
  const sel = q.get('s'); if (sel && /^[a-z0-9-]{1,40}$/.test(sel)) state.selected = sel;
  const cv = q.get('cv');
  if (cv !== null) { state.view = parseCameraView(cv, 400); if (!state.view) issues.push('cv rejected'); }
  return { state, issues };
}

export function serializeTeachUrl(state: TeachState, scene: SceneShape): string {
  const q = new URLSearchParams();
  q.set('scene', state.scene);
  if (state.step) q.set('step', String(state.step));
  const defaults = stepParams(scene, state.step);
  for (const [k, v] of Object.entries(state.params)) if (v !== defaults[k]) q.set(`p.${k}`, encodeParam(v));
  if (state.labels !== 'main') q.set('labels', Object.keys(LABEL_CODE).find(k => LABEL_CODE[k] === state.labels)!);
  if (state.lang !== 'id') q.set('lang', state.lang);
  if (state.drawer !== 'none') q.set('drawer', state.drawer);
  if (state.selected) q.set('s', state.selected);
  if (state.view) q.set('cv', formatCameraView(state.view));
  q.set('v', String(TEACH_URL_VERSION));
  return `?${q.toString()}`;
}
