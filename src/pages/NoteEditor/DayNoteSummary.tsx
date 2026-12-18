import { DaySummaryCard } from "../../components/notes/DaySummaryCard";
import { useFocusRecordsSince, useHabitLogs, useHabits } from "../../data/hooks/useCollections";
import type { ISODate, Task } from "../../data/types";
import { daySummary } from "../../domain/dayNote";
import { fromDateKey } from "../../lib/dates";
import { useToday } from "../../lib/useNow";
import { formatDaySummaryLine } from "../formatters";

export interface DayNoteSummaryProps {
  day: ISODate;
  tasks: readonly Task[];
}

/** The day note's summary, worked out from that day's tasks, habits and focus (never saved). */
export function DayNoteSummary({ day, tasks }: DayNoteSummaryProps) {
  const today = useToday();
  const habits = useHabits();
  const habitLogs = useHabitLogs();
  const focusRecords = useFocusRecordsSince(fromDateKey(day).toISOString());
  if (!habits || !habitLogs || !focusRecords) return null;

  const summary = daySummary(tasks, habits, habitLogs, focusRecords, day, today);
  return (
    <DaySummaryCard
      done={summary.plan.done}
      total={summary.plan.total}
      percent={summary.plan.percent}
      line={formatDaySummaryLine(summary)}
      items={summary.items}
    />
  );
}
