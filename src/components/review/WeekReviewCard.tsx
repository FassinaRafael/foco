import { CalendarRange } from "lucide-react";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";

export interface WeekReviewCardProps {
  /** "5 feitas · 2 para trás · 3 na semana que vem". */
  summary: string;
  onReview: () => void;
  onDismiss: () => void;
}

/** Hoje, on Sunday: an invitation to look back at the week and ahead at the next one. */
export function WeekReviewCard({ summary, onReview, onDismiss }: WeekReviewCardProps) {
  return (
    <Card as="article" className="rounded-section flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <span className="size-9 shrink-0 rounded-tag bg-accent-tint text-accent-text inline-flex items-center justify-center">
          <CalendarRange size={18} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-body-strong text-primary">Revisão da semana</h2>
          <p className="text-label text-secondary">{summary}</p>
        </div>
      </div>
      <div className="flex items-center justify-end gap-2">
        <Button variant="text" onClick={onDismiss}>
          Agora não
        </Button>
        <Button variant="primary" onClick={onReview}>
          Revisar
        </Button>
      </div>
    </Card>
  );
}
