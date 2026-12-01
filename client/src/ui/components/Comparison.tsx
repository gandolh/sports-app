import type { TargetUnit } from "@sports-app/shared/types.ts";
import { Eyebrow } from "./Shell.tsx";
import { deltaLabel, formatLog, logLabel, signedDelta, unitWord } from "./format.ts";

export interface ComparisonProps {
  readonly unit: TargetUnit;
  readonly lastTarget: number | null;
  readonly todayTarget: number;
  readonly lastLogged: readonly number[] | null;
}

function Cell({
  value,
  label,
  srLabel,
  accent = false,
}: {
  readonly value: string;
  readonly label: string;
  readonly srLabel: string;
  readonly accent?: boolean;
}) {
  return (
    <div className="rounded-[12px] bg-s2 px-[var(--sp-2)] py-[var(--sp-2)] text-center max-[389px]:px-[var(--sp-1)] max-[389px]:py-[var(--sp-1)] min-[840px]:px-3">
      <span className="sr-only">{srLabel}</span>
      <span aria-hidden="true" className="block">
        <Eyebrow>{label}</Eyebrow>
      </span>
      <span
        aria-hidden="true"
        className={
          "block text-[1.125rem] leading-[1.3] font-extrabold tabular-nums " + (accent ? "text-accent" : "text-tx")
        }
      >
        {value}
      </span>
    </div>
  );
}

export function Comparison({ unit, lastTarget, todayTarget, lastLogged }: ComparisonProps) {
  if (lastTarget === null) return null;

  const delta = todayTarget - lastTarget;
  const suffix = unit === "seconds" ? "s" : "";

  return (
    <div
      data-testid="comparison"
      className="mt-[var(--sp-2)] grid grid-cols-3 gap-[var(--sp-2)] max-[389px]:gap-[var(--sp-1)]"
    >
      <Cell
        value={`${lastTarget}${suffix}`}
        label="Last time"
        srLabel={`Last time the target was ${lastTarget} ${unitWord(unit, lastTarget)}.`}
      />
      <Cell
        value={signedDelta(delta)}
        label="Target change"
        accent={delta > 0}
        srLabel={`${deltaLabel(delta, unit)}. This is the schedule, not a measurement.`}
      />
      <Cell
        value={lastLogged === null ? "—" : formatLog(lastLogged)}
        label="You logged"
        srLabel={lastLogged === null ? "You did not log that session." : `${logLabel(lastLogged, unit)} last time.`}
      />
    </div>
  );
}
