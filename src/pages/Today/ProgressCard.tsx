import { CheckSquare, Repeat } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { ProgressRing } from "../../components/ui/ProgressRing";
import type { Progress } from "../../domain/progress";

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
  return (
    <Card as="article" className="rounded-section flex flex-col gap-3.5">
      <ProgressRing
        value={progress.percent}
        size={64}
        segments={{ done: progress.done, total: progress.total }}
        label="Progresso de hoje"
      >
        <div className="flex flex-col gap-0.5">
          <span className="text-section-number text-primary">
            {progress.done} de {progress.total} feitos
          </span>
          <span className="text-label text-secondary">{subtitle}</span>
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
