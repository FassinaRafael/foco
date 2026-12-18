import type { ISODate } from "../../data/types";
import { addDaysToKey, fromDateKey } from "../../lib/dates";

const WEEKDAY_NAMES = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const WEEKDAY_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

/** "sábado": the weekday name, lowercase, as in "Academia foi para sábado". */
export function formatMoveDayName(date: ISODate): string {
  return WEEKDAY_NAMES[fromDateKey(date).getDay()] ?? date;
}

/** "hoje", "amanhã", "ontem", or the weekday name ("sexta"). */
export function formatMoveDayRelative(date: ISODate, today: ISODate): string {
  if (date === today) return "hoje";
  if (date === addDaysToKey(today, 1)) return "amanhã";
  if (date === addDaysToKey(today, -1)) return "ontem";
  return formatMoveDayName(date);
}

/** "Sáb" and "19", for the day buttons of the move sheet. */
export function formatMoveDayButton(date: ISODate): { weekday: string; day: string } {
  const value = fromDateKey(date);
  return { weekday: WEEKDAY_SHORT[value.getDay()] ?? "", day: String(value.getDate()) };
}

/** "Sex 18": a source day chip. */
export function formatMoveDayChip(date: ISODate, today: ISODate): string {
  if (date === today) return "Hoje";
  const { weekday, day } = formatMoveDayButton(date);
  return `${weekday} ${day}`;
}

/** "18:30" for minutes since midnight. */
export function formatMinutes(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

/** "Movida para sábado" (Hoje row of the day moved away). */
export function formatMovedAwayLabel(to: ISODate, today: ISODate): string {
  return `Movida para ${formatMoveDayRelative(to, today)}`;
}

/** "Vinda de sexta" (Hoje row of the day moved in). */
export function formatMovedInLabel(from: ISODate, today: ISODate): string {
  return `Vinda de ${formatMoveDayRelative(from, today)}`;
}
