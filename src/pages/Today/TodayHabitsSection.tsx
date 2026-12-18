import { Link } from "react-router";
import { HabitRow } from "../../components/habits/HabitRow";
import { Section } from "../../components/ui/Section";
import type { Habit, HabitLog, ISODate } from "../../data/types";
import { movedInFrom } from "../../domain/habitMoves";
import { formatMovedAwayLabel, formatMovedInLabel } from "../HabitMove/habitMoveFormat";
import { buildHabitRowModel } from "../habitRows";

export interface TodayHabitsSectionProps {
  habits: Habit[];
  habitLogs: HabitLog[];
  /** Today's count of each habit with a goal. */
  countsToday: ReadonlyMap<string, number>;
  today: string;
  /** Habits whose day today went to another day: shown apart, not counted. */
  movedAway?: ReadonlyArray<{ habit: Habit; to: ISODate }>;
  onToggle: (habitId: string, done: boolean) => void;
  onCount: (habitId: string, count: number) => void;
}

/** Hoje → Hábitos: the habits due today with their streaks (and counters for goal habits). */
export function TodayHabitsSection({
  habits,
  habitLogs,
  countsToday,
  today,
  movedAway = [],
  onToggle,
  onCount,
}: TodayHabitsSectionProps) {
  if (habits.length === 0 && movedAway.length === 0) return null;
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
          const origin = movedInFrom(habit, today);
          return (
            <HabitRow
              key={habit.id}
              id={habit.id}
              name={habit.name}
              done={row.done}
              to={`/habitos/${habit.id}`}
              streakLabel={
                origin
                  ? `${formatMovedInLabel(origin, today)} · ${row.streakLabel}`
                  : row.streakLabel
              }
              onToggle={(next) => onToggle(habit.id, next)}
              counter={counter && { ...counter, onTap: () => onCount(habit.id, counter.next) }}
            />
          );
        })}
        {movedAway.map(({ habit, to }) => (
          <li key={habit.id}>
            <Link
              to={`/habitos/${habit.id}`}
              className="min-h-14.5 px-row py-2 rounded-card border border-dashed border-border-subtle flex flex-col justify-center text-secondary hover:bg-surface-tint transition-colors"
            >
              <span className="text-body truncate">{habit.name}</span>
              <span className="text-caption">{formatMovedAwayLabel(to, today)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
