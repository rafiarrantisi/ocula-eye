import { describe, expect, it } from 'vitest';
import imaging from '../../content/scenes/imaging.ts';
import pupilBlock from '../../content/scenes/pupil-block.ts';

describe('imaging is never presented as an acquired scan', () => {
  it('says so in both languages', () => { expect(imaging.cue.id).toMatch(/bukan OCT/); expect(imaging.cue.en).toMatch(/not OCT/); expect(imaging.representation).toBe('geometric-section'); });
});
describe('pupil block lesson keeps a locked comparison and no IOP numbers', () => {
  it('step 4 enables comparison and step 6 returns to baseline', () => { expect(pupilBlock.steps[3].set).toMatchObject({ compare: true, stage: 3 }); expect(pupilBlock.steps[5].set).toMatchObject({ stage: 0, pi: false, compare: false }); });
  it('no step text quotes an IOP number', () => { for (const st of pupilBlock.steps) expect(`${st.body.id} ${st.prediction?.reveal.id ?? ''}`).not.toMatch(/\d+\s*mmHg/); });
  it('has exactly six storyboard steps', () => expect(pupilBlock.steps).toHaveLength(6));
});
