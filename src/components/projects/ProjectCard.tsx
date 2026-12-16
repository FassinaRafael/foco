import { Calendar, Check } from "lucide-react";
import { Link } from "react-router";
import { ProgressBar, type ProgressBarSegments } from "../ui/ProgressBar";
import { Tag, type TagTone } from "../ui/Tag";

export interface ProjectCardProps {
  to: string;
  name: string;
  percent: number;
  progressText: string;
  compactProgressText?: string;
  nextTaskLabel?: string;
  segments?: ProgressBarSegments;
  dueLabel?: string;
  dueTone?: TagTone;
  /** Every task done: the bar turns positive. */
  delivered?: boolean;
}

const DUE_ICONS: Partial<Record<TagTone, typeof Calendar>> = {
  neutral: Calendar,
  milestone: Calendar,
  positive: Check,
};

export function ProjectCard({
  to,
  name,
  percent,
  progressText,
  compactProgressText,
  nextTaskLabel,
  segments,
  dueLabel,
  dueTone = "neutral",
  delivered = false,
}: ProjectCardProps) {
  return (
    <Link
      to={to}
      className="bg-surface rounded-card p-card shadow-hairline flex flex-col gap-2.5 hover:bg-surface-dim active:scale-[0.99] transition-[transform,background-color]"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-heading text-primary text-balance">{name}</h3>
        {dueLabel && (
          <Tag tone={dueTone} icon={dueLabel !== "Arquivado" ? DUE_ICONS[dueTone] : undefined}>
            {dueLabel}
          </Tag>
        )}
      </div>
      <ProgressBar
        value={percent}
        segments={segments}
        tone={delivered ? "positive" : "accent"}
        striped
        label={`Progresso de ${name}`}
      />
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 truncate text-label text-secondary">
          {nextTaskLabel ? `Próxima: ${nextTaskLabel}` : progressText}
        </span>
        <span className="text-label text-primary shrink-0">
          {compactProgressText ?? `${percent}%`}
        </span>
      </div>
    </Link>
  );
}
