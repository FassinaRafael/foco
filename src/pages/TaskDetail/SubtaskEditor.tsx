import { ListChecks } from "lucide-react";
import { Link } from "react-router";
import { BackHeader } from "../../components/ui/BackHeader";
import { Button } from "../../components/ui/Button";
import { useToast } from "../../app/toastContext";
import { deleteTask, restoreTasks } from "../../data/repositories/tasksRepo";
import type { Task } from "../../data/types";
import { TaskAttachments } from "./TaskAttachments";
import { TaskNotesCard } from "./TaskNotesCard";
import { TaskTitleCard } from "./TaskTitleCard";
import { useTaskBack } from "./useTaskBack";

export interface SubtaskEditorProps {
  task: Task;
  /** The task it belongs to; undefined if it is gone. */
  parent: Task | undefined;
}

/**
 * A subtask opened on its own: title, notes, the way back to its task and delete.
 * Date, time, project, priority and repetition belong to the parent task (subtasks never
 * show in Hoje, Agenda or Projetos), so they are not offered here.
 */
export function SubtaskEditor({ task, parent }: SubtaskEditorProps) {
  const showToast = useToast();
  const parentPath = parent ? `/tarefas/${parent.id}` : "/";
  const goBack = useTaskBack(parentPath);

  async function handleDelete() {
    const snapshot = await deleteTask(task.id);
    showToast({
      message: "Subtarefa excluída.",
      actionLabel: "Desfazer",
      undoneMessage: "Subtarefa de volta",
      onAction: async () => {
        try {
          await restoreTasks(snapshot);
        } catch {
          showToast({ message: "Não foi possível desfazer." });
        }
      },
    });
    goBack();
  }

  return (
    <div className="flex flex-1 flex-col gap-section">
      <BackHeader onBack={goBack} backLabel="Voltar" />

      <TaskTitleCard task={task} fieldLabel="Título da subtarefa" />

      {parent && (
        <Link
          to={parentPath}
          className="bg-surface rounded-card px-row py-2.5 min-h-row-min shadow-hairline flex items-center gap-3 hover:bg-surface/80 active:scale-[0.99] transition-[transform,background-color]"
        >
          <ListChecks
            size={20}
            strokeWidth={1.75}
            className="text-secondary shrink-0"
            aria-hidden="true"
          />
          <span className="flex min-w-0 flex-col">
            <span className="text-label text-secondary">Subtarefa de</span>
            <span className="text-body-strong text-primary break-words">{parent.title}</span>
          </span>
        </Link>
      )}

      <TaskAttachments taskId={task.id} />

      <TaskNotesCard task={task} />

      <div className="pt-2 flex justify-center">
        <Button variant="danger-text" onClick={() => void handleDelete()}>
          Excluir subtarefa
        </Button>
      </div>
    </div>
  );
}
