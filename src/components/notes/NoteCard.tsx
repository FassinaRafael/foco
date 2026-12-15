import { Pin } from "lucide-react";
import { Link } from "react-router";
import { Tag } from "../ui/Tag";

export interface NoteCardProps {
  to: string;
  title: string;
  preview: string;
  dateLabel: string;
  projectLabel?: string;
  pinned?: boolean;
}

export function NoteCard({
  to,
  title,
  preview,
  dateLabel,
  projectLabel,
  pinned = false,
}: NoteCardProps) {
  return (
    <Link
      to={to}
      className="bg-surface rounded-card p-card shadow-hairline flex flex-col gap-2 hover:bg-surface/90 active:scale-[0.99] transition-[transform,background-color]"
    >
      <div className="flex items-start justify-between gap-2">
        <h2 className="min-w-0 flex-1 text-heading text-primary text-balance [overflow-wrap:anywhere]">
          {title || "Sem título"}
        </h2>
        {pinned && (
          <span className="inline-flex items-center gap-1 rounded-pill bg-accent-tint px-2 py-0.5 text-caption font-semibold text-accent-text shrink-0">
            <Pin size={12} strokeWidth={2} aria-hidden="true" />
            <span className="sr-only">Nota fixada</span>
          </span>
        )}
      </div>
      {preview && (
        <p className="text-body text-secondary line-clamp-2 [overflow-wrap:anywhere]">{preview}</p>
      )}
      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="min-w-0">
          {projectLabel && (
            <Tag tone="project" className="max-w-full">
              <span className="truncate">{projectLabel}</span>
            </Tag>
          )}
        </div>
        <span className="text-label text-secondary shrink-0 whitespace-nowrap">{dateLabel}</span>
      </div>
    </Link>
  );
}
