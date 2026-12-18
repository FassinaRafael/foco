import { Tag } from "../ui/Tag";

export interface TrashNoteRowProps {
  title: string;
  preview: string;
  /** "Apaga em 12 dias". */
  daysLeftLabel: string;
  /** Last day in the trash: the tag turns urgent. */
  lastDay: boolean;
  onOpen: () => void;
}

/** A note in the trash: opens its sheet (restore or erase). */
export function TrashNoteRow({ title, preview, daysLeftLabel, lastDay, onOpen }: TrashNoteRowProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      className="w-full text-left bg-surface rounded-card p-card shadow-hairline flex flex-col gap-1.5 hover:bg-surface/90 active:scale-[0.99] transition-[transform,background-color] cursor-pointer"
    >
      <span className="flex items-start justify-between gap-2">
        <span className="min-w-0 flex-1 text-body-strong text-primary [overflow-wrap:anywhere]">
          {title || "Sem título"}
        </span>
        <Tag tone={lastDay ? "urgent" : "neutral"}>{daysLeftLabel}</Tag>
      </span>
      {preview && (
        <span className="text-label text-secondary line-clamp-2 [overflow-wrap:anywhere]">
          {preview}
        </span>
      )}
    </button>
  );
}
