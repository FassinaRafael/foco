import { Check } from "lucide-react";
import { ProgressRing } from "../ui/ProgressRing";

export interface DaySummaryCardItem {
  id: string;
  title: string;
  kind: "task" | "habit";
}

export interface DaySummaryCardProps {
  done: number;
  total: number;
  percent: number;
  /** "4 tarefas · 2 hábitos · 1 h 20 de foco". */
  line: string;
  items: readonly DaySummaryCardItem[];
}

/** The day note's summary: the day's ring, what got done and the list of it. */
export function DaySummaryCard({ done, total, percent, line, items }: DaySummaryCardProps) {
  return (
    <section
      aria-label="Resumo do dia"
      className="bg-surface-tint rounded-card p-3.5 flex flex-col gap-3"
    >
      <ProgressRing value={percent} size={40} segments={{ done, total }} label="Progresso do dia">
        <div className="flex-1 min-w-0 flex flex-col">
          <span className="text-body font-semibold text-primary">
            {done} de {total} feitos
          </span>
          <span className="text-label text-secondary">{line}</span>
        </div>
      </ProgressRing>
      {items.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {items.map((item) => (
            <li
              key={`${item.kind}-${item.id}`}
              className="flex items-center gap-2 text-label text-primary"
            >
              <span
                aria-hidden="true"
                className={[
                  "size-4 shrink-0 inline-flex items-center justify-center bg-accent text-white",
                  item.kind === "habit" ? "rounded-full" : "rounded-tag",
                ].join(" ")}
              >
                <Check size={10} strokeWidth={3} />
              </span>
              <span className="min-w-0 truncate">{item.title}</span>
              <span className="sr-only">{item.kind === "habit" ? "(hábito)" : "(tarefa)"}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
