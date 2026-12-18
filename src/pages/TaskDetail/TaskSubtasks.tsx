import { Trash2, X } from "lucide-react";
import { useState } from "react";
import { TaskList, type TaskListItem } from "../../components/tasks/TaskList";
import { Section } from "../../components/ui/Section";
import { useToast } from "../../app/toastContext";
import { useAttachments } from "../../data/hooks/useAttachments";
import { countAttachments } from "../../domain/attachments";
import {
  createTask,
  deleteTask,
  restoreTasks,
  setTaskDone,
} from "../../data/repositories/tasksRepo";
import type { Task } from "../../data/types";

export interface TaskSubtasksProps {
  task: Task;
  /** In the order they were added (`subtasksOf`). */
  subtasks: readonly Task[];
}

/** The "Subtarefas" block: tick, open (title link), remove (row action) and add. */
export function TaskSubtasks({ task, subtasks }: TaskSubtasksProps) {
  const showToast = useToast();
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const attachmentCounts = countAttachments(useAttachments() ?? [], subtasks);

  function handleAdd() {
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    void createTask({ title: trimmed, parentId: task.id, projectId: task.projectId });
    setNewTitle("");
    setAdding(false);
  }

  function cancelAdd() {
    setNewTitle("");
    setAdding(false);
  }

  async function handleRemove(id: string) {
    const snapshot = await deleteTask(id);
    if (snapshot.tasks.length === 0) return;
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
  }

  const items: TaskListItem[] = subtasks.map((item) => ({
    id: item.id,
    title: item.title,
    done: item.done,
    to: `/tarefas/${item.id}`,
    attachments: attachmentCounts.get(item.id),
    action: {
      label: `Excluir ${item.title}`,
      icon: Trash2,
      onClick: () => void handleRemove(item.id),
    },
  }));

  return (
    <Section label="Subtarefas">
      {items.length > 0 && (
        <TaskList items={items} onToggle={(id, next) => void setTaskDone(id, next)} />
      )}

      {adding ? (
        <div className="bg-surface rounded-card px-row py-1 min-h-row-min shadow-hairline flex items-center gap-1">
          <input
            type="text"
            autoFocus
            aria-label="Nova subtarefa"
            placeholder="Nome da subtarefa"
            value={newTitle}
            onChange={(event) => setNewTitle(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                handleAdd();
              } else if (event.key === "Escape") {
                event.preventDefault();
                cancelAdd();
              }
            }}
            className="flex-1 min-w-0 min-h-touch bg-transparent text-body text-primary placeholder:text-secondary focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAdd}
            disabled={newTitle.trim().length === 0}
            className="min-h-touch px-3 rounded-button text-body-strong text-accent-text hover:bg-accent-tint/60 disabled:opacity-50 cursor-pointer transition-colors"
          >
            Adicionar
          </button>
          <button
            type="button"
            aria-label="Cancelar"
            onClick={cancelAdd}
            className="size-touch -mr-1.5 rounded-button text-secondary hover:text-primary hover:bg-surface-tint inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="min-h-touch px-2.5 rounded-card text-body-strong text-accent-text hover:bg-accent-tint/60 active:scale-[0.99] inline-flex items-center justify-start transition-[transform,background-color] cursor-pointer"
        >
          + Adicionar subtarefa
        </button>
      )}
    </Section>
  );
}
