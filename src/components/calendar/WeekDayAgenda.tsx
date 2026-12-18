import { ChevronDown, Plus } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { Checkbox } from "../ui/Checkbox";
import { Tag } from "../ui/Tag";
import type { TaskActions } from "./CalendarTaskItems";
import { ProgressEdge } from "./EventCard";
import { HabitMark } from "./HabitMark";
import { habitMarkAria, type HabitMarkState } from "./habitMarkText";

export type WeekAgendaRow =
  | {
      kind: "event";
      key: string;
      id: string;
      title: string;
      timeLabel: string;
      past: boolean;
      current: boolean;
      /** Happening now: how far in (0 to 1), drawn as a bar along the row. */
      progress?: number;
      /** Happening now: "faltam 15 min". */
      remainingLabel?: string;
      /** Reserved for a habit, done or not on this day. */
      habit?: HabitMarkState;
    }
  | {
      kind: "task";
      key: string;
      id: string;
      title: string;
      timeLabel: string;
      done: boolean;
      projectName?: string;
    }
  /** A free gap: tapping it opens a new event at its start. `label` is "14:00–16:00 · 2 h". */
  | { kind: "free"; key: string; startMin: number; label: string }
  | { kind: "now"; key: string; timeLabel: string };

export interface WeekAgendaSection {
  period: string;
  rows: ReadonlyArray<WeekAgendaRow>;
}

export type WeekAgendaAllDayItem =
  | { kind: "event"; eventId: string; title: string; past: boolean }
  | { kind: "deadline"; projectId: string; name: string }
  | { kind: "task"; taskId: string; title: string; done: boolean; projectName?: string };

export interface WeekDayAgendaProps extends TaskActions {
  /** "Quarta, 16 de dezembro" */
  dayAriaLabel: string;
  allDay: ReadonlyArray<WeekAgendaAllDayItem>;
  sections: ReadonlyArray<WeekAgendaSection>;
  onSelectEvent: (id: string) => void;
  onCreateAt: (startMin: number) => void;
  onPrevDay: () => void;
  onNextDay: () => void;
  /**
   * The side the day comes in from: right for a later day, left for an earlier one, so a
   * swipe or a tap on the strip shows which way time moved. Leave it out on the first day.
   */
  enterFrom?: "left" | "right";
}

/** A sideways swipe at least this long, and mostly sideways, changes the day. */
const SWIPE_MIN_PX = 60;

const LABEL = "text-label font-semibold text-secondary px-1";
const ROW = "w-full min-h-touch rounded-card text-left";
/** Tasks sit together in one card, a line each, so a day with many reads as a checklist. */
const TASK_GROUP =
  "rounded-card bg-surface shadow-hairline divide-y divide-border-subtle overflow-hidden";

interface CompactTask {
  id: string;
  title: string;
  /** "09:30", or empty for a task without a time. */
  timeLabel: string;
  done: boolean;
  projectName?: string;
  openLabel: string;
}

function toggleLabel(title: string, done: boolean): string {
  return done ? `Desmarcar ${title}` : `Concluir ${title}`;
}

function CompactTaskRow({
  task,
  onTaskOpen,
  onTaskToggle,
}: { task: CompactTask } & Pick<TaskActions, "onTaskOpen" | "onTaskToggle">) {
  return (
    <li className="min-h-touch pl-3 flex items-center gap-2.5">
      <Checkbox
        shape="circle"
        checked={task.done}
        onChange={(next) => onTaskToggle(task.id, next)}
        label={toggleLabel(task.title, task.done)}
      />
      <button
        type="button"
        onClick={() => onTaskOpen(task.id)}
        aria-label={task.openLabel}
        className="min-w-0 flex-1 self-stretch pr-3 py-2.5 flex items-center gap-2 text-left cursor-pointer"
      >
        <span className="min-w-0 flex-1 flex flex-col items-start gap-1">
          <span
            className={[
              "max-w-full text-body break-words",
              task.done ? "text-secondary line-through" : "text-primary",
            ].join(" ")}
          >
            {task.title}
          </span>
          {task.projectName && !task.done && <Tag tone="project">{task.projectName}</Tag>}
        </span>
        {task.timeLabel && (
          <span className="shrink-0 text-label text-secondary tabular-nums">{task.timeLabel}</span>
        )}
      </button>
    </li>
  );
}

/**
 * The Week view on a phone (MedFlow style): the focused day as a list, "Dia todo" first,
 * then Manhã / Tarde / Noite with events in full, tasks as compact checklist lines, free gaps
 * to create an event in, and a "now" marker on today. Finished tasks fold into one
 * "N concluídas" line at the end. Swiping sideways moves to the day before or after.
 */
export function WeekDayAgenda({
  dayAriaLabel,
  allDay,
  sections,
  onSelectEvent,
  onCreateAt,
  onPrevDay,
  onNextDay,
  onTaskOpen,
  onTaskToggle,
  onDeadlineOpen,
  enterFrom,
}: WeekDayAgendaProps) {
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [showDone, setShowDone] = useState(false);

  const allDayEvents = allDay.filter((item) => item.kind === "event");
  const deadlines = allDay.filter((item) => item.kind === "deadline");
  const untimed: CompactTask[] = allDay.flatMap((item) =>
    item.kind === "task"
      ? [
          {
            id: item.taskId,
            title: item.title,
            timeLabel: "",
            done: item.done,
            projectName: item.projectName,
            openLabel: `Tarefa: ${item.title}, ${dayAriaLabel}, dia todo${item.done ? ", concluída" : ""}`,
          },
        ]
      : [],
  );
  const timedDone: CompactTask[] = [];
  const shownSections = sections
    .map((section) => ({
      period: section.period,
      rows: section.rows.filter((row) => {
        if (row.kind !== "task" || !row.done) return true;
        timedDone.push({
          id: row.id,
          title: row.title,
          timeLabel: row.timeLabel,
          done: true,
          openLabel: `Tarefa: ${row.title}, ${dayAriaLabel}, ${row.timeLabel}, concluída`,
        });
        return false;
      }),
    }))
    .filter((section) => section.rows.length > 0);
  const pendingUntimed = untimed.filter((task) => !task.done);
  const doneTasks = [...untimed.filter((task) => task.done), ...timedDone];

  // Consecutive timed tasks in a period share one card, like the tasks without a time.
  function renderRows(rows: ReadonlyArray<WeekAgendaRow>) {
    const out: ReactNode[] = [];
    let taskRun: Extract<WeekAgendaRow, { kind: "task" }>[] = [];
    const flush = () => {
      if (taskRun.length === 0) return;
      const run = taskRun;
      taskRun = [];
      out.push(
        <li key={`tasks-${run[0]!.key}`}>
          <ul className={TASK_GROUP}>
            {run.map((row) => (
              <CompactTaskRow
                key={row.key}
                task={{
                  id: row.id,
                  title: row.title,
                  timeLabel: row.timeLabel,
                  done: row.done,
                  projectName: row.projectName,
                  openLabel: `Tarefa: ${row.title}, ${dayAriaLabel}, ${row.timeLabel}`,
                }}
                onTaskOpen={onTaskOpen}
                onTaskToggle={onTaskToggle}
              />
            ))}
          </ul>
        </li>,
      );
    };
    for (const row of rows) {
      if (row.kind === "task") {
        taskRun.push(row);
        continue;
      }
      flush();
      out.push(renderRow(row));
    }
    flush();
    return out;
  }

  function renderRow(row: Exclude<WeekAgendaRow, { kind: "task" }>) {
    if (row.kind === "now") {
      return (
        <li key={row.key} className="flex items-center gap-2 px-1 py-0.5">
          <span className="sr-only">Agora, {row.timeLabel}</span>
          <span
            className="text-caption font-semibold text-accent-text tabular-nums"
            aria-hidden="true"
          >
            {row.timeLabel}
          </span>
          <span className="size-2 rounded-full bg-accent-text" aria-hidden="true" />
          <span className="flex-1 h-[1.5px] bg-accent-text" aria-hidden="true" />
        </li>
      );
    }
    if (row.kind === "free") {
      return (
        <li key={row.key}>
          <button
            type="button"
            onClick={() => onCreateAt(row.startMin)}
            aria-label={`Criar evento no horário livre ${row.label}`}
            className={[
              ROW,
              "px-3 py-2 flex items-center justify-between gap-2 bg-surface-tint text-secondary hover:text-primary transition-colors cursor-pointer",
            ].join(" ")}
          >
            <span className="min-w-0 flex flex-col gap-0.5">
              <span className="text-label font-semibold">Livre</span>
              <span className="text-label tabular-nums">{row.label}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-label font-semibold text-accent-text shrink-0">
              <Plus size={16} strokeWidth={2} aria-hidden="true" />
              Criar
            </span>
          </button>
        </li>
      );
    }
    return (
      <li key={row.key}>
        <button
          type="button"
          onClick={() => onSelectEvent(row.id)}
          aria-label={`${row.title}, ${dayAriaLabel}, ${row.timeLabel}${row.remainingLabel ? `, em andamento, ${row.remainingLabel}` : ""}${habitMarkAria(row.habit)}`}
          className={[
            ROW,
            "relative overflow-hidden px-3 py-2 border-l-[3px] flex flex-col justify-center gap-0.5 transition-colors cursor-pointer active:scale-[0.99]",
            row.past
              ? "bg-surface-dim text-secondary border-control-off"
              : "bg-surface text-primary border-accent shadow-hairline",
          ].join(" ")}
        >
          <span className="text-body-strong break-words">{row.title}</span>
          <span className="inline-flex items-center gap-1.5 text-label text-secondary tabular-nums">
            {row.timeLabel}
            {row.habit && (
              <span className="inline-flex items-center text-accent-text">
                <HabitMark state={row.habit} size={14} />
                {row.habit === "done" ? "Hábito feito" : "Hábito"}
              </span>
            )}
            {row.current && (
              <span className="rounded-pill bg-accent-tint text-accent-text px-1.5 text-caption font-semibold">
                Agora
              </span>
            )}
            {row.remainingLabel && (
              <span className="font-semibold text-accent-text">{row.remainingLabel}</span>
            )}
          </span>
          {row.progress !== undefined && <ProgressEdge fraction={row.progress} />}
        </button>
      </li>
    );
  }

  const hasAllDay = allDayEvents.length > 0 || deadlines.length > 0 || pendingUntimed.length > 0;
  const isEmpty = !hasAllDay && shownSections.length === 0 && doneTasks.length === 0;

  return (
    <section
      aria-label={`Agenda de ${dayAriaLabel}`}
      className={[
        "flex-1 min-h-0 overflow-y-auto overscroll-contain -mx-1 px-1 pb-4 flex flex-col gap-4 touch-pan-y",
        enterFrom === "right"
          ? "animate-slide-from-right"
          : enterFrom === "left"
            ? "animate-slide-from-left"
            : "",
      ].join(" ")}
      onTouchStart={(event) => {
        const touch = event.touches[0];
        touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
      }}
      onTouchEnd={(event) => {
        const start = touchStart.current;
        const touch = event.changedTouches[0];
        touchStart.current = null;
        if (!start || !touch) return;
        const dx = touch.clientX - start.x;
        const dy = touch.clientY - start.y;
        if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        if (dx < 0) onNextDay();
        else onPrevDay();
      }}
    >
      {hasAllDay && (
        <div className="flex flex-col gap-2">
          <h3 className={LABEL}>Dia todo</h3>
          {allDayEvents.length > 0 && (
            <ul
              aria-label={`Eventos do dia todo, ${dayAriaLabel}`}
              className="flex flex-col gap-1.5"
            >
              {allDayEvents.map((item) => (
                <li key={`event-${item.eventId}`}>
                  <button
                    type="button"
                    onClick={() => onSelectEvent(item.eventId)}
                    aria-label={`${item.title}, ${dayAriaLabel}, dia todo`}
                    className={[
                      ROW,
                      "px-3 py-2 border-l-[3px] flex items-center transition-colors cursor-pointer active:scale-[0.99]",
                      item.past
                        ? "bg-surface-dim text-secondary border-control-off"
                        : "bg-surface text-primary border-accent shadow-hairline",
                    ].join(" ")}
                  >
                    <span className="min-w-0 text-body-strong break-words">{item.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {deadlines.length > 0 && (
            <ul aria-label={`Prazos, ${dayAriaLabel}`} className="flex flex-col gap-1.5">
              {deadlines.map((item) => (
                <li key={`deadline-${item.projectId}`}>
                  <button
                    type="button"
                    onClick={() => onDeadlineOpen(item.projectId)}
                    aria-label={`Prazo do projeto ${item.name}, ${dayAriaLabel}`}
                    className={[
                      ROW,
                      "px-3 py-2 flex items-center gap-2 bg-surface-tint text-secondary cursor-pointer",
                    ].join(" ")}
                  >
                    <span
                      className="size-1.5 rounded-full bg-milestone shrink-0"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 text-label font-semibold break-words">
                      Prazo: {item.name}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {pendingUntimed.length > 0 && (
            <ul aria-label={`Dia todo, ${dayAriaLabel}`} className={TASK_GROUP}>
              {pendingUntimed.map((task) => (
                <CompactTaskRow
                  key={task.id}
                  task={task}
                  onTaskOpen={onTaskOpen}
                  onTaskToggle={onTaskToggle}
                />
              ))}
            </ul>
          )}
        </div>
      )}

      {shownSections.map((section) => (
        <div key={section.period} className="flex flex-col gap-2">
          <h3 className={LABEL}>{section.period}</h3>
          <ul aria-label={`${section.period}, ${dayAriaLabel}`} className="flex flex-col gap-1.5">
            {renderRows(section.rows)}
          </ul>
        </div>
      ))}

      {doneTasks.length > 0 && (
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => setShowDone((open) => !open)}
            aria-expanded={showDone}
            className="self-start min-h-touch px-1 inline-flex items-center gap-1.5 text-label font-semibold text-secondary hover:text-primary transition-colors cursor-pointer"
          >
            <ChevronDown
              size={16}
              strokeWidth={2}
              aria-hidden="true"
              className={showDone ? "rotate-180 transition-transform" : "transition-transform"}
            />
            {doneTasks.length === 1 ? "1 concluída" : `${doneTasks.length} concluídas`}
          </button>
          {showDone && (
            <ul aria-label={`Concluídas, ${dayAriaLabel}`} className={TASK_GROUP}>
              {doneTasks.map((task) => (
                <CompactTaskRow
                  key={task.id}
                  task={task}
                  onTaskOpen={onTaskOpen}
                  onTaskToggle={onTaskToggle}
                />
              ))}
            </ul>
          )}
        </div>
      )}

      {isEmpty && <p className="text-label text-secondary px-1 py-2">Nada marcado neste dia.</p>}
    </section>
  );
}
