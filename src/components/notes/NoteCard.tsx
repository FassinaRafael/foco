import { CalendarDays, ListChecks, Paperclip, Pin } from "lucide-react";
import { Link } from "react-router";
import { highlightParts, type ChecklistProgress } from "../../lib/noteText";
import { Tag } from "../ui/Tag";
import { useJustRestored } from "../../lib/recentlyRestored";

export interface NoteCardProps {
  /** The note, to mark it when Desfazer brought it back. */
  id?: string;
  to: string;
  title: string;
  preview: string;
  dateLabel: string;
  projectLabel?: string;
  /** A day note ("Nota do dia" tag). */
  dayNote?: boolean;
  pinned?: boolean;
  /** Progress of the note's task lists ("3 de 5"). */
  checklist?: ChecklistProgress | null;
  /** How many files the note has. */
  attachments?: number;
  /** Search term to mark in the title and preview. */
  highlight?: string;
  /** Router state passed to the note (e.g. where to go back to). */
  linkState?: unknown;
}

export function NoteCard({
  id,
  to,
  title,
  preview,
  dateLabel,
  projectLabel,
  dayNote = false,
  pinned = false,
  checklist,
  attachments = 0,
  highlight = "",
  linkState,
}: NoteCardProps) {
  const restored = useJustRestored(id);
  return (
    <Link
      to={to}
      state={linkState}
      className={[
        "bg-surface rounded-card p-card shadow-hairline flex flex-col gap-2 hover:bg-surface/90 active:scale-[0.99] transition-[transform,background-color]",
        restored ? "animate-restored" : "",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-2">
        <h2 className="min-w-0 flex-1 text-heading text-primary text-balance [overflow-wrap:anywhere]">
          <Highlighted text={title || "Sem título"} query={highlight} />
        </h2>
        {pinned && (
          <span className="inline-flex items-center gap-1 rounded-pill bg-accent-tint px-2 py-0.5 text-caption font-semibold text-accent-text shrink-0">
            <Pin size={12} strokeWidth={2} aria-hidden="true" />
            <span className="sr-only">Nota fixada</span>
          </span>
        )}
      </div>
      {preview && (
        <p className="text-body text-secondary line-clamp-2 [overflow-wrap:anywhere]">
          <Highlighted text={preview} query={highlight} />
        </p>
      )}
      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="min-w-0 flex items-center gap-1.5">
          {dayNote && <Tag icon={CalendarDays}>Nota do dia</Tag>}
          {projectLabel && (
            <Tag tone="project" className="min-w-0 max-w-full">
              <span className="truncate">{projectLabel}</span>
            </Tag>
          )}
          {checklist && (
            <Tag icon={ListChecks}>
              <span className="tabular-nums">
                {checklist.done} de {checklist.total}
              </span>
              <span className="sr-only"> itens feitos</span>
            </Tag>
          )}
          {attachments > 0 && (
            <Tag icon={Paperclip}>
              <span className="tabular-nums">{attachments}</span>
              <span className="sr-only">{attachments === 1 ? " anexo" : " anexos"}</span>
            </Tag>
          )}
        </div>
        <span className="text-label text-secondary shrink-0 whitespace-nowrap">{dateLabel}</span>
      </div>
    </Link>
  );
}

function Highlighted({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return text;
  return highlightParts(text, query).map((part, index) =>
    part.match ? (
      <mark key={index} className="bg-accent-tint text-accent-text rounded-sm">
        {part.text}
      </mark>
    ) : (
      part.text
    ),
  );
}
