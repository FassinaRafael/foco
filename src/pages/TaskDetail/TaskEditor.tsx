import { Bell, Calendar, Clock, Flag, Folder, Repeat, Rows3, X } from "lucide-react";
import { useState } from "react";
import { RepeatPicker } from "../../components/tasks/RepeatPicker";
import { TaskPropertyRow } from "../../components/tasks/TaskPropertyRow";
import { BackHeader } from "../../components/ui/BackHeader";
import { Button } from "../../components/ui/Button";
import { Section } from "../../components/ui/Section";
import { Tag } from "../../components/ui/Tag";
import { deleteTask, restoreTasks, updateTask } from "../../data/repositories/tasksRepo";
import type { Area, Project, RepeatRule, Task, TaskPriority } from "../../data/types";
import { validSectionId } from "../../domain/projectSections";
import { formatRemindBefore, nextRemindBefore } from "../../domain/taskReminders";
import { areNotificationsEnabled } from "../../data/reminderSync";
import { fromDateKey } from "../../lib/dates";
import { useToday } from "../../lib/useNow";
import { useToast } from "../../app/toastContext";
import { PRIORITY_LABELS, formatRepeatRule, formatShortDate } from "../formatters";
import { TaskFocusButton } from "./TaskFocusButton";
import { TaskNoteLink } from "./TaskNoteLink";
import { TaskAttachments } from "./TaskAttachments";
import { TaskNotesCard } from "./TaskNotesCard";
import { TaskSubtasks } from "./TaskSubtasks";
import { TaskTitleCard } from "./TaskTitleCard";
import { useTaskBack } from "./useTaskBack";

const PRIORITY_ORDER: TaskPriority[] = ["low", "medium", "high"];

export interface TaskEditorProps {
  task: Task;
  /** In the order they were added (`subtasksOf`). */
  subtasks: readonly Task[];
  projects: readonly Project[];
  areas: readonly Area[];
}

/** Text fields keep a local draft; the other fields read the live task and save on change. */
export function TaskEditor({ task, subtasks, projects, areas }: TaskEditorProps) {
  const showToast = useToast();
  const today = useToday();
  const [repeatOpen, setRepeatOpen] = useState(false);
  const [notificationsOn] = useState(areNotificationsEnabled);

  const { done, priority, projectId } = task;
  const goBack = useTaskBack(projectId ? `/projetos/${projectId}` : "/");
  const dueDate = task.dueDate ?? "";
  const dueTime = task.dueTime ?? "";
  const activeProjects = projects.filter((project) => project.status === "active");
  const project = projectId ? projects.find((item) => item.id === projectId) : undefined;

  const isOverdue = Boolean(dueDate && dueDate < today && !done);
  const isDueToday = Boolean(dueDate && dueDate === today && !done);

  // Sections only for projects that have them (a subtask opens in SubtaskEditor).
  const sections = project?.sections ?? [];
  const sectionId = validSectionId(sections, task.sectionId);
  const section = sections.find((item) => item.id === sectionId);

  function cycleSection() {
    const idx = sectionId ? sections.findIndex((item) => item.id === sectionId) : -1;
    void updateTask(task.id, { sectionId: sections[idx + 1]?.id });
  }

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

  /** The first time a task gets a time, it also gets a reminder at that time. */
  function handleDueTimeChange(value: string) {
    const firstTime = value && !task.dueTime && task.remindBefore === undefined;
    void updateTask(task.id, firstTime ? { dueTime: value, remindBefore: 0 } : { dueTime: value });
  }

  function cycleRemindBefore() {
    void updateTask(task.id, { remindBefore: nextRemindBefore(task.remindBefore) });
  }

  function handleRepeatChange(repeat: RepeatRule | undefined) {
    // A repetition counts from the due date: a task without one starts today.
    void updateTask(task.id, repeat && !dueDate ? { repeat, dueDate: today } : { repeat });
  }

  async function handleDelete() {
    const snapshot = await deleteTask(task.id);
    showToast({
      message: "Tarefa excluída.",
      actionLabel: "Desfazer",
      undoneMessage: "Tarefa de volta",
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

  const dateText = dueDate ? (dueDate === today ? "Hoje" : formatShortDate(dueDate)) : "Sem data";

  return (
    <div className="flex flex-1 flex-col gap-section">
      <BackHeader onBack={goBack} backLabel="Voltar" />

      <TaskTitleCard task={task} fieldLabel="Título da tarefa" />

      <TaskNoteLink task={task} />

      <TaskFocusButton task={task} />

      <Section ariaLabel="Propriedades da tarefa">
        <TaskPropertyRow icon={Calendar} label="Data">
          <div className="flex items-center gap-1.5 min-w-0">
            {(isOverdue || isDueToday) && (
              <Tag tone="urgent">{isOverdue ? "atrasada" : "vence hoje"}</Tag>
            )}
            <span className="text-body-strong text-primary whitespace-nowrap">{dateText}</span>
            <span className="relative size-touch -mr-1.5 rounded-button text-secondary hover:text-primary hover:bg-surface-tint inline-flex items-center justify-center shrink-0 focus-within:outline-2 focus-within:outline-accent transition-colors">
              <Calendar size={18} strokeWidth={1.75} aria-hidden="true" />
              <input
                type="date"
                aria-label="Alterar data"
                value={dueDate}
                onChange={(event) => handleDueDateChange(event.target.value)}
                className="absolute inset-0 size-full opacity-0 cursor-pointer"
              />
            </span>
            {dueDate && (
              <button
                type="button"
                aria-label="Remover data"
                onClick={() => handleDueDateChange("")}
                className="size-touch -mr-2.5 rounded-button text-secondary hover:text-primary hover:bg-surface-tint active:scale-95 inline-flex items-center justify-center shrink-0 transition-[transform,background-color,color] cursor-pointer"
              >
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            )}
          </div>
        </TaskPropertyRow>

        {dueDate && (
          <TaskPropertyRow icon={Clock} label="Horário">
            <input
              type="time"
              aria-label="Horário da tarefa"
              value={dueTime}
              onChange={(event) => handleDueTimeChange(event.target.value)}
              className="min-h-touch bg-surface-tint text-primary text-label rounded-tag px-3 border-0 focus:outline-none focus-visible:outline-2 focus-visible:outline-accent"
            />
          </TaskPropertyRow>
        )}

        {dueDate && dueTime && (
          <TaskPropertyRow icon={Bell} label="Lembrar" onClick={cycleRemindBefore}>
            <span className="flex flex-col items-end">
              <span
                className={
                  task.remindBefore === undefined
                    ? "text-body text-secondary"
                    : "text-body-strong text-primary"
                }
              >
                {formatRemindBefore(task.remindBefore)}
              </span>
              {task.remindBefore !== undefined && !notificationsOn && (
                <span className="text-label text-secondary">
                  Notificações desligadas em Ajustes
                </span>
              )}
            </span>
          </TaskPropertyRow>
        )}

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

        {sections.length > 0 && (
          <TaskPropertyRow icon={Rows3} label="Seção" onClick={cycleSection}>
            {section ? (
              <span className="text-body-strong text-primary">{section.name}</span>
            ) : (
              <span className="text-body text-secondary">Nenhuma</span>
            )}
          </TaskPropertyRow>
        )}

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
      </Section>

      <TaskSubtasks task={task} subtasks={subtasks} />

      <TaskAttachments taskId={task.id} />

      <TaskNotesCard task={task} />

      <div className="pt-2 flex justify-center">
        <Button variant="danger-text" onClick={() => void handleDelete()}>
          Excluir tarefa
        </Button>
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
