import { useRef, useState, type KeyboardEvent } from "react";
import { clampFocusMinutes, FOCUS_MAX, FOCUS_MIN } from "../../domain/focus";
import { angleFromCenter, dialRawMinutes } from "../../lib/dragMath";
import { usePointerDrag } from "../../lib/usePointerDrag";

export interface DurationDialProps {
  minutes: number;
  onChange: (minutes: number) => void;
  size?: number;
  viewTransitionName?: string;
}

const VIEWBOX = 200;
const CENTER = VIEWBOX / 2;
const RADIUS = 84;
const STROKE = 12;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const KEY_STEPS: Record<string, number> = {
  ArrowRight: 5,
  ArrowUp: 5,
  ArrowLeft: -5,
  ArrowDown: -5,
  PageUp: 15,
  PageDown: -15,
};

/** Focus duration ring: drag around it (one turn = 60 min) or use the keyboard. */
export function DurationDial({
  minutes,
  onChange,
  size = 200,
  viewTransitionName,
}: DurationDialProps) {
  const [dragging, setDragging] = useState(false);
  const latest = useRef(minutes);
  const latestRaw = useRef(minutes);
  const rect = useRef<DOMRect | null>(null);
  const element = useRef<HTMLDivElement>(null);

  const drag = usePointerDrag({
    onStart: () => {
      latest.current = minutes;
      latestRaw.current = minutes;
      rect.current = element.current?.getBoundingClientRect() ?? null;
      setDragging(true);
    },
    onMove: ({ event }) => {
      const box = rect.current;
      if (!box) return;
      const angle = angleFromCenter(
        event.clientX,
        event.clientY,
        box.left + box.width / 2,
        box.top + box.height / 2,
      );
      latestRaw.current = dialRawMinutes(latestRaw.current, angle);
      const next = clampFocusMinutes(latestRaw.current);
      if (next !== latest.current) {
        latest.current = next;
        onChange(next);
      }
    },
    onEnd: () => setDragging(false),
  });

  function handleKeyDown(event: KeyboardEvent) {
    let next: number | undefined;
    if (event.key === "Home") next = FOCUS_MIN;
    else if (event.key === "End") next = FOCUS_MAX;
    else if (event.key in KEY_STEPS)
      next = clampFocusMinutes(minutes + (KEY_STEPS[event.key] ?? 0));
    if (next === undefined) return;
    event.preventDefault();
    if (next !== minutes) onChange(next);
  }

  const lap = minutes % 60 === 0 ? 60 : minutes % 60;
  const secondLap = minutes > 60;
  const offset = CIRCUMFERENCE * (1 - lap / 60);
  const knobAngle = ((lap / 60) * 360 * Math.PI) / 180;
  const knobX = CENTER + RADIUS * Math.sin(knobAngle);
  const knobY = CENTER - RADIUS * Math.cos(knobAngle);

  return (
    <div
      ref={element}
      role="slider"
      tabIndex={0}
      aria-label="Duração do foco"
      aria-valuemin={FOCUS_MIN}
      aria-valuemax={FOCUS_MAX}
      aria-valuenow={minutes}
      aria-valuetext={`${minutes} minutos`}
      onKeyDown={handleKeyDown}
      onPointerDown={drag.onPointerDown}
      className="relative mx-auto touch-none select-none rounded-pill cursor-grab focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`} aria-hidden="true">
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
          className={secondLap ? "stroke-accent-tint" : "stroke-track"}
        />
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${CENTER} ${CENTER})`}
          className="stroke-accent"
        />
        <circle
          cx={knobX}
          cy={knobY}
          r={STROKE}
          strokeWidth={3}
          className={[
            "fill-surface stroke-accent origin-center motion-safe:transition-transform motion-safe:duration-150 ease-out",
            dragging ? "scale-110" : "",
          ].join(" ")}
          style={{ transformBox: "fill-box" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span
          className="text-display text-primary tabular-nums"
          style={viewTransitionName ? { viewTransitionName } : undefined}
        >
          {minutes}
        </span>
        <span className="text-label text-secondary">min</span>
      </div>
    </div>
  );
}
