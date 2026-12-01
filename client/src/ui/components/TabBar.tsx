import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useWide } from "./useMedia.ts";
import { formatLongDate } from "./format.ts";
import { PlanIcon, ProgressIcon, TodayIcon, YouIcon } from "./icons.tsx";
import type { IconProps } from "./icons.tsx";

export type TabKey = "today" | "plan" | "progress" | "you";

type TabTarget = "/" | "/plan" | "/progress" | "/account";

interface Tab {
  readonly key: TabKey;
  readonly label: string;
  readonly Icon: (props: IconProps) => ReactNode;
  readonly to: TabTarget;
}

const TABS: readonly Tab[] = [
  { key: "today", label: "Today", Icon: TodayIcon, to: "/" },
  { key: "plan", label: "Plan", Icon: PlanIcon, to: "/plan" },
  { key: "progress", label: "Progress", Icon: ProgressIcon, to: "/progress" },
  { key: "you", label: "You", Icon: YouIcon, to: "/account" },
];

const CELL = "grid min-h-[56px] place-items-center content-center gap-[2px] text-label leading-4 font-semibold";

function Inner({ tab }: { readonly tab: Tab }) {
  const { Icon, label } = tab;
  return (
    <>
      <Icon size={24} />
      {label}
    </>
  );
}

export interface TabBarProps {
  readonly active: TabKey;
  readonly trailing?: ReactNode;
}

export function TabBar({ active, trailing }: TabBarProps) {
  const wide = useWide();
  const links = TABS.map((tab) => {
    const current = tab.key === active;
    const mark = current ? { "aria-current": "page" as const } : {};
    if (wide) {
      return (
        <Link
          key={tab.key}
          to={tab.to}
          {...mark}
          className={
            "-mb-px flex items-center gap-[var(--sp-2)] border-b-[3px] px-[var(--sp-4)] text-meta font-semibold " +
            (current ? "border-accent text-accent" : "border-transparent text-tx2")
          }
        >
          <tab.Icon size={22} />
          <span>{tab.label}</span>
        </Link>
      );
    }
    return (
      <Link key={tab.key} to={tab.to} {...mark} className={`${CELL} ${current ? "text-accent" : "text-tx2"}`}>
        <Inner tab={tab} />
      </Link>
    );
  });

  if (wide) {
    return (
      <header className="sticky top-0 z-[var(--z-rail)] order-first flex h-16 shrink-0 items-stretch justify-between border-b border-line2 bg-s1 px-[max(24px,calc((100%-1120px)/2))]">
        <nav aria-label="Sections" className="-ml-4 flex gap-[var(--sp-1)]">
          {links}
        </nav>
        <div className="flex items-center gap-[var(--sp-4)] text-meta font-medium text-tx2 tabular-nums">
          {trailing ?? formatLongDate(new Date())}
        </div>
      </header>
    );
  }
  return (
    <nav aria-label="Sections" className="pad-bottom-safe grid shrink-0 grid-cols-4 border-t border-line2 bg-s1">
      {links}
    </nav>
  );
}
