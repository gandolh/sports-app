import { useMemo } from "react";
import { createRoute } from "@tanstack/react-router";
import type { IsoTimestamp, StateDoc } from "@sports-app/shared/types.ts";
import { prescribe, recordSession, toSessionResult } from "../../domain/schedule.ts";
import type { Prescription } from "../../domain/schedule.ts";
import { rootRoute } from "./__root.tsx";
import { toLogin } from "./next.ts";
import { useDocument } from "../document.ts";
import { AlertBanner } from "../components/AlertBanner.tsx";
import { HonestNote, PosturalNote } from "../components/HonestNote.tsx";
import { TabBar } from "../components/TabBar.tsx";
import { Eyebrow, SectionHeading, Shell, ShellBody, ShellRail, ShellTitle } from "../components/Shell.tsx";
import { dayKey, sessionsByDay } from "../components/history.ts";
import { formatLongDate, itemName, targetLabel, targetText } from "../components/format.ts";

const NOT_A_TIMESTAMP: IsoTimestamp = "projection-only";
const SESSIONS_AHEAD = 7;

function projectSessions(doc: StateDoc): readonly Prescription[] {
  const projected: Prescription[] = [];
  let cursor = doc;
  for (let step = 0; step < SESSIONS_AHEAD; step += 1) {
    const prescription = prescribe(cursor, "medium");
    projected.push(prescription);
    cursor = recordSession(cursor, toSessionResult(prescription, NOT_A_TIMESTAMP));
  }
  return projected;
}

type DayState = "trained" | "missed" | "rest";

interface CalendarDay {
  readonly date: Date;
  readonly key: string;
  readonly state: DayState;
  readonly isToday: boolean;
}

const WEEKDAY_SHORT: readonly string[] = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const WEEKDAY_FULL: readonly string[] = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function buildMonth(byDay: ReadonlyMap<string, number>, now: Date): readonly (CalendarDay | null)[] {
  const year = now.getFullYear();
  const month = now.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayMidnight = new Date(year, month, now.getDate());
  const todayKey = dayKey(todayMidnight);
  const leadingBlanks = (firstOfMonth.getDay() + 6) % 7;

  const cells: (CalendarDay | null)[] = [];
  for (let i = 0; i < leadingBlanks; i += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(year, month, day);
    const key = dayKey(date);
    const trained = (byDay.get(key) ?? 0) > 0;
    const state: DayState = trained ? "trained" : date < todayMidnight ? "missed" : "rest";
    cells.push({ date, key, state, isToday: key === todayKey });
  }
  return cells;
}

function cellLabel(cell: CalendarDay): string {
  const parts = [formatLongDate(cell.date)];
  if (cell.isToday) parts.push("today");
  if (cell.state === "trained") parts.push("trained");
  else if (cell.state === "missed") parts.push("missed");
  return parts.join(", ");
}

const CELL_FILL: Readonly<Record<DayState, string>> = {
  trained: "bg-accent text-on-accent font-bold",
  missed: "bg-grid0 text-tx2 shadow-[inset_0_0_0_1px_var(--line2)]",
  rest: "bg-grid0 text-tx2",
};

const TODAY_RING: Readonly<Record<DayState, string>> = {
  trained: "ring-on-accent",
  missed: "ring-accent",
  rest: "ring-accent",
};

function CalendarGrid({ cells }: { readonly cells: readonly (CalendarDay | null)[] }) {
  const weeks: (readonly (CalendarDay | null)[])[] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  return (
    <table className="w-full border-separate border-spacing-[3px]">
      <caption className="sr-only">
        This month, one row per week. Today is outlined; a filled square is a day that was trained.
      </caption>
      <thead>
        <tr>
          {WEEKDAY_SHORT.map((short, index) => (
            <th key={short} scope="col" className="pb-[var(--sp-1)] font-normal">
              <span aria-hidden="true" className="block text-center text-label font-semibold text-tx2">
                {short}
              </span>
              <span className="sr-only">{WEEKDAY_FULL[index]}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeks.map((week, weekIndex) => (
          <tr key={weekIndex}>
            {week.map((cell, dayIndex) =>
              cell === null ? (
                <td key={dayIndex} aria-hidden="true" />
              ) : (
                <td key={cell.key}>
                  <div
                    aria-hidden="true"
                    className={
                      "grid aspect-square place-items-center rounded-sm text-meta tabular-nums " +
                      CELL_FILL[cell.state] +
                      (cell.isToday ? ` ring-2 ring-inset ${TODAY_RING[cell.state]}` : "")
                    }
                  >
                    {cell.date.getDate()}
                  </div>
                  <span className="sr-only">{cellLabel(cell)}</span>
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function mostRecentMissedDay(cells: readonly (CalendarDay | null)[]): CalendarDay | null {
  for (let index = cells.length - 1; index >= 0; index -= 1) {
    const cell = cells[index];
    if (cell !== undefined && cell !== null && cell.state === "missed") return cell;
  }
  return null;
}

function missedDayNote(missed: CalendarDay | null): string {
  const who = missed === null ? "a missed day" : formatLongDate(missed.date).split(",")[0];
  return (
    `Nothing. The rotation moves when you train, not when the calendar does — ` +
    `${who} is marked because you asked to see it, and the next session is still ` +
    `the next session.`
  );
}

export const planRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/plan",
  beforeLoad: ({ context, location }) => {
    if (context.username === null) throw toLogin(location);
    return { username: context.username };
  },
  component: PlanRoute,
});

function PlanRoute() {
  const { username } = planRoute.useRouteContext();
  const { data: snapshot } = useDocument(username);
  const doc = snapshot.doc;

  const now = useMemo(() => new Date(), []);

  const cells = useMemo(() => {
    if (doc === null) return [];
    return buildMonth(sessionsByDay(doc.history), now);
  }, [doc, now]);

  const sessions = useMemo(() => (doc === null ? [] : projectSessions(doc)), [doc]);
  const missedDay = useMemo(() => mostRecentMissedDay(cells), [cells]);

  if (doc === null) {
    return (
      <Shell>
        <ShellRail topBar>Plan</ShellRail>
        <ShellBody narrow>
          <AlertBanner
            label="Read-only"
            text={snapshot.readOnly ?? snapshot.error ?? "The document could not be read."}
          />
        </ShellBody>
        <TabBar active="plan" />
      </Shell>
    );
  }

  const firstNumber = doc.history.length + 1;

  return (
    <Shell>
      <ShellRail topBar>Plan</ShellRail>
      <ShellBody narrow>
        <ShellTitle title="This month" size="movement" />
        {snapshot.readOnly === null ? null : <AlertBanner label="Read-only" text={snapshot.readOnly} />}

        <div className="mt-[var(--sp-2)] rounded-lg border border-line bg-s1 p-[var(--sp-3)] shadow-1">
          <CalendarGrid cells={cells} />
        </div>
        <HonestNote label="What a missed day costs">{missedDayNote(missedDay)}</HonestNote>

        <SectionHeading>Coming up</SectionHeading>
        <p className="text-meta text-tx2">
          Sessions, not days. The rotation moves when you train, so a week away changes nothing here — you come back to
          exactly this.
        </p>

        <ol>
          {sessions.map((prescription, offset) => (
            <li
              key={offset}
              className="mt-[var(--sp-2)] rounded-lg border border-line bg-s1 px-[var(--sp-4)] py-[var(--sp-3)] shadow-1"
            >
              <div className="flex items-center justify-between gap-[var(--sp-2)]">
                <Eyebrow className="text-tx2 tabular-nums">
                  {offset === 0 ? `Next · Session ${firstNumber}` : `Session ${firstNumber + offset}`}
                </Eyebrow>
              </div>
              <h3 className="mt-[2px] text-body font-semibold tracking-[-0.012em]">{prescription.label}</h3>
              <ul className="mt-[var(--sp-1)] flex flex-col gap-[2px]">
                {prescription.items.map((item, index) => (
                  <li key={index} className="flex items-baseline justify-between gap-[var(--sp-2)] text-meta text-tx2">
                    <span className="min-w-0 truncate">{itemName(item)}</span>
                    <span aria-hidden="true" className="shrink-0 font-semibold text-tx tabular-nums">
                      {targetText(item)}
                    </span>
                    <span className="sr-only">{targetLabel(item)}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>

        <PosturalNote />
      </ShellBody>
      <TabBar active="plan" />
    </Shell>
  );
}
