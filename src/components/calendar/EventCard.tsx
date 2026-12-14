export interface EventCardProps {
  timeLabel: string;
  title: string;
}

export function EventCard({ timeLabel, title }: EventCardProps) {
  return (
    <div className="grid grid-cols-[88px_1fr] items-center gap-2">
      <span className="text-label text-secondary">{timeLabel}</span>
      <div className="bg-surface rounded-card px-row py-3 text-body-strong text-primary">
        {title}
      </div>
    </div>
  );
}
