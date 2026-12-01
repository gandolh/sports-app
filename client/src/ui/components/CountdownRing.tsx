import type { ReactNode } from "react";

const RADIUS = 45;
const STROKE = 6;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export interface CountdownRingProps {
  readonly total: number;
  readonly remaining: number;
  readonly started: boolean;
  readonly label: string;
  readonly children: ReactNode;
}

export function CountdownRing({ total, remaining, started, label, children }: CountdownRingProps) {
  const announcement = announcementFor(started, remaining);
  const fraction = total > 0 ? Math.min(Math.max(remaining / total, 0), 1) : 0;
  const offset = started ? CIRCUMFERENCE * (1 - fraction) : CIRCUMFERENCE;

  return (
    <>
      <div className="relative mt-[var(--sp-3)] grid place-items-center" role="timer" aria-label={label}>
        <svg viewBox="0 0 100 100" className="block h-[13rem] w-[13rem]" aria-hidden="true" focusable="false">
          <circle cx="50" cy="50" r={RADIUS} fill="none" stroke="var(--grid0)" strokeWidth={STROKE} />
          <circle
            cx="50"
            cy="50"
            r={RADIUS}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={STROKE}
            strokeLinecap="round"
            transform="rotate(-90 50 50)"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={offset}
            style={{
              transition: "stroke-dashoffset var(--dur-fast) var(--ease-out)",
            }}
          />
        </svg>
        <div className="absolute text-center" aria-hidden="true">
          {children}
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </>
  );
}

function announcementFor(started: boolean, remaining: number): string {
  if (!started) return "";
  if (remaining === 0) return "Time.";
  if (remaining <= 10) return "Ten seconds left.";
  return "";
}
