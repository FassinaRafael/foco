import { Check, Flame } from "lucide-react";
import type { HabitMarkState } from "./habitMarkText";

/** Small icon before a block's title: a flame for a habit, a check once it's done. */
export function HabitMark({ state, size = 13 }: { state: HabitMarkState; size?: number }) {
  const Icon = state === "done" ? Check : Flame;
  return (
    <Icon
      size={size}
      strokeWidth={state === "done" ? 2.25 : 1.75}
      className="inline-block align-[-0.125em] mr-1 shrink-0"
      aria-hidden="true"
    />
  );
}
