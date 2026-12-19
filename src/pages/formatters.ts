import {
  addDays,
  differenceInCalendarDays,
  format,
  getDay,
  getDaysInMonth,
  parseISO,
  startOfWeek,
  subDays,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import type { HeatmapCell, HeatmapLevel } from "../components/habits/Heatmap";
import type { MonthCalendarDay } from "../components/habits/MonthCalendar";
import type { WeekStripDay } from "../components/habits/WeekStrip";
import type { TagTone } from "../components/ui/Tag";
import { habitDayCounts, habitDayStatus, type StreakUnit } from "../domain/habits";
import type { ProjectDeadlineKind } from "../domain/projectDeadline";
import { addDaysToKey, toDateKey } from "../lib/dates";
import type { Area, Habit, HabitLog, HabitSchedule, RepeatRule, TaskPriority } from "../data/types";

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Baixa",
  medium: "Média",
  high: "Alta",
};

const WEEKDAY_SHORT_NAMES = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"] as const;
const WEEK_STRIP_LETTERS = ["S", "T", "Q", "Q", "S", "S", "D"] as const;
const WEEK_STRIP_NAMES = [
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
  "Domingo",
] as const;

function stripTrailingDot(value: string): string {
  return value.replace(/\.$/, "");
}

function capitalize(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatMinutesCompact(totalMinutes: number): string {
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes}`;
}

/** Focused time: "40 min", "2 h", "3 h 20". */
export function formatFocusMinutes(totalMinutes: number): string {
  return formatMinutesCompact(totalMinutes);
}

export function formatGreeting(now: Date): string {
  const hour = now.getHours();
  if (hour >= 5 && hour < 12) return "Bom dia";
  if (hour >= 12 && hour < 18) return "Boa tarde";
  return "Boa noite";
}

export function formatDurationMinutes(startIso: string, endIso: string): string {
  const diffMs = parseISO(endIso).getTime() - parseISO(startIso).getTime();
  const totalMinutes = Math.max(0, Math.round(diffMs / 60_000));
  return formatMinutesCompact(totalMinutes);
}

/** Time left in an event that is happening: "falta 1 min", "faltam 15 min", "faltam 1 h 10". */
export function formatRemaining(minutes: number): string {
  return minutes <= 1 ? "falta 1 min" : `faltam ${formatMinutesCompact(minutes)}`;
}

export function formatRelativeCountdown(targetIso: string, now: Date): string {
  const diffMs = parseISO(targetIso).getTime() - now.getTime();
  const diffMinutes = Math.floor(diffMs / 60_000);
  if (diffMinutes <= 0) return "agora";
  return `em ${formatMinutesCompact(diffMinutes)}`;
}

export function formatRelativeDue(dueDateIso: string, todayIso: string): string {
  const diffDays = differenceInCalendarDays(parseISO(dueDateIso), parseISO(todayIso));
  if (diffDays < 0) return "atrasado";
  if (diffDays === 0) return "vence hoje";
  if (diffDays === 1) return "em 1 dia";
  if (diffDays <= 7) return `em ${diffDays} dias`;
  return formatShortDate(dueDateIso);
}

export function formatTodaySubtitle(isoDate: string): string {
  const date = parseISO(isoDate);
  const rawWeekday = format(date, "EEEE", { locale: ptBR });
  const shortWeekday = capitalize(rawWeekday.split("-")[0] ?? rawWeekday);
  const dayAndMonth = stripTrailingDot(format(date, "d MMM", { locale: ptBR }));
  return `${shortWeekday}, ${dayAndMonth}`;
}

/** Accepts a date key ("2026-12-14") or a full ISO timestamp (shown in local time). */
export function formatShortDate(isoDate: string): string {
  const date = parseISO(isoDate);
  return stripTrailingDot(format(date, "dd MMM", { locale: ptBR }));
}

/** "Ter, 15 dez" — weekday and short date, for events on other days. */
export function formatWeekdayDate(isoDate: string): string {
  const weekday = WEEKDAY_SHORT_NAMES[parseISO(isoDate).getDay()] ?? "";
  return `${weekday}, ${formatShortDate(isoDate)}`;
}

/** "14 dez, 22:10" — local date and time of a timestamp (e.g. when this build was made). */
export function formatBuildDate(isoDateTime: string): string {
  const date = parseISO(isoDateTime);
  return `${formatShortDate(toDateKey(date))}, ${format(date, "HH:mm")}`;
}

export function formatTimeRange(startIso: string, endIso?: string): string {
  const start = format(parseISO(startIso), "HH:mm");
  if (!endIso) return start;
  const end = format(parseISO(endIso), "HH:mm");
  return `${start}–${end}`;
}

/** "Dia todo", "09:00–10:00", or "09:00" for an event without an end. */
export function formatEventTime(event: { start: string; end?: string; allDay?: boolean }): string {
  return event.allDay ? "Dia todo" : formatTimeRange(event.start, event.end);
}

export function formatNoteDate(isoDateTime: string, todayIso: string): string {
  const date = parseISO(isoDateTime);
  const time = format(date, "HH:mm");
  if (toDateKey(date) === todayIso) {
    return `Editado hoje, ${time}`;
  }
  const dayAndMonth = stripTrailingDot(format(date, "dd MMM", { locale: ptBR }));
  return `Editado em ${dayAndMonth}, ${time}`;
}

/** When the vault last got a file: "hoje, 14:32" or "18 dez, 14:32". */
export function formatVaultSentAt(isoDateTime: string, todayIso: string): string {
  const date = parseISO(isoDateTime);
  const time = format(date, "HH:mm");
  if (toDateKey(date) === todayIso) return `hoje, ${time}`;
  return `${stripTrailingDot(format(date, "dd MMM", { locale: ptBR }))}, ${time}`;
}

/** Title of a day note: "Sexta, 18 de dezembro". */
export function formatDayNoteTitle(day: string): string {
  const date = parseISO(day);
  const weekday = format(date, "EEEE", { locale: ptBR });
  return `${capitalize(weekday.split("-")[0] ?? weekday)}, ${format(date, "d 'de' MMMM", { locale: ptBR })}`;
}

/** What a day got done: "4 tarefas · 2 hábitos · 1 h 20 de foco" (parts at zero left out). */
export function formatDaySummaryLine(summary: {
  tasksDone: number;
  habitsDone: number;
  focusMinutes: number;
}): string {
  const parts: string[] = [];
  if (summary.tasksDone > 0)
    parts.push(`${summary.tasksDone} ${summary.tasksDone === 1 ? "tarefa" : "tarefas"}`);
  if (summary.habitsDone > 0)
    parts.push(`${summary.habitsDone} ${summary.habitsDone === 1 ? "hábito" : "hábitos"}`);
  if (summary.focusMinutes > 0) parts.push(`${formatMinutesCompact(summary.focusMinutes)} de foco`);
  return parts.length > 0 ? parts.join(" · ") : "Nada concluído neste dia";
}

/** Note card date: "Hoje, 10:30", "Ontem", "14 dez" (this year) or "14 dez 2025". */
export function formatNoteCardDate(isoDateTime: string, todayIso: string): string {
  const date = parseISO(isoDateTime);
  const key = toDateKey(date);
  if (key === todayIso) return `Hoje, ${format(date, "HH:mm")}`;
  if (key === addDaysToKey(todayIso, -1)) return "Ontem";
  const dayAndMonth = stripTrailingDot(format(date, "dd MMM", { locale: ptBR }));
  return key.slice(0, 4) === todayIso.slice(0, 4)
    ? dayAndMonth
    : `${dayAndMonth} ${key.slice(0, 4)}`;
}

export function formatMonthYear(monthStartIso: string): string {
  const formatted = format(parseISO(monthStartIso), "MMMM yyyy", { locale: ptBR });
  return capitalize(formatted);
}

function mondayOrder(dayIndex: number): number {
  return (dayIndex + 6) % 7;
}

export function formatRepeatRule(rule: RepeatRule | undefined): string {
  if (!rule) return "Não";
  if (rule.type === "daily") {
    return rule.interval === 1 ? "Todo dia" : `A cada ${rule.interval} dias`;
  }
  if (rule.type === "monthly") {
    return rule.interval === 1 ? "Todo mês" : `A cada ${rule.interval} meses`;
  }
  const sorted = [...new Set(rule.days)].sort((a, b) => mondayOrder(a) - mondayOrder(b));
  const days =
    sorted.join(",") === "1,2,3,4,5"
      ? "Seg–Sex"
      : sorted
          .map((d) => WEEKDAY_SHORT_NAMES[d] ?? "")
          .filter(Boolean)
          .join(", ");
  if (rule.interval === 1) return sorted.length === 7 ? "Todo dia" : days;
  if (sorted.length === 7) return `Todos os dias, a cada ${rule.interval} semanas`;
  return `A cada ${rule.interval} semanas: ${days}`;
}

export function formatHabitSchedule(schedule: HabitSchedule): string {
  if (schedule.type === "daily") return "Todos os dias";
  if (schedule.type === "timesPerWeek") {
    return schedule.count === 1 ? "1 vez por semana" : `${schedule.count} vezes por semana`;
  }
  const sorted = [...new Set(schedule.days)].sort((a, b) => mondayOrder(a) - mondayOrder(b));
  if (sorted.length === 7) return "Todos os dias";
  return sorted
    .map((d) => WEEKDAY_SHORT_NAMES[d] ?? "")
    .filter(Boolean)
    .join(", ");
}

/** "5 dias", "1 dia", "2 semanas" — short form for rows. */
export function formatStreak(value: number, unit: StreakUnit): string {
  if (unit === "week") return `${value} ${value === 1 ? "semana" : "semanas"}`;
  return `${value} ${value === 1 ? "dia" : "dias"}`;
}

/**
 * Caption of a habit row: the streak, preceded by the week's progress for times-per-week
 * habits ("2 de 3 na semana · 1 semana").
 */
export function formatHabitRowCaption(
  streak: number,
  unit: StreakUnit,
  week: { done: number; target: number } | null,
): string {
  const streakLabel = formatStreak(streak, unit);
  return week ? `${week.done} de ${week.target} na semana · ${streakLabel}` : streakLabel;
}

/** "dia seguido" / "semanas seguidas" — suffix next to a big streak number. */
export function formatStreakSuffix(value: number, unit: StreakUnit): string {
  if (unit === "week") return value === 1 ? "semana seguida" : "semanas seguidas";
  return value === 1 ? "dia seguido" : "dias seguidos";
}

/** "2026-12" -> "Dez"; null -> "—". */
export function formatMonthShort(monthKey: string | null): string {
  if (!monthKey) return "—";
  return capitalize(stripTrailingDot(format(parseISO(`${monthKey}-01`), "MMM", { locale: ptBR })));
}

/** Monday-to-Sunday strip of the habits page: how many of the day's habits were done. */
export function buildWeekStripDays(
  habits: ReadonlyArray<Habit>,
  logs: ReadonlyArray<HabitLog>,
  todayIso: string,
): WeekStripDay[] {
  const monday = startOfWeek(parseISO(todayIso), { weekStartsOn: 1 });

  return Array.from({ length: 7 }).map((_, idx) => {
    const dayIso = format(addDays(monday, idx), "yyyy-MM-dd");
    const shortLabel = WEEK_STRIP_LETTERS[idx] ?? "S";
    const dayName = WEEK_STRIP_NAMES[idx] ?? "Dia";
    const isToday = dayIso === todayIso;
    const base = { key: dayIso, shortLabel, isToday };

    if (dayIso > todayIso) return { ...base, status: "future", ariaLabel: `${dayName}: futuro` };

    const { done, total } = habitDayCounts(habits, logs, dayIso);
    const counts = `${done} de ${total} ${total === 1 ? "hábito" : "hábitos"}`;
    if (total === 0) return { ...base, status: "empty", ariaLabel: `${dayName}: sem hábitos` };
    if (done >= total) return { ...base, status: "done", ariaLabel: `${dayName}: ${counts}` };
    if (done > 0) {
      return {
        ...base,
        status: "partial",
        fraction: done / total,
        ariaLabel: `${dayName}: ${counts}`,
      };
    }
    return { ...base, status: isToday ? "today" : "missed", ariaLabel: `${dayName}: ${counts}` };
  });
}

export interface HabitTrailDay {
  key: string;
  done: boolean;
  isToday: boolean;
}

export function buildHabitTrail(
  logs: ReadonlyArray<HabitLog>,
  habitId: string,
  todayIso: string,
): ReadonlyArray<HabitTrailDay> {
  const doneSet = new Set(logs.filter((log) => log.habitId === habitId).map((log) => log.date));

  return Array.from({ length: 7 }).map((_, idx) => {
    const key = addDaysToKey(todayIso, idx - 6);
    return {
      key,
      done: doneSet.has(key),
      isToday: key === todayIso,
    };
  });
}

export interface HeatmapWeekCell extends HeatmapCell {
  isToday: boolean;
  isFuture: boolean;
}

export interface HeatmapMonthLabel {
  label: string;
  /** 1-based column index for CSS gridColumnStart. */
  colStart: number;
}

export function buildHeatmapWeeks(
  logs: ReadonlyArray<HabitLog>,
  todayIso: string,
  maxPerDay: number,
  numWeeks = 12,
): HeatmapWeekCell[][] {
  const today = parseISO(todayIso);
  const currentMonday = startOfWeek(today, { weekStartsOn: 1 });
  const startMonday = subDays(currentMonday, (numWeeks - 1) * 7);

  const countsByDate = new Map<string, number>();
  for (const log of logs) {
    countsByDate.set(log.date, (countsByDate.get(log.date) ?? 0) + 1);
  }

  const divisor = Math.max(1, maxPerDay);

  return Array.from({ length: numWeeks }).map((_, weekIdx) => {
    const weekStart = addDays(startMonday, weekIdx * 7);
    return Array.from({ length: 7 }).map((__, dayIdx) => {
      const cellDate = addDays(weekStart, dayIdx);
      const cellIso = format(cellDate, "yyyy-MM-dd");
      const count = countsByDate.get(cellIso) ?? 0;

      let level: HeatmapLevel = 0;
      if (cellIso <= todayIso && count > 0) {
        const ratio = count / divisor;
        if (ratio >= 0.75) level = 3;
        else if (ratio >= 0.4) level = 2;
        else level = 1;
      }

      return {
        key: cellIso,
        level,
        ariaLabel: `${formatShortDate(cellIso)}: ${count} ${count === 1 ? "concluído" : "concluídos"}`,
        isToday: cellIso === todayIso,
        isFuture: cellIso > todayIso,
      };
    });
  });
}

export function buildHeatmapMonthLabels(
  weeks: ReadonlyArray<ReadonlyArray<HeatmapCell>>,
): ReadonlyArray<HeatmapMonthLabel> {
  const labels: HeatmapMonthLabel[] = [];

  for (let weekIdx = 0; weekIdx < weeks.length; weekIdx++) {
    const week = weeks[weekIdx];
    if (!week || week.length === 0) continue;

    const firstOfMonth = week.find((cell) => cell.key.endsWith("-01"));
    const targetCell = firstOfMonth ?? (weekIdx === 0 ? week[0] : undefined);
    if (!targetCell) continue;

    const label = stripTrailingDot(
      format(parseISO(targetCell.key), "MMM", { locale: ptBR }),
    ).toLowerCase();
    const colStart = weekIdx + 1;

    const prev = labels[labels.length - 1];
    if (prev && colStart - prev.colStart < 2) {
      labels[labels.length - 1] = { label, colStart };
    } else {
      labels.push({ label, colStart });
    }
  }

  return labels;
}

/** Days of one month in a habit's calendar, with the state of each (`habitDayStatus`). */
export function buildMonthCalendarDays(
  habit: Habit,
  logs: ReadonlyArray<HabitLog>,
  monthStartIso: string,
  todayIso: string,
): { leadingEmptyDays: number; days: MonthCalendarDay[] } {
  const monthStart = parseISO(monthStartIso);
  const leadingEmptyDays = (getDay(monthStart) + 6) % 7;
  const daysCount = getDaysInMonth(monthStart);
  const monthPrefix = monthStartIso.slice(0, 7);
  const habitLogs = logs.filter(
    (log) => log.habitId === habit.id && log.date.startsWith(monthPrefix),
  );

  const days: MonthCalendarDay[] = Array.from({ length: daysCount }).map((_, idx) => {
    const dayNum = idx + 1;
    const dayIso = `${monthPrefix}-${String(dayNum).padStart(2, "0")}`;
    return {
      day: dayNum,
      date: dayIso,
      status: habitDayStatus(habit, habitLogs, dayIso, todayIso),
      isToday: dayIso === todayIso,
      label: format(parseISO(dayIso), "d 'de' MMMM", { locale: ptBR }),
    };
  });

  return { leadingEmptyDays, days };
}

/** Area id → name, for labels. */
export function areaNames(areas: readonly Area[]): Map<string, string> {
  return new Map(areas.map((area) => [area.id, area.name]));
}

/** "Ter, 15 de dezembro" and "2026" for the calendar Day/Week header. */
export function formatCalendarDayTitle(isoDate: string): { main: string; year: string } {
  const date = parseISO(isoDate);
  const weekday = WEEKDAY_SHORT_NAMES[date.getDay()] ?? "";
  const dayAndMonth = format(date, "d 'de' MMMM", { locale: ptBR });
  return {
    main: `${weekday}, ${dayAndMonth}`,
    year: String(date.getFullYear()),
  };
}

/** "Dezembro" and "2026" for the calendar Month header and MiniMonth. */
export function formatCalendarMonthTitle(isoDate: string): { main: string; year: string } {
  const date = parseISO(isoDate);
  return {
    main: capitalize(format(date, "MMMM", { locale: ptBR })),
    year: String(date.getFullYear()),
  };
}

/** Column labels and full screen-reader label for a calendar day. */
export function formatCalendarDayColumn(isoDate: string): {
  weekdayShort: string;
  weekdayLetter: string;
  dayNumber: string;
  fullAriaLabel: string;
} {
  const date = parseISO(isoDate);
  const dayIndex = date.getDay();
  const mondayIdx = (dayIndex + 6) % 7;
  const weekdayShort = WEEKDAY_SHORT_NAMES[dayIndex] ?? "";
  const weekdayLetter = WEEK_STRIP_LETTERS[mondayIdx] ?? "";
  const weekdayFull = WEEK_STRIP_NAMES[mondayIdx] ?? "";
  const dayAndMonth = format(date, "d 'de' MMMM", { locale: ptBR });
  return {
    weekdayShort,
    weekdayLetter,
    dayNumber: String(date.getDate()),
    fullAriaLabel: `${weekdayFull}, ${dayAndMonth}`,
  };
}

/** "GMT−3" (or "GMT+5:30") using the true Unicode minus sign. */
export function formatTimezoneOffset(date: Date): string {
  const offsetMinutes = -date.getTimezoneOffset();
  if (offsetMinutes === 0) return "GMT";
  const sign = offsetMinutes > 0 ? "+" : "\u2212";
  const abs = Math.abs(offsetMinutes);
  const hours = Math.floor(abs / 60);
  const minutes = abs % 60;
  return minutes === 0
    ? `GMT${sign}${hours}`
    : `GMT${sign}${hours}:${String(minutes).padStart(2, "0")}`;
}

/** "Ter, 16 dez 2026" for the EventDetails date row. */
export function formatEventDetailsDate(isoDate: string): string {
  const date = parseISO(isoDate);
  return `${formatWeekdayDate(isoDate)} ${date.getFullYear()}`;
}

export {
  formatActiveProjectsSubtitle,
  formatDailyFocusHeadline,
  formatDailyFocusSubline,
  formatTimelineAxisDay,
  formatTimelineRowAriaLabel,
  formatTodayChipLabel,
  formatUndatedProjectsLabel,
  formatWeekAverage,
  formatWeekDayAriaLabel,
  formatWeekRange,
  formatWeekdayShortPt,
} from "../domain/dashboardFormat";

/** Focus countdown: "04:59", or "1:00:00" from an hour on; rounds up to the second. */
export function formatFocusClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, "0")}:${seconds}`;
  return `${String(minutes).padStart(2, "0")}:${seconds}`;
}

/** Tag tone of a project's deadline (Projetos and project detail). */
export const PROJECT_DEADLINE_TONE = {
  archived: "neutral",
  none: "neutral",
  delivered: "neutral",
  urgent: "urgent",
  upcoming: "neutral",
} as const satisfies Record<ProjectDeadlineKind, TagTone>;

/** How late an overdue task is: "ontem" or "há N dias". */
export function formatOverdueLabel(dueDate: string, today: string): string {
  const days = differenceInCalendarDays(parseISO(today), parseISO(dueDate));
  return days <= 1 ? "ontem" : `há ${days} dias`;
}

/** "3 tarefas · 1 evento · 2 hábitos", leaving out the zeros. */
export function formatTomorrowSummary(counts: {
  taskCount: number;
  eventCount: number;
  habitCount: number;
}): string {
  const parts: string[] = [];
  const add = (count: number, one: string, many: string) => {
    if (count > 0) parts.push(`${count} ${count === 1 ? one : many}`);
  };
  add(counts.taskCount, "tarefa", "tarefas");
  add(counts.eventCount, "evento", "eventos");
  add(counts.habitCount, "hábito", "hábitos");
  return parts.join(" · ");
}

/** "nenhum evento", "1 evento", "3 eventos". */
export function formatEventCount(count: number): string {
  if (count === 0) return "nenhum evento";
  return count === 1 ? "1 evento" : `${count} eventos`;
}

/**
 * When a project task is due, for its row: "hoje", "amanhã" or "20 dez", plus ", 14:00"
 * with a time. Overdue tasks show only the time (the urgent tag says how late they are).
 */
export function formatProjectTaskDue(
  task: { dueDate?: string; dueTime?: string; done: boolean },
  today: string,
): string | undefined {
  const { dueDate, dueTime } = task;
  if (!dueDate) return undefined;
  if (!task.done && dueDate < today) return dueTime;
  const day =
    dueDate === today
      ? "hoje"
      : dueDate === addDaysToKey(today, 1)
        ? "amanhã"
        : formatShortDate(dueDate);
  return dueTime ? `${day}, ${dueTime}` : day;
}

/** "1 atrasada", "3 atrasadas". */
export function formatOverdueCount(count: number): string {
  return `${count} ${count === 1 ? "atrasada" : "atrasadas"}`;
}
