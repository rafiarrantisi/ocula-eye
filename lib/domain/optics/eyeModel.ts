// Paraxial vergence model of the eye (GOAL 03). Pure functions, SI-ish units:
// distances in metres unless the name says Mm, powers/vergences in dioptres.
// Sign convention (Arizona lecture, claim C-OPT-001): light travels left to
// right; diverging light has negative vergence U = -n/|z|, converging positive.
// The eye is the Gullstrand-LeGrand schematic eye reduced to its cardinal
// points (claim C-OPT-002): total power 59.94 D, image-space index 1.336,
// front principal plane 1.595 mm and back principal plane 1.908 mm behind the
// corneal vertex. Accommodation is modelled as extra power at those planes
// (a teaching approximation: the real lens changes shape and moves the planes).

export const OPTICS_MODEL_VERSION = '1.0.0';
export const EYE_POWER_D = 59.94;
export const N_VITREOUS = 1.336;
export const P_FRONT_MM = 1.595;
export const P_BACK_MM = 1.908;
/** Axial length (corneal vertex to retina) that is emmetropic in this model. */
export const EMMETROPIC_AXIAL_MM = P_BACK_MM + (N_VITREOUS / EYE_POWER_D) * 1000;

export const DOMAIN = Object.freeze({
  axialLengthMm: [20, 30] as const,
  accommodationD: [0, 12] as const,
  objectDistanceM: [0.1, 20] as const,
  lensPowerD: [-20, 20] as const,
  vertexMm: [0, 20] as const,
});

export interface EyeInput {
  axialLengthMm: number;
  accommodationD: number;
  /** Distance of the object in front of the corneal vertex; null = optical infinity. */
  objectDistanceM: number | null;
  correction: { powerD: number; vertexMm: number } | null;
}

export interface EyeResult {
  /** Vergence of the light arriving at the eye's front principal plane. */
  vergenceAtEyeD: number;
  /** Vergence leaving the back principal plane, in image space. */
  imageVergenceD: number;
  /** Where the image forms, measured from the corneal vertex (Infinity if afocal). */
  imageFromVertexMm: number;
  retinaFromVertexMm: number;
  /** Image vergence minus the vergence that would focus on the retina (positive = focus in front of the retina). */
  retinalDefocusD: number;
  focus: 'on-retina' | 'in-front' | 'behind';
}

export interface DomainError { field: keyof typeof DOMAIN; value: number; reason: string }
export type Result<T> = { ok: true; value: T } | { ok: false; errors: DomainError[] };

const FOCUS_TOLERANCE_D = 0.125; // half the usual 0.25 D clinical step

function inRange(field: keyof typeof DOMAIN, value: number, errors: DomainError[]) {
  const [lo, hi] = DOMAIN[field];
  if (!Number.isFinite(value) || value < lo || value > hi) errors.push({ field, value, reason: `outside ${lo}–${hi}` });
}

export function validateEyeInput(input: EyeInput): DomainError[] {
  const errors: DomainError[] = [];
  inRange('axialLengthMm', input.axialLengthMm, errors);
  inRange('accommodationD', input.accommodationD, errors);
  if (input.objectDistanceM !== null) inRange('objectDistanceM', input.objectDistanceM, errors);
  if (input.correction) { inRange('lensPowerD', input.correction.powerD, errors); inRange('vertexMm', input.correction.vertexMm, errors); }
  return errors;
}

/** Vergence after travelling distance dM in a medium of index n (step-along method). */
export function transferVergence(vergenceD: number, dM: number, n = 1): number {
  const denom = 1 - (dM / n) * vergenceD;
  return denom === 0 ? Infinity : vergenceD / denom;
}

export function solveEye(input: EyeInput): Result<EyeResult> {
  const errors = validateEyeInput(input);
  if (errors.length) return { ok: false, errors };
  const pFront = P_FRONT_MM / 1000;
  let vergence: number;
  if (input.correction) {
    const lensToEye = input.correction.vertexMm / 1000 + pFront;
    const atLens = input.objectDistanceM === null ? 0 : -1 / (input.objectDistanceM - input.correction.vertexMm / 1000);
    vergence = transferVergence(atLens + input.correction.powerD, lensToEye);
  } else {
    vergence = input.objectDistanceM === null ? 0 : -1 / (input.objectDistanceM + pFront);
  }
  const imageVergence = vergence + EYE_POWER_D + input.accommodationD;
  const retinaFromBack = (input.axialLengthMm - P_BACK_MM) / 1000;
  const retinalVergence = N_VITREOUS / retinaFromBack;
  const imageFromVertexMm = imageVergence > 0 ? P_BACK_MM + (N_VITREOUS / imageVergence) * 1000 : Infinity;
  const defocus = imageVergence - retinalVergence;
  return {
    ok: true,
    value: {
      vergenceAtEyeD: vergence,
      imageVergenceD: imageVergence,
      imageFromVertexMm,
      retinaFromVertexMm: input.axialLengthMm,
      retinalDefocusD: defocus,
      focus: Math.abs(defocus) <= FOCUS_TOLERANCE_D ? 'on-retina' : defocus > 0 ? 'in-front' : 'behind',
    },
  };
}

export interface Refraction {
  /** Ocular refraction K at the front principal plane (negative = myopia). */
  ocularD: number;
  /** Spectacle lens power that images infinity on the retina at the given vertex distance. */
  spectacleD: number;
  /** Far point distance in front of the corneal vertex (m); null if at or beyond infinity. */
  farPointM: number | null;
  kind: 'emmetropia' | 'myopia' | 'hyperopia';
}

/** Refractive error of an unaccommodated eye of the given axial length. */
export function refraction(axialLengthMm: number, vertexMm = 12): Result<Refraction> {
  const errors: DomainError[] = [];
  inRange('axialLengthMm', axialLengthMm, errors);
  inRange('vertexMm', vertexMm, errors);
  if (errors.length) return { ok: false, errors };
  const K = N_VITREOUS / ((axialLengthMm - P_BACK_MM) / 1000) - EYE_POWER_D;
  const d = (vertexMm + P_FRONT_MM) / 1000;
  const spectacle = K / (1 + d * K);
  return {
    ok: true,
    value: {
      ocularD: K,
      spectacleD: spectacle,
      farPointM: K < 0 ? -1 / K - P_FRONT_MM / 1000 : null,
      kind: Math.abs(K) < FOCUS_TOLERANCE_D ? 'emmetropia' : K < 0 ? 'myopia' : 'hyperopia',
    },
  };
}

/** Accommodation an eye (optionally corrected) needs to focus an object; negative means it cannot relax enough. */
export function accommodationDemand(input: Omit<EyeInput, 'accommodationD'>): Result<number> {
  const r = solveEye({ ...input, accommodationD: 0 });
  if (!r.ok) return r;
  return { ok: true, value: -r.value.retinalDefocusD };
}

/** Round for display only; never feed rounded values back into the model. */
export const fmtD = (d: number) => `${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d).toFixed(2)} D`;
