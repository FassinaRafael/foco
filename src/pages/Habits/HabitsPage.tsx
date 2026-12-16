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
import { useHabitCounts, useHabitLogs, useHabits } from "../../data/hooks/useCollections";
import { setHabitCount, setHabitDone } from "../../data/repositories/habitsRepo";
import type { Habit, HabitLog } from "../../data/types";
import { isHabitDueOn, pickTopStreak, sortHabitsForDay, weekProgress } from "../../domain/habits";
import { tapFeedback } from "../../lib/haptics";
import { useToday } from "../../lib/useNow";
import {
  buildHabitTrail,
  buildHeatmapMonthLabels,
  buildHeatmapWeeks,
  buildWeekStripDays,
  formatHabitSchedule,
  formatStreak,
} from "../formatters";
import { buildHabitRowModel, habitCountsOn } from "../habitRows";

export function HabitsPage() {
  const navigate = useNavigate();
  const today = useToday();
  const habits = useHabits();
  const habitLogs = useHabitLogs();
  const habitCounts = useHabitCounts();
  if (!habits || !habitLogs || !habitCounts) return null;

  const activeHabits = habits.filter((habit) => !habit.archived);
  const archivedHabits = habits.filter((habit) => habit.archived);
  const doneHabitIdsToday = new Set(
    habitLogs.filter((log) => log.date === today).map((log) => log.habitId),
  );
  const todayHabits = sortHabitsForDay(
    activeHabits.filter((habit) => isHabitDueOn(habit, habitLogs, today)),
    doneHabitIdsToday,
  );
  const todayIds = new Set(todayHabits.map((habit) => habit.id));
  const otherHabits = activeHabits.filter((habit) => !todayIds.has(habit.id));
  const countsToday = habitCountsOn(habitCounts, today);
  const doneTodayCount = todayHabits.filter((habit) => doneHabitIdsToday.has(habit.id)).length;

  // Week strip and heatmap measure the current routine: archived habits stay out.
  const activeIds = new Set(activeHabits.map((habit) => habit.id));
  const activeLogs = habitLogs.filter((log) => activeIds.has(log.habitId));
  const weekDays = buildWeekStripDays(activeHabits, activeLogs, today);
  const heatmapWeeks = buildHeatmapWeeks(activeLogs, today, activeHabits.length);
  const heatmapMonthLabels = buildHeatmapMonthLabels(heatmapWeeks);

  function handleToggleHabit(habitId: string, done: boolean) {
    tapFeedback();
    void setHabitDone(habitId, today, done);
  }

  function handleCountHabit(habitId: string, count: number) {
    tapFeedback();
    void setHabitCount(habitId, today, count);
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
          <TopStreakCard
            habits={activeHabits}
            logs={habitLogs}
            today={today}
            doneToday={doneTodayCount}
            totalToday={todayHabits.length}
          />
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
              const row = buildHabitRowModel(habit, habitLogs, countsToday, today);
              const trail = buildHabitTrail(habitLogs, habit.id, today);
              const trailDoneCount = trail.filter((day) => day.done).length;
              const counter = row.counter;
              return (
                <HabitRow
                  key={habit.id}
                  id={habit.id}
                  name={habit.name}
                  done={row.done}
                  to={`/habitos/${habit.id}`}
                  streakLabel={row.streakLabel}
                  trail={trail}
                  trailLabel={`${trailDoneCount} de ${trail.length} últimos dias`}
                  onToggle={(next) => handleToggleHabit(habit.id, next)}
                  counter={
                    counter && { ...counter, onTap: () => handleCountHabit(habit.id, counter.next) }
                  }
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
                detail={otherHabitDetail(habit, habitLogs, today)}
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

/** "Meta da semana batida (3 de 3)" for weekly habits done for the week; the schedule otherwise. */
function otherHabitDetail(habit: Habit, logs: readonly HabitLog[], today: string): string {
  const week = weekProgress(habit, logs, today);
  if (week && week.done >= week.target) {
    return `Meta da semana batida (${week.done} de ${week.target})`;
  }
  return formatHabitSchedule(habit.schedule);
}

interface TopStreakCardProps {
  habits: readonly Habit[];
  logs: readonly HabitLog[];
  today: string;
  doneToday: number;
  totalToday: number;
}

/** "Maior sequência": the longest current streak and whose it is. */
function TopStreakCard({ habits, logs, today, doneToday, totalToday }: TopStreakCardProps) {
  const top = pickTopStreak(habits, logs, today);
  const current = top?.stats.currentStreak ?? 0;
  const best = top?.stats.bestStreak ?? 0;
  const unit = top?.stats.streakUnit ?? "day";
  return (
    <article className="bg-surface rounded-section p-card shadow-hairline flex items-center gap-3.5">
      <span className="size-11 rounded-card bg-accent-tint text-accent-text inline-flex items-center justify-center shrink-0">
        <Flame size={22} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <div className="flex-1 min-w-0 flex flex-col gap-0.5">
        <span className="text-label text-secondary">Maior sequência</span>
        <span className="text-display text-primary">{formatStreak(current, unit)}</span>
        <span className="text-caption text-secondary truncate">
          {current > 0 && top
            ? top.habit.name
            : best > 0
              ? "Nenhuma sequência ativa"
              : "Marque um hábito para começar"}
        </span>
      </div>
      <div className="flex flex-col items-end gap-1.5 shrink-0">
        {best > 0 && (
          <span className="bg-surface-tint text-secondary rounded-pill px-2 py-0.75 text-caption font-semibold">
            {current > 0 && current === best
              ? "Igual ao recorde"
              : `Recorde: ${formatStreak(best, unit)}`}
          </span>
        )}
        <span className="text-caption text-secondary">
          {doneToday} de {totalToday} hoje
        </span>
      </div>
    </article>
  );
}
