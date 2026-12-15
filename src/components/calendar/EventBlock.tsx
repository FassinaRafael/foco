import { DAY_MINUTES, type DayBlock } from "../../domain/calendar";

export interface EventBlockProps {
  block: DayBlock;
  timeLabel: string;
  dayAriaLabel: string;
  compact?: boolean;
  isDayView?: boolean;
  onClick: (id: string) => void;
}

const MIN_VISIBLE_MINUTES = 15;
const SHORT_MINUTES = 30;

/** Positioned event block inside a 24-hour day column, with 44px touch target fallback. */
export function EventBlock({
  block,
  timeLabel,
  dayAriaLabel,
  compact = false,
  isDayView = false,
  onClick,
}: EventBlockProps) {
  const heightMinutes = Math.max(block.heightMin, MIN_VISIBLE_MINUTES);
  const isShort = compact || block.heightMin < SHORT_MINUTES;

  const toneClasses = block.past
    ? "bg-surface-dim text-secondary border-control-off"
    : block.current
      ? "bg-accent-tint text-accent-text border-accent shadow-hairline"
      : "bg-accent-tint text-accent-text border-accent";

  return (
    <div
      className="absolute p-0.5 z-10"
      style={{
        top: `${(block.topMin / DAY_MINUTES) * 100}%`,
        height: `${(heightMinutes / DAY_MINUTES) * 100}%`,
        left: `${(block.lane / block.lanes) * 100}%`,
        width: `${(1 / block.lanes) * 100}%`,
      }}
    >
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onClick(block.id);
        }}
        aria-label={`${block.event.title}, ${dayAriaLabel}, ${timeLabel}`}
        className={[
          "relative size-full min-h-6 rounded-card px-2 py-1 text-left border-l-[3px] flex flex-col justify-start overflow-hidden transition-colors cursor-pointer active:scale-[0.99]",
          "before:content-[''] before:absolute before:-inset-y-2.5 before:inset-x-0",
          toneClasses,
        ].join(" ")}
      >
        <span
          className={[
            "leading-tight",
            isDayView ? "text-body-strong" : "text-label font-medium",
            isShort ? "line-clamp-1" : "line-clamp-2",
          ].join(" ")}
        >
          {block.event.title}
        </span>
        {!isShort && (
          <span
            className={[
              "text-caption leading-tight tabular-nums truncate",
              block.current ? "font-semibold" : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {timeLabel}
          </span>
        )}
      </button>
    </div>
  );
}
