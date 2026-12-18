import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { FocusSheet } from "../components/focus/FocusSheet";
import { useEvents, useTasks } from "../data/hooks/useCollections";
import { setTaskDone, undoTaskDone, type TaskDoneResult } from "../data/repositories/tasksRepo";
import { initialFocusMinutes } from "../domain/focus";
import { focusSheetMode } from "../domain/focusLaunch";
import {
  freeTimeNow,
  freeTimeText,
  pickUpNext,
  suggestedFocusMinutes,
  upNextFocusTarget,
  upNextLabel,
  upNextReasonText,
  type UpNext,
} from "../domain/upNext";
import {
  focusActions,
  readFocusSession,
  readLastFocusMinutes,
  useFocusSession,
} from "../lib/focusStore";
import { useNow } from "../lib/useNow";
import { runViewTransition } from "../lib/viewTransition";
import { useToast } from "./toastContext";

const CONFIRM_LABELS = {
  start: "Começar foco",
  update: "Atualizar",
  replace: "Substituir foco",
} as const;

function itemId(next: UpNext): string {
  return next.kind === "event" ? next.event.id : next.task.id;
}

interface DoneNotice {
  title: string;
  taskId: string;
  result: TaskDoneResult;
}

export interface FocusNowSheetProps {
  open: boolean;
  onClose: () => void;
}

/**
 * "Focar" from Hoje or the app icon: the focus sheet opens on what to do now, with the free
 * time before the next commitment, "Já concluí" (pulls the next one) and "Agora não" (passes
 * over it for this visit only; the day stays as it is).
 */
export function FocusNowSheet({ open, onClose }: FocusNowSheetProps) {
  const tasks = useTasks();
  const events = useEvents();
  const now = useNow();
  const session = useFocusSession();
  const navigate = useNavigate();
  const showToast = useToast();
  const [skipped, setSkipped] = useState<string[]>([]);
  const [notice, setNotice] = useState<DoneNotice | null>(null);
  const [chosen, setChosen] = useState<{ key: string; minutes: number } | null>(null);
  const [wasOpen, setWasOpen] = useState(open);
  // Each visit starts over: nothing skipped, no notice, the suggested duration.
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) {
      setSkipped([]);
      setNotice(null);
      setChosen(null);
    }
  }

  const skip = useMemo(() => new Set(skipped), [skipped]);
  const loaded = tasks !== undefined && events !== undefined;
  const next = loaded ? pickUpNext(tasks, events, now, skip) : null;
  const free = loaded ? freeTimeNow(tasks, events, now) : null;
  const after =
    loaded && next ? pickUpNext(tasks, events, now, new Set([...skipped, itemId(next)])) : null;
  const target = upNextFocusTarget(next);
  const key = next ? `${next.kind}:${itemId(next)}` : "free";
  const suggested =
    suggestedFocusMinutes(next, free, now) ??
    initialFocusMinutes({ now, eventEnd: target.eventEnd, lastMinutes: readLastFocusMinutes() });
  const minutes = chosen?.key === key ? chosen.minutes : suggested;
  const mode = focusSheetMode(session, target, now) ?? "start";

  function confirm() {
    runViewTransition(() => {
      // Re-read: the session may have changed since the last render.
      const current = focusSheetMode(readFocusSession(), target, new Date());
      if (current === "update") focusActions.setDuration(minutes);
      else
        focusActions.start({
          title: target.title,
          durationMinutes: minutes,
          taskId: target.taskId,
          eventId: target.eventId,
        });
      onClose();
    });
  }

  async function markDone(taskId: string, title: string) {
    try {
      const result = await setTaskDone(taskId, true);
      setNotice({ title, taskId, result });
    } catch {
      showToast({ message: "Não foi possível concluir a tarefa." });
    }
  }

  async function undoDone(done: DoneNotice) {
    setNotice(null);
    try {
      await undoTaskDone(done.taskId, done.result);
    } catch {
      showToast({ message: "Não foi possível desfazer." });
    }
  }

  const nothingReason = skipped.length > 0 ? "Nada mais para agora" : "Nada para agora";

  return (
    <FocusSheet
      open={open && loaded}
      onClose={onClose}
      title={target.title}
      minutes={minutes}
      onMinutesChange={(value) => setChosen({ key, minutes: value })}
      onConfirm={confirm}
      confirmLabel={CONFIRM_LABELS[mode]}
      replacingTitle={mode === "replace" ? session?.title : undefined}
      suggestion={{
        reason: next ? upNextReasonText(next, now) : nothingReason,
        freeTime: freeTimeText(next, free, now) ?? undefined,
        nextUp: after ? upNextLabel(after, now) : undefined,
        onDone:
          next?.kind === "task" ? () => void markDone(next.task.id, next.task.title) : undefined,
        onSkip: next ? () => setSkipped((current) => [...current, itemId(next)]) : undefined,
        onPlanDay: next
          ? undefined
          : () => {
              onClose();
              void navigate("/planejar");
            },
        notice: notice
          ? { message: `${notice.title} concluída`, onUndo: () => void undoDone(notice) }
          : undefined,
      }}
    />
  );
}
