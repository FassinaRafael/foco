import { Link } from "react-router";
import { HabitRow } from "../../components/habits/HabitRow";
import { Section } from "../../components/ui/Section";
import type { Habit, HabitLog } from "../../data/types";
import { buildHabitRowModel } from "../habitRows";

export interface TodayHabitsSectionProps {
  habits: Habit[];
  habitLogs: HabitLog[];
  /** Today's count of each habit with a goal. */
  countsToday: ReadonlyMap<string, number>;
  today: string;
  onToggle: (habitId: string, done: boolean) => void;
  onCount: (habitId: string, count: number) => void;
}

/** Hoje → Hábitos: the habits due today with their streaks (and counters for goal habits). */
export function TodayHabitsSection({
  habits,
  habitLogs,
  countsToday,
  today,
  onToggle,
  onCount,
}: TodayHabitsSectionProps) {
  if (habits.length === 0) return null;
  return (
    <Section
      label="Hábitos"
      count={habits.length}
      action={
        <Link
          to="/habitos"
          className="min-h-touch px-2 -my-2 -mr-2 inline-flex items-center text-label text-accent-text hover:text-accent-pressed transition-colors"
        >
          Ver tudo
        </Link>
      }
    >
      <ul className="flex flex-col gap-list">
        {habits.map((habit) => {
          const row = buildHabitRowModel(habit, habitLogs, countsToday, today);
          const counter = row.counter;
          return (
            <HabitRow
              key={habit.id}
              id={habit.id}
              name={habit.name}
              done={row.done}
              to={`/habitos/${habit.id}`}
              streakLabel={row.streakLabel}
              onToggle={(next) => onToggle(habit.id, next)}
              counter={counter && { ...counter, onTap: () => onCount(habit.id, counter.next) }}
            />
          );
        })}
      </ul>
    </Section>
  );
}
