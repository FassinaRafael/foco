import type { ISODate } from "../../data/types";
import type { CalendarView } from "../../domain/calendar";
import { fromDateKey } from "../../lib/dates";

const VIEW_TO_PARAM: Record<CalendarView, string> = {
  day: "dia",
  week: "semana",
  month: "mes",
};

const PARAM_TO_VIEW: Record<string, CalendarView> = {
  dia: "day",
  semana: "week",
  mes: "month",
};

function isValidDateKey(value: string): boolean {
  try {
    fromDateKey(value);
    return true;
  } catch {
    return false;
  }
}

export function parseCalendarDate(param: string | null, fallback: ISODate): ISODate {
  if (param && isValidDateKey(param)) return param;
  return fallback;
}

export function parseCalendarView(param: string | null, defaultView: CalendarView): CalendarView {
  if (param && Object.hasOwn(PARAM_TO_VIEW, param)) {
    return PARAM_TO_VIEW[param] ?? defaultView;
  }
  return defaultView;
}

export function formatCalendarViewParam(view: CalendarView): string {
  return VIEW_TO_PARAM[view];
}
