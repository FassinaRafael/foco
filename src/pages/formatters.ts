import { addDays, format, getDay, getDaysInMonth, parseISO, startOfWeek, subDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { HeatmapCell, HeatmapLevel } from "../components/habits/Heatmap";
import type { MonthCalendarDay } from "../components/habits/MonthCalendar";
import type { WeekStripDay } from "../components/habits/WeekStrip";
import type { StreakUnit } from "../domain/habits";
import { toDateKey } from "../lib/dates";
import type { HabitLog, HabitSchedule, ProjectArea, RepeatRule, TaskPriority } from "../data/types";

export const AREA_LABELS: Record<ProjectArea, string> = {
  faculdade: "Faculdade",
  estagio: "Estágio",
  pessoal: "Pessoal",
};

export const AREA_ORDER: readonly ProjectArea[] = ["faculdade", "estagio", "pessoal"];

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

export function formatNoteDate(isoDateTime: string, todayIso: string): string {
  const date = parseISO(isoDateTime);
  const time = format(date, "HH:mm");
  if (toDateKey(date) === todayIso) {
    return `Editado hoje, ${time}`;
  }
  const dayAndMonth = stripTrailingDot(format(date, "dd MMM", { locale: ptBR }));
  return `Editado em ${dayAndMonth}, ${time}`;
}

export function formatMonthYear(monthStartIso: string): string {
  const formatted = format(parseISO(monthStartIso), "MMMM yyyy", { locale: ptBR });
  return capitalize(formatted);
}

export function formatRepeatRule(rule: RepeatRule | undefined): string {
  if (!rule) return "Não";
  if (rule.type === "daily") {
    return rule.interval === 1 ? "Todo dia" : `A cada ${rule.interval} dias`;
  }
  if (rule.type === "monthly") {
    return rule.interval === 1 ? "Todo mês" : `A cada ${rule.interval} meses`;
  }
  const sorted = [...new Set(rule.days)].sort((a, b) => a - b);
  const days =
    sorted.join(",") === "1,2,3,4,5"
      ? "Seg–Sex"
      : sorted.length === 7
        ? "todos os dias"
        : sorted
            .map((d) => WEEKDAY_SHORT_NAMES[d] ?? "")
            .filter(Boolean)
            .join(", ");
  if (rule.interval === 1) return sorted.length === 7 ? "Todo dia" : days;
  return `A cada ${rule.interval} semanas: ${days}`;
}

export function formatHabitSchedule(schedule: HabitSchedule): string {
  if (schedule.type === "daily") return "Todos os dias";
  if (schedule.type === "timesPerWeek") {
    return schedule.count === 1 ? "1 vez por semana" : `${schedule.count} vezes por semana`;
  }
  return [...schedule.days]
    .sort((a, b) => a - b)
    .map((d) => WEEKDAY_SHORT_NAMES[d] ?? "")
    .filter(Boolean)
    .join(", ");
}

/** "5 dias", "1 dia", "2 semanas" — short form for rows. */
export function formatStreak(value: number, unit: StreakUnit): string {
  if (unit === "week") return `${value} ${value === 1 ? "semana" : "semanas"}`;
  return `${value} ${value === 1 ? "dia" : "dias"}`;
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

export function buildWeekStripDays(
  logs: ReadonlyArray<HabitLog>,
  todayIso: string,
): WeekStripDay[] {
  const today = parseISO(todayIso);
  const monday = startOfWeek(today, { weekStartsOn: 1 });
  const countsByDate = new Map<string, number>();
  for (const log of logs) {
    countsByDate.set(log.date, (countsByDate.get(log.date) ?? 0) + 1);
  }

  return Array.from({ length: 7 }).map((_, idx) => {
    const dayDate = addDays(monday, idx);
    const dayIso = format(dayDate, "yyyy-MM-dd");
    const count = countsByDate.get(dayIso) ?? 0;
    const shortLabel = WEEK_STRIP_LETTERS[idx] ?? "S";
    const dayName = WEEK_STRIP_NAMES[idx] ?? "Dia";

    let status: WeekStripDay["status"];
    let statusDesc: string;

    if (dayIso > todayIso) {
      status = "future";
      statusDesc = "futuro";
    } else if (count > 0) {
      status = "done";
      statusDesc = "concluído";
    } else if (dayIso === todayIso) {
      status = "today";
      statusDesc = "hoje";
    } else {
      status = "missed";
      statusDesc = "não concluído";
    }

    return {
      key: dayIso,
      shortLabel,
      ariaLabel: `${dayName}: ${statusDesc}`,
      status,
    };
  });
}

export function buildHeatmapWeeks(
  logs: ReadonlyArray<HabitLog>,
  todayIso: string,
  maxPerDay: number,
  numWeeks = 12,
): HeatmapCell[][] {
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
        ariaLabel: `${formatShortDate(cellIso)}: ${count} concluído(s)`,
      };
    });
  });
}

export function buildMonthCalendarDays(
  logs: ReadonlyArray<HabitLog>,
  habitId: string,
  monthStartIso: string,
  todayIso: string,
): { leadingEmptyDays: number; days: MonthCalendarDay[] } {
  const monthStart = parseISO(monthStartIso);
  const leadingEmptyDays = (getDay(monthStart) + 6) % 7;
  const daysCount = getDaysInMonth(monthStart);
  const monthPrefix = monthStartIso.slice(0, 7);

  const doneSet = new Set(
    logs
      .filter((log) => log.habitId === habitId && log.date.startsWith(monthPrefix))
      .map((log) => log.date),
  );

  const days: MonthCalendarDay[] = Array.from({ length: daysCount }).map((_, idx) => {
    const dayNum = idx + 1;
    const dayIso = `${monthPrefix}-${String(dayNum).padStart(2, "0")}`;
    return {
      day: dayNum,
      done: doneSet.has(dayIso),
      isToday: dayIso === todayIso,
    };
  });

  return { leadingEmptyDays, days };
}

/** Area options for the project form, in display order. */
export const AREA_OPTIONS = AREA_ORDER.map((area) => ({ value: area, label: AREA_LABELS[area] }));
