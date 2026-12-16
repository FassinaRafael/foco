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
import { BlockTimePicker } from "./BlockTimePicker";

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
  /** Optional subtitle naming the target day when different from today. */
  dayLabel?: string;
}

/** Bottom sheet to add an event: a title, then the start and end with − and + buttons. */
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
  dayLabel,
  headingRef,
}: Omit<QuickBlockSheetProps, "open" | "onClose"> & {
  headingRef: RefObject<HTMLHeadingElement | null>;
}) {
  const [title, setTitle] = useState("");
  const [block, setBlock] = useState(() => initialBlock ?? defaultBlock(now));
  const clash = overlappingSlot(block, dayEvents);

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
      <BlockTimePicker block={block} onBlockChange={setBlock} clashTitle={clash?.title} />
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
