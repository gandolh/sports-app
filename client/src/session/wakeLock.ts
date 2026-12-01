import { useEffect } from "react";

interface WakeLockSentinelLike {
  readonly released: boolean;
  release(): Promise<void>;
}

interface WakeLockLike {
  request(type: "screen"): Promise<WakeLockSentinelLike>;
}

function readWakeLock(): WakeLockLike | null {
  try {
    const nav = globalThis.navigator as (Navigator & { wakeLock?: WakeLockLike }) | undefined;
    const lock = nav?.wakeLock;
    return lock && typeof lock.request === "function" ? lock : null;
  } catch {
    return null;
  }
}

/** Whether this browser can hold a screen lock at all. Safari cannot. */
export function isScreenLockSupported(): boolean {
  return readWakeLock() !== null;
}

export function useScreenAwake(active: boolean): void {
  useEffect(() => {
    const wakeLock = readWakeLock();
    if (!wakeLock || !active) return;

    let cancelled = false;
    let sentinel: WakeLockSentinelLike | null = null;

    const acquire = async (): Promise<void> => {
      if (document.visibilityState !== "visible") return;
      if (sentinel !== null && !sentinel.released) return;
      try {
        const next = await wakeLock.request("screen");
        if (cancelled) {
          void next.release().catch(() => {});
          return;
        }
        sentinel = next;
      } catch {
        // Unsupported, denied, or the document went hidden mid-request. The
        // session is unaffected; there is nothing to report.
      }
    };

    void acquire();
    const onVisibility = (): void => {
      if (document.visibilityState === "visible") void acquire();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      if (sentinel !== null && !sentinel.released) void sentinel.release().catch(() => {});
    };
  }, [active]);
}
