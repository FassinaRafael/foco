import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState, type RefObject } from "react";
import {
  canShiftWindow,
  defaultBlock,
  initialWindow,
  moveBlock,
  overlappingSlot,
  shiftWindow,
  type BusySlot,
  type MinuteRange,
} from "../../domain/blocks";
import { BottomSheet } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { BlockTimeline } from "./BlockTimeline";

export interface QuickBlockSheetProps {
  open: boolean;
  onClose: () => void;
  now: Date;
  /** Today's (or focused day's) events as spans (`busySlots`). */
  dayEvents: BusySlot[];
  /** Up to 3 titles of today's open tasks. */
  suggestions: string[];
  onSubmit: (input: { title: string; block: MinuteRange }) => void;
  /** Opens the full form, carrying what was typed and chosen so far. */
  onMoreOptions: (draft: { title: string; block: MinuteRange }) => void;
  /** Initial block when opening from a grid tap (defaults to `defaultBlock(now)`). */
  initialBlock?: MinuteRange;
  /** Initial 4h timeline window (defaults to `initialWindow(now)`). */
  initialWindowRange?: MinuteRange;
  /** Whether to draw the current-time marker inside the 4h timeline. */
  showNowLine?: boolean;
  /** Optional subtitle naming the target day when different from today. */
  dayLabel?: string;
}

const SHIFT_HOURS = 2;
const INSTANT_MIN = 15;

/** Bottom sheet to add an event by dragging a block on a 4-hour timeline. */
export function QuickBlockSheet({ open, onClose, ...rest }: QuickBlockSheetProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  return (
    <BottomSheet open={open} onClose={onClose} title="Novo bloco" initialFocusRef={headingRef}>
      <QuickBlockForm {...rest} headingRef={headingRef} />
    </BottomSheet>
  );
}

// Mounted only while the sheet is open, so each opening starts from "now".
function QuickBlockForm({
  now,
  dayEvents,
  suggestions,
  onSubmit,
  onMoreOptions,
  initialBlock,
  initialWindowRange,
  showNowLine = true,
  dayLabel,
  headingRef,
}: Omit<QuickBlockSheetProps, "open" | "onClose"> & {
  headingRef: RefObject<HTMLHeadingElement | null>;
}) {
  const [title, setTitle] = useState("");
  const [window, setWindow] = useState(() => initialWindowRange ?? initialWindow(now));
  const [block, setBlock] = useState(() => initialBlock ?? defaultBlock(now));

  const busy = dayEvents
    .map((slot) => ({
      ...slot,
      range: {
        startMin: slot.range.startMin,
        endMin: Math.max(slot.range.endMin, slot.range.startMin + INSTANT_MIN),
      },
    }))
    .filter((item) => item.range.startMin < window.endMin && item.range.endMin > window.startMin);
  const clash = overlappingSlot(block, dayEvents);
  const nowMinute = showNowLine ? now.getHours() * 60 + now.getMinutes() : undefined;

  function shift(hours: number) {
    const next = shiftWindow(window, hours);
    setWindow(next);
    setBlock((current) => moveBlock(current, 0, next));
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (title.trim()) onSubmit({ title: title.trim(), block });
      }}
    >
      <div className="flex flex-col gap-0.5">
        <h2 ref={headingRef} tabIndex={-1} className="text-heading text-primary focus:outline-none">
          Novo bloco
        </h2>
        {dayLabel && <p className="text-label text-secondary">{dayLabel}</p>}
      </div>
      <Input
        label="Título do bloco"
        hideLabel
        placeholder="O que vai fazer?"
        value={title}
        onChange={setTitle}
      />
      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              aria-label={`Usar ${suggestion}`}
              onClick={() => setTitle(suggestion)}
              className="h-chip max-w-full px-3.5 rounded-pill border border-border-subtle bg-surface text-label text-secondary hover:bg-surface-tint truncate cursor-pointer"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between -mx-2">
        <button
          type="button"
          aria-label="Duas horas antes"
          disabled={!canShiftWindow(window, -SHIFT_HOURS)}
          onClick={() => shift(-SHIFT_HOURS)}
          className="size-touch inline-flex items-center justify-center rounded-pill text-primary hover:bg-surface-tint disabled:opacity-40 cursor-pointer"
        >
          <ChevronLeft size={20} strokeWidth={1.75} aria-hidden="true" />
        </button>
        <span className="text-label text-secondary">Arraste o bloco ou estique as pontas</span>
        <button
          type="button"
          aria-label="Duas horas depois"
          disabled={!canShiftWindow(window, SHIFT_HOURS)}
          onClick={() => shift(SHIFT_HOURS)}
          className="size-touch inline-flex items-center justify-center rounded-pill text-primary hover:bg-surface-tint disabled:opacity-40 cursor-pointer"
        >
          <ChevronRight size={20} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
      <BlockTimeline
        window={window}
        block={block}
        busy={busy}
        nowMinute={nowMinute}
        onBlockChange={setBlock}
      />
      {clash && <p className="text-label text-secondary">Choca com {clash.title}</p>}
      <div className="flex flex-col gap-1">
        <Button type="submit" fullWidth disabled={!title.trim()}>
          Adicionar à agenda
        </Button>
        <Button variant="text" onClick={() => onMoreOptions({ title: title.trim(), block })}>
          Mais opções
        </Button>
      </div>
    </form>
  );
}
