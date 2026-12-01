import type { ExerciseRecord, Pattern, SessionResult } from "@sports-app/shared/types.ts";

export const WEEKLY_GOAL = 7;

export function dayKey(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function addDays(from: Date, offset: number): Date {
  return new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset);
}

export function sessionsByDay(history: readonly SessionResult[]): ReadonlyMap<string, number> {
  const byDay = new Map<string, number>();
  for (const session of history) {
    const at = new Date(session.completedAt);
    if (Number.isNaN(at.getTime())) continue;
    const key = dayKey(at);
    byDay.set(key, (byDay.get(key) ?? 0) + 1);
  }
  return byDay;
}

export function currentStreak(byDay: ReadonlyMap<string, number>, now: Date): number {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let cursor = (byDay.get(dayKey(today)) ?? 0) > 0 ? today : addDays(today, -1);
  let streak = 0;
  for (let step = 0; step < 3650; step += 1) {
    if ((byDay.get(dayKey(cursor)) ?? 0) === 0) break;
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export interface HeatCell {
  readonly key: string;
  readonly level: 0 | 1 | 2;
}

export function heatmap(byDay: ReadonlyMap<string, number>, now: Date, days: number = 42): readonly HeatCell[] {
  const cells: HeatCell[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const key = dayKey(addDays(now, -offset));
    const count = byDay.get(key) ?? 0;
    cells.push({ key, level: count === 0 ? 0 : count === 1 ? 1 : 2 });
  }
  return cells;
}

export interface GridCell {
  readonly key: string;
  readonly level: 0 | 1 | 2;
  readonly future: boolean;
}

export interface GridWeek {
  readonly monday: Date;
  readonly cells: readonly GridCell[];
}

export function weekGrid(byDay: ReadonlyMap<string, number>, now: Date, weeks: number = 6): readonly GridWeek[] {
  const backToMonday = (now.getDay() + 6) % 7;
  const firstMonday = addDays(now, -backToMonday - 7 * (weeks - 1));
  const today = dayKey(now);
  const rows: GridWeek[] = [];
  for (let week = 0; week < weeks; week += 1) {
    const monday = addDays(firstMonday, week * 7);
    const cells: GridCell[] = [];
    for (let day = 0; day < 7; day += 1) {
      const key = dayKey(addDays(monday, day));
      const count = byDay.get(key) ?? 0;
      cells.push({ key, level: count === 0 ? 0 : count === 1 ? 1 : 2, future: key > today });
    }
    rows.push({ monday, cells });
  }
  return rows;
}

export interface WeekProgress {
  readonly done: number;
  readonly goal: number;
  readonly fraction: number;
}

export function weekProgress(byDay: ReadonlyMap<string, number>, now: Date): WeekProgress {
  const backToMonday = (now.getDay() + 6) % 7;
  let done = 0;
  for (let offset = 0; offset <= backToMonday; offset += 1) {
    done += byDay.get(dayKey(addDays(now, -(backToMonday - offset)))) ?? 0;
  }
  return {
    done,
    goal: WEEKLY_GOAL,
    fraction: Math.min(done / WEEKLY_GOAL, 1),
  };
}

export function lastRecordFor(history: readonly SessionResult[], pattern: Pattern): ExerciseRecord | null {
  for (let index = history.length - 1; index >= 0; index -= 1) {
    const record = history[index]?.exercises.find((exercise) => exercise.pattern === pattern);
    if (record !== undefined) return record;
  }
  return null;
}

export function bestLoggedFor(history: readonly SessionResult[], pattern: Pattern): number | null {
  let best: number | null = null;
  for (const session of history) {
    for (const exercise of session.exercises) {
      if (exercise.pattern !== pattern) continue;
      for (const value of exercise.logged ?? []) {
        if (best === null || value > best) best = value;
      }
    }
  }
  return best;
}

export function sanitiseLog(values: readonly number[], sets: number): readonly number[] {
  return values
    .filter((value) => Number.isFinite(value))
    .map((value) => Math.max(0, Math.round(value)))
    .slice(0, Math.max(0, sets));
}
