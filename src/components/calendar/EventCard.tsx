import { Link } from "react-router";
import { useJustRestored } from "../../lib/recentlyRestored";
import { seriesIdFromId } from "../../domain/events";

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
  /** Happening now: how far in, from 0 to 1. Draws a thin bar along the bottom of the card. */
  progress?: number;
  /** Happening now: "faltam 15 min", after the time range. */
  remainingLabel?: string;
  /** Just created: enters with an animation and a brief highlight. */
  isNew?: boolean;
  /** The event (or one day of it), to mark it when Desfazer brought it back. */
  id?: string;
}

export function EventCard({
  timeLabel,
  title,
  dateLabel,
  to,
  past = false,
  durationLabel,
  countdownLabel,
  progress,
  remainingLabel,
  isNew: created = false,
  id,
}: EventCardProps) {
  const restored = useJustRestored(id === undefined ? undefined : seriesIdFromId(id));
  const isNew = created || restored;
  const startTime = timeLabel.split("–")[0] ?? timeLabel;
  const showFullTime = Boolean(dateLabel || countdownLabel || (!past && timeLabel.includes("–")));
  const subtitle = dateLabel ? `${dateLabel} · ${timeLabel}` : timeLabel;

  const cardClasses = [
    "relative overflow-hidden min-w-0 rounded-card px-row py-3 flex items-center justify-between gap-2.5 active:scale-[0.99] transition-[transform,background-color]",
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
        {showFullTime && (
          <span className="text-label text-secondary tabular-nums">
            {subtitle}
            {remainingLabel && (
              <>
                {" · "}
                <span className="font-semibold text-accent-text">{remainingLabel}</span>
              </>
            )}
          </span>
        )}
      </div>
      {countdownLabel ? (
        <span className="rounded-pill bg-accent-tint text-accent-text px-2 py-0.75 text-caption font-semibold shrink-0">
          {countdownLabel}
        </span>
      ) : (
        durationLabel && <span className="text-label text-secondary shrink-0">{durationLabel}</span>
      )}
      {progress !== undefined && <ProgressEdge fraction={progress} />}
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
          aria-label={`${title}, ${dateLabel ? `${dateLabel}, ` : ""}${timeLabel}${remainingLabel ? `, em andamento, ${remainingLabel}` : ""}`}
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

/**
 * Thin bar along the bottom edge of a card for an event that is happening: `track` with an
 * `accent` fill up to now. Shared by Hoje's agenda and the Agenda list (`WeekDayAgenda`).
 * The parent must be `relative overflow-hidden`; the time left is said in text next to it.
 */
export function ProgressEdge({ fraction }: { fraction: number }) {
  const percent = Math.min(100, Math.max(0, Math.round(fraction * 100)));
  return (
    <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.75 bg-track">
      <span
        data-testid="event-progress"
        className="block h-full rounded-r-pill bg-accent"
        style={{ width: `${percent}%` }}
      />
    </span>
  );
}
