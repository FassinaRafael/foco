import { Repeat } from "lucide-react";
import { useNavigate } from "react-router";
import { HabitRow } from "../../components/habits/HabitRow";
import { Heatmap } from "../../components/habits/Heatmap";
import { WeekStrip } from "../../components/habits/WeekStrip";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Fab } from "../../components/ui/Fab";
import { ScreenTitle } from "../../components/ui/ScreenTitle";
import { Section } from "../../components/ui/Section";
import { useHabitLogs, useHabits } from "../../data/hooks/useCollections";
import { setHabitDone } from "../../data/repositories/habitsRepo";
import { useToday } from "../../lib/useNow";
import { buildHeatmapWeeks, buildWeekStripDays, formatStreak } from "../formatters";
import { computeHabitStats, isHabitScheduledOn } from "../../domain/habits";

export function HabitsPage() {
  const navigate = useNavigate();
  const today = useToday();
  const habits = useHabits();
  const habitLogs = useHabitLogs();
  if (!habits || !habitLogs) return null;

  const activeHabits = habits.filter((habit) => !habit.archived);
  const todayHabits = activeHabits.filter((habit) => isHabitScheduledOn(habit, today));
  const doneHabitIdsToday = new Set(
    habitLogs.filter((log) => log.date === today).map((log) => log.habitId),
  );
  const doneTodayCount = todayHabits.filter((habit) => doneHabitIdsToday.has(habit.id)).length;

  // Summary card counts days, so only day-based habits enter it.
  const statsList = activeHabits
    .map((habit) => computeHabitStats(habit, habitLogs, today))
    .filter((stats) => stats.streakUnit === "day");
  const topStreak = statsList.reduce((max, item) => Math.max(max, item.currentStreak), 0);
  const topRecord = statsList.reduce((max, item) => Math.max(max, item.bestStreak), 0);

  const weekDays = buildWeekStripDays(habitLogs, today);
  const heatmapWeeks = buildHeatmapWeeks(habitLogs, today, activeHabits.length);

  function handleToggleHabit(habitId: string, done: boolean) {
    void setHabitDone(habitId, today, done);
  }

  return (
    <div className="flex flex-1 flex-col gap-section">
      <header className="flex flex-col gap-3">
        <ScreenTitle>Hábitos</ScreenTitle>

        <Card as="article" className="flex items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-label text-secondary">Sequência atual</span>
            <span className="text-display text-primary">
              {topStreak} {topStreak === 1 ? "dia" : "dias"}
            </span>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span className="text-label text-primary">
              {doneTodayCount} de {todayHabits.length} feitos hoje
            </span>
            <span className="text-label text-secondary">
              Recorde: {topRecord} {topRecord === 1 ? "dia" : "dias"}
            </span>
          </div>
        </Card>
      </header>

      <WeekStrip days={weekDays} />

      {todayHabits.length === 0 ? (
        <EmptyState
          icon={Repeat}
          message="Nenhum hábito cadastrado ainda."
          actionLabel="Criar hábito"
          onAction={() => navigate("/habitos/novo")}
        />
      ) : (
        <Section label="Hábitos de hoje">
          <ul className="flex flex-col gap-list">
            {todayHabits.map((habit) => {
              const done = doneHabitIdsToday.has(habit.id);
              const stats = computeHabitStats(habit, habitLogs, today);
              return (
                <HabitRow
                  key={habit.id}
                  id={habit.id}
                  name={habit.name}
                  done={done}
                  to={`/habitos/${habit.id}`}
                  streakLabel={formatStreak(stats.currentStreak, stats.streakUnit)}
                  onToggle={(next) => handleToggleHabit(habit.id, next)}
                />
              );
            })}
          </ul>
        </Section>
      )}

      <Heatmap weeks={heatmapWeeks} />

      <Fab onClick={() => navigate("/habitos/novo")} label="Adicionar hábito" />
    </div>
  );
}
