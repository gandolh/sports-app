import { useEffect, useId, useRef } from "react";
import { animate } from "animejs";
import { Eyebrow } from "./Shell.tsx";

const RADIUS = 58;
const STROKE = 12;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const DURATION_MS = 1200;

function prefersReducedMotion(): boolean {
  try {
    return (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  } catch {
    return false;
  }
}

export interface RingProps {
  readonly fraction: number;
  readonly value: string;
  readonly caption: string;
  readonly label: string;
}

export function Ring({ fraction, value, caption, label }: RingProps) {
  const progress = useRef<SVGCircleElement>(null);
  const gradientId = useId();

  const clamped = Math.min(Math.max(fraction, 0), 1);
  const offset = CIRCUMFERENCE * (1 - clamped);

  useEffect(() => {
    const element = progress.current;
    if (element === null || prefersReducedMotion()) return;
    try {
      animate(element, {
        strokeDashoffset: [CIRCUMFERENCE, offset],
        duration: DURATION_MS,
        ease: "outExpo",
      });
    } catch {
      /* The attribute below already holds the final value. Nothing is lost. */
    }
  }, [offset]);

  return (
    <div className="relative size-[124px] flex-none" role="img" aria-label={label}>
      <svg viewBox="0 0 140 140" className="block size-[124px]" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="var(--accent)" />
            <stop offset="1" stopColor="var(--accent-2)" />
          </linearGradient>
        </defs>
        <circle cx="70" cy="70" r={RADIUS} fill="none" stroke="var(--grid0)" strokeWidth={STROKE} />
        <circle
          ref={progress}
          cx="70"
          cy="70"
          r={RADIUS}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={STROKE}
          strokeLinecap="round"
          transform="rotate(-90 70 70)"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center" aria-hidden="true">
        <span className="block text-[1.5rem] leading-[1.1] font-extrabold tracking-[-0.02em] tabular-nums">
          {value}
        </span>
        <Eyebrow>{caption}</Eyebrow>
      </div>
    </div>
  );
}
