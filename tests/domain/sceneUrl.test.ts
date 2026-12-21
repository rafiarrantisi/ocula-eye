import { describe, expect, it } from 'vitest';
import { parseSceneUrl, serializeSceneUrl, mergeSceneSearch, SCENE_DEFAULTS, type SceneUrlState } from '../../lib/domain/sceneUrl.ts';

const KNOWN = ['lens', 'cornea', 'iris', 'retina'];

describe('scene URL contract', () => {
  it('fresh session (empty URL) yields the default state without issues', () => {
    expect(parseSceneUrl('', KNOWN)).toEqual({ state: SCENE_DEFAULTS, issues: [] });
  });

  it('the default state serializes to an empty query', () => {
    expect(serializeSceneUrl(SCENE_DEFAULTS)).toBe('');
  });

  it('round-trips a full teaching state', () => {
    const state: SceneUrlState = { selected: 'cornea', side: 'left', preset: 'front', view: { position: [2.4, 1.1, -4.05], target: [-0.02, 0, 0] }, lang: 'en', panel: 'source' };
    const url = serializeSceneUrl(state);
    expect(url).toContain('v=1');
    expect(parseSceneUrl(url, KNOWN)).toEqual({ state, issues: [] });
  });

  it('falls back per field on malformed values and reports each', () => {
    const { state, issues } = parseSceneUrl('?s=spleen&side=up&cam=top&cv=1,2,NaN,0,0,0&lang=fr&panel=x', KNOWN);
    expect(state).toEqual(SCENE_DEFAULTS);
    expect(issues.map(i => i.param).sort()).toEqual(['cam', 'cv', 'lang', 'panel', 's', 'side']);
  });

  it('rejects camera poses that are out of range or degenerate', () => {
    expect(parseSceneUrl('?cv=99,0,0,0,0,0', KNOWN).state.view).toBeNull();
    expect(parseSceneUrl('?cv=0.1,0,0,0,0,0', KNOWN).state.view).toBeNull();
    expect(parseSceneUrl('?cv=1,2,3', KNOWN).state.view).toBeNull();
  });

  it('ignores the whole URL for an unsupported contract version', () => {
    const { state, issues } = parseSceneUrl('?v=9&s=cornea', KNOWN);
    expect(state).toEqual(SCENE_DEFAULTS);
    expect(issues[0].param).toBe('v');
  });

  it('keeps foreign query params when merging', () => {
    expect(mergeSceneSearch('?utm=x&s=iris', { ...SCENE_DEFAULTS, selected: 'cornea' })).toBe('?utm=x&s=cornea&v=1');
    expect(mergeSceneSearch('?s=iris&v=1', SCENE_DEFAULTS)).toBe('');
  });
});
