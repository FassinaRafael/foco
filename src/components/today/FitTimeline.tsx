import { useState } from "react";
import { Chip } from "../ui/Chip";

export interface FitTimelineItem {
  key: string;
  kind: "task" | "event" | "free";
  /** "14:20–14:50". */
  time: string;
  /** Task or event title; free time has none. */
  title?: string;
  /** "30 min", or "livre · 1 h 10". */
  detail: string;
}

export interface FitTimeOption {
  /** "16:00", or null for no time. */
  value: string | null;
  label: string;
}

export interface FitTimelineProps {
  items: ReadonlyArray<FitTimelineItem>;
  /** The task whose other times show under it. */
  openKey?: string;
  onToggle: (key: string) => void;
  options: ReadonlyArray<FitTimeOption>;
  onOption: (value: string | null) => void;
}

const KIND_CLASSES: Record<FitTimelineItem["kind"], string> = {
  task: "bg-accent-tint text-accent-text",
  event: "bg-surface shadow-hairline text-primary",
  free: "border border-dashed border-border-subtle text-secondary",
};

/** The day as "Encaixar no dia" would leave it: tasks, events and free time, in order. */
export function FitTimeline({ items, openKey, onToggle, options, onOption }: FitTimelineProps) {
  // After a change of time, the times that moved come in again so the eye finds them.
  const signature = items.map((item) => `${item.key}=${item.time}`).join("|");
  const [previous, setPrevious] = useState(signature);
  const [moved, setMoved] = useState<ReadonlySet<string>>(new Set());
  if (signature !== previous) {
    const before = new Map(
      previous
        .split("|")
        .filter(Boolean)
        .map((pair) => pair.split("=") as [string, string]),
    );
    setPrevious(signature);
    setMoved(
      new Set(
        items
          .filter((item) => before.has(item.key) && before.get(item.key) !== item.time)
          .map((item) => item.key),
      ),
    );
  }

  return (
    <ol className="flex flex-col gap-list">
      {items.map((item) => {
        const body = (
          <>
            <span
              key={item.time}
              data-time-moved={moved.has(item.key) || undefined}
              className={`w-24 shrink-0 text-caption tabular-nums ${moved.has(item.key) ? "animate-time-moved" : ""}`}
            >
              {item.time}
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              {item.title && <span className="text-body break-words">{item.title}</span>}
              <span className="text-caption opacity-80">{item.detail}</span>
            </span>
          </>
        );
        const row = `rounded-card px-3 py-2.5 flex items-start gap-3 ${KIND_CLASSES[item.kind]}`;
        if (item.kind !== "task") {
          return (
            <li key={item.key} className={row}>
              {body}
            </li>
          );
        }
        const open = openKey === item.key;
        return (
          <li key={item.key} className="flex flex-col gap-2">
            <button
              type="button"
              aria-expanded={open}
              aria-label={`${item.title ?? ""}, ${item.time}. Mudar horário`}
              onClick={() => onToggle(item.key)}
              className={`${row} min-h-touch text-left cursor-pointer`}
            >
              {body}
            </button>
            {open && (
              <div
                className="flex flex-wrap gap-1.5 pl-3"
                role="group"
                aria-label={`Horário de ${item.title ?? ""}`}
              >
                {options.map((option) => (
                  <Chip key={option.value ?? "none"} onClick={() => onOption(option.value)}>
                    {option.label}
                  </Chip>
                ))}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
