import { CARDIO, LADDERS, getRung } from "./ladders.ts";
import { DAILY_BLOCK, slotAt } from "./types.ts";
import type { CardioProtocol, Rung } from "./types.ts";
import type {
  IsoTimestamp,
  Pattern,
  Range,
  SessionResult,
  StateDoc,
  TargetUnit,
  Variant,
} from "@sports-app/shared/types.ts";

export const SETS_PER_STRENGTH = 3;
export const SETS_PER_DAILY_BLOCK = 2;

export const CARDIO_ROUNDS = CARDIO.rounds;

const VARIANT_STEP: Readonly<Record<TargetUnit, number>> = { reps: 2, seconds: 5 };

const ABSOLUTE_REP_FLOOR = 3;

export interface PrescribedExercise {
  readonly type: "exercise";
  readonly pattern: Pattern;
  readonly rung: Rung;
  readonly rungIndex: number;
  readonly unit: TargetUnit;
  readonly ladderKind: "strength" | "postural";
  readonly sets: number;
  readonly targetValue: number;
}

export interface PrescribedCardio {
  readonly type: "cardio";
  readonly protocol: CardioProtocol;
  readonly rounds: number;
}

export type PrescribedItem = PrescribedExercise | PrescribedCardio;

export interface Prescription {
  readonly position: number;
  readonly label: string;
  readonly variant: Variant;
  readonly items: readonly PrescribedItem[];
}

export function rungIndexAt(pattern: Pattern, sessionsDone: number): number {
  const ladder = LADDERS[pattern];
  const climbed = Math.floor(sessionsDone / ladder.sessionsPerRung);
  const raw = ladder.startRungIndex + climbed;
  return Math.min(Math.max(raw, 0), ladder.rungs.length - 1);
}

export function rangeAt(pattern: Pattern, rungIndex: number): Range {
  return getRung(pattern, rungIndex).range ?? LADDERS[pattern].range;
}

export function targetAt(pattern: Pattern, sessionsDone: number): number {
  const ladder = LADDERS[pattern];
  const { min, max } = rangeAt(pattern, rungIndexAt(pattern, sessionsDone));
  const per = ladder.sessionsPerRung;
  const sessionsIntoRung = ((sessionsDone % per) + per) % per;
  const fraction = sessionsIntoRung / Math.max(per - 1, 1);
  return Math.round(min + fraction * (max - min));
}

export function applyVariant(target: number, unit: TargetUnit, variant: Variant, range: Range): number {
  const step = VARIANT_STEP[unit];
  const floor = unit === "reps" ? Math.max(range.min, ABSOLUTE_REP_FLOOR) : range.min;
  switch (variant) {
    case "easy":
      return Math.max(target - step, floor);
    case "medium":
      return target;
    case "hard":
      return Math.min(target + step, range.max);
  }
}

function prescribeExercise(state: StateDoc, pattern: Pattern, sets: number, variant: Variant): PrescribedExercise {
  const ladder = LADDERS[pattern];
  const sessionsDone = state.sessionsDone[pattern];
  const rungIndex = rungIndexAt(pattern, sessionsDone);
  const range = rangeAt(pattern, rungIndex);
  const target = targetAt(pattern, sessionsDone);
  return {
    type: "exercise",
    pattern,
    rung: getRung(pattern, rungIndex),
    rungIndex,
    unit: ladder.unit,
    ladderKind: ladder.kind,
    sets,
    targetValue: applyVariant(target, ladder.unit, variant, range),
  };
}

export function prescribe(state: StateDoc, variant: Variant): Prescription {
  const slot = slotAt(state.cyclePosition);
  const own: readonly PrescribedItem[] = slot.cardio
    ? [{ type: "cardio", protocol: CARDIO, rounds: CARDIO_ROUNDS }]
    : slot.patterns.map((p) => prescribeExercise(state, p, SETS_PER_STRENGTH, variant));
  const daily = DAILY_BLOCK.map((p) => prescribeExercise(state, p, SETS_PER_DAILY_BLOCK, variant));
  return {
    position: state.cyclePosition,
    label: slot.label,
    variant,
    items: [...own, ...daily],
  };
}

export function toSessionResult(p: Prescription, completedAt: IsoTimestamp): SessionResult {
  return {
    completedAt,
    position: p.position,
    variant: p.variant,
    exercises: p.items
      .filter((item): item is PrescribedExercise => item.type === "exercise")
      .map((e) => ({
        pattern: e.pattern,
        rungId: e.rung.id,
        sets: e.sets,
        targetValue: e.targetValue,
      })),
  };
}

export function recordSession(state: StateDoc, result: SessionResult): StateDoc {
  const trained: readonly Pattern[] = [...slotAt(result.position).patterns, ...DAILY_BLOCK];
  const sessionsDone = { ...state.sessionsDone };
  for (const pattern of trained) sessionsDone[pattern] += 1;
  return {
    ...state,
    cyclePosition: state.cyclePosition + 1,
    sessionsDone,
    history: [...state.history, result],
  };
}
