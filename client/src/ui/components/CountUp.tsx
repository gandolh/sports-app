import { useEffect, useState } from "react";
import { groupDigits } from "./format.ts";
import { easeOutCubic, tween } from "../easing.ts";

const DURATION_MS = 520;

function shouldAnimate(value: number): boolean {
  if (value <= 0) return false;
  if (typeof requestAnimationFrame !== "function") return false;
  try {
    return !(
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  } catch {
    return false;
  }
}

export function CountUp({ value, className }: { readonly value: number; readonly className?: string }) {
  const [elapsedMs, setElapsedMs] = useState(() => (shouldAnimate(value) ? 0 : DURATION_MS));

  useEffect(() => {
    if (!shouldAnimate(value)) return;
    let frame = 0;
    const startedAt = performance.now();
    const step = (now: number): void => {
      const elapsed = now - startedAt;
      setElapsedMs(elapsed);
      if (elapsed < DURATION_MS) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <span className={className} aria-label={`${value}`}>
      {groupDigits(tween(0, value, elapsedMs, DURATION_MS, easeOutCubic))}
    </span>
  );
}
