export type FigurePhase = "start" | "end";

export interface Joint {
  readonly x: number;
  readonly y: number;
}

export type PhasePair<T> = Readonly<Record<FigurePhase, T>>;

export type BendSign = 1 | -1;

export type LimbRoot = "shoulder" | "hip";

export interface RigBone {
  readonly length: number;
  readonly angleDeg: PhasePair<number>;
}

export interface FkLimb extends RigBone {
  readonly kind: "fk";
  readonly root: LimbRoot;
}

export interface IkLimb {
  readonly kind: "ik";
  readonly root: LimbRoot;
  readonly upper: number;
  readonly lower: number;
  readonly bend: BendSign;
  readonly target: PhasePair<Joint>;
}

export type RigLimb = FkLimb | IkLimb;

export type RigLimbId = "armL" | "armR" | "legL" | "legR";

export type RigBoneId = "neck" | "torso" | RigLimbId | `${RigLimbId}-upper` | `${RigLimbId}-lower`;

export interface Rig {
  readonly shoulder: PhasePair<Joint>;
  readonly torso: RigBone;
  readonly neck: RigBone;
  readonly limbs: Readonly<Record<RigLimbId, RigLimb>>;
}

export interface MovementArrowSpec {
  readonly x: number;
  readonly y1: number;
  readonly y2: number;
}

export interface FigureDefinition {
  readonly rig: Rig;
  readonly arrow: MovementArrowSpec;
}

export type MotionSegmentPhase = "eccentric" | "concentric" | "hold";

export interface MotionSegment {
  readonly phase: MotionSegmentPhase;
  readonly durationMs: number;
  readonly from: number;
  readonly to: number;
}

export interface MotionTimeline {
  readonly segments: readonly MotionSegment[];
  readonly totalMs: number;
  readonly loweredPhase: FigurePhase;
  readonly holdAt: number | undefined;
}
