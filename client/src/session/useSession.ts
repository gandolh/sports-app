import type { IsoTimestamp } from "@sports-app/shared/types.ts";
import type { PrescribedItem, Prescription } from "../domain/schedule.ts";
import { useScreenAwake } from "./wakeLock.ts";

export interface PlayerPosition {
  readonly itemIndex: number;
  readonly dotsFilled: number;
}

export const SESSION_START: PlayerPosition = { itemIndex: 0, dotsFilled: 0 };

export function dotsFor(item: PrescribedItem): number {
  return item.type === "cardio" ? item.rounds : item.sets;
}

export function timedSecondsFor(item: PrescribedItem): number | null {
  if (item.type === "cardio") return item.protocol.hardSeconds;
  return item.unit === "seconds" ? item.targetValue : null;
}

function clampInteger(value: number, max: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(Math.max(Math.trunc(value), 0), max);
}

export function clampPosition(prescription: Prescription, position: Partial<PlayerPosition>): PlayerPosition {
  const lastItem = Math.max(prescription.items.length - 1, 0);
  const itemIndex = clampInteger(position.itemIndex ?? 0, lastItem);
  const item = prescription.items[itemIndex];
  const dotCount = item === undefined ? 0 : dotsFor(item);
  return { itemIndex, dotsFilled: clampInteger(position.dotsFilled ?? 0, dotCount) };
}

export function advance(prescription: Prescription, position: PlayerPosition): PlayerPosition | "finished" {
  const item = prescription.items[position.itemIndex];
  if (item === undefined) return "finished";
  const filled = position.dotsFilled + 1;
  if (filled < dotsFor(item)) return { itemIndex: position.itemIndex, dotsFilled: filled };
  const nextIndex = position.itemIndex + 1;
  if (nextIndex >= prescription.items.length) return "finished";
  return { itemIndex: nextIndex, dotsFilled: 0 };
}

export function nowIso(): IsoTimestamp {
  return new Date().toISOString();
}

export interface SessionView {
  readonly item: PrescribedItem;
  readonly position: PlayerPosition;
  readonly itemNumber: number;
  readonly itemCount: number;
  readonly dotCount: number;
  readonly secondsOnTheClock: number | null;
  readonly isLastItem: boolean;
  readonly nextPosition: PlayerPosition | "finished";
}

export function useSession(prescription: Prescription, rawPosition: Partial<PlayerPosition>): SessionView | null {
  useScreenAwake(true);

  const position = clampPosition(prescription, rawPosition);
  const item = prescription.items[position.itemIndex];
  if (item === undefined) return null;

  return {
    item,
    position,
    itemNumber: position.itemIndex + 1,
    itemCount: prescription.items.length,
    dotCount: dotsFor(item),
    secondsOnTheClock: timedSecondsFor(item),
    isLastItem: position.itemIndex === prescription.items.length - 1,
    nextPosition: advance(prescription, position),
  };
}
