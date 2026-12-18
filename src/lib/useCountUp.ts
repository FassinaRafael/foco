import { useEffect, useState } from "react";

function allowsMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  if (typeof window.requestAnimationFrame !== "function") return false;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export interface CountUpOptions {
  /** Counting time, ms (a moment: DESIGN.md §5). */
  duration?: number;
  /** Wait before counting, ms, so the number moves with its card. */
  delay?: number;
  /** False shows `target` at once (the Painel after its first open of the day). */
  enabled?: boolean;
}

/**
 * Counts from 0 up to `target` once, when the component first shows (ease-out). Later changes
 * show at once. Without matchMedia/requestAnimationFrame, or with reduced motion, it returns
 * `target` straight away.
 */
export function useCountUp(
  target: number,
  { duration = 520, delay = 240, enabled = true }: CountUpOptions = {},
) {
  const [counting] = useState(() => enabled && target > 0 && allowsMotion());
  const [fraction, setFraction] = useState(counting ? 0 : 1);

  useEffect(() => {
    if (!counting) return;
    const startedAt = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - startedAt - delay) / duration));
      setFraction(1 - (1 - progress) ** 3);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [counting, delay, duration]);

  return fraction >= 1 ? target : Math.round(target * fraction);
}
