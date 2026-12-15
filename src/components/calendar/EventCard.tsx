import { Link } from "react-router";

export interface EventCardProps {
  timeLabel: string;
  title: string;
  /** Shown inside the card subtitle, for events outside today (e.g. "Ter, 15 dez"). */
  dateLabel?: string;
  /** Opens the event when given. */
  to?: string;
  past?: boolean;
  durationLabel?: string;
  countdownLabel?: string;
  /** Just created: enters with an animation and a brief highlight. */
  isNew?: boolean;
}

export function EventCard({
  timeLabel,
  title,
  dateLabel,
  to,
  past = false,
  durationLabel,
  countdownLabel,
  isNew = false,
}: EventCardProps) {
  const startTime = timeLabel.split("–")[0] ?? timeLabel;
  const showFullTime = Boolean(dateLabel || countdownLabel || (!past && timeLabel.includes("–")));
  const subtitle = dateLabel ? `${dateLabel} · ${timeLabel}` : timeLabel;

  const cardClasses = [
    "min-w-0 rounded-card px-row py-3 flex items-center justify-between gap-2.5 active:scale-[0.99] transition-[transform,background-color]",
    past ? "bg-surface-dim text-secondary" : "bg-surface shadow-hairline",
    isNew ? "animate-highlight" : "",
  ].join(" ");

  const content = (
    <>
      <div className="min-w-0 flex flex-col">
        <span
          className={[
            "break-words",
            past ? "text-body text-secondary" : "text-body-strong text-primary",
          ].join(" ")}
        >
          {title}
        </span>
        {showFullTime && <span className="text-label text-secondary">{subtitle}</span>}
      </div>
      {countdownLabel ? (
        <span className="rounded-pill bg-accent-tint text-accent-text px-2 py-0.75 text-caption font-semibold shrink-0">
          {countdownLabel}
        </span>
      ) : (
        durationLabel && <span className="text-label text-secondary shrink-0">{durationLabel}</span>
      )}
    </>
  );

  return (
    <div
      className={[
        "grid grid-cols-[52px_1fr] gap-2.5 items-center",
        isNew ? "animate-row-in" : "",
      ].join(" ")}
    >
      <span className="text-label text-secondary text-center">{startTime}</span>
      {to ? (
        <Link
          to={to}
          aria-label={`${title}, ${dateLabel ? `${dateLabel}, ` : ""}${timeLabel}`}
          className={`${cardClasses} hover:bg-surface-tint`}
        >
          {content}
        </Link>
      ) : (
        <div className={cardClasses}>{content}</div>
      )}
    </div>
  );
}
