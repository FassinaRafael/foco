import { useEffect, useRef, useState } from "react";
import { useToast } from "../../app/toastContext";
import { FocusSheet } from "../../components/focus/FocusSheet";
import { UpNextCard } from "../../components/focus/UpNextCard";
import { setTaskDone } from "../../data/repositories/tasksRepo";
import type { CalendarEvent, Task } from "../../data/types";
import { localParts } from "../../domain/events";
import {
  focusStatus,
  initialFocusMinutes,
  remainingMs,
  type FocusStatus,
} from "../../domain/focus";
import { pickUpNext, type UpNext } from "../../domain/upNext";
import { focusActions, readLastFocusMinutes, useFocusSession } from "../../lib/focusStore";
import { useTicker } from "../../lib/useTicker";
import { runViewTransition } from "../../lib/viewTransition";
import { formatFocusClock } from "../formatters";

const CLOCK_TRANSITION = "focus-clock";
const MINUTE_MS = 60_000;

export interface UpNextSectionProps {
  tasks: Task[];
  events: CalendarEvent[];
  now: Date;
}

function contextLabel(next: UpNext): string {
  if (next.kind === "event") {
    if (next.ongoing && next.event.end) return `Agora · até ${localParts(next.event.end).time}`;
    return localParts(next.event.start).time;
  }
  if (next.overdue) return "Atrasada";
  return next.task.dueTime ?? "Tarefa de hoje";
}

function upNextTitle(next: UpNext): string {
  return next.kind === "event" ? next.event.title : next.task.title;
}

/** Hoje → the suggested next item, or the live focus session with its sheet. */
export function UpNextSection({ tasks, events, now }: UpNextSectionProps) {
  const showToast = useToast();
  const session = useFocusSession();
  const [ticking, setTicking] = useState(false);
  const tick = useTicker(ticking);
  const clockNow = tick > now ? tick : now;
  const status: FocusStatus | null = session ? focusStatus(session, clockNow) : null;
  // Tick only while running: paused and finished sessions need no 1 s clock.
  if (ticking !== (status === "running")) setTicking(status === "running");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetMinutes, setSheetMinutes] = useState(25);
  const previousStatus = useRef<FocusStatus | null>(null);

  useEffect(() => {
    if (status === "finished" && previousStatus.current === "running") {
      navigator.vibrate?.(200);
    }
    previousStatus.current = status;
  }, [status]);

  const next = session ? null : pickUpNext(tasks, events, now);
  if (!session && !next) return null;

  const sheetTitle = session ? session.title : next ? upNextTitle(next) : "";

  function openSheet(minutes: number) {
    setSheetMinutes(minutes);
    runViewTransition(() => setSheetOpen(true));
  }

  function closeSheet() {
    runViewTransition(() => setSheetOpen(false));
  }

  function confirm() {
    runViewTransition(() => {
      if (session) {
        focusActions.setDuration(sheetMinutes);
      } else if (next) {
        focusActions.start({
          title: upNextTitle(next),
          durationMinutes: sheetMinutes,
          ...(next.kind === "task" ? { taskId: next.task.id } : { eventId: next.event.id }),
        });
      }
      setSheetOpen(false);
    });
  }

  async function completeTask(taskId: string | undefined) {
    try {
      if (taskId) await setTaskDone(taskId, true);
      focusActions.stop();
    } catch {
      showToast({ message: "Não foi possível concluir a tarefa." });
    }
  }

  function focusNext(target: UpNext) {
    const ongoingEnd = target.kind === "event" && target.ongoing ? target.event.end : undefined;
    openSheet(
      initialFocusMinutes({
        now: new Date(),
        eventEnd: ongoingEnd,
        lastMinutes: readLastFocusMinutes(),
      }),
    );
  }

  let card;
  if (!session || !status) {
    card = next ? (
      <UpNextCard
        state="idle"
        title={upNextTitle(next)}
        contextLabel={contextLabel(next)}
        onFocus={() => focusNext(next)}
      />
    ) : null;
  } else if (status === "finished") {
    const task = session.taskId ? tasks.find((item) => item.id === session.taskId) : undefined;
    card = (
      <UpNextCard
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
        state={status}
        title={session.title}
        clock={formatFocusClock(left)}
        progress={1 - left / (session.durationMinutes * MINUTE_MS)}
        onToggle={() => (status === "paused" ? focusActions.resume() : focusActions.pause())}
        onStop={() => focusActions.stop()}
        onOpen={() => openSheet(session.durationMinutes)}
        clockTransitionName={sheetOpen ? undefined : CLOCK_TRANSITION}
      />
    );
  }

  return (
    <>
      {card}
      <FocusSheet
        open={sheetOpen}
        onClose={closeSheet}
        title={sheetTitle}
        minutes={sheetMinutes}
        onMinutesChange={setSheetMinutes}
        onConfirm={confirm}
        confirmLabel={session ? "Atualizar" : "Começar foco"}
      />
    </>
  );
}
