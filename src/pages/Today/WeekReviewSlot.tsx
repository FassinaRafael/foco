import { useState } from "react";
import { useNavigate } from "react-router";
import { WeekReviewCard } from "../../components/review/WeekReviewCard";
import type { ISODate, Project, Task } from "../../data/types";
import {
  reviewWeekRange,
  shouldOfferWeekReview,
  weekReviewCounts,
  weekReviewSummary,
} from "../../domain/weekReview";
import { fromDateKey } from "../../lib/dates";
import { getWeekReviewedOn, markWeekReviewed } from "../../lib/weekReviewStore";

/** Hoje's "Revisão da semana" card: on Sunday, once a week on this device. */
export function WeekReviewSlot({
  tasks,
  projects,
  today,
}: {
  tasks: readonly Task[];
  projects: readonly Project[];
  today: ISODate;
}) {
  const navigate = useNavigate();
  const [reviewedOn, setReviewedOn] = useState(getWeekReviewedOn);

  const counts = weekReviewCounts(tasks, projects, today);
  if (!shouldOfferWeekReview(counts, reviewedOn, today, fromDateKey(today).getDay())) return null;

  function close() {
    const weekStart = reviewWeekRange(today).week.start;
    markWeekReviewed(weekStart);
    setReviewedOn(weekStart);
  }

  return (
    <WeekReviewCard
      summary={weekReviewSummary(counts)}
      onReview={() => {
        close();
        void navigate("/semana");
      }}
      onDismiss={close}
    />
  );
}
