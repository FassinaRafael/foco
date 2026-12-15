import { Calendar, Flag, Folder, Repeat, X } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { RepeatPicker } from "../../components/tasks/RepeatPicker";
import { TaskList, type TaskListItem } from "../../components/tasks/TaskList";
import { TaskPropertyRow } from "../../components/tasks/TaskPropertyRow";
import { BackHeader } from "../../components/ui/BackHeader";
import { Card } from "../../components/ui/Card";
import { Checkbox } from "../../components/ui/Checkbox";
import { Section } from "../../components/ui/Section";
import { Tag } from "../../components/ui/Tag";
import {
  createTask,
  deleteTask,
  restoreTasks,
  setTaskDone,
  updateTask,
} from "../../data/repositories/tasksRepo";
import type { Area, Project, RepeatRule, Task, TaskPriority } from "../../data/types";
import { fromDateKey } from "../../lib/dates";
import { useToday } from "../../lib/useNow";
import { useToast } from "../../app/toastContext";
import { PRIORITY_LABELS, formatRepeatRule, formatShortDate } from "../formatters";
import { TaskFocusButton } from "./TaskFocusButton";

const PRIORITY_ORDER: TaskPriority[] = ["low", "medium", "high"];

export interface TaskEditorProps {
  task: Task;
  subtasks: readonly Task[];
  projects: readonly Project[];
  areas: readonly Area[];
}

/** Text fields keep a local draft; the other fields read the live task and save on change. */
export function TaskEditor({ task, subtasks, projects, areas }: TaskEditorProps) {
  const navigate = useNavigate();
  const showToast = useToast();
  const today = useToday();
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes ?? "");
  const [addingSubtask, setAddingSubtask] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [repeatOpen, setRepeatOpen] = useState(false);

  const { done, priority, projectId } = task;
  const dueDate = task.dueDate ?? "";
  const dueTime = task.dueTime ?? "";
  const activeProjects = projects.filter((project) => project.status === "active");
  const project = projectId ? projects.find((item) => item.id === projectId) : undefined;

  const isOverdue = Boolean(dueDate && dueDate < today && !done);
  const isDueToday = Boolean(dueDate && dueDate === today && !done);

  function cycleProject() {
    if (activeProjects.length === 0) return;
    const idx = projectId ? activeProjects.findIndex((item) => item.id === projectId) : -1;
    void updateTask(task.id, { projectId: activeProjects[idx + 1]?.id });
  }

  function cyclePriority() {
    const idx = PRIORITY_ORDER.indexOf(priority);
    void updateTask(task.id, {
      priority: PRIORITY_ORDER[(idx + 1) % PRIORITY_ORDER.length] ?? "medium",
    });
  }

  /** "" removes the date; the time goes with it (a time without a date means nothing). */
  function handleDueDateChange(value: string) {
    void updateTask(task.id, value ? { dueDate: value } : { dueDate: "", dueTime: "" });
  }

  function handleRepeatChange(repeat: RepeatRule | undefined) {
    // A repetition counts from the due date: a task without one starts today.
    void updateTask(task.id, repeat && !dueDate ? { repeat, dueDate: today } : { repeat });
  }

  function handleAddSubtask() {
    const trimmed = newSubtaskTitle.trim();
    if (!trimmed) return;
    void createTask({ title: trimmed, parentId: task.id, projectId });
    setNewSubtaskTitle("");
    setAddingSubtask(false);
  }

  async function handleDelete() {
    const snapshot = await deleteTask(task.id);
    showToast({
      message: "Tarefa excluída.",
      actionLabel: "Desfazer",
      onAction: async () => {
        try {
          await restoreTasks(snapshot);
        } catch {
          showToast({ message: "Não foi possível desfazer." });
        }
      },
    });
    navigate(-1);
  }

  const subtaskItems: TaskListItem[] = subtasks.map((item) => ({
    id: item.id,
    title: item.title,
    done: item.done,
  }));

  const dateText = dueDate
    ? dueDate === today
      ? dueTime
        ? `Hoje, ${dueTime}`
        : "Hoje"
      : dueTime
        ? `${formatShortDate(dueDate)}, ${dueTime}`
        : formatShortDate(dueDate)
    : "Sem data";

  return (
    <div className="flex flex-1 flex-col gap-section">
      <BackHeader onBack={() => navigate(-1)} backLabel="Voltar" />

      <Card className="flex items-center gap-3">
        <Checkbox
          checked={done}
          onChange={(next) => void setTaskDone(task.id, next)}
          shape="square"
          label={done ? `Desmarcar ${title}` : `Concluir ${title}`}
        />
        <label className="flex-1 min-w-0">
          <span className="sr-only">Título da tarefa</span>
          <input
            type="text"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              void updateTask(task.id, { title: event.target.value });
            }}
            className={[
              "w-full border-0 bg-transparent p-0 text-heading focus:outline-none",
              done ? "text-secondary line-through" : "text-primary",
            ].join(" ")}
          />
        </label>
      </Card>

      <TaskFocusButton task={task} />

      <Section ariaLabel="Propriedades da tarefa">
        <TaskPropertyRow icon={Calendar} label="Data">
          <div className="flex items-center gap-2">
            {(isOverdue || isDueToday) && (
              <Tag tone="urgent">{isOverdue ? "atrasada" : "vence hoje"}</Tag>
            )}
            <span className="text-body-strong text-primary">{dateText}</span>
            <input
              type="date"
              aria-label="Alterar data"
              value={dueDate}
              onChange={(event) => handleDueDateChange(event.target.value)}
              className="w-8 bg-transparent text-secondary text-label focus:outline-none cursor-pointer"
            />
            {dueDate && (
              <button
                type="button"
                aria-label="Remover data"
                onClick={() => handleDueDateChange("")}
                className="size-touch -mr-2.5 rounded-button text-secondary hover:text-primary hover:bg-surface-tint active:scale-95 inline-flex items-center justify-center transition-[transform,background-color,color] cursor-pointer"
              >
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            )}
          </div>
        </TaskPropertyRow>

        <TaskPropertyRow icon={Folder} label="Projeto" onClick={cycleProject}>
          {project ? (
            <span className="flex items-center gap-2">
              <span className="text-body-strong text-primary">{project.name}</span>
              <Tag tone="project">
                {areas.find((area) => area.id === project.area)?.name ?? "Sem área"}
              </Tag>
            </span>
          ) : (
            <span className="text-body text-secondary">Nenhum</span>
          )}
        </TaskPropertyRow>

        <TaskPropertyRow icon={Flag} label="Prioridade" onClick={cyclePriority}>
          <span className="text-body-strong text-primary">{PRIORITY_LABELS[priority]}</span>
        </TaskPropertyRow>

        <TaskPropertyRow icon={Repeat} label="Repetir" onClick={() => setRepeatOpen(true)}>
          <span
            className={task.repeat ? "text-body-strong text-primary" : "text-body text-secondary"}
          >
            {formatRepeatRule(task.repeat)}
          </span>
        </TaskPropertyRow>

        {dueDate && (
          <div className="bg-surface rounded-card px-row py-2.5 min-h-row-min shadow-hairline flex items-center justify-between gap-3">
            <span className="text-body text-secondary">Horário</span>
            <input
              type="time"
              aria-label="Horário da tarefa"
              value={dueTime}
              onChange={(event) => void updateTask(task.id, { dueTime: event.target.value })}
              className="bg-surface-tint text-primary text-label rounded-tag px-2 py-1 border-0 focus:outline-none"
            />
          </div>
        )}
      </Section>

      <Section label="Subtarefas">
        {subtaskItems.length > 0 && (
          <TaskList items={subtaskItems} onToggle={(id, next) => void setTaskDone(id, next)} />
        )}

        {addingSubtask ? (
          <div className="bg-surface rounded-card px-row py-2 shadow-hairline flex items-center gap-2">
            <input
              type="text"
              aria-label="Nova subtarefa"
              placeholder="Nome da subtarefa"
              value={newSubtaskTitle}
              onChange={(event) => setNewSubtaskTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleAddSubtask();
                }
              }}
              className="flex-1 bg-transparent text-body text-primary placeholder:text-secondary focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddSubtask}
              className="min-h-touch px-3 text-body-strong text-accent-text cursor-pointer"
            >
              Adicionar
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAddingSubtask(true)}
            className="min-h-touch px-2.5 rounded-card text-body-strong text-accent-text hover:bg-accent-tint/60 active:scale-[0.99] inline-flex items-center justify-start transition-[transform,background-color] cursor-pointer"
          >
            + Adicionar subtarefa
          </button>
        )}
      </Section>

      <section aria-labelledby="task-notes-heading" className="flex flex-col gap-2">
        <h2 id="task-notes-heading" className="text-label text-secondary pl-1">
          Notas
        </h2>
        <Card>
          <label className="block">
            <span className="sr-only">Anotações da tarefa</span>
            <textarea
              rows={3}
              value={notes}
              onChange={(event) => {
                setNotes(event.target.value);
                void updateTask(task.id, { notes: event.target.value });
              }}
              placeholder="Adicionar anotações…"
              className="w-full border-0 bg-transparent p-0 text-body text-primary placeholder:text-secondary focus:outline-none resize-none"
            />
          </label>
        </Card>
      </section>

      <div className="pt-2 flex justify-center">
        <button
          type="button"
          onClick={() => void handleDelete()}
          className="min-h-touch px-4 rounded-button text-body-strong text-secondary hover:bg-surface-tint active:scale-[0.98] inline-flex items-center justify-center transition-[transform,background-color] cursor-pointer"
        >
          Excluir tarefa
        </button>
      </div>

      <RepeatPicker
        open={repeatOpen}
        onClose={() => setRepeatOpen(false)}
        value={task.repeat}
        defaultWeekday={fromDateKey(dueDate || today).getDay()}
        onApply={handleRepeatChange}
        hint={dueDate ? undefined : "Sem data: a repetição começa hoje."}
      />
    </div>
  );
}
