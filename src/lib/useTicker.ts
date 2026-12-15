import { useEffect, useState } from "react";

/**
 * Current time, ticking every second only while `active` and the page is visible.
 * Coming back to the foreground recalculates right away.
 */
export function useTicker(active: boolean): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    const stop = () => {
      if (interval !== undefined) clearInterval(interval);
      interval = undefined;
    };
    const sync = () => {
      stop();
      if (document.visibilityState !== "visible") return;
      setNow(new Date());
      if (active) interval = setInterval(() => setNow(new Date()), 1000);
    };

    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [active]);

  return now;
}
