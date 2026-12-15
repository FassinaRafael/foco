import { useState } from "react";
import { FocusPill } from "../components/focus/FocusPill";
import { focusStatus, remainingMs } from "../domain/focus";
import { useFocusSession } from "../lib/focusStore";
import { useTicker } from "../lib/useTicker";
import { formatFocusClock } from "../pages/formatters";

const MINUTE_MS = 60_000;

/** The live focus session as a pill; the layout decides where it is shown. */
export function FocusPillSlot({ aboveTabBar, hasFab }: { aboveTabBar: boolean; hasFab: boolean }) {
  const session = useFocusSession();
  const [ticking, setTicking] = useState(false);
  // The ticker only drives re-renders; the clock is read fresh, never from an idle tick.
  useTicker(ticking);
  const now = new Date();
  const status = session ? focusStatus(session, now) : null;
  // Tick only while running: paused and finished sessions need no 1 s clock.
  if (ticking !== (status === "running")) setTicking(status === "running");
  if (!session || !status) return null;

  const left = remainingMs(session, now);
  return (
    <FocusPill
      status={status}
      title={session.title}
      clock={formatFocusClock(left)}
      minutesLeft={Math.ceil(left / MINUTE_MS)}
      to="/"
      aboveTabBar={aboveTabBar}
      hasFab={hasFab}
    />
  );
}
