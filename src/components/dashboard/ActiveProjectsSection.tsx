import { FolderKanban } from "lucide-react";
import { Link } from "react-router";
import { CountUp } from "../ui/CountUp";
import { ProgressBar } from "../ui/ProgressBar";
import { Tag } from "../ui/Tag";
import { DashboardCard } from "./DashboardCard";
import { useDashboardMoment } from "./dashboardMoment";

export interface ActiveProjectCardItem {
  id: string;
  to: string;
  name: string;
  areaName?: string;
  percent: number;
  done: number;
  total: number;
  status: "active" | "done" | "overdue";
  nextTaskTitle?: string;
  todayCount: number;
  todayChipLabel?: string;
}

export interface ActiveProjectsSectionProps {
  items: ReadonlyArray<ActiveProjectCardItem>;
}

/** Highlights up to 2 active projects side-by-side with completion %, next task and today badge. */
export function ActiveProjectsSection({ items }: ActiveProjectsSectionProps) {
  const moment = useDashboardMoment();
  if (items.length === 0) {
    return (
      <DashboardCard icon={FolderKanban} title="Em andamento" headingId="dashboard-active-projects">
        <p className="text-body text-secondary">Nenhum projeto ativo.</p>
        <Link
          to="/projetos"
          className="min-h-touch self-start px-4 rounded-button bg-surface border border-border-subtle text-primary text-body-strong inline-flex items-center hover:bg-surface-tint transition-colors"
        >
          Ver projetos
        </Link>
      </DashboardCard>
    );
  }

  return (
    <section
      aria-label="Em andamento"
      className={
        items.length === 1 ? "grid grid-cols-1 gap-3" : "grid grid-cols-2 gap-3 items-stretch"
      }
    >
      {items.map((item) => {
        const tone = item.status === "overdue" ? "urgent" : "accent";
        const footerText = item.nextTaskTitle
          ? `Próxima: ${item.nextTaskTitle}`
          : item.status === "done"
            ? "Tudo concluído"
            : "Sem tarefas abertas";

        return (
          <Link
            key={item.id}
            to={item.to}
            className="bg-surface rounded-section p-card shadow-hairline min-w-0 flex flex-col justify-between gap-3 hover:bg-surface-dim active:scale-[0.99] transition-[transform,background-color]"
          >
            <div className="flex flex-col gap-1.5 min-w-0">
              <div className="flex flex-col gap-1 min-w-0">
                <h2 className="text-heading text-primary line-clamp-2 break-words">{item.name}</h2>
                {item.areaName && (
                  <Tag tone="neutral" className="self-start max-w-full truncate">
                    {item.areaName}
                  </Tag>
                )}
              </div>
              <span className="text-display text-primary tabular-nums">
                <CountUp value={item.percent} enabled={moment} />%
              </span>
            </div>

            <div className="flex flex-col gap-2 min-w-0">
              <ProgressBar
                value={item.percent}
                segments={{ done: item.done, total: item.total }}
                tone={tone}
                label={`Progresso de ${item.name}`}
                animateIn={moment}
              />
              <div className="flex items-end justify-between gap-2 min-w-0">
                <p className="text-label text-secondary line-clamp-2 min-w-0 flex-1">
                  {footerText}
                </p>
                {item.todayChipLabel && (
                  <span className="bg-surface-tint text-primary rounded-pill px-2 py-0.5 text-caption font-semibold tabular-nums shrink-0">
                    {item.todayChipLabel}
                  </span>
                )}
              </div>
            </div>
          </Link>
        );
      })}
    </section>
  );
}
