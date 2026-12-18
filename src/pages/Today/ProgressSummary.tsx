import { useEffect, useState } from "react";
import { Link, useInRouterContext } from "react-router";
import { ProgressRing } from "../../components/ui/ProgressRing";
import type { Progress } from "../../domain/progress";
import { celebrateFeedback } from "../../lib/haptics";

export interface ProgressSummaryProps {
  progress: Progress;
  subtitle: string;
  taskDone: number;
  taskTotal: number;
  habitDone: number;
  habitTotal: number;
}

/** Today's progress ring with the task and habit counts (the top of Hoje's day card). */
export function ProgressSummary({
  progress,
  subtitle,
  taskDone,
  taskTotal,
  habitDone,
  habitTotal,
}: ProgressSummaryProps) {
  const inRouter = useInRouterContext();
  const weekLinkClasses =
    "text-label text-accent-text hover:underline shrink-0 min-h-touch inline-flex items-center -my-2 px-1";

  // One more item done: the ring's segment sweeps in and that is enough (no "+1", no nudge,
  // 2026-12-18). The last item closes the day: the ring celebrates and the texts rise again
  // (DESIGN.md §5).
  const complete = progress.total > 0 && progress.done >= progress.total;
  const [previousDone, setPreviousDone] = useState(progress.done);
  const [closed, setClosed] = useState(false);
  if (progress.done !== previousDone) {
    setPreviousDone(progress.done);
    setClosed(progress.done > previousDone && complete);
  }

  useEffect(() => {
    if (closed) celebrateFeedback();
  }, [closed]);

  return (
    <ProgressRing
      value={progress.percent}
      size={64}
      segments={{ done: progress.done, total: progress.total }}
      label="Progresso de hoje"
      celebrate
    >
      <div className="flex-1 min-w-0 flex flex-col gap-0.5">
        <div className="flex items-baseline justify-between gap-2">
          <span
            key={closed ? "closed" : "open"}
            className={[
              "text-section-number text-primary min-w-0",
              closed ? "moment-rise" : "",
            ].join(" ")}
          >
            {progress.done} de {progress.total} feitos
          </span>
          {inRouter ? (
            <Link to="/painel" className={weekLinkClasses}>
              Ver semana
            </Link>
          ) : (
            <a href="/painel" className={weekLinkClasses}>
              Ver semana
            </a>
          )}
        </div>
        <span
          key={closed ? "closed" : "open"}
          className={["text-label text-secondary", closed ? "moment-rise-later" : ""].join(" ")}
        >
          {subtitle}
        </span>
        <span className="text-caption text-secondary">
          <span>
            {taskDone} de {taskTotal} {taskTotal === 1 ? "tarefa" : "tarefas"}
          </span>
          {" · "}
          <span>
            {habitDone} de {habitTotal} {habitTotal === 1 ? "hábito" : "hábitos"}
          </span>
        </span>
      </div>
    </ProgressRing>
  );
}
