import { describe, expect, it } from 'vitest';
import { parseAtlasUrl, serializeAtlasUrl } from '../../lib/domain/atlasUrl.ts';
import atlas from '../../content/scenes/atlas.ts';
import { STRUCTURE_IDS } from '../../content/structures.ts';

const shape = { id: atlas.id, steps: atlas.steps.length, params: atlas.params, stepSets: atlas.steps.map(s => s.set ?? {}) }, parse = (s: string) => parseAtlasUrl(s, shape, STRUCTURE_IDS);
describe('atlas links', () => {
  it('links shared from the previous version still open the same structure, side, language, panel and camera', () => { const s = parse('?s=iris&side=left&cam=front&cv=5,1,2,0.1,0,0&lang=en&panel=source&v=1'); expect(s).toMatchObject({ selected: 'iris', lang: 'en', drawer: 'source' }); expect(s.params).toMatchObject({ side: 'left', cam: 'front' }); expect(s.view!.position[0]).toBeCloseTo(60, 5); });
  it('round-trips the full state', () => { const s = parse(''); const t = { ...s, selected: 'rectus-lateral', step: 0, labels: 'all' as const, view: { position: [120, 24, -36] as [number, number, number], target: [0, 1.2, 0] as [number, number, number] }, params: { ...s.params, ctx: 'orbit', hidden: 'cornea,sclera', peel: 2, al: 26.5 } }; expect(parse(serializeAtlasUrl(t, shape))).toEqual(t); });
  it('a plain visit has a clean URL and bad values fall back', () => { expect(serializeAtlasUrl(parse(''), shape)).toBe(''); const s = parse('?s=liver&p.hidden=liver&p.al=99&cv=1,2&v=1'); expect(s.selected).toBeNull(); expect(s.params).toMatchObject({ hidden: '', al: 24 }); expect(s.view).toBeNull(); });
});
