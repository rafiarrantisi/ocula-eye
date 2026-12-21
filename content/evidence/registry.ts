import { composeRegistry } from '../../lib/domain/evidence/schema.ts';
import { corneaTopic } from './topics/cornea.ts';
import { anatomyTopic } from './topics/anatomy.ts';

// Single registry composed from topic files. Bump the version whenever a claim
// is added, removed or reworded; exports in docs/ocula are regenerated from it.
export const evidenceRegistry = composeRegistry('ocula-evidence', '0.2.0', [corneaTopic, anatomyTopic]);
