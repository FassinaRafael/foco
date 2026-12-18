import { useEffect, useRef, useState } from "react";
import { useFocusLauncher } from "../../app/focusLauncherContext";
import { UpNextCard } from "../../components/focus/UpNextCard";
import type { CalendarEvent, Task } from "../../data/types";
import { localParts } from "../../domain/events";
import { focusStatus, remainingMs, type FocusStatus } from "../../domain/focus";
import { pickUpNext, type UpNext } from "../../domain/upNext";
import { focusActions, useFocusSession } from "../../lib/focusStore";
import { useTicker } from "../../lib/useTicker";
import { formatFocusClock } from "../formatters";

const CLOCK_TRANSITION = "focus-clock";
const MINUTE_MS = 60_000;

export interface UpNextSectionProps {
  tasks: Task[];
  events: CalendarEvent[];
  now: Date;
  /** Drawn inside Hoje's day card (no card of its own). */
  embedded?: boolean;
}

function contextLabel(next: UpNext): string {
  if (next.kind === "event") {
    if (next.ongoing && next.event.end) return `Agora · até ${localParts(next.event.end).time}`;
    return localParts(next.event.start).time;
  }
  if (next.overdue) return "Atrasada";
  if (next.reason === "slot") return `Agora · ${next.task.dueTime}`;
  return next.task.dueTime ?? "Tarefa de hoje";
}

function upNextTitle(next: UpNext): string {
  return next.kind === "event" ? next.event.title : next.task.title;
}

/** Hoje → the suggested next item, or the live focus session with its sheet. */
export function UpNextSection({ tasks, events, now, embedded }: UpNextSectionProps) {
  const { focusNow, adjustFocus, sheetOpen, canCompleteFocusTask, completeFocusTask, celebration } =
    useFocusLauncher();
  const session = useFocusSession();
  const [ticking, setTicking] = useState(false);
  const tick = useTicker(ticking);
  const clockNow = tick > now ? tick : now;
  const status: FocusStatus | null = session ? focusStatus(session, clockNow) : null;
  // Tick only while running: paused and finished sessions need no 1 s clock.
  if (ticking !== (status === "running")) setTicking(status === "running");
  const previousStatus = useRef<FocusStatus | null>(null);

  useEffect(() => {
    if (status === "finished" && previousStatus.current === "running") {
      navigator.vibrate?.(200);
    }
    previousStatus.current = status;
  }, [status]);

  const next = session ? null : pickUpNext(tasks, events, now);
  if (!session && celebration) {
    return <UpNextCard embedded={embedded} state="completed" title={celebration.title} />;
  }
  if (!session && !next) return null;

  let card;
  if (!session || !status) {
    card = next ? (
      <UpNextCard
        embedded={embedded}
        state="idle"
        title={upNextTitle(next)}
        contextLabel={contextLabel(next)}
        onFocus={focusNow}
      />
    ) : null;
  } else if (status === "finished") {
    card = (
      <UpNextCard
        embedded={embedded}
        state="finished"
        title={session.title}
        canCompleteTask={canCompleteFocusTask}
        onCompleteTask={completeFocusTask}
        onExtend={() => focusActions.extend(5)}
        onDismiss={() => focusActions.stop()}
      />
    );
  } else {
    const left = remainingMs(session, clockNow);
    card = (
      <UpNextCard
        embedded={embedded}
        state={status}
        title={session.title}
        clock={formatFocusClock(left)}
        progress={1 - left / (session.durationMinutes * MINUTE_MS)}
        onToggle={() => (status === "paused" ? focusActions.resume() : focusActions.pause())}
        onStop={() => focusActions.stop()}
        onOpen={adjustFocus}
        onComplete={canCompleteFocusTask ? completeFocusTask : undefined}
        clockTransitionName={sheetOpen ? undefined : CLOCK_TRANSITION}
      />
    );
  }

  return card;
}
