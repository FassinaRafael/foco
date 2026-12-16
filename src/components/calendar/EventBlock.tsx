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
/** Below this, a Day view block has no room for two lines: title and time share one line. */
const INLINE_MINUTES = 60;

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
  const isInline = isDayView && !compact && block.heightMin < INLINE_MINUTES;
  const isShort = !isInline && (compact || block.heightMin < SHORT_MINUTES);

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
        data-layout={isInline ? "inline" : "stacked"}
        className={[
          "relative size-full min-h-6 rounded-card px-2 text-left border-l-[3px] flex overflow-hidden transition-colors cursor-pointer active:scale-[0.99]",
          isInline ? "flex-row items-start gap-1.5 py-0.5" : "flex-col justify-start py-1",
          "before:content-[''] before:absolute before:-inset-y-2.5 before:inset-x-0",
          toneClasses,
        ].join(" ")}
      >
        <span
          className={[
            "leading-tight",
            isInline
              ? "text-label font-semibold truncate min-w-0"
              : isDayView
                ? "text-body-strong"
                : "text-label font-medium",
            isInline ? "" : isShort ? "line-clamp-1" : "line-clamp-2",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {block.event.title}
        </span>
        {!isShort && (
          <span
            className={[
              "text-caption leading-tight tabular-nums truncate",
              isInline ? "shrink-0 pt-px" : "",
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
