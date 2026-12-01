import { FlameIcon } from "./icons.tsx";

export function StreakPill({ days }: { readonly days: number }) {
  if (days <= 0) return null;
  return (
    <span
      role="img"
      className="inline-flex h-9 items-center gap-[var(--sp-1)] rounded-full border border-warn-line bg-warn-bg px-[var(--sp-3)] text-warn tabular-nums"
      aria-label={`${days} ${days === 1 ? "day" : "days"} in a row.`}
    >
      <FlameIcon size={16} />
      <span aria-hidden="true" className="text-[1rem] leading-none font-extrabold">
        {days}
      </span>
    </span>
  );
}
