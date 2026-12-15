import { Calendar, Flag, Folder, ListChecks, Repeat } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { TaskList, type TaskListItem } from "../../components/tasks/TaskList";
import { BackHeader } from "../../components/ui/BackHeader";
import { Card } from "../../components/ui/Card";
import { Checkbox } from "../../components/ui/Checkbox";
import { EmptyState } from "../../components/ui/EmptyState";
import { Section } from "../../components/ui/Section";
import { Tag } from "../../components/ui/Tag";
import { useProjects, useTasks } from "../../data/hooks/useCollections";
import { useTask } from "../../data/hooks/useEntity";
import {
  createTask,
  deleteTask,
  restoreTasks,
  setTaskDone,
  updateTask,
} from "../../data/repositories/tasksRepo";
import type { Project, Task, TaskPriority } from "../../data/types";
import { useToday } from "../../lib/useNow";
import { useToast } from "../../app/toastContext";
import { AREA_LABELS, PRIORITY_LABELS, formatRepeatRule, formatShortDate } from "../formatters";

const PRIORITY_ORDER: TaskPriority[] = ["low", "medium", "high"];

export function TaskDetailPage() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const task = useTask(taskId);
  const tasks = useTasks();
  const projects = useProjects();

  if (task === undefined || !tasks || !projects) return null;

  if (!task) {
    return (
      <div className="flex flex-1 flex-col gap-section">
        <BackHeader backTo="/" backLabel="Voltar para Hoje" />
        <EmptyState
          icon={ListChecks}
          message="Tarefa não encontrada."
          actionLabel="Voltar para Hoje"
          onAction={() => navigate("/")}
        />
      </div>
    );
  }

  return (
    <TaskEditor
      key={task.id}
      task={task}
      subtasks={tasks.filter((item) => item.parentId === task.id)}
      projects={projects}
    />
  );
}

interface TaskEditorProps {
  task: Task;
  subtasks: readonly Task[];
  projects: readonly Project[];
}

/** Text fields keep a local draft; the other fields read the live task and save on change. */
function TaskEditor({ task, subtasks, projects }: TaskEditorProps) {
  const navigate = useNavigate();
  const showToast = useToast();
  const today = useToday();
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes ?? "");
  const [addingSubtask, setAddingSubtask] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");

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

      <Section ariaLabel="Propriedades da tarefa">
        <div className="bg-surface rounded-card px-row py-2.5 min-h-row-min flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Calendar
              size={20}
              strokeWidth={1.75}
              className="text-secondary shrink-0"
              aria-hidden="true"
            />
            <span className="text-body text-secondary">Data</span>
          </div>
          <div className="flex items-center gap-2">
            {(isOverdue || isDueToday) && (
              <Tag tone="urgent">{isOverdue ? "atrasada" : "vence hoje"}</Tag>
            )}
            <span className="text-body-strong text-primary">{dateText}</span>
            <input
              type="date"
              aria-label="Alterar data"
              value={dueDate}
              onChange={(event) => void updateTask(task.id, { dueDate: event.target.value })}
              className="w-8 bg-transparent text-secondary text-label focus:outline-none cursor-pointer"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={cycleProject}
          className="bg-surface rounded-card px-row py-2.5 min-h-row-min w-full flex items-center justify-between gap-3 text-left hover:bg-surface/80 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <Folder
              size={20}
              strokeWidth={1.75}
              className="text-secondary shrink-0"
              aria-hidden="true"
            />
            <span className="text-body text-secondary">Projeto</span>
          </div>
          {project ? (
            <div className="flex items-center gap-2">
              <span className="text-body-strong text-primary">{project.name}</span>
              <Tag tone="project">{AREA_LABELS[project.area]}</Tag>
            </div>
          ) : (
            <span className="text-body text-secondary">Nenhum</span>
          )}
        </button>

        <button
          type="button"
          onClick={cyclePriority}
          className="bg-surface rounded-card px-row py-2.5 min-h-row-min w-full flex items-center justify-between gap-3 text-left hover:bg-surface/80 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <Flag
              size={20}
              strokeWidth={1.75}
              className="text-secondary shrink-0"
              aria-hidden="true"
            />
            <span className="text-body text-secondary">Prioridade</span>
          </div>
          <span className="text-body-strong text-primary">{PRIORITY_LABELS[priority]}</span>
        </button>

        <div className="bg-surface rounded-card px-row py-2.5 min-h-row-min flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Repeat
              size={20}
              strokeWidth={1.75}
              className="text-secondary shrink-0"
              aria-hidden="true"
            />
            <span className="text-body text-secondary">Repetir</span>
          </div>
          <span className="text-body text-secondary">{formatRepeatRule(task.repeat)}</span>
        </div>

        {dueDate && (
          <div className="bg-surface rounded-card px-row py-2.5 min-h-row-min flex items-center justify-between gap-3">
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
          <div className="bg-surface rounded-card px-row py-2 flex items-center gap-2">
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
              className="min-h-touch px-3 text-body-strong text-accent-pressed cursor-pointer"
            >
              Adicionar
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAddingSubtask(true)}
            className="min-h-touch px-2.5 rounded-card text-body-strong text-accent-pressed hover:bg-accent-tint/60 inline-flex items-center justify-start transition-colors cursor-pointer"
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
          className="min-h-touch px-4 rounded-button text-body-strong text-secondary hover:bg-surface-tint inline-flex items-center justify-center transition-colors cursor-pointer"
        >
          Excluir tarefa
        </button>
      </div>
    </div>
  );
}
