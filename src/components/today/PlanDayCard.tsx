import { CalendarCheck } from "lucide-react";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";

export interface PlanDayCardProps {
  /** "2 atrasadas · 3 sem data · 1 nos próximos dias". */
  summary: string;
  onPlan: () => void;
  onDismiss: () => void;
}

/** Hoje, once a day: an invitation to choose what goes into today. */
export function PlanDayCard({ summary, onPlan, onDismiss }: PlanDayCardProps) {
  return (
    <Card as="article" className="rounded-section flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <span className="size-9 shrink-0 rounded-tag bg-accent-tint text-accent-text inline-flex items-center justify-center">
          <CalendarCheck size={18} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-body-strong text-primary">Planejar o dia</h2>
          <p className="text-label text-secondary">{summary}</p>
        </div>
      </div>
      <div className="flex items-center justify-end gap-2">
        <Button variant="text" onClick={onDismiss}>
          Agora não
        </Button>
        <Button variant="primary" onClick={onPlan}>
          Planejar
        </Button>
      </div>
    </Card>
  );
}
