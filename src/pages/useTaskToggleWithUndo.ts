import { useToast } from "../app/toastContext";
import { setTaskDone, undoTaskDone } from "../data/repositories/tasksRepo";
import type { Task } from "../data/types";

/** Marks a task done or not (Agenda, project detail), with an undo toast (same rules as Hoje). */
export function useTaskToggleWithUndo(tasks: readonly Task[] | undefined) {
  const showToast = useToast();

  async function toggle(taskId: string, done: boolean) {
    const title = tasks?.find((task) => task.id === taskId)?.title ?? "Tarefa";
    try {
      const result = await setTaskDone(taskId, done);
      if (!done) return;
      showToast({
        message: `${title} concluída.`,
        actionLabel: "Desfazer",
        undoneMessage: "Tarefa reaberta",
        onAction: async () => {
          try {
            await undoTaskDone(taskId, result);
          } catch {
            showToast({ message: "Não foi possível desfazer." });
          }
        },
      });
    } catch {
      showToast({ message: "Não foi possível salvar a tarefa." });
    }
  }

  return (taskId: string, done: boolean) => void toggle(taskId, done);
}
