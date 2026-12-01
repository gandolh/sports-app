export type EaseFn = (t: number) => number;

export const linear: EaseFn = (t) => t;

export const easeOutCubic: EaseFn = (t) => {
  const u = 1 - t;
  return 1 - u * u * u;
};

export const easeInCubic: EaseFn = (t) => t * t * t;

export function progress(elapsedMs: number, durationMs: number): number {
  if (!(durationMs > 0)) return 1;
  const t = elapsedMs / durationMs;
  return t <= 0 ? 0 : t >= 1 ? 1 : t;
}

export function tween(from: number, to: number, elapsedMs: number, durationMs: number, ease: EaseFn = linear): number {
  const t = progress(elapsedMs, durationMs);
  if (t >= 1) return to;
  return from + (to - from) * ease(t);
}
