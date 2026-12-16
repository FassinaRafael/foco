import { CheckSquare, Repeat } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useInRouterContext } from "react-router";
import { Card } from "../../components/ui/Card";
import { ProgressRing } from "../../components/ui/ProgressRing";
import type { Progress } from "../../domain/progress";
import { celebrateFeedback } from "../../lib/haptics";

export interface ProgressCardProps {
  progress: Progress;
  subtitle: string;
  taskDone: number;
  taskTotal: number;
  habitDone: number;
  habitTotal: number;
}

/** Today's progress ring with the task and habit counters. */
export function ProgressCard({
  progress,
  subtitle,
  taskDone,
  taskTotal,
  habitDone,
  habitTotal,
}: ProgressCardProps) {
  const inRouter = useInRouterContext();
  const weekLinkClasses =
    "text-label text-accent-text hover:underline shrink-0 min-h-touch inline-flex items-center -my-2 px-1";

  // A new "+1" (fresh key) each time one more item is done; undoing hides it. The last item
  // closes the day instead: the ring celebrates and the texts rise again (DESIGN.md §5).
  const complete = progress.total > 0 && progress.done >= progress.total;
  const [previousDone, setPreviousDone] = useState(progress.done);
  const [bump, setBump] = useState(0);
  const [closed, setClosed] = useState(false);
  if (progress.done !== previousDone) {
    const grew = progress.done > previousDone;
    const closing = grew && complete;
    setPreviousDone(progress.done);
    setClosed(closing);
    setBump(grew && !closing ? bump + 1 : 0);
  }

  useEffect(() => {
    if (closed) celebrateFeedback();
  }, [closed]);

  return (
    <Card as="article" className="rounded-section flex flex-col gap-3.5">
      <ProgressRing
        value={progress.percent}
        size={64}
        segments={{ done: progress.done, total: progress.total }}
        label="Progresso de hoje"
        celebrate
      >
        <div className="flex-1 min-w-0 flex flex-col gap-0.5">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span
                key={progress.done}
                className={[
                  "text-section-number text-primary",
                  closed ? "moment-rise" : bump > 0 ? "moment-nudge" : "",
                ].join(" ")}
              >
                {progress.done} de {progress.total} feitos
              </span>
              {bump > 0 && (
                <span
                  key={bump}
                  aria-hidden="true"
                  className="animate-bump text-label text-accent-text"
                >
                  +1
                </span>
              )}
            </div>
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
        </div>
      </ProgressRing>
      <div className="grid grid-cols-2 gap-2">
        <div className="bg-surface-tint rounded-card px-2.5 py-2 flex items-center gap-2 text-label text-primary">
          <CheckSquare
            size={16}
            strokeWidth={1.75}
            className="text-secondary shrink-0"
            aria-hidden="true"
          />
          <span>
            {taskDone} de {taskTotal} {taskTotal === 1 ? "tarefa" : "tarefas"}
          </span>
        </div>
        <div className="bg-surface-tint rounded-card px-2.5 py-2 flex items-center gap-2 text-label text-primary">
          <Repeat
            size={16}
            strokeWidth={1.75}
            className="text-secondary shrink-0"
            aria-hidden="true"
          />
          <span>
            {habitDone} de {habitTotal} {habitTotal === 1 ? "hábito" : "hábitos"}
          </span>
        </div>
      </div>
    </Card>
  );
}
