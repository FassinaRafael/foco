import { Flame, Repeat } from "lucide-react";
import { useNavigate } from "react-router";
import { HabitLinkRow } from "../../components/habits/HabitLinkRow";
import { HabitRow } from "../../components/habits/HabitRow";
import { Heatmap } from "../../components/habits/Heatmap";
import { WeekStrip } from "../../components/habits/WeekStrip";
import { EmptyState } from "../../components/ui/EmptyState";
import { Fab } from "../../components/ui/Fab";
import { ScreenTitle } from "../../components/ui/ScreenTitle";
import { Section } from "../../components/ui/Section";
import { useHabitLogs, useHabits } from "../../data/hooks/useCollections";
import { setHabitDone } from "../../data/repositories/habitsRepo";
import { useToday } from "../../lib/useNow";
import {
  buildHabitTrail,
  buildHeatmapMonthLabels,
  buildHeatmapWeeks,
  buildWeekStripDays,
  formatHabitSchedule,
  formatStreak,
} from "../formatters";
import { computeHabitStats, isHabitScheduledOn } from "../../domain/habits";

export function HabitsPage() {
  const navigate = useNavigate();
  const today = useToday();
  const habits = useHabits();
  const habitLogs = useHabitLogs();
  if (!habits || !habitLogs) return null;

  const activeHabits = habits.filter((habit) => !habit.archived);
  const todayHabits = activeHabits.filter((habit) => isHabitScheduledOn(habit, today));
  const otherHabits = activeHabits.filter((habit) => !isHabitScheduledOn(habit, today));
  const archivedHabits = habits.filter((habit) => habit.archived);
  const doneHabitIdsToday = new Set(
    habitLogs.filter((log) => log.date === today).map((log) => log.habitId),
  );
  const doneTodayCount = todayHabits.filter((habit) => doneHabitIdsToday.has(habit.id)).length;

  // Summary card prefers day-based streaks, falling back to weekly habits when only those exist.
  const allStats = activeHabits.map((habit) => computeHabitStats(habit, habitLogs, today));
  const dayStats = allStats.filter((stats) => stats.streakUnit === "day");
  const summaryUnit = dayStats.length === 0 && allStats.length > 0 ? "week" : "day";
  const summaryStats = summaryUnit === "week" ? allStats : dayStats;
  const topStreak = summaryStats.reduce((max, item) => Math.max(max, item.currentStreak), 0);
  const topRecord = summaryStats.reduce((max, item) => Math.max(max, item.bestStreak), 0);

  // Week strip and heatmap measure the current routine: archived habits stay out.
  const activeIds = new Set(activeHabits.map((habit) => habit.id));
  const activeLogs = habitLogs.filter((log) => activeIds.has(log.habitId));
  const weekDays = buildWeekStripDays(activeLogs, today);
  const heatmapWeeks = buildHeatmapWeeks(activeLogs, today, activeHabits.length);
  const heatmapMonthLabels = buildHeatmapMonthLabels(heatmapWeeks);

  function handleToggleHabit(habitId: string, done: boolean) {
    void setHabitDone(habitId, today, done);
  }

  if (habits.length === 0) {
    return (
      <div className="flex flex-1 flex-col gap-section">
        <ScreenTitle>Hábitos</ScreenTitle>
        <EmptyState
          icon={Repeat}
          message="Nenhum hábito cadastrado ainda."
          actionLabel="Criar hábito"
          onAction={() => navigate("/habitos/novo")}
        />
        <Fab onClick={() => navigate("/habitos/novo")} label="Adicionar hábito" />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-section">
      <header className="flex flex-col gap-3">
        <ScreenTitle>Hábitos</ScreenTitle>

        {activeHabits.length > 0 && (
          <article className="bg-surface rounded-section p-card shadow-hairline flex items-center gap-3.5">
            <span className="size-11 rounded-card bg-accent-tint text-accent-text inline-flex items-center justify-center shrink-0">
              <Flame size={22} strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="flex-1 min-w-0 flex flex-col gap-0.5">
              <span className="text-label text-secondary">Sequência atual</span>
              <span className="text-display text-primary">
                {formatStreak(topStreak, summaryUnit)}
              </span>
            </div>
            <div className="flex flex-col items-end gap-1.5 shrink-0">
              <span
                className={[
                  "rounded-pill px-2 py-0.75 text-caption font-semibold",
                  topStreak > 0 && topStreak === topRecord
                    ? "bg-positive-tint text-positive-text"
                    : "bg-surface-tint text-secondary",
                ].join(" ")}
              >
                {topStreak > 0 && topStreak === topRecord
                  ? "Igual ao recorde"
                  : `Recorde: ${formatStreak(topRecord, summaryUnit)}`}
              </span>
              <span className="text-caption text-secondary">
                {doneTodayCount} de {todayHabits.length} hoje
              </span>
            </div>
          </article>
        )}
      </header>

      {activeHabits.length > 0 && <WeekStrip days={weekDays} />}

      {activeHabits.length === 0 ? (
        <EmptyState
          icon={Repeat}
          message="Nenhum hábito ativo no momento."
          actionLabel="Criar hábito"
          onAction={() => navigate("/habitos/novo")}
        />
      ) : todayHabits.length === 0 ? (
        <p className="text-body text-secondary px-2.5">Nenhum hábito para hoje.</p>
      ) : (
        <Section label="Hábitos de hoje" count={todayHabits.length}>
          <ul className="flex flex-col gap-list">
            {todayHabits.map((habit) => {
              const done = doneHabitIdsToday.has(habit.id);
              const stats = computeHabitStats(habit, habitLogs, today);
              const trail = buildHabitTrail(habitLogs, habit.id, today);
              const trailDoneCount = trail.filter((day) => day.done).length;
              return (
                <HabitRow
                  key={habit.id}
                  id={habit.id}
                  name={habit.name}
                  done={done}
                  to={`/habitos/${habit.id}`}
                  streakLabel={formatStreak(stats.currentStreak, stats.streakUnit)}
                  trail={trail}
                  trailLabel={`${trailDoneCount} de ${trail.length} últimos dias`}
                  onToggle={(next) => handleToggleHabit(habit.id, next)}
                />
              );
            })}
          </ul>
        </Section>
      )}

      {otherHabits.length > 0 && (
        <Section label="Outros dias" count={otherHabits.length}>
          <ul className="flex flex-col gap-list">
            {otherHabits.map((habit) => (
              <HabitLinkRow
                key={habit.id}
                name={habit.name}
                detail={formatHabitSchedule(habit.schedule)}
                to={`/habitos/${habit.id}`}
              />
            ))}
          </ul>
        </Section>
      )}

      {activeHabits.length > 0 && <Heatmap weeks={heatmapWeeks} monthLabels={heatmapMonthLabels} />}

      {archivedHabits.length > 0 && (
        <Section label="Arquivados" count={archivedHabits.length}>
          <ul className="flex flex-col gap-list">
            {archivedHabits.map((habit) => (
              <HabitLinkRow
                key={habit.id}
                name={habit.name}
                detail={formatHabitSchedule(habit.schedule)}
                to={`/habitos/${habit.id}`}
                muted
              />
            ))}
          </ul>
        </Section>
      )}

      <Fab onClick={() => navigate("/habitos/novo")} label="Adicionar hábito" />
    </div>
  );
}
