import { Minus, Plus } from "lucide-react";
import { type ReactNode, useId } from "react";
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

export interface BlockTimePickerProps {
  block: MinuteRange;
  onBlockChange: (block: MinuteRange) => void;
  /** Title of an event the block overlaps, if any. */
  clashTitle?: string;
}

/**
 * Start and end of a new block, each with − and + (15 minutes) around the time itself.
 * Tapping the time opens the device's own clock. Moving the start keeps the duration.
 */
export function BlockTimePicker({ block, onBlockChange, clashTitle }: BlockTimePickerProps) {
  return (
    <div className="flex flex-col gap-3 rounded-card bg-surface-tint p-3">
      <TimeRow
        label="Início"
        minute={block.startMin}
        canStepBack={block.startMin > 0}
        canStepForward={block.startMin < DAY_MIN - BLOCK_MIN}
        onChange={(minute) => onBlockChange(setBlockStart(block, minute))}
      />
      <TimeRow
        label="Fim"
        minute={block.endMin}
        canStepBack={block.endMin > block.startMin + BLOCK_MIN}
        canStepForward={block.endMin < DAY_MIN}
        onChange={(minute) => onBlockChange(setBlockEnd(block, minute))}
      />
      <div className="flex items-center justify-between gap-3 px-1">
        <span className="text-label text-secondary tabular-nums">{formatBlockLabel(block)}</span>
        {clashTitle ? (
          <span className="min-w-0 truncate text-label text-primary">
            Bate com {clashTitle}
          </span>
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
          className="h-touch min-w-0 flex-1 rounded-input bg-surface text-center text-heading text-primary tabular-nums shadow-hairline focus:outline-none focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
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
