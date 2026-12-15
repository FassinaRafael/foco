export interface NowLineProps {
  timeLabel: string;
}

export function NowLine({ timeLabel }: NowLineProps) {
  return (
    <div
      className="grid grid-cols-[52px_1fr] gap-2.5 items-center py-0.5"
      aria-label={`Horário atual: ${timeLabel}`}
    >
      <span className="rounded-pill bg-accent-tint px-1.5 py-0.5 text-center text-caption font-semibold text-accent-text">
        {timeLabel}
      </span>
      <div className="flex items-center">
        <span
          className="size-2 rounded-full bg-accent ring-4 ring-accent-tint -ml-0.5 shrink-0"
          aria-hidden="true"
        />
        <div className="h-[1.5px] flex-1 bg-accent ml-1" aria-hidden="true" />
      </div>
    </div>
  );
}
