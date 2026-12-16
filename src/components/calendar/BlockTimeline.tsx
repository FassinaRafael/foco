import { useRef, useState, type CSSProperties, type KeyboardEvent, type RefObject } from "react";
import {
  BLOCK_STEP,
  formatBlockLabel,
  formatBlockRange,
  formatMinuteOfDay,
  moveBlock,
  resizeBlock,
  type MinuteRange,
} from "../../domain/blocks";
import { usePointerDrag } from "../../lib/usePointerDrag";

export interface BlockTimelineProps {
  window: MinuteRange;
  block: MinuteRange;
  busy: Array<{ id: string; title: string; range: MinuteRange }>;
  nowMinute?: number;
  onBlockChange: (block: MinuteRange) => void;
}

type DragPart = "move" | "start" | "end";

const KEY_DELTAS: Record<string, number> = {
  ArrowRight: BLOCK_STEP,
  ArrowUp: BLOCK_STEP,
  ArrowLeft: -BLOCK_STEP,
  ArrowDown: -BLOCK_STEP,
};

function sameRange(a: MinuteRange, b: MinuteRange): boolean {
  return a.startMin === b.startMin && a.endMin === b.endMin;
}

interface BlockDragOptions {
  block: MinuteRange;
  /** Minutes the track spans (the window). */
  span: number;
  trackRef: RefObject<HTMLDivElement | null>;
  apply: (part: DragPart, base: MinuteRange, deltaMin: number) => void;
  onDraggingChange: (dragging: boolean) => void;
}

/** Drag for one part of the block: pixels since the touch become minutes of the window. */
function useBlockDrag(part: DragPart, options: BlockDragOptions) {
  const origin = useRef(options.block);
  const width = useRef(0);
  return usePointerDrag({
    onStart: () => {
      origin.current = options.block;
      width.current = options.trackRef.current?.getBoundingClientRect().width ?? 0;
      options.onDraggingChange(true);
    },
    onMove: ({ dx }) => {
      if (width.current <= 0) return;
      options.apply(part, origin.current, (dx / width.current) * options.span);
    },
    onEnd: () => options.onDraggingChange(false),
  });
}

/** Horizontal 4-hour timeline where a new block is dragged and stretched in 15-minute steps. */
export function BlockTimeline({
  window,
  block,
  busy,
  nowMinute,
  onBlockChange,
}: BlockTimelineProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const span = window.endMin - window.startMin;
  const percent = (minute: number) => ((minute - window.startMin) / span) * 100;

  function apply(part: DragPart, base: MinuteRange, delta: number) {
    const next =
      part === "move" ? moveBlock(base, delta, window) : resizeBlock(base, part, delta, window);
    if (!sameRange(next, block)) onBlockChange(next);
  }

  const dragOptions = {
    block,
    span,
    trackRef,
    apply,
    onDraggingChange: setDragging,
  };
  const moveDrag = useBlockDrag("move", dragOptions);
  const startDrag = useBlockDrag("start", dragOptions);
  const endDrag = useBlockDrag("end", dragOptions);

  function handleKey(part: DragPart) {
    return (event: KeyboardEvent) => {
      const delta = KEY_DELTAS[event.key];
      if (delta === undefined) return;
      event.preventDefault();
      apply(part, block, delta);
    };
  }

  const hours: number[] = [];
  for (let minute = Math.ceil(window.startMin / 60) * 60; minute <= window.endMin; minute += 60) {
    hours.push(minute);
  }

  const blockStyle: CSSProperties = {
    left: `${percent(block.startMin)}%`,
    width: `${percent(block.endMin) - percent(block.startMin)}%`,
  };
  const snap = "motion-safe:transition-[left,width] motion-safe:duration-120 ease-out";
  const handleClasses =
    "absolute bottom-0 h-touch w-touch -translate-x-1/2 flex items-center justify-center touch-none cursor-ew-resize rounded-tag focus-visible:outline-2 focus-visible:outline-accent";

  return (
    <div className="flex flex-col gap-2">
      <p className="text-body-strong text-primary tabular-nums">{formatBlockLabel(block)}</p>
      {/* Side padding keeps the 44px edge handles inside the sheet at the window's ends. */}
      <div className="px-5.5">
        <div ref={trackRef} className="relative h-24 bg-surface-tint rounded-card">
          {hours.map((minute) => (
            <div
              key={minute}
              aria-hidden="true"
              className="absolute inset-y-0 border-l border-border-subtle"
              style={{ left: `${percent(minute)}%` }}
            >
              {minute < window.endMin && (
                <span className="absolute top-0.5 left-1 text-caption text-secondary">
                  {formatMinuteOfDay(minute)}
                </span>
              )}
            </div>
          ))}
          {busy.map((item) => (
            <div
              key={item.id}
              className="absolute bottom-1 h-8 bg-surface-dim rounded-tag px-1 overflow-hidden"
              style={{
                left: `${percent(Math.max(item.range.startMin, window.startMin))}%`,
                width: `${Math.max(
                  percent(Math.min(item.range.endMin, window.endMin)) -
                    percent(Math.max(item.range.startMin, window.startMin)),
                  2,
                )}%`,
              }}
            >
              <span className="text-caption text-secondary truncate block">{item.title}</span>
            </div>
          ))}
          {nowMinute !== undefined &&
            nowMinute >= window.startMin &&
            nowMinute <= window.endMin && (
              <div
                aria-hidden="true"
                className="absolute top-5 bottom-0 w-0.5 bg-accent-text"
                style={{ left: `${percent(nowMinute)}%` }}
              >
                <span className="block size-1.5 rounded-full bg-accent-text -ml-0.5 -mt-0.75" />
              </div>
            )}
          <div
            role="slider"
            tabIndex={0}
            aria-label="Mover bloco"
            aria-valuemin={window.startMin}
            aria-valuemax={window.endMin - (block.endMin - block.startMin)}
            aria-valuenow={block.startMin}
            aria-valuetext={formatBlockRange(block)}
            onKeyDown={handleKey("move")}
            onPointerDown={moveDrag.onPointerDown}
            className={[
              "absolute top-5 bottom-1 bg-accent-tint border border-accent rounded-tag touch-none cursor-grab focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              dragging ? "shadow-float" : "",
              snap,
            ].join(" ")}
            style={blockStyle}
          />
          <div
            role="slider"
            tabIndex={0}
            aria-label="Início do bloco"
            aria-valuemin={window.startMin}
            aria-valuemax={block.endMin - BLOCK_STEP}
            aria-valuenow={block.startMin}
            aria-valuetext={formatMinuteOfDay(block.startMin)}
            onKeyDown={handleKey("start")}
            onPointerDown={startDrag.onPointerDown}
            className={[handleClasses, snap].join(" ")}
            style={{ left: `${percent(block.startMin)}%` }}
          >
            <span className="h-6 w-1 rounded-pill bg-accent" aria-hidden="true" />
          </div>
          <div
            role="slider"
            tabIndex={0}
            aria-label="Fim do bloco"
            aria-valuemin={block.startMin + BLOCK_STEP}
            aria-valuemax={window.endMin}
            aria-valuenow={block.endMin}
            aria-valuetext={formatMinuteOfDay(block.endMin)}
            onKeyDown={handleKey("end")}
            onPointerDown={endDrag.onPointerDown}
            className={[handleClasses, snap].join(" ")}
            style={{ left: `${percent(block.endMin)}%` }}
          >
            <span className="h-6 w-1 rounded-pill bg-accent" aria-hidden="true" />
          </div>
        </div>
      </div>
    </div>
  );
}
