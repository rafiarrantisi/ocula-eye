// Every scene definition, for tests, exports and the review sheet only: the app
// itself loads one definition at a time through components/ocula/catalog.ts.
import type { SceneDef } from './types.ts';
import atlas from './atlas.ts'; import optics from './optics.ts'; import aqueous from './aqueous-balance.ts'; import tear from './tear-film.ts'; import pupil from './pupil-reflex.ts'; import photo from './phototransduction.ts'; import circuit from './retinal-circuit.ts'; import drm from './dr-mechanism.ts';
import block from './pupil-block.ts'; import pathology from './pathology.ts'; import imaging from './imaging.ts'; import interventions from './interventions.ts'; import pathway from './visual-pathway.ts'; import motility from './motility.ts';
import mCornea from './micro-cornea.ts'; import mAngle from './micro-angle.ts'; import mCiliary from './micro-ciliary.ts'; import mLens from './micro-lens.ts'; import mRetina from './micro-retina.ts'; import mOnh from './micro-onh.ts';
import glaucoma from './glaucoma.ts'; import patientView from './patient-view.ts'; import retinalFlow from './retinal-flow.ts'; import pupilDynamics from './pupil-dynamics.ts'; import eyeMovement from './eye-movement.ts'; import liveRetina from './live-retina.ts'; import ownEyes from './own-eyes.ts';
export const allScenes: SceneDef[] = [optics, atlas, aqueous, tear, pupil, photo, circuit, drm, block, pathology, imaging, interventions, pathway, motility, mCornea, mAngle, mCiliary, mLens, mRetina, mOnh, glaucoma, patientView, retinalFlow, pupilDynamics, eyeMovement, liveRetina, ownEyes];
