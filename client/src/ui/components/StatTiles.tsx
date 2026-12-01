export interface Stat {
  readonly value: string;
  readonly label: string;
  readonly note?: string;
  readonly srLabel: string;
}

export function StatTiles({
  stats,
  layout = "rows",
}: {
  readonly stats: readonly Stat[];
  readonly layout?: "rows" | "columns";
}) {
  if (layout === "columns") {
    return (
      <ul className="grid grid-cols-3">
        {stats.map((stat, index) => (
          <li
            key={stat.label}
            className={
              "grid content-start justify-items-center gap-[2px] px-[var(--sp-2)] pt-[var(--sp-4)] pb-[var(--sp-3)] text-center min-[840px]:px-[var(--sp-3)] min-[840px]:py-[var(--sp-5)] " +
              (index === 0 ? "" : "border-l border-line")
            }
          >
            <span className="sr-only">{stat.srLabel}</span>
            <span
              aria-hidden="true"
              className="text-[2rem] leading-[1.1] font-extrabold tabular-nums tracking-[-0.02em] min-[840px]:text-[2.5rem]"
            >
              {stat.value}
            </span>
            <span aria-hidden="true" className="text-label leading-[1.15] font-semibold text-tx2 min-[840px]:text-meta">
              {stat.label}
            </span>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className="grid min-w-0 flex-1 gap-[var(--sp-2)]">
      {stats.map((stat) => (
        <li
          key={stat.label}
          className="flex h-8 items-center justify-between gap-[var(--sp-2)] rounded-[10px] bg-s2 px-[var(--sp-3)]"
        >
          <span className="sr-only">{stat.srLabel}</span>
          <span aria-hidden="true" className="text-label leading-4 font-semibold text-tx2">
            {stat.label}
          </span>
          <span aria-hidden="true" className="text-[1.125rem] leading-[1.1] font-extrabold tabular-nums">
            {stat.value}
          </span>
        </li>
      ))}
    </ul>
  );
}
