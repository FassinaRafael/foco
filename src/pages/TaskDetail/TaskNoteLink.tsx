import { ChevronRight, FileText } from "lucide-react";
import { Link } from "react-router";
import { useNote } from "../../data/hooks/useEntity";
import type { Task } from "../../data/types";
import { noteCardText, notePlainText } from "../../lib/noteText";

/** "Da nota · Mercado": the note whose checklist item became this task. Hidden when it is gone. */
export function TaskNoteLink({ task }: { task: Task }) {
  const note = useNote(task.noteId);
  if (!note || note.deletedAt) return null;
  const { title } = noteCardText(note.title, notePlainText(note));
  return (
    <Link
      to={`/notas/${note.id}`}
      aria-label={`Abrir a nota ${title}`}
      className="bg-surface rounded-card px-row py-2.5 min-h-row-min shadow-hairline flex items-center justify-between gap-3 hover:bg-surface/80 active:scale-[0.99] transition-[transform,background-color]"
    >
      <span className="flex items-center gap-3 min-w-0">
        <FileText
          size={20}
          strokeWidth={1.75}
          className="text-secondary shrink-0"
          aria-hidden="true"
        />
        <span className="text-body text-secondary shrink-0">Da nota</span>
        <span className="text-body-strong text-primary truncate">{title}</span>
      </span>
      <ChevronRight
        size={18}
        strokeWidth={1.75}
        className="text-secondary shrink-0"
        aria-hidden="true"
      />
    </Link>
  );
}
