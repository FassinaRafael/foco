import { Plus } from "lucide-react";
import { useRef } from "react";
import { Checkbox } from "../ui/Checkbox";
import type { TaskActions, TimeGridAllDayItem } from "./CalendarTaskItems";

export type WeekAgendaRow =
  | {
      kind: "event";
      key: string;
      id: string;
      title: string;
      timeLabel: string;
      past: boolean;
      current: boolean;
    }
  | { kind: "task"; key: string; id: string; title: string; timeLabel: string; done: boolean }
  /** A free gap: tapping it opens a new event at its start. `label` is "14:00–16:00 · 2 h". */
  | { kind: "free"; key: string; startMin: number; label: string }
  | { kind: "now"; key: string; timeLabel: string };

export interface WeekAgendaSection {
  period: string;
  rows: ReadonlyArray<WeekAgendaRow>;
}

export interface WeekDayAgendaProps extends TaskActions {
  /** "Quarta, 16 de dezembro" */
  dayAriaLabel: string;
  allDay: ReadonlyArray<TimeGridAllDayItem>;
  sections: ReadonlyArray<WeekAgendaSection>;
  onSelectEvent: (id: string) => void;
  onCreateAt: (startMin: number) => void;
  onPrevDay: () => void;
  onNextDay: () => void;
}

/** A sideways swipe at least this long, and mostly sideways, changes the day. */
const SWIPE_MIN_PX = 60;

const LABEL = "text-label font-semibold text-secondary px-1";
const ROW = "w-full min-h-touch rounded-card text-left";

function toggleLabel(title: string, done: boolean): string {
  return done ? `Desmarcar ${title}` : `Concluir ${title}`;
}

function TaskRow({
  id,
  title,
  timeLabel,
  done,
  openLabel,
  onTaskOpen,
  onTaskToggle,
}: {
  id: string;
  title: string;
  timeLabel: string;
  done: boolean;
  openLabel: string;
} & Pick<TaskActions, "onTaskOpen" | "onTaskToggle">) {
  return (
    <div
      className={[
        ROW,
        "pl-3 flex items-center gap-2.5 bg-surface border border-border-subtle shadow-hairline",
      ].join(" ")}
    >
      <Checkbox
        shape="circle"
        checked={done}
        onChange={(next) => onTaskToggle(id, next)}
        label={toggleLabel(title, done)}
      />
      <button
        type="button"
        onClick={() => onTaskOpen(id)}
        aria-label={openLabel}
        className="min-w-0 flex-1 self-stretch pr-3 py-2 flex flex-col justify-center gap-0.5 text-left cursor-pointer"
      >
        <span
          className={[
            "text-body-strong break-words",
            done ? "text-secondary line-through" : "text-primary",
          ].join(" ")}
        >
          {title}
        </span>
        <span className="text-label text-secondary tabular-nums">{timeLabel}</span>
      </button>
    </div>
  );
}

/**
 * The Week view on a phone (MedFlow style): the focused day as a list, "Dia todo" first,
 * then Manhã / Tarde / Noite with events and timed tasks in full, free gaps to create an
 * event in, and a "now" marker on today. Swiping sideways moves to the day before or after.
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
}: WeekDayAgendaProps) {
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  return (
    <section
      aria-label={`Agenda de ${dayAriaLabel}`}
      className="flex-1 min-h-0 overflow-y-auto overscroll-contain -mx-1 px-1 pb-4 flex flex-col gap-4 touch-pan-y"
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
      {allDay.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className={LABEL}>Dia todo</h3>
          <ul aria-label={`Dia todo, ${dayAriaLabel}`} className="flex flex-col gap-1.5">
            {allDay.map((item) =>
              item.kind === "deadline" ? (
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
              ) : (
                <li key={`task-${item.taskId}`}>
                  <TaskRow
                    id={item.taskId}
                    title={item.title}
                    timeLabel="Dia todo"
                    done={item.done}
                    openLabel={`Tarefa: ${item.title}, ${dayAriaLabel}, dia todo${item.done ? ", concluída" : ""}`}
                    onTaskOpen={onTaskOpen}
                    onTaskToggle={onTaskToggle}
                  />
                </li>
              ),
            )}
          </ul>
        </div>
      )}

      {sections.map((section) => (
        <div key={section.period} className="flex flex-col gap-2">
          <h3 className={LABEL}>{section.period}</h3>
          <ul aria-label={`${section.period}, ${dayAriaLabel}`} className="flex flex-col gap-1.5">
            {section.rows.map((row) => {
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
              if (row.kind === "task") {
                return (
                  <li key={row.key}>
                    <TaskRow
                      id={row.id}
                      title={row.title}
                      timeLabel={row.timeLabel}
                      done={row.done}
                      openLabel={`Tarefa: ${row.title}, ${dayAriaLabel}, ${row.timeLabel}${row.done ? ", concluída" : ""}`}
                      onTaskOpen={onTaskOpen}
                      onTaskToggle={onTaskToggle}
                    />
                  </li>
                );
              }
              return (
                <li key={row.key}>
                  <button
                    type="button"
                    onClick={() => onSelectEvent(row.id)}
                    aria-label={`${row.title}, ${dayAriaLabel}, ${row.timeLabel}`}
                    className={[
                      ROW,
                      "px-3 py-2 border-l-[3px] flex flex-col justify-center gap-0.5 transition-colors cursor-pointer active:scale-[0.99]",
                      row.past
                        ? "bg-surface-dim text-secondary border-control-off"
                        : "bg-surface text-primary border-accent shadow-hairline",
                    ].join(" ")}
                  >
                    <span className="text-body-strong break-words">{row.title}</span>
                    <span className="inline-flex items-center gap-1.5 text-label text-secondary tabular-nums">
                      {row.timeLabel}
                      {row.current && (
                        <span className="rounded-pill bg-accent-tint text-accent-text px-1.5 text-caption font-semibold">
                          Agora
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      {allDay.length === 0 && sections.length === 0 && (
        <p className="text-label text-secondary px-1 py-2">Nada marcado neste dia.</p>
      )}
    </section>
  );
}
