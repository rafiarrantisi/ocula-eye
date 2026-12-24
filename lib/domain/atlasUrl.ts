import { parseSceneUrl, formatCameraView } from './sceneUrl.ts';
import { parseTeachUrl, serializeTeachUrl, type SceneShape, type TeachState } from './teach/sceneState.ts';

// The atlas keeps its original public contract (?s, side, cam, cv, lang, panel)
// so shared links stay valid; everything newer travels as p.* like other topics.
// Links store the camera in 12 mm scene units; the stage works in millimetres.
const UNIT = 12, OWN = ['side', 'cam'];

export function parseAtlasUrl(search: string, shape: SceneShape, known: readonly string[]): TeachState {
  const { state: old } = parseSceneUrl(search, known), q = new URLSearchParams(search), sel = q.has('s') && known.includes(q.get('s')!) ? old.selected : null;
  const inner = new URLSearchParams({ scene: shape.id }); q.forEach((v, k) => { if (k.startsWith('p.') || k === 'labels' || k === 'step') inner.set(k, v); });
  const { state } = parseTeachUrl(inner.toString(), [shape]);
  const scale = (v: [number, number, number]) => v.map(x => Math.round(x * UNIT * 1000) / 1000) as [number, number, number], d = q.get('drawer');
  return { ...state, selected: sel, lang: old.lang, drawer: old.panel === 'source' ? 'source' : d === 'info' || d === 'notes' ? d : 'none', view: old.view ? { position: scale(old.view.position), target: scale(old.view.target) } : null, params: { ...state.params, side: old.side, cam: old.preset } };
}
export function serializeAtlasUrl(s: TeachState, shape: SceneShape): string {
  const inner = new URLSearchParams(serializeTeachUrl({ ...s, selected: null, view: null, drawer: 'none', lang: 'id' }, shape).slice(1)), q = new URLSearchParams();
  if (s.selected) q.set('s', s.selected); if (s.params.side === 'left') q.set('side', 'left'); if (s.params.cam !== 'oblique') q.set('cam', String(s.params.cam));
  if (s.view) { const f = (v: number[]) => v.map(x => x / UNIT) as [number, number, number]; q.set('cv', formatCameraView({ position: f(s.view.position), target: f(s.view.target) })); }
  if (s.lang !== 'id') q.set('lang', s.lang); if (s.drawer === 'source') q.set('panel', 'source'); else if (s.drawer !== 'none') q.set('drawer', s.drawer);
  inner.forEach((v, k) => { if (k !== 'scene' && k !== 'v' && !OWN.includes(k.slice(2))) q.set(k, v); });
  if ([...q.keys()].length) q.set('v', '1'); const out = q.toString(); return out ? `?${out}` : '';
}
