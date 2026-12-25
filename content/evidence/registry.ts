import { composeRegistry } from '../../lib/domain/evidence/schema.ts';
import { corneaTopic } from './topics/cornea.ts';
import { anatomyTopic } from './topics/anatomy.ts';
import { opticsTopic } from './topics/optics.ts';
import { physiologyTopic } from './topics/physiology.ts';
import { clinicalTopic } from './topics/clinical.ts';
import { geometryTopic } from './topics/geometry.ts';
import { neuroTopic } from './topics/neuro.ts';
import { glaucomaTopic } from './topics/glaucoma.ts';
import { perceptionTopic } from './topics/perception.ts';
import { flowTopic } from './topics/flow.ts';
import { dynamicsTopic } from './topics/dynamics.ts';
import { retinaTopic } from './topics/retina.ts';
import { entopticTopic } from './topics/entoptic.ts';

// Single registry composed from topic files. Bump the version whenever a claim
// is added, removed or reworded; exports in docs/ocula are regenerated from it.
export const evidenceRegistry = composeRegistry('ocula-evidence', '0.7.0', [corneaTopic, anatomyTopic, opticsTopic, physiologyTopic, clinicalTopic, neuroTopic, geometryTopic, glaucomaTopic, perceptionTopic, flowTopic, dynamicsTopic, retinaTopic, entopticTopic]);
