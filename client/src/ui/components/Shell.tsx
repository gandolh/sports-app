import type { ReactNode } from "react";
import { useWide } from "./useMedia.ts";

export function Shell({ children }: { readonly children: ReactNode }) {
  return <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-bg text-tx">{children}</div>;
}

export interface ShellRailProps {
  readonly children: ReactNode;
  readonly trailing?: ReactNode;
  readonly topBar?: boolean;
}

export function ShellRail({ children, trailing, topBar = false }: ShellRailProps) {
  const wide = useWide();
  if (wide && topBar) return null;
  return (
    <div className="shrink-0 pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex min-h-[var(--tap-min)] w-full max-w-[1168px] items-center justify-between gap-[var(--sp-3)] px-[var(--sp-4)] pt-[var(--sp-2)] max-[389px]:min-h-9 max-[389px]:px-[var(--sp-3)] max-[389px]:pt-[var(--sp-1)] min-[840px]:px-6">
        <span className="text-meta font-medium text-tx2 tabular-nums">{children}</span>
        {trailing === undefined ? null : <div className="flex items-center">{trailing}</div>}
      </div>
    </div>
  );
}

export interface ShellTitleProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly size?: "day" | "movement";
}

function facts(subtitle: string): readonly string[] {
  return subtitle.split(" · ");
}

export function ShellTitle({ title, subtitle, size = "day" }: ShellTitleProps) {
  const wide = useWide();
  if (size === "movement") {
    return (
      <div className="pt-[var(--sp-2)] pb-[var(--sp-2)]">
        <h1 className="text-title leading-[var(--lh-title)] font-bold tracking-[var(--ls-title)] text-balance">
          {title}
        </h1>
        {subtitle === undefined ? null : <p className="mt-[var(--sp-1)] text-meta text-tx2 tabular-nums">{subtitle}</p>}
      </div>
    );
  }
  return (
    <div className="pt-[2px] pb-[var(--sp-2)] min-[840px]:mb-[var(--sp-4)] min-[840px]:flex min-[840px]:flex-wrap min-[840px]:items-center min-[840px]:justify-between min-[840px]:gap-x-8 min-[840px]:gap-y-2 min-[840px]:rounded-lg min-[840px]:border min-[840px]:border-line min-[840px]:bg-s1 min-[840px]:px-7 min-[840px]:py-4 min-[840px]:shadow-1">
      <h1 className="text-display leading-[1.1] font-extrabold tracking-[var(--ls-display)] text-balance max-[370px]:text-[2.25rem] min-[840px]:text-display-l min-[840px]:leading-[var(--lh-display-l)]">
        {title}
      </h1>
      {subtitle === undefined ? null : wide ? (
        <p className="flex text-body text-tx2 tabular-nums">
          {facts(subtitle).map((fact, index) => (
            <span key={fact} className={index === 0 ? "" : "ml-4 border-l border-line2 pl-4"}>
              {fact}
            </span>
          ))}
        </p>
      ) : (
        <p className="mt-[var(--sp-1)] text-meta text-tx2 tabular-nums">{subtitle}</p>
      )}
    </div>
  );
}

export interface ShellBodyProps {
  readonly children: ReactNode;
  readonly narrow?: boolean;
}

export function ShellBody({ children, narrow = false }: ShellBodyProps) {
  return (
    <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <div
        className={
          "mx-auto w-full px-[var(--sp-4)] pb-[var(--sp-6)] max-[389px]:px-[var(--sp-3)] " +
          "min-[840px]:px-[var(--sp-6)] min-[840px]:pt-[var(--sp-4)] min-[840px]:pb-[var(--sp-10)] " +
          (narrow ? "max-w-[40rem]" : "max-w-[1168px]")
        }
      >
        {children}
      </div>
    </main>
  );
}

export function ShellFooter({ above, children }: { readonly above?: ReactNode; readonly children: ReactNode }) {
  return (
    <div className="shrink-0 border-t border-line bg-s1 shadow-2">
      <div className="mx-auto grid w-full max-w-[30rem] gap-[var(--sp-2)] px-[var(--sp-4)] py-[var(--sp-2)] max-[389px]:px-[var(--sp-3)]">
        {above}
        {children}
      </div>
    </div>
  );
}

export function Eyebrow({ children, className }: { readonly children: ReactNode; readonly className?: string }) {
  return <span className={`text-label font-semibold whitespace-nowrap ${className ?? "text-tx2"}`}>{children}</span>;
}

export function SectionHeading({ children }: { readonly children: ReactNode }) {
  return (
    <h2 className="mt-[var(--sp-6)] mb-[var(--sp-2)] text-body font-bold tracking-[var(--ls-title)]">{children}</h2>
  );
}
