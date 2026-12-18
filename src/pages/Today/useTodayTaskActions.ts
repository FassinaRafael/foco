import { useState } from "react";
import { useToast } from "../../app/toastContext";
import {
  rescheduleTasks,
  restoreTaskDates,
  setTaskDone,
  undoTaskDone,
  type RescheduledTasks,
} from "../../data/repositories/tasksRepo";
import type { ISODate, Task } from "../../data/types";
import { addDaysToKey } from "../../lib/dates";

/** Hoje's task actions (complete, move between days), each with an undo toast. */
export function useTodayTaskActions(tasks: readonly Task[] | undefined, today: ISODate) {
  const showToast = useToast();
  // The toggled row leaves its list at once: say where it went.
  const [announcement, setAnnouncement] = useState("");

  function undoAction(undo: () => Promise<void>) {
    return async () => {
      try {
        await undo();
      } catch {
        showToast({ message: "Não foi possível desfazer." });
      }
    };
  }

  async function toggle(taskId: string, done: boolean) {
    const title = tasks?.find((task) => task.id === taskId)?.title ?? "Tarefa";
    // Completing speaks through the toast (also a live region); say it only once.
    setAnnouncement(done ? "" : `${title} reaberta.`);
    try {
      const result = await setTaskDone(taskId, done);
      if (!done) return;
      // A mistaken tap on a row that just left the list needs a way back.
      showToast({
        message: `${title} concluída. Está em Concluídas hoje.`,
        actionLabel: "Desfazer",
        undoneMessage: "Tarefa reaberta",
        onAction: undoAction(() => undoTaskDone(taskId, result)),
      });
    } catch {
      showToast({ message: "Não foi possível salvar a tarefa." });
    }
  }

  async function moveTo(ids: readonly string[], dueDate: ISODate, message: string) {
    let snapshot: RescheduledTasks;
    try {
      snapshot = await rescheduleTasks(ids, dueDate);
    } catch {
      showToast({ message: "Não foi possível mudar a data." });
      return;
    }
    showToast({
      message,
      actionLabel: "Desfazer",
      onAction: undoAction(() => restoreTaskDates(snapshot)),
    });
  }

  return {
    announcement,
    toggle: (taskId: string, done: boolean) => void toggle(taskId, done),
    postpone: (taskId: string) =>
      void moveTo([taskId], addDaysToKey(today, 1), "Tarefa adiada para amanhã."),
    moveToToday: (ids: readonly string[]) =>
      void moveTo(
        ids,
        today,
        ids.length === 1 ? "Tarefa movida para hoje." : `${ids.length} tarefas movidas para hoje.`,
      ),
  };
}
