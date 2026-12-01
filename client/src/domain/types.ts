import type { Pattern, Range, RungId, TargetUnit } from "@sports-app/shared/types.ts";

export interface Modifier {
  readonly eccentricSeconds?: number;
  readonly pauseSeconds?: number;
  readonly pauseAt?: "bottom" | "top" | "mid";
  readonly unilateral?: boolean;
  readonly elevation?: "hands" | "feet" | "heels" | "none";
}

export interface Rung {
  readonly id: RungId;
  readonly name: string;
  readonly cues: readonly string[];
  readonly stopRule: string;
  readonly modifier?: Modifier;
  readonly figureId?: string;
  readonly range?: Range;
  readonly safetyCritical?: boolean;
}

export interface Ladder {
  readonly pattern: Pattern;
  readonly unit: TargetUnit;
  readonly kind: "strength" | "postural";
  readonly startRungIndex: number;
  readonly range: Range;
  readonly sessionsPerRung: number;
  readonly rungs: readonly Rung[];
}

export interface CardioProtocol {
  readonly label: string;
  readonly rounds: number;
  readonly hardSeconds: number;
  readonly movements: readonly string[];
  readonly prescribedBy: "breathlessness";
  readonly cues: readonly string[];
  readonly notice: string;
}

export interface RotationSlot {
  readonly label: string;
  readonly patterns: readonly Pattern[];
  readonly cardio: boolean;
}

const PUSH_SLOT: RotationSlot = { label: "Push", patterns: ["push"], cardio: false };
const LEGS_SLOT: RotationSlot = { label: "Legs", patterns: ["squat", "hinge"], cardio: false };
const CARDIO_SLOT: RotationSlot = { label: "Cardio", patterns: [], cardio: true };

export const ROTATION: readonly [RotationSlot, RotationSlot, RotationSlot] = [PUSH_SLOT, LEGS_SLOT, CARDIO_SLOT];

export const DAILY_BLOCK: readonly Pattern[] = ["core", "pull"];

export function slotAt(position: number): RotationSlot {
  const length = ROTATION.length;
  const index = ((position % length) + length) % length;
  return ROTATION[index] ?? ROTATION[0];
}
