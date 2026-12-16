import { useEffect, useState } from "react";
import { celebrateFeedback } from "../../lib/haptics";
import { ProgressRing } from "../ui/ProgressRing";

export interface ProjectProgressCardProps {
  projectName: string;
  done: number;
  total: number;
  percent: number;
}

/**
 * Progress ring of the project detail. Ticking the last open task here closes the project the
 * way Hoje closes the day (DESIGN.md §5, moments): the ring beats and bursts, the texts rise
 * again and the phone vibrates twice. Opening a project that is already done stays still.
 */
export function ProjectProgressCard({
  projectName,
  done,
  total,
  percent,
}: ProjectProgressCardProps) {
  const complete = total > 0 && done >= total;
  const [previousDone, setPreviousDone] = useState(done);
  const [closed, setClosed] = useState(false);
  if (done !== previousDone) {
    setPreviousDone(done);
    setClosed(done > previousDone && complete);
  }

  useEffect(() => {
    if (closed) celebrateFeedback();
  }, [closed]);

  return (
    <article className="bg-surface rounded-section p-card shadow-hairline">
      <ProgressRing
        value={percent}
        segments={{ done, total }}
        label={`Progresso de ${projectName}`}
        celebrate
      >
        <div className="flex flex-col">
          <span
            key={closed ? "closed" : "open"}
            className={["text-section-number text-primary", closed ? "moment-rise" : ""].join(" ")}
          >
            {percent}%
          </span>
          <span
            key={closed ? "closed-label" : "open-label"}
            className={["text-label text-secondary", closed ? "moment-rise-later" : ""].join(" ")}
          >
            {done} de {total} {total === 1 ? "tarefa" : "tarefas"}
          </span>
        </div>
      </ProgressRing>
    </article>
  );
}
