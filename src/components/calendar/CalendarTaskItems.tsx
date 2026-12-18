import { Circle, CircleCheck } from "lucide-react";
import { DAY_MINUTES, type DayBlock } from "../../domain/calendar";
import { Checkbox } from "../ui/Checkbox";
import { compactTitleClamp } from "./blockText";
import { useJustRestored } from "../../lib/recentlyRestored";
import { seriesIdFromId } from "../../domain/events";

/** A task with a time, placed in a day column like an event. */
export interface TimeGridTaskItem {
  taskId: string;
  title: string;
  done: boolean;
  timeLabel: string;
  block: Pick<DayBlock, "topMin" | "heightMin" | "lane" | "lanes">;
}

/** Something for the whole day: an all-day event, a project deadline or a task without a time. */
export type TimeGridAllDayItem =
  | { kind: "event"; eventId: string; title: string; past: boolean }
  | { kind: "deadline"; projectId: string; name: string }
  | { kind: "task"; taskId: string; title: string; done: boolean };

export interface TaskActions {
  onTaskOpen: (taskId: string) => void;
  onTaskToggle: (taskId: string, done: boolean) => void;
  onDeadlineOpen: (projectId: string) => void;
  /** Opens an all-day event; defaults to nothing. */
  onEventOpen?: (eventId: string) => void;
}

function toggleLabel(title: string, done: boolean): string {
  return done ? `Desmarcar ${title}` : `Concluir ${title}`;
}

function TaskIcon({ done }: { done: boolean }) {
  const Icon = done ? CircleCheck : Circle;
  return <Icon size={12} strokeWidth={2} aria-hidden="true" className="shrink-0 mt-px" />;
}

/** Keeps a press on a task from also opening a new block on the grid behind it. */
function stop(event: { stopPropagation: () => void }) {
  event.stopPropagation();
}

const TONE = "bg-surface border border-border-subtle shadow-hairline";

/**
 * A timed task in the hour grid. In the Day view the circle marks it done and the rest opens
 * the task; in the Week view the whole block opens it.
 */
export function TaskBlock({
  item,
  dayAriaLabel,
  isDayView,
  onTaskOpen,
  onTaskToggle,
}: {
  item: TimeGridTaskItem;
  dayAriaLabel: string;
  isDayView: boolean;
} & Pick<TaskActions, "onTaskOpen" | "onTaskToggle">) {
  const { block, done, title, timeLabel } = item;
  const restored = useJustRestored(item.taskId);
  const openLabel = `Tarefa: ${title}, ${dayAriaLabel}, ${timeLabel}${done ? ", concluída" : ""}`;
  const textTone = done ? "text-secondary line-through" : "text-primary";

  return (
    <div
      className={["absolute p-0.5 z-10", restored ? "animate-row-in" : ""].join(" ")}
      data-kind="task"
      style={{
        top: `${(block.topMin / DAY_MINUTES) * 100}%`,
        height: `${(Math.max(block.heightMin, 15) / DAY_MINUTES) * 100}%`,
        left: `${(block.lane / block.lanes) * 100}%`,
        width: `${(1 / block.lanes) * 100}%`,
      }}
    >
      {isDayView ? (
        <div
          className={[
            "relative size-full min-h-6 rounded-card flex items-center gap-1.5 pl-2.5",
            TONE,
          ].join(" ")}
          onClick={stop}
        >
          <Checkbox
            shape="circle"
            checked={done}
            onChange={(next) => onTaskToggle(item.taskId, next)}
            label={toggleLabel(title, done)}
          />
          <button
            type="button"
            onClick={() => onTaskOpen(item.taskId)}
            aria-label={openLabel}
            className="relative min-w-0 flex-1 h-full pr-2 flex items-center gap-1.5 text-left cursor-pointer before:content-[''] before:absolute before:-inset-y-2.5 before:inset-x-0"
          >
            <span
              className={["text-label font-semibold truncate min-w-0 leading-tight", textTone].join(
                " ",
              )}
            >
              {title}
            </span>
            <span className="text-caption text-secondary tabular-nums shrink-0 leading-tight">
              {timeLabel}
            </span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={(event) => {
            stop(event);
            onTaskOpen(item.taskId);
          }}
          aria-label={openLabel}
          className={[
            "relative size-full min-h-6 rounded-card px-1.5 py-1 flex items-start gap-1 text-left overflow-hidden cursor-pointer active:scale-[0.99] before:content-[''] before:absolute before:-inset-y-2.5 before:inset-x-0",
            TONE,
            done ? "text-secondary" : "text-primary",
          ].join(" ")}
        >
          <TaskIcon done={done} />
          <span
            className={[
              "min-w-0 text-caption font-semibold leading-tight break-words",
              compactTitleClamp(block.heightMin),
              done ? "line-through" : "",
            ].join(" ")}
          >
            {title}
          </span>
        </button>
      )}
    </div>
  );
}

/** One item of the "Dia todo" row. */
export function AllDayChip({
  item,
  dayAriaLabel,
  isDayView,
  onTaskOpen,
  onTaskToggle,
  onDeadlineOpen,
  onEventOpen,
}: {
  item: TimeGridAllDayItem;
  dayAriaLabel: string;
  isDayView: boolean;
} & TaskActions) {
  const restored = useJustRestored(
    item.kind === "event"
      ? seriesIdFromId(item.eventId)
      : item.kind === "deadline"
        ? undefined
        : item.taskId,
  );
  const chip = [
    restored ? "animate-row-in" : "",
    "relative min-h-6 max-w-full rounded-tag px-1.5 flex gap-1 text-caption text-left cursor-pointer before:content-[''] before:absolute before:-inset-y-2.5 before:inset-x-0",
    isDayView ? "items-center" : "w-full items-start py-1",
  ].join(" ");
  // The Week view's columns are narrow: titles wrap over two lines instead of being cut short.
  const weekText = "min-w-0 leading-tight break-words line-clamp-2";

  if (item.kind === "event") {
    return (
      <button
        type="button"
        onClick={(event) => {
          stop(event);
          onEventOpen?.(item.eventId);
        }}
        aria-label={`${item.title}, ${dayAriaLabel}, dia todo`}
        className={[
          chip,
          "border-l-[3px] font-semibold",
          item.past
            ? "bg-surface-dim text-secondary border-control-off"
            : "bg-accent-tint text-accent-text border-accent",
        ].join(" ")}
      >
        <span className={isDayView ? "truncate min-w-0" : weekText}>{item.title}</span>
      </button>
    );
  }

  if (item.kind === "deadline") {
    return (
      <button
        type="button"
        onClick={() => onDeadlineOpen(item.projectId)}
        aria-label={`Prazo do projeto ${item.name}, ${dayAriaLabel}`}
        className={[chip, "bg-surface-tint text-secondary"].join(" ")}
      >
        <span
          className={["size-1.5 rounded-full bg-milestone shrink-0", isDayView ? "" : "mt-1"].join(
            " ",
          )}
          aria-hidden="true"
        />
        <span className={isDayView ? "truncate min-w-0" : weekText}>
          {isDayView ? `Prazo: ${item.name}` : item.name}
        </span>
      </button>
    );
  }

  const openLabel = `Tarefa: ${item.title}, ${dayAriaLabel}, dia todo${item.done ? ", concluída" : ""}`;
  const textTone = item.done ? "text-secondary line-through" : "text-primary";

  if (isDayView) {
    return (
      <div
        className={[
          "min-h-6 max-w-full rounded-tag pl-1.5 flex items-center gap-1",
          TONE,
          restored ? "animate-restored" : "",
        ].join(" ")}
      >
        <Checkbox
          shape="circle"
          checked={item.done}
          onChange={(next) => onTaskToggle(item.taskId, next)}
          label={toggleLabel(item.title, item.done)}
        />
        <button
          type="button"
          onClick={() => onTaskOpen(item.taskId)}
          aria-label={openLabel}
          className={[
            "relative min-w-0 pr-1.5 py-0.5 text-caption text-left truncate cursor-pointer before:content-[''] before:absolute before:-inset-y-2.5 before:inset-x-0",
            textTone,
          ].join(" ")}
        >
          {item.title}
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onTaskOpen(item.taskId)}
      aria-label={openLabel}
      className={[chip, TONE, item.done ? "text-secondary" : "text-primary"].join(" ")}
    >
      <TaskIcon done={item.done} />
      <span className={[weekText, item.done ? "line-through" : ""].join(" ")}>{item.title}</span>
    </button>
  );
}
