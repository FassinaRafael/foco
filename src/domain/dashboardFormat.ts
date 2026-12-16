import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { ISODate } from "../data/types";
import type { DailyFocus, TimelineRow, WeekDayProgress } from "./dashboard";

const WEEKDAY_SHORT_NAMES = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"] as const;

function stripTrailingDot(value: string): string {
  return value.replace(/\.$/, "");
}

function capitalize(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function shortMonth(date: Date): string {
  return stripTrailingDot(format(date, "MMM", { locale: ptBR }));
}

function shortDayMonth(isoDate: ISODate): string {
  const date = parseISO(isoDate);
  return `${date.getDate()} ${shortMonth(date)}`;
}

/** "15–21 dez" or "30 nov–6 dez" for the Semana card subtitle. */
export function formatWeekRange(days: readonly ISODate[]): string {
  const first = days[0];
  const last = days[days.length - 1];
  if (!first || !last) return "";

  const startDate = parseISO(first);
  const endDate = parseISO(last);
  const startDay = startDate.getDate();
  const endDay = endDate.getDate();

  if (first.slice(0, 7) === last.slice(0, 7)) {
    return `${startDay}\u2013${endDay} ${shortMonth(endDate)}`;
  }
  return `${startDay} ${shortMonth(startDate)}\u2013${endDay} ${shortMonth(endDate)}`;
}

/** "Média 64% por dia", or null when no past/today day had planned items. */
export function formatWeekAverage(average: number | null): string | null {
  if (average === null) return null;
  return `Média ${average}% por dia`;
}

/** Accessible label for each column of the Semana bar chart. */
export function formatWeekDayAriaLabel(day: WeekDayProgress): string {
  const date = parseISO(day.day);
  const rawWeekday = format(date, "EEEE", { locale: ptBR });
  const weekday = capitalize(rawWeekday.split("-")[0] ?? rawWeekday);
  const prefix = `${weekday}, ${day.day ? shortDayMonth(day.day) : ""}`;

  if (day.total === 0) return `${prefix}: nada planejado`;
  if (day.kind === "future") {
    return `${prefix}: ${day.total} ${day.total === 1 ? "planejado" : "planejados"}`;
  }
  const doneWord = day.total === 1 ? "feito" : "feitos";
  return `${prefix}: ${day.done} de ${day.total} ${doneWord}, ${day.percent}%`;
}

/** Main headline of the "Foco do dia" card. */
export function formatDailyFocusHeadline(focus: Pick<DailyFocus, "done" | "total">): string {
  if (focus.total === 0) return "Dia livre por enquanto";
  if (focus.done >= focus.total) return "Tudo feito por hoje";
  if (focus.total === 1) return "1 item hoje";
  return `Você tem ${focus.total} itens hoje`;
}

/** Secondary status line of "Foco do dia", or null when the day has zero items. */
export function formatDailyFocusSubline(
  focus: Pick<DailyFocus, "done" | "total" | "remaining">,
): string | null {
  if (focus.total === 0) return null;
  const doneWord = focus.done === 1 ? "feito" : "feitos";
  if (focus.remaining === 0) return `${focus.done} ${doneWord} · nenhum pendente`;
  const leftPhrase = focus.remaining === 1 ? "falta 1" : `faltam ${focus.remaining}`;
  return `${focus.done} ${doneWord} · ${leftPhrase}`;
}

/** "3 projetos ativos" / "1 projeto ativo" / "Nenhum projeto ativo". */
export function formatActiveProjectsSubtitle(count: number): string {
  if (count === 0) return "Nenhum projeto ativo";
  return count === 1 ? "1 projeto ativo" : `${count} projetos ativos`;
}

/** "Sem prazo: 2 projetos". */
export function formatUndatedProjectsLabel(count: number): string {
  return count === 1 ? "Sem prazo: 1 projeto" : `Sem prazo: ${count} projetos`;
}

/** Accessible label for each bar link in "Projetos no tempo". */
export function formatTimelineRowAriaLabel(
  row: Pick<TimelineRow, "name" | "percent" | "dueDate" | "status">,
): string {
  const due = shortDayMonth(row.dueDate);
  if (row.status === "done") return `${row.name}, ${row.percent}%, entregue, prazo ${due}`;
  if (row.status === "overdue") return `${row.name}, ${row.percent}%, atrasado, prazo ${due}`;
  return `${row.name}, ${row.percent}%, prazo ${due}`;
}

/** "3 hoje" badge inside active project cards. */
export function formatTodayChipLabel(count: number): string {
  return `${count} hoje`;
}

/** Day number ("1"–"31") for the 14-day timeline axis and today's pill in Semana. */
export function formatTimelineAxisDay(isoDate: ISODate): string {
  return String(Number(isoDate.slice(8, 10)));
}

/** Short pt-BR weekday ("Seg"–"Dom") for Semana past day columns. */
export function formatWeekdayShortPt(isoDate: ISODate): string {
  return WEEKDAY_SHORT_NAMES[parseISO(isoDate).getDay()] ?? "";
}
