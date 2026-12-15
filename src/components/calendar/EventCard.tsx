import { Link } from "react-router";

export interface EventCardProps {
  timeLabel: string;
  title: string;
  /** Shown above the time, for events outside today (e.g. "ter, 15 dez"). */
  dateLabel?: string;
  /** Opens the event when given. */
  to?: string;
}

export function EventCard({ timeLabel, title, dateLabel, to }: EventCardProps) {
  const cardClasses = "bg-surface rounded-card px-row py-3 text-body-strong text-primary";
  return (
    <div className="grid grid-cols-[88px_1fr] items-center gap-2">
      <span className="flex flex-col">
        {dateLabel && <span className="text-caption text-secondary">{dateLabel}</span>}
        <span className="text-label text-secondary">{timeLabel}</span>
      </span>
      {to ? (
        <Link
          to={to}
          aria-label={`${title}, ${dateLabel ? `${dateLabel}, ` : ""}${timeLabel}`}
          className={`${cardClasses} block hover:bg-surface-tint transition-colors`}
        >
          {title}
        </Link>
      ) : (
        <div className={cardClasses}>{title}</div>
      )}
    </div>
  );
}
