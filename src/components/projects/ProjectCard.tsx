import { Calendar, Check } from "lucide-react";
import { Link } from "react-router";
import type { ProjectIcon } from "../../domain/projectIcons";
import { ProgressBar, type ProgressBarSegments } from "../ui/ProgressBar";
import { Tag, type TagTone } from "../ui/Tag";
import { ProjectIconGlyph } from "./ProjectIconGlyph";
import { useJustRestored } from "../../lib/recentlyRestored";

export interface ProjectCardProps {
  /** The project, to mark it when Desfazer brought it back. */
  id?: string;
  to: string;
  name: string;
  /** Shown before the name when the project has one. */
  icon?: ProjectIcon;
  percent: number;
  progressText: string;
  compactProgressText?: string;
  nextTaskLabel?: string;
  segments?: ProgressBarSegments;
  dueLabel?: string;
  dueTone?: TagTone;
  /** "2 atrasadas": open tasks past their date. */
  overdueLabel?: string;
  /** No tasks yet: the bar and the count give way to "Sem tarefas". */
  empty?: boolean;
}

/** Icon of the deadline tag: a check once delivered, a calendar for a date, none when urgent or archived. */
function dueIcon(label: string, tone: TagTone) {
  if (tone !== "neutral" || label === "Arquivado") return undefined;
  return label === "Entregue" ? Check : Calendar;
}

export function ProjectCard({
  id,
  to,
  name,
  icon,
  percent,
  progressText,
  compactProgressText,
  nextTaskLabel,
  segments,
  dueLabel,
  dueTone = "neutral",
  overdueLabel,
  empty = false,
}: ProjectCardProps) {
  const restored = useJustRestored(id);
  return (
    <Link
      to={to}
      className={[
        "bg-surface rounded-card p-card shadow-hairline flex flex-col gap-2.5 hover:bg-surface-dim active:scale-[0.99] transition-[transform,background-color]",
        restored ? "animate-restored" : "",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex items-center gap-2">
          {icon && <ProjectIconGlyph icon={icon} />}
          <h3 className="text-heading text-primary text-balance">{name}</h3>
        </div>
        {dueLabel && (
          <Tag tone={dueTone} icon={dueIcon(dueLabel, dueTone)}>
            {dueLabel}
          </Tag>
        )}
      </div>
      {empty ? (
        <span className="text-label text-secondary">Sem tarefas</span>
      ) : (
        <>
          <ProgressBar value={percent} segments={segments} label={`Progresso de ${name}`} />
          <div className="flex items-center justify-between gap-2">
            <span className="min-w-0 flex items-center gap-2">
              {overdueLabel && (
                <Tag tone="urgent" dot>
                  {overdueLabel}
                </Tag>
              )}
              <span className="min-w-0 truncate text-label text-secondary">
                {nextTaskLabel ? `Próxima: ${nextTaskLabel}` : progressText}
              </span>
            </span>
            <span className="text-label text-primary shrink-0">
              {compactProgressText ?? `${percent}%`}
            </span>
          </div>
        </>
      )}
    </Link>
  );
}
