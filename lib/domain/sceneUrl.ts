// Teaching-state contract (Ocula GOAL 01): camera, eye side, selection,
// language and open panel. Pure parse/serialize so a shared URL reproduces
// the same view in a fresh browser and every bad value falls back to default.

export const SCENE_URL_VERSION = 1;

export type CameraPreset = 'oblique' | 'front' | 'side';
export type EyeSide = 'right' | 'left';
export type UiLang = 'id' | 'en';
export type PanelId = 'none' | 'source';
export type Vec3 = [number, number, number];

export interface CameraView { position: Vec3; target: Vec3 }

export interface SceneUrlState {
  selected: string;
  side: EyeSide;
  preset: CameraPreset;
  /** Free-orbit pose; null means "frame with the preset". */
  view: CameraView | null;
  lang: UiLang;
  panel: PanelId;
}

export interface SceneUrlIssue { param: string; value: string; reason: string }

export const SCENE_DEFAULTS: SceneUrlState = Object.freeze({
  selected: 'lens', side: 'right', preset: 'oblique', view: null, lang: 'id', panel: 'none',
}) as SceneUrlState;

const PRESETS: readonly CameraPreset[] = ['oblique', 'front', 'side'];
const SIDES: readonly EyeSide[] = ['right', 'left'];
const LANGS: readonly UiLang[] = ['id', 'en'];
const PANELS: readonly PanelId[] = ['none', 'source'];
const COORD_LIMIT = 25; // camera maxDistance is 20 scene units
const PRECISION = 1000;
const KEYS = ['v', 's', 'side', 'cam', 'cv', 'lang', 'panel'] as const;

function pick<T extends string>(raw: string | null, allowed: readonly T[], fallback: T, param: string, issues: SceneUrlIssue[]): T {
  if (raw === null) return fallback;
  if ((allowed as readonly string[]).includes(raw)) return raw as T;
  issues.push({ param, value: raw, reason: `expected one of ${allowed.join('|')}` });
  return fallback;
}

const round = (n: number) => Math.round(n * PRECISION) / PRECISION;

export function parseCameraView(raw: string, limit = COORD_LIMIT): CameraView | null {
  const parts = raw.split(',');
  if (parts.length !== 6 || parts.some(p => p.trim() === '')) return null;
  const n = parts.map(Number);
  if (n.some(x => !Number.isFinite(x) || Math.abs(x) > limit)) return null;
  const position: Vec3 = [n[0], n[1], n[2]], target: Vec3 = [n[3], n[4], n[5]];
  const dist = Math.hypot(position[0] - target[0], position[1] - target[1], position[2] - target[2]);
  if (dist < 0.5) return null; // degenerate: camera inside its own target
  return { position, target };
}

export function formatCameraView(v: CameraView): string {
  return [...v.position, ...v.target].map(x => String(round(x))).join(',');
}

/**
 * `knownStructures` restricts selection to ids the atlas can render; unknown
 * ids fall back to the default instead of producing an empty inspector.
 */
export function parseSceneUrl(search: string, knownStructures: readonly string[]): { state: SceneUrlState; issues: SceneUrlIssue[] } {
  const q = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const issues: SceneUrlIssue[] = [];
  const version = q.get('v');
  if (version !== null && version !== String(SCENE_URL_VERSION)) {
    issues.push({ param: 'v', value: version, reason: `unsupported version, expected ${SCENE_URL_VERSION}` });
    return { state: { ...SCENE_DEFAULTS }, issues };
  }
  const s = q.get('s');
  let selected = SCENE_DEFAULTS.selected;
  if (s !== null) {
    if (knownStructures.includes(s)) selected = s;
    else issues.push({ param: 's', value: s, reason: 'unknown structure' });
  }
  const cv = q.get('cv');
  let view: CameraView | null = null;
  if (cv !== null) {
    view = parseCameraView(cv);
    if (!view) issues.push({ param: 'cv', value: cv, reason: 'expected 6 finite coordinates within limits' });
  }
  return {
    state: {
      selected,
      side: pick(q.get('side'), SIDES, SCENE_DEFAULTS.side, 'side', issues),
      preset: pick(q.get('cam'), PRESETS, SCENE_DEFAULTS.preset, 'cam', issues),
      view,
      lang: pick(q.get('lang'), LANGS, SCENE_DEFAULTS.lang, 'lang', issues),
      panel: pick(q.get('panel'), PANELS, SCENE_DEFAULTS.panel, 'panel', issues),
    },
    issues,
  };
}

/** Only non-default values are written, so the default scene has a clean URL. */
export function serializeSceneUrl(state: SceneUrlState): string {
  const q = new URLSearchParams();
  if (state.selected !== SCENE_DEFAULTS.selected) q.set('s', state.selected);
  if (state.side !== SCENE_DEFAULTS.side) q.set('side', state.side);
  if (state.preset !== SCENE_DEFAULTS.preset) q.set('cam', state.preset);
  if (state.view) q.set('cv', formatCameraView(state.view));
  if (state.lang !== SCENE_DEFAULTS.lang) q.set('lang', state.lang);
  if (state.panel !== SCENE_DEFAULTS.panel) q.set('panel', state.panel);
  if ([...q.keys()].length) q.set('v', String(SCENE_URL_VERSION));
  const out = q.toString();
  return out ? `?${out}` : '';
}

/** Keeps query params this contract does not own (e.g. other tools' params). */
export function mergeSceneSearch(currentSearch: string, state: SceneUrlState): string {
  const keep = new URLSearchParams(currentSearch.startsWith('?') ? currentSearch.slice(1) : currentSearch);
  for (const k of KEYS) keep.delete(k);
  const own = new URLSearchParams(serializeSceneUrl(state).slice(1));
  own.forEach((v, k) => keep.set(k, v));
  const out = keep.toString();
  return out ? `?${out}` : '';
}
