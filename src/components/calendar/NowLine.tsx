export interface NowLineProps {
  timeLabel: string;
}

export function NowLine({ timeLabel }: NowLineProps) {
  return (
    <div
      className="grid grid-cols-[var(--spacing-time-gutter)_1fr] gap-2.5 items-center py-0.5"
      aria-label={`Horário atual: ${timeLabel}`}
    >
      <span className="rounded-pill bg-milestone-tint px-1.5 py-0.5 text-center text-caption font-semibold text-milestone-text tabular-nums">
        {timeLabel}
      </span>
      <div className="flex items-center">
        <span
          className="size-2 rounded-full bg-milestone ring-4 ring-milestone-tint -ml-0.5 shrink-0"
          aria-hidden="true"
        />
        <div className="h-[1.5px] flex-1 bg-milestone ml-1" aria-hidden="true" />
      </div>
    </div>
  );
}
