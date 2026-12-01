import type { Pattern, TargetUnit } from "@sports-app/shared/types.ts";
import { LADDERS } from "../../domain/ladders.ts";
import { slotAt } from "../../domain/types.ts";
import type { PrescribedExercise, PrescribedItem, Prescription } from "../../domain/schedule.ts";

export function groupDigits(value: number): string {
  const rounded = Math.round(value);
  const sign = rounded < 0 ? "-" : "";
  const digits = Math.abs(rounded).toString();
  let out = "";
  for (let i = 0; i < digits.length; i += 1) {
    if (i > 0 && (digits.length - i) % 3 === 0) out += ",";
    out += digits[i];
  }
  return `${sign}${out}`;
}

export function formatHoldTime(totalSeconds: number): string {
  const seconds = Math.max(Math.round(totalSeconds), 0);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    const rest = seconds % 60;
    return rest === 0 ? `${minutes}m` : `${minutes}m ${rest}s`;
  }
  const hours = Math.floor(minutes / 60);
  const restMinutes = minutes % 60;
  return restMinutes === 0 ? `${groupDigits(hours)}h` : `${groupDigits(hours)}h ${restMinutes}m`;
}

export function unitWord(unit: TargetUnit, value: number): string {
  if (unit === "reps") return value === 1 ? "rep" : "reps";
  return value === 1 ? "second" : "seconds";
}

export function targetText(item: PrescribedItem): string {
  if (item.type === "cardio") return `${item.rounds} × ${item.protocol.hardSeconds}s`;
  const value = item.unit === "seconds" ? `${item.targetValue}s` : `${item.targetValue}`;
  return `${item.sets} × ${value}`;
}

export function targetLabel(item: PrescribedItem): string {
  if (item.type === "cardio") {
    return `${item.rounds} rounds of ${item.protocol.hardSeconds} seconds hard`;
  }
  const sets = `${item.sets} ${item.sets === 1 ? "set" : "sets"}`;
  if (item.unit === "seconds") {
    return `${sets} of a ${item.targetValue} second hold`;
  }
  return `${sets} of ${item.targetValue} ${unitWord(item.unit, item.targetValue)}`;
}

export function itemName(item: PrescribedItem): string {
  return item.type === "cardio" ? item.protocol.label : item.rung.name;
}

export const PATTERN_LABEL: Readonly<Record<Pattern, string>> = {
  push: "Push",
  squat: "Squat",
  hinge: "Hinge",
  core: "Core",
  pull: "Posture (pull)",
};

const WEEKDAY_NAMES: readonly string[] = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const MONTH_NAMES: readonly string[] = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTH_SHORT: readonly string[] = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatShortDate(date: Date): string {
  return `${date.getDate()} ${MONTH_SHORT[date.getMonth()] ?? ""}`;
}

export function formatLongDate(date: Date): string {
  const weekday = WEEKDAY_NAMES[date.getDay()] ?? "";
  const month = MONTH_NAMES[date.getMonth()] ?? "";
  return `${weekday}, ${date.getDate()} ${month}`;
}

export function rungSummary(item: PrescribedItem): string | null {
  if (item.type === "cardio") return null;
  return `rung ${item.rungIndex + 1} of ${LADDERS[item.pattern].rungs.length}`;
}

export function sessionSummary(prescription: Prescription, sessionNumber: number): string {
  const slot = slotAt(prescription.position);
  const parts = prescription.items
    .filter((item): item is PrescribedExercise => item.type === "exercise" && slot.patterns.includes(item.pattern))
    .map((item) => `${item.pattern} ${rungSummary(item)}`);
  if (parts.length === 0) parts.push("five hard minutes, no ladder");
  return `Session ${sessionNumber} · ${parts.join(" · ")}`;
}

export function formatLog(values: readonly number[]): string {
  if (values.length === 0) return "nothing";
  return values.join(" · ");
}

export function logLabel(values: readonly number[], unit: TargetUnit): string {
  if (values.length === 0) return "Logged: nothing";
  const spoken = values.map((value) => `${value} ${unitWord(unit, value)}`).join(", ");
  return `Logged: ${spoken}`;
}

export function signedDelta(value: number): string {
  if (value > 0) return `+${value}`;
  if (value < 0) return `−${Math.abs(value)}`;
  return "0";
}

export function deltaLabel(value: number, unit: TargetUnit): string {
  const word = unitWord(unit, Math.abs(value));
  if (value > 0) return `${value} ${word} more than last time`;
  if (value < 0) return `${Math.abs(value)} ${word} fewer than last time`;
  return `The same as last time`;
}
