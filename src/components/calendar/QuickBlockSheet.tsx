import { useRef, useState, type RefObject } from "react";
import {
  defaultBlock,
  overlappingSlot,
  type BusySlot,
  type MinuteRange,
} from "../../domain/blocks";
import { BottomSheet } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { SegmentedControl } from "../ui/SegmentedControl";
import { BlockTimePicker, type BlockTiming } from "./BlockTimePicker";

export interface QuickBlockSheetProps {
  open: boolean;
  onClose: () => void;
  now: Date;
  /** Today's date key. */
  today: string;
  /** The day the block starts on (defaults to today); it can be changed in the sheet. */
  initialDay?: string;
  /** A day's events as spans (`busySlots`), to warn about a clash. */
  busyOn: (day: string) => BusySlot[];
  /** Up to 3 titles of open tasks. */
  suggestions: string[];
  /** "Hoje", "Qua, 16 dez": the chosen day, under the heading. */
  describeDay: (day: string) => string;
  onSubmit: (input: {
    title: string;
    block: MinuteRange;
    day: string;
    /** "start": no end time; "allDay": the whole day, with no times. */
    timing: BlockTiming;
  }) => void;
  /** Initial block when opening from a grid tap (defaults to `defaultBlock(now)`). */
  initialBlock?: MinuteRange;
}

const TIMING_OPTIONS = [
  { value: "range", label: "Com fim" },
  { value: "start", label: "Sem fim" },
  { value: "allDay", label: "Dia todo" },
] as const satisfies ReadonlyArray<{ value: BlockTiming; label: string }>;

/** Bottom sheet to add an event: a title, then the day, start and end with − and + buttons. */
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
  today,
  initialDay,
  busyOn,
  suggestions,
  describeDay,
  onSubmit,
  initialBlock,
  headingRef,
}: Omit<QuickBlockSheetProps, "open" | "onClose"> & {
  headingRef: RefObject<HTMLHeadingElement | null>;
}) {
  const [title, setTitle] = useState("");
  const [day, setDay] = useState(() => initialDay ?? today);
  const [block, setBlock] = useState(() => initialBlock ?? defaultBlock(now));
  const [timing, setTiming] = useState<BlockTiming>("range");
  // With no end, the block is an instant: it clashes only with an event under its start.
  const checked =
    timing === "start" ? { startMin: block.startMin, endMin: block.startMin + 1 } : block;
  const clash = timing === "allDay" ? undefined : overlappingSlot(checked, busyOn(day));

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (title.trim()) onSubmit({ title: title.trim(), block, day, timing });
      }}
    >
      <div className="flex flex-col gap-0.5">
        <h2 ref={headingRef} tabIndex={-1} className="text-heading text-primary focus:outline-none">
          Novo bloco
        </h2>
        <p className="text-label text-secondary">{describeDay(day)}</p>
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
      <SegmentedControl
        role="radiogroup"
        ariaLabel="Horário"
        className="w-full [&>button]:flex-1"
        options={TIMING_OPTIONS}
        value={timing}
        onChange={setTiming}
      />
      <BlockTimePicker
        timing={timing}
        day={day}
        onDayChange={setDay}
        block={block}
        onBlockChange={setBlock}
        clashTitle={clash?.title}
      />
      <Button type="submit" fullWidth disabled={!title.trim()}>
        Adicionar à agenda
      </Button>
    </form>
  );
}
