import { Bell, Calendar, Clock, Flag, Folder, Repeat, Rows3, X } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { RepeatPicker } from "../../components/tasks/RepeatPicker";
import { TaskList, type TaskListItem } from "../../components/tasks/TaskList";
import { TaskPropertyRow } from "../../components/tasks/TaskPropertyRow";
import { BackHeader } from "../../components/ui/BackHeader";
import { Button } from "../../components/ui/Button";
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
import { validSectionId } from "../../domain/projectSections";
import { formatRemindBefore, nextRemindBefore } from "../../domain/taskReminders";
import { areNotificationsEnabled } from "../../data/reminderSync";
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
  const [notificationsOn] = useState(areNotificationsEnabled);
  const titleRef = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = "auto";
    if (el.scrollHeight > 0) {
      el.style.height = `${el.scrollHeight}px`;
    }
  }, [title]);

  const { done, priority, projectId } = task;
  const dueDate = task.dueDate ?? "";
  const dueTime = task.dueTime ?? "";
  const activeProjects = projects.filter((project) => project.status === "active");
  const project = projectId ? projects.find((item) => item.id === projectId) : undefined;

  const isOverdue = Boolean(dueDate && dueDate < today && !done);
  const isDueToday = Boolean(dueDate && dueDate === today && !done);

  // Sections only for top-level tasks of a project that has them.
  const sections = !task.parentId ? (project?.sections ?? []) : [];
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

  function goBack() {
    const historyIdx = (window.history.state as { idx?: number } | null)?.idx;
    if (historyIdx === 0) {
      navigate(projectId ? `/projetos/${projectId}` : "/", { replace: true });
    } else {
      navigate(-1);
    }
  }

  function handleAddSubtask() {
    const trimmed = newSubtaskTitle.trim();
    if (!trimmed) return;
    void createTask({ title: trimmed, parentId: task.id, projectId });
    setNewSubtaskTitle("");
    setAddingSubtask(false);
  }

  function cancelAddSubtask() {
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
    goBack();
  }

  const subtaskItems: TaskListItem[] = subtasks.map((item) => ({
    id: item.id,
    title: item.title,
    done: item.done,
  }));

  const dateText = dueDate ? (dueDate === today ? "Hoje" : formatShortDate(dueDate)) : "Sem data";

  return (
    <div className="flex flex-1 flex-col gap-section">
      <BackHeader onBack={goBack} backLabel="Voltar" />

      <Card className="flex items-center gap-3">
        <Checkbox
          checked={done}
          onChange={(next) => void setTaskDone(task.id, next)}
          shape="square"
          label={done ? `Desmarcar ${title}` : `Concluir ${title}`}
        />
        <label className="flex-1 min-w-0">
          <span className="sr-only">Título da tarefa</span>
          <textarea
            ref={titleRef}
            rows={1}
            value={title}
            onChange={(event) => {
              const next = event.target.value.replace(/\r?\n/g, " ");
              setTitle(next);
              if (next.trim().length > 0) {
                void updateTask(task.id, { title: next });
              }
            }}
            onBlur={() => {
              if (title.trim().length === 0) {
                setTitle(task.title);
              }
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                event.currentTarget.blur();
              }
            }}
            className={[
              "w-full border-0 bg-transparent p-0 text-heading focus:outline-none resize-none overflow-hidden",
              done ? "text-secondary line-through" : "text-primary",
            ].join(" ")}
          />
        </label>
      </Card>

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

      <Section label="Subtarefas">
        {subtaskItems.length > 0 && (
          <TaskList items={subtaskItems} onToggle={(id, next) => void setTaskDone(id, next)} />
        )}

        {addingSubtask ? (
          <div className="bg-surface rounded-card px-row py-1 min-h-row-min shadow-hairline flex items-center gap-1">
            <input
              type="text"
              autoFocus
              aria-label="Nova subtarefa"
              placeholder="Nome da subtarefa"
              value={newSubtaskTitle}
              onChange={(event) => setNewSubtaskTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleAddSubtask();
                } else if (event.key === "Escape") {
                  event.preventDefault();
                  cancelAddSubtask();
                }
              }}
              className="flex-1 min-w-0 min-h-touch bg-transparent text-body text-primary placeholder:text-secondary focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddSubtask}
              disabled={newSubtaskTitle.trim().length === 0}
              className="min-h-touch px-3 rounded-button text-body-strong text-accent-text hover:bg-accent-tint/60 disabled:opacity-50 cursor-pointer transition-colors"
            >
              Adicionar
            </button>
            <button
              type="button"
              aria-label="Cancelar"
              onClick={cancelAddSubtask}
              className="size-touch -mr-1.5 rounded-button text-secondary hover:text-primary hover:bg-surface-tint inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <X size={18} strokeWidth={1.75} aria-hidden="true" />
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
