import type { FocusHistoryCardProps } from "../../components/dashboard/FocusHistoryCard";
import type { FocusRecord, ISODate, Project } from "../../data/types";
import { focusWeek } from "../../domain/focusHistory";
import {
  formatFocusMinutes,
  formatShortDate,
  formatWeekRange,
  formatWeekdayShortPt,
} from "../formatters";

/** Props of the Painel's "Foco" card for the week around `today`. */
export function buildFocusHistoryModel(
  records: readonly FocusRecord[],
  projects: readonly Pick<Project, "id" | "name">[],
  today: ISODate,
): FocusHistoryCardProps {
  const week = focusWeek(records, projects, today);
  const longest = Math.max(0, ...week.days.map((day) => day.minutes));
  return {
    weekRangeLabel: formatWeekRange(week.days.map((day) => day.date)),
    ...(week.totalMinutes > 0 ? { totalLabel: formatFocusMinutes(week.totalMinutes) } : {}),
    days: week.days.map((day) => ({
      date: day.date,
      percent: longest > 0 ? Math.round((day.minutes / longest) * 100) : 0,
      label: formatWeekdayShortPt(day.date),
      isToday: day.date === today,
      ariaLabel: `${formatShortDate(day.date)}: ${
        day.minutes > 0 ? `${formatFocusMinutes(day.minutes)} de foco` : "sem foco"
      }`,
    })),
    projects: week.projects.map((project) => ({
      key: project.projectId ?? "sem-projeto",
      name: project.name,
      minutesLabel: formatFocusMinutes(project.minutes),
      percent: Math.round((project.minutes / week.totalMinutes) * 100),
    })),
  };
}
