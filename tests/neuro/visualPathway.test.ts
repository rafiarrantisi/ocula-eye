import { describe, expect, it } from 'vitest';
import { fieldLoss, classify, key, LESIONS, type LesionSite, type Eye, type Hemi, type Vert } from '../../lib/domain/neuro/visualPathway.ts';

// Independent expectation table written from textbook rules (C-VP-001..003),
// separately for right- and left-sided lesions. Each entry lists LOST quadrants
// as eye:hemifield:vertical in the patient's visual space.
const all = (eye: Eye) => (['left', 'right'] as Hemi[]).flatMap(h => (['upper', 'lower'] as Vert[]).map(v => `${eye}:${h}:${v}`));
const both = (hemi: Hemi, verts: Vert[] = ['upper', 'lower']) => (['OS', 'OD'] as Eye[]).flatMap(e => verts.map(v => `${e}:${hemi}:${v}`));
const EXPECTED: Record<LesionSite, string[]> = {
  none: [],
  'optic-nerve-R': all('OD'),
  'optic-nerve-L': all('OS'),
  chiasm: ['OD:right:upper', 'OD:right:lower', 'OS:left:upper', 'OS:left:lower'],
  'optic-tract-R': both('left'),
  'optic-tract-L': both('right'),
  'meyer-R': both('left', ['upper']),
  'meyer-L': both('right', ['upper']),
  'parietal-R': both('left', ['lower']),
  'parietal-L': both('right', ['lower']),
  'occipital-R': both('left'),
  'occipital-L': both('right'),
};

describe('visual field loss from fibre routing matches the independent table', () => {
  it.each(LESIONS)('%s', lesion => {
    const loss = fieldLoss(lesion);
    const lost = [...loss].filter(([, v]) => v).map(([k]) => k).sort();
    expect(lost).toEqual([...EXPECTED[lesion]].sort());
  });
  it('names the classic patterns', () => {
    expect(classify(fieldLoss('chiasm')).name).toBe('bitemporal-hemianopia');
    expect(classify(fieldLoss('optic-tract-L'))).toEqual({ name: 'homonymous-hemianopia', side: 'right' });
    expect(classify(fieldLoss('meyer-L'))).toEqual({ name: 'superior-quadrantanopia', side: 'right' });
    expect(classify(fieldLoss('parietal-R'))).toEqual({ name: 'inferior-quadrantanopia', side: 'left' });
    expect(classify(fieldLoss('optic-nerve-R'))).toEqual({ name: 'monocular-loss', eye: 'OD' });
  });
  it('right and left lesions are mirror images', () => {
    for (const [r, l] of [['optic-tract-R', 'optic-tract-L'], ['meyer-R', 'meyer-L'], ['parietal-R', 'parietal-L'], ['occipital-R', 'occipital-L']] as [LesionSite, LesionSite][]) {
      const mirror = (k: string) => { const [e, h, v] = k.split(':'); return `${e === 'OD' ? 'OS' : 'OD'}:${h === 'left' ? 'right' : 'left'}:${v}`; };
      const lr = [...fieldLoss(r)].filter(([, v]) => v).map(([k]) => mirror(k)).sort();
      const ll = [...fieldLoss(l)].filter(([, v]) => v).map(([k]) => k).sort();
      expect(lr).toEqual(ll);
    }
    expect(key({ eye: 'OD', hemi: 'left', vert: 'upper' })).toBe('OD:left:upper');
  });
});
