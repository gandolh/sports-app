import { useCallback, useEffect, useState } from "react";

const POLL_MS = 250;

export function remainingSeconds(startedAtMs: number, durationSeconds: number, nowMs: number): number {
  const left = durationSeconds - (nowMs - startedAtMs) / 1000;
  return Math.min(Math.max(Math.ceil(left), 0), durationSeconds);
}

export interface Countdown {
  readonly remaining: number;
  readonly running: boolean;
  readonly finished: boolean;
  readonly start: () => void;
  readonly reset: () => void;
}

export function useCountdown(durationSeconds: number, resetKey: string = ""): Countdown {
  const clockKey = `${durationSeconds}|${resetKey}`;
  const [run, setRun] = useState<{ readonly key: string; readonly startedAtMs: number } | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const startedAtMs = run !== null && run.key === clockKey ? run.startedAtMs : null;
  const remaining = startedAtMs === null ? durationSeconds : remainingSeconds(startedAtMs, durationSeconds, nowMs);
  const running = startedAtMs !== null && remaining > 0;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNowMs(Date.now()), POLL_MS);
    const onVisible = (): void => setNowMs(Date.now());
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [running]);

  const start = useCallback(() => {
    const now = Date.now();
    setNowMs(now);
    setRun({ key: clockKey, startedAtMs: now });
  }, [clockKey]);

  const reset = useCallback(() => setRun(null), []);

  return { remaining, running, finished: startedAtMs !== null && remaining === 0, start, reset };
}
