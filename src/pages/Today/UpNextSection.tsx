import { useEffect, useRef, useState } from "react";
import { useFocusLauncher } from "../../app/focusLauncherContext";
import { useToast } from "../../app/toastContext";
import { UpNextCard } from "../../components/focus/UpNextCard";
import { setTaskDone } from "../../data/repositories/tasksRepo";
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
  const showToast = useToast();
  const { focusNow, adjustFocus, sheetOpen } = useFocusLauncher();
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
  if (!session && !next) return null;

  async function completeTask(taskId: string | undefined) {
    try {
      if (taskId) await setTaskDone(taskId, true);
      focusActions.stop();
    } catch {
      showToast({ message: "Não foi possível concluir a tarefa." });
    }
  }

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
    const task = session.taskId ? tasks.find((item) => item.id === session.taskId) : undefined;
    card = (
      <UpNextCard
        embedded={embedded}
        state="finished"
        title={session.title}
        canCompleteTask={Boolean(task && !task.done)}
        onCompleteTask={() => void completeTask(task?.id)}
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
        clockTransitionName={sheetOpen ? undefined : CLOCK_TRANSITION}
      />
    );
  }

  return card;
}
