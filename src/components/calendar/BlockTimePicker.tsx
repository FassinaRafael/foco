import { Minus, Plus } from "lucide-react";
import { type ReactNode, useId } from "react";
import { addDaysToKey } from "../../lib/dates";
import {
  BLOCK_MIN,
  DAY_MIN,
  formatBlockLabel,
  formatMinuteOfDay,
  parseMinuteOfDay,
  setBlockEnd,
  setBlockStart,
  stepMinute,
  type MinuteRange,
} from "../../domain/blocks";

/** How the new event is timed: a start and an end, only a start, or the whole day. */
export type BlockTiming = "range" | "start" | "allDay";

export interface BlockTimePickerProps {
  /** Defaults to "range". "start" hides Fim; "allDay" hides both times. */
  timing?: BlockTiming;
  /** The block's day; when given with `onDayChange`, a Dia row comes first. */
  day?: string;
  onDayChange?: (day: string) => void;
  block: MinuteRange;
  onBlockChange: (block: MinuteRange) => void;
  /** Title of an event the block overlaps, if any. */
  clashTitle?: string;
}

/**
 * Day, start and end of a new block, each with − and + around the value itself (a day, or
 * 15 minutes). Tapping the value opens the device's own calendar or clock. Moving the start
 * keeps the duration.
 */
export function BlockTimePicker({
  timing = "range",
  day,
  onDayChange,
  block,
  onBlockChange,
  clashTitle,
}: BlockTimePickerProps) {
  return (
    <div className="flex flex-col gap-3 rounded-card bg-surface-tint p-3">
      {day && onDayChange && <DayRow day={day} onChange={onDayChange} />}
      {timing !== "allDay" && (
        <TimeRow
          label="Início"
          minute={block.startMin}
          canStepBack={block.startMin > 0}
          canStepForward={block.startMin < DAY_MIN - BLOCK_MIN}
          onChange={(minute) => onBlockChange(setBlockStart(block, minute))}
        />
      )}
      {timing === "range" && (
        <TimeRow
          label="Fim"
          minute={block.endMin}
          canStepBack={block.endMin > block.startMin + BLOCK_MIN}
          canStepForward={block.endMin < DAY_MIN}
          onChange={(minute) => onBlockChange(setBlockEnd(block, minute))}
        />
      )}
      <div className="flex items-center justify-between gap-3 px-1">
        <span className="text-label text-secondary tabular-nums">
          {timing === "allDay"
            ? "Dia todo"
            : timing === "start"
              ? `${formatMinuteOfDay(block.startMin)} · sem fim`
              : formatBlockLabel(block)}
        </span>
        {timing === "allDay" ? null : clashTitle ? (
          <span className="min-w-0 truncate text-label text-primary">Bate com {clashTitle}</span>
        ) : (
          <span className="text-label text-secondary">Livre</span>
        )}
      </div>
    </div>
  );
}

interface TimeRowProps {
  label: string;
  minute: number;
  canStepBack: boolean;
  canStepForward: boolean;
  onChange: (minute: number) => void;
}

function TimeRow({ label, minute, canStepBack, canStepForward, onChange }: TimeRowProps) {
  const inputId = useId();
  // A time field can't show 24:00, so an end at midnight reads as 23:59.
  const value = formatMinuteOfDay(Math.min(minute, DAY_MIN - 1));

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={inputId} className="px-1 text-label text-secondary">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <StepButton
          label={`${label} 15 minutos antes`}
          disabled={!canStepBack}
          onClick={() => onChange(stepMinute(minute, -1))}
        >
          <Minus size={20} strokeWidth={1.75} aria-hidden="true" />
        </StepButton>
        <input
          id={inputId}
          type="time"
          step={900}
          value={value}
          onChange={(event) => {
            const next = parseMinuteOfDay(event.target.value);
            if (next !== null) onChange(next);
          }}
          className={FIELD}
        />
        <StepButton
          label={`${label} 15 minutos depois`}
          disabled={!canStepForward}
          onClick={() => onChange(stepMinute(minute, 1))}
        >
          <Plus size={20} strokeWidth={1.75} aria-hidden="true" />
        </StepButton>
      </div>
    </div>
  );
}

function DayRow({ day, onChange }: { day: string; onChange: (day: string) => void }) {
  const inputId = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={inputId} className="px-1 text-label text-secondary">
        Dia
      </label>
      <div className="flex items-center gap-2">
        <StepButton
          label="Dia anterior"
          disabled={false}
          onClick={() => onChange(addDaysToKey(day, -1))}
        >
          <Minus size={20} strokeWidth={1.75} aria-hidden="true" />
        </StepButton>
        <input
          id={inputId}
          type="date"
          required
          value={day}
          onChange={(event) => {
            if (/^\d{4}-\d{2}-\d{2}$/.test(event.target.value)) onChange(event.target.value);
          }}
          className={FIELD}
        />
        <StepButton
          label="Próximo dia"
          disabled={false}
          onClick={() => onChange(addDaysToKey(day, 1))}
        >
          <Plus size={20} strokeWidth={1.75} aria-hidden="true" />
        </StepButton>
      </div>
    </div>
  );
}

const FIELD =
  "h-touch min-w-0 flex-1 rounded-input bg-surface text-center text-heading text-primary tabular-nums shadow-hairline focus:outline-none focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2";

function StepButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="size-touch shrink-0 inline-flex items-center justify-center rounded-pill bg-surface text-primary shadow-hairline hover:bg-surface-dim active:bg-surface-dim disabled:opacity-40 cursor-pointer disabled:cursor-default"
    >
      {children}
    </button>
  );
}
