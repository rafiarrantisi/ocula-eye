import { describe, expect, it } from 'vitest';
import { retinaThickness, FOVEA_X, DISC_X, imagingScene, pupilBlockScene } from '../../components/teach/scenes/clinical.tsx';

describe('imaging scene geometry and laterality (C-IMG-001, C-VF-001, C-RETINA-001)', () => {
  it('right fundus in examiner view puts the disc nasal (right of the fovea)', () => {
    expect(DISC_X).toBeGreaterThan(FOVEA_X);
  });
  it('the geometric section dips at the fovea and loses layers at the disc', () => {
    const edge = retinaThickness(-0.9).total, fovea = retinaThickness(FOVEA_X).total, disc = retinaThickness(DISC_X);
    expect(fovea).toBeLessThan(edge * 0.75); // visible foveal pit; thickness is schematic, not a measured profile
    expect(disc.disc).toBe(true);
    expect(disc.total).toBeLessThan(0.1);
  });
  it('the section is always labelled as not being an acquired OCT', () => {
    expect(imagingScene.cue.id).toMatch(/bukan OCT/);
    expect(imagingScene.cue.en).toMatch(/not OCT/);
  });
});

describe('pupil block lesson keeps a locked comparison and no IOP numbers', () => {
  it('step 4 enables comparison and step 6 returns to baseline', () => {
    expect(pupilBlockScene.steps[3].set).toMatchObject({ compare: true, stage: 3 });
    expect(pupilBlockScene.steps[5].set).toMatchObject({ stage: 0, pi: false, compare: false });
  });
  it('no step text quotes an IOP number', () => {
    for (const st of pupilBlockScene.steps) expect(`${st.body.id} ${st.prediction?.reveal.id ?? ''}`).not.toMatch(/\d+\s*mmHg/);
  });
  it('has exactly six storyboard steps', () => expect(pupilBlockScene.steps).toHaveLength(6));
});
