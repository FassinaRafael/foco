import { CalendarCheck, CalendarRange } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { NoticeStrip, type NoticeStripProps } from "../../components/today/NoticeStrip";
import type { ISODate, Project, Task } from "../../data/types";
import { planningCandidates, planningSummary, shouldOfferPlanning } from "../../domain/dayPlanning";
import {
  reviewWeekRange,
  shouldOfferWeekReview,
  weekReviewCounts,
  weekReviewSummary,
} from "../../domain/weekReview";
import { fromDateKey } from "../../lib/dates";
import { getDayPlannedOn, markDayPlanned } from "../../lib/dayPlanStore";
import { getWeekReviewedOn, markWeekReviewed } from "../../lib/weekReviewStore";

/** "Revisão da semana": on Sunday, once a week on this device. */
function useWeekReviewNotice(
  tasks: readonly Task[],
  projects: readonly Project[],
  today: ISODate,
): NoticeStripProps | null {
  const navigate = useNavigate();
  const [reviewedOn, setReviewedOn] = useState(getWeekReviewedOn);

  const counts = weekReviewCounts(tasks, projects, today);
  if (!shouldOfferWeekReview(counts, reviewedOn, today, fromDateKey(today).getDay())) return null;

  function close() {
    const weekStart = reviewWeekRange(today).week.start;
    markWeekReviewed(weekStart);
    setReviewedOn(weekStart);
  }

  return {
    icon: CalendarRange,
    title: "Revisão da semana",
    summary: weekReviewSummary(counts),
    actionLabel: "Revisar",
    onAction: () => {
      close();
      void navigate("/semana");
    },
    onDismiss: close,
  };
}

/** "Planejar o dia": once a day on this device, while there is something to plan. */
function usePlanDayNotice(tasks: readonly Task[], today: ISODate): NoticeStripProps | null {
  const navigate = useNavigate();
  const [plannedOn, setPlannedOn] = useState(getDayPlannedOn);

  const candidates = planningCandidates(tasks, today);
  if (!shouldOfferPlanning(candidates, plannedOn, today)) return null;

  function close() {
    markDayPlanned(today);
    setPlannedOn(today);
  }

  return {
    icon: CalendarCheck,
    title: "Planejar o dia",
    summary: planningSummary(candidates),
    actionLabel: "Planejar",
    onAction: () => {
      close();
      void navigate("/planejar");
    },
    onDismiss: close,
  };
}

/** Hoje's notice strip: one notice at a time, the week review first. */
export function TodayNotice({
  tasks,
  projects,
  today,
}: {
  tasks: readonly Task[];
  projects: readonly Project[];
  today: ISODate;
}) {
  const week = useWeekReviewNotice(tasks, projects, today);
  const plan = usePlanDayNotice(tasks, today);
  const notice = week ?? plan;
  // The key swaps the strip when one notice gives way to the next.
  return notice ? <NoticeStrip key={notice.title} {...notice} /> : null;
}
