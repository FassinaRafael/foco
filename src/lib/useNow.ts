import { useEffect, useState } from "react";
import type { ISODate } from "../data/types";
import { toDateKey } from "./dates";

/**
 * Current time, refreshed at each full minute and when the app comes back to
 * the foreground, so "today" follows midnight while the PWA stays open.
 */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const current = new Date();
      const msToNextMinute = 60_000 - (current.getSeconds() * 1000 + current.getMilliseconds());
      timeout = setTimeout(() => {
        setNow(new Date());
        schedule();
      }, msToNextMinute);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") setNow(new Date());
    };

    schedule();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timeout);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return now;
}

/** Local date key of today ("2026-12-14"), following midnight. */
export function useToday(): ISODate {
  return toDateKey(useNow());
}
