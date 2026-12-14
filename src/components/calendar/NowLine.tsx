export interface NowLineProps {
  timeLabel: string;
}

export function NowLine({ timeLabel }: NowLineProps) {
  return (
    <div
      className="grid grid-cols-[88px_1fr] items-center gap-2 py-1"
      aria-label={`Horário atual: ${timeLabel}`}
    >
      <span className="text-caption font-semibold text-accent-pressed">{timeLabel}</span>
      <div className="flex items-center">
        <span className="size-2 rounded-full bg-accent -ml-1 shrink-0" aria-hidden="true" />
        <div className="h-[1.5px] flex-1 bg-accent" aria-hidden="true" />
      </div>
    </div>
  );
}
