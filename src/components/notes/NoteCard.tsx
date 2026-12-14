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
      className="block bg-surface rounded-card p-card flex flex-col gap-2 hover:bg-surface/90 transition-colors"
    >
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-heading text-primary text-balance">{title || "Sem título"}</h2>
        {pinned && (
          <span
            className="shrink-0 mt-1 text-accent-pressed flex items-center"
            aria-label="Nota fixada"
          >
            <Pin size={16} strokeWidth={1.75} aria-hidden="true" />
          </span>
        )}
      </div>
      {preview && <p className="text-body text-secondary line-clamp-2">{preview}</p>}
      <div className="flex items-center justify-between pt-1">
        <div>{projectLabel && <Tag tone="project">{projectLabel}</Tag>}</div>
        <span className="text-label text-secondary">{dateLabel}</span>
      </div>
    </Link>
  );
}
