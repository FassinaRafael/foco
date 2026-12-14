import { Link } from "react-router";
import { ProgressBar } from "../ui/ProgressBar";
import { Tag, type TagTone } from "../ui/Tag";

export interface ProjectCardProps {
  to: string;
  name: string;
  percent: number;
  progressText: string;
  dueLabel?: string;
  dueTone?: TagTone;
}

export function ProjectCard({
  to,
  name,
  percent,
  progressText,
  dueLabel,
  dueTone = "neutral",
}: ProjectCardProps) {
  return (
    <Link
      to={to}
      className="block bg-surface rounded-card p-card flex flex-col gap-3 hover:bg-surface/90 transition-colors"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-heading text-primary text-balance">{name}</h3>
        {dueLabel && <Tag tone={dueTone}>{dueLabel}</Tag>}
      </div>
      <ProgressBar value={percent} label={`Progresso de ${name}`} />
      <div className="flex items-center justify-between">
        <span className="text-label text-secondary">{progressText}</span>
        <span className="text-label text-primary">{percent}%</span>
      </div>
    </Link>
  );
}
