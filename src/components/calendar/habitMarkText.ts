/** A calendar block reserved for a habit: still to do, or done on its day. */
export type HabitMarkState = "pending" | "done";

/** Suffix for a block's aria-label (", hábito" / ", hábito feito"); empty without a habit. */
export function habitMarkAria(state: HabitMarkState | undefined): string {
  if (!state) return "";
  return state === "done" ? ", hábito feito" : ", hábito";
}
