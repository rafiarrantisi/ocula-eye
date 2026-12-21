// Qualitative causal model of relative pupillary block (GOAL 04).
// Rules follow claims C-PACG-001..003 (StatPearls NBK430857). The model is
// deliberately non-numeric: it states the *direction* of the pressure
// difference and the configuration that follows, never an IOP value.

export type CausalStage = 0 | 1 | 2 | 3;
export interface PupilBlockInput {
  /** 0 normal · 1 iris–lens apposition · 2 posterior > anterior pressure · 3 iris bombé with angle closure. */
  stage: CausalStage;
  iridotomy: boolean;
  /** A non-pupillary-block mechanism (e.g. plateau iris) that this model does not treat. */
  nonPupillaryMechanism: boolean;
}

export interface PupilBlockState {
  apposition: 'normal' | 'increased';
  pressureDifference: 'none' | 'posterior>anterior';
  irisProfile: 'flat' | 'bowed' | 'bombe';
  angle: 'open' | 'narrowing' | 'closed' | 'narrow-unresolved';
  trabecularAccess: 'open' | 'reduced' | 'blocked';
  aqueousRoute: 'pupil' | 'impeded-at-pupil' | 'iridotomy';
  /** Plain-language limits that must be shown with this state. */
  caveats: string[];
}

export function pupilBlockState({ stage, iridotomy, nonPupillaryMechanism }: PupilBlockInput): PupilBlockState {
  const caveats = ['Arah perbedaan tekanan saja; bukan nilai TIO.'];
  if (iridotomy) {
    // A patent peripheral opening lets aqueous bypass the pupil, removing the
    // posterior > anterior difference that bowed the iris.
    const residual = nonPupillaryMechanism;
    if (residual) caveats.push('Mekanisme non-blok pupil tidak dimodelkan; sudut dapat tetap sempit setelah iridotomi.');
    return {
      apposition: stage >= 1 ? 'increased' : 'normal',
      pressureDifference: 'none',
      irisProfile: residual ? 'bowed' : 'flat',
      angle: residual ? 'narrow-unresolved' : 'open',
      trabecularAccess: residual ? 'reduced' : 'open',
      aqueousRoute: 'iridotomy',
      caveats,
    };
  }
  if (nonPupillaryMechanism) caveats.push('Mekanisme non-blok pupil hadir tetapi tidak disimulasikan.');
  const table: Record<CausalStage, Omit<PupilBlockState, 'caveats'>> = {
    0: { apposition: 'normal', pressureDifference: 'none', irisProfile: 'flat', angle: 'open', trabecularAccess: 'open', aqueousRoute: 'pupil' },
    1: { apposition: 'increased', pressureDifference: 'none', irisProfile: 'flat', angle: 'open', trabecularAccess: 'open', aqueousRoute: 'impeded-at-pupil' },
    2: { apposition: 'increased', pressureDifference: 'posterior>anterior', irisProfile: 'bowed', angle: 'narrowing', trabecularAccess: 'reduced', aqueousRoute: 'impeded-at-pupil' },
    3: { apposition: 'increased', pressureDifference: 'posterior>anterior', irisProfile: 'bombe', angle: 'closed', trabecularAccess: 'blocked', aqueousRoute: 'impeded-at-pupil' },
  };
  return { ...table[stage], caveats };
}

/** Peripheral iris forward displacement used only for drawing (0 flat … 1 touching the meshwork). */
export function irisBow(state: PupilBlockState): number {
  return state.irisProfile === 'bombe' ? 1 : state.irisProfile === 'bowed' ? 0.5 : 0;
}
