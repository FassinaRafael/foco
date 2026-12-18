import { CalendarCheck, CalendarClock, CalendarRange, CalendarX } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { useToast } from "../../app/toastContext";
import { NoticeStrip, type NoticeStripProps } from "../../components/today/NoticeStrip";
import { restoreUnfitTasks, undoRefit, unfitTasks } from "../../data/repositories/tasksRepo";
import type { CalendarEvent, ISODate, Project, Task } from "../../data/types";
import { planningCandidates, planningSummary, shouldOfferPlanning } from "../../domain/dayPlanning";
import { eventsOnDay } from "../../domain/events";
import { planRefit } from "../../domain/fitDay";
import {
  reviewWeekRange,
  shouldOfferWeekReview,
  weekReviewCounts,
  weekReviewSummary,
} from "../../domain/weekReview";
import { addDaysToKey, fromDateKey } from "../../lib/dates";
import { getDayPlannedOn, markDayPlanned } from "../../lib/dayPlanStore";
import { markRefitSeen, pauseRefit, skipUnplaced, useDayRefit } from "../../lib/dayRefitStore";
import { getWeekReviewedOn, markWeekReviewed } from "../../lib/weekReviewStore";

/** A fitted task ran late and there is no room left for it today: tomorrow, or no time. */
function useUnplacedNotice(
  tasks: readonly Task[],
  events: readonly CalendarEvent[],
  now: Date,
  today: ISODate,
): NoticeStripProps | null {
  const showToast = useToast();
  const refit = useDayRefit(today);
  if (refit.paused) return null;

  const skipped = new Set(refit.skipped ?? []);
  const titles = new Map(tasks.map((task) => [task.id, task.title]));
  const ids = planRefit(tasks, eventsOnDay(events, today), now, today).unplaced.filter(
    (id) => !skipped.has(id) && titles.has(id),
  );
  if (ids.length === 0) return null;
  const names = ids.map((id) => titles.get(id) ?? "");
  const one = ids.length === 1;

  async function unfit(dueDate: ISODate | undefined, message: string) {
    try {
      const snapshot = await unfitTasks(ids, dueDate);
      showToast({
        message,
        actionLabel: "Desfazer",
        onAction: async () => {
          try {
            await restoreUnfitTasks(snapshot);
          } catch {
            showToast({ message: "Não foi possível desfazer." });
          }
        },
      });
    } catch {
      showToast({ message: "Não foi possível mudar." });
    }
  }

  return {
    icon: CalendarX,
    title: one ? `${names[0]} não coube hoje` : `${ids.length} tarefas não couberam hoje`,
    summary: one ? "O horário passou e não sobra tempo até as 22h." : names.join(" · "),
    actionLabel: "Passar para amanhã",
    onAction: () =>
      void unfit(addDaysToKey(today, 1), one ? "Passou para amanhã" : "Passaram para amanhã"),
    secondaryLabel: "Tirar o horário",
    onSecondary: () =>
      void unfit(undefined, one ? "Ficou hoje, sem horário" : "Ficaram hoje, sem horário"),
    onDismiss: () => skipUnplaced(today, ids),
  };
}

/** "Reorganizei seu dia": the foco moved fitted tasks because the day ran late. */
function useRefitNotice(tasks: readonly Task[], today: ISODate): NoticeStripProps | null {
  const showToast = useToast();
  const refit = useDayRefit(today);
  const titles = new Map(tasks.map((task) => [task.id, task.title]));
  const moves = refit.moves.filter((move) => titles.has(move.id));
  if (refit.paused || moves.length === 0) return null;
  const first = moves[0];
  if (!first) return null;
  const firstTitle = titles.get(first.id) ?? "";

  return {
    icon: CalendarClock,
    title: "Reorganizei seu dia",
    summary:
      moves.length === 1
        ? `${firstTitle} agora às ${first.to}, antes às ${first.from}`
        : `${moves.length} tarefas com novo horário · ${firstTitle} agora às ${first.to}`,
    actionLabel: "Desfazer",
    onAction: () => {
      undoRefit(moves, today)
        .then(() => {
          pauseRefit(today);
          showToast({ message: "Voltei os horários. Hoje não mexo mais neles." });
        })
        .catch(() => showToast({ message: "Não foi possível desfazer." }));
    },
    onDismiss: () => markRefitSeen(today),
  };
}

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

/**
 * Hoje's notice strip, one notice at a time: what didn't fit, then what moved (both about the
 * next hours), then the week review, then planning the day.
 */
export function TodayNotice({
  tasks,
  projects,
  events,
  now,
  today,
}: {
  tasks: readonly Task[];
  projects: readonly Project[];
  events: readonly CalendarEvent[];
  now: Date;
  today: ISODate;
}) {
  const unplaced = useUnplacedNotice(tasks, events, now, today);
  const refit = useRefitNotice(tasks, today);
  const week = useWeekReviewNotice(tasks, projects, today);
  const plan = usePlanDayNotice(tasks, today);
  const notice = unplaced ?? refit ?? week ?? plan;
  // The key swaps the strip when one notice gives way to the next.
  return notice ? <NoticeStrip key={notice.title} {...notice} /> : null;
}
