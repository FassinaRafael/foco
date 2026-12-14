import type { ISODate, RepeatRule } from "../data/types";
import { addDaysToKey, fromDateKey, toDateKey } from "../lib/dates";

/** Due date of the next occurrence of a repeating task, after `from`. */
export function nextDueDate(rule: RepeatRule, from: ISODate): ISODate {
  const interval = Math.max(1, Math.floor(rule.interval));

  if (rule.type === "daily") return addDaysToKey(from, interval);

  if (rule.type === "monthly") {
    const date = fromDateKey(from);
    const day = date.getDate();
    const target = new Date(date.getFullYear(), date.getMonth() + interval, 1);
    const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    target.setDate(Math.min(day, lastDay));
    return toDateKey(target);
  }

  const days = [...new Set(rule.days)].filter((d) => d >= 0 && d <= 6).sort((a, b) => a - b);
  if (days.length === 0) return addDaysToKey(from, 7 * interval);

  const weekday = fromDateKey(from).getDay();
  const laterThisWeek = days.find((d) => d > weekday);
  if (laterThisWeek !== undefined) return addDaysToKey(from, laterThisWeek - weekday);

  // Wrap to the first listed day, `interval` weeks after this week.
  const first = days[0] ?? weekday;
  return addDaysToKey(from, 7 * interval - weekday + first);
}
