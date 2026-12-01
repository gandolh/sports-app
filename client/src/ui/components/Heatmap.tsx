import type { GridCell, GridWeek, HeatCell } from "./history.ts";
import { formatShortDate } from "./format.ts";

const FILL: Readonly<Record<GridCell["level"], string>> = {
  0: "bg-grid0",
  1: "bg-accent",
  2: "bg-accent-2",
};

const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

const COLUMNS = "grid grid-cols-[44px_repeat(7,28px)] gap-[var(--sp-1)]";

export function Heatmap({
  last42,
  weeks,
}: {
  readonly last42: readonly HeatCell[];
  readonly weeks: readonly GridWeek[];
}) {
  const trained = last42.filter((cell) => cell.level > 0).length;

  return (
    <div className="mt-[var(--sp-4)]">
      <div aria-hidden="true" className={COLUMNS}>
        <span />
        {DAYS.map((day, index) => (
          <span key={index} className="pb-[var(--sp-1)] text-center text-label leading-4 font-semibold text-tx2">
            {day}
          </span>
        ))}
      </div>
      <div
        role="img"
        aria-label={`Trained on ${trained} of the last ${last42.length} days.`}
        className="grid gap-[var(--sp-1)]"
      >
        {weeks.map((week) => (
          <div key={week.monday.getTime()} className={COLUMNS}>
            <span aria-hidden="true" className="self-center text-label leading-4 font-medium text-tx2 tabular-nums">
              {formatShortDate(week.monday)}
            </span>
            {week.cells.map((cell) => (
              <span
                key={cell.key}
                className={
                  "block h-[14px] rounded-[4px] " +
                  (cell.future ? "shadow-[inset_0_0_0_1px_var(--line)]" : FILL[cell.level])
                }
              />
            ))}
          </div>
        ))}
      </div>
      <div
        aria-hidden="true"
        className="mt-[var(--sp-3)] flex items-center justify-between text-label leading-4 font-semibold text-tx2"
      >
        <span className="tabular-nums">Last {last42.length} days</span>
        <span className="flex items-center gap-[var(--sp-2)]">
          Less
          <span className={`block size-[14px] rounded-[4px] ${FILL[0]}`} />
          <span className={`block size-[14px] rounded-[4px] ${FILL[1]}`} />
          <span className={`block size-[14px] rounded-[4px] ${FILL[2]}`} />
          More
        </span>
      </div>
    </div>
  );
}
