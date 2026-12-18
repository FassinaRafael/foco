import { useMemo, useState } from "react";
import { FocusPill } from "../components/focus/FocusPill";
import { focusStatus, remainingMs } from "../domain/focus";
import { useFocusSession } from "../lib/focusStore";
import { useExitTransition, useKeptWhileOpen } from "../lib/useExitTransition";
import { useTicker } from "../lib/useTicker";
import { formatFocusClock } from "../pages/formatters";

const MINUTE_MS = 60_000;

/** How long the pill takes to sink away (animate-pill-out). */
const PILL_OUT_MS = 180;

/**
 * The live focus session as a pill; the layout decides where it is shown (`visible`). When it
 * stops being shown (back on Hoje, or the session ended) it sinks away instead of vanishing.
 */
export function FocusPillSlot({
  visible,
  aboveTabBar,
  hasFab,
}: {
  visible: boolean;
  aboveTabBar: boolean;
  hasFab: boolean;
}) {
  const session = useFocusSession();
  const [ticking, setTicking] = useState(false);
  // The ticker only drives re-renders; the clock is read fresh, never from an idle tick.
  useTicker(ticking);
  const now = new Date();
  const status = session ? focusStatus(session, now) : null;
  // Tick only while running: paused and finished sessions need no 1 s clock.
  if (ticking !== (status === "running")) setTicking(status === "running");
  const open = visible && session !== null && status !== null;
  const leaving = useExitTransition(open, PILL_OUT_MS);
  const left = session ? remainingMs(session, now) : 0;
  const title = session?.title ?? "";
  const clock = formatFocusClock(left);
  const minutesLeft = Math.ceil(left / MINUTE_MS);
  // Memoized on its values: the kept copy below changes only when what it shows changes.
  const pill = useMemo(
    () => (open && status ? { status, title, clock, minutesLeft, aboveTabBar, hasFab } : null),
    [open, status, title, clock, minutesLeft, aboveTabBar, hasFab],
  );
  const shown = useKeptWhileOpen(open, pill);
  if (!shown || (!open && !leaving)) return null;

  return <FocusPill {...shown} to="/" leaving={leaving} />;
}
