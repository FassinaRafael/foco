import { Link } from "react-router";
import { HabitRow } from "../../components/habits/HabitRow";
import { Section } from "../../components/ui/Section";
import type { Habit, HabitLog } from "../../data/types";
import { computeHabitStats } from "../../domain/habits";
import { formatStreak } from "../formatters";

export interface TodayHabitsSectionProps {
  habits: Habit[];
  habitLogs: HabitLog[];
  doneHabitIds: ReadonlySet<string>;
  today: string;
  onToggle: (habitId: string, done: boolean) => void;
}

/** Hoje → Hábitos: the habits scheduled for today with their streaks. */
export function TodayHabitsSection({
  habits,
  habitLogs,
  doneHabitIds,
  today,
  onToggle,
}: TodayHabitsSectionProps) {
  if (habits.length === 0) return null;
  return (
    <Section
      label="Hábitos"
      count={habits.length}
      action={
        <Link to="/habitos" className="text-label text-accent-text">
          Ver tudo
        </Link>
      }
    >
      <ul className="flex flex-col gap-list">
        {habits.map((habit) => {
          const stats = computeHabitStats(habit, habitLogs, today);
          return (
            <HabitRow
              key={habit.id}
              id={habit.id}
              name={habit.name}
              done={doneHabitIds.has(habit.id)}
              to={`/habitos/${habit.id}`}
              streakLabel={formatStreak(stats.currentStreak, stats.streakUnit)}
              onToggle={(next) => onToggle(habit.id, next)}
            />
          );
        })}
      </ul>
    </Section>
  );
}
