import { Bell, Check, Flame, Repeat } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import { Heatmap } from "../../components/habits/Heatmap";
import { MonthCalendar } from "../../components/habits/MonthCalendar";
import { BackHeader } from "../../components/ui/BackHeader";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { ScreenTitle } from "../../components/ui/ScreenTitle";
import { Tag } from "../../components/ui/Tag";
import { useHabitLogs } from "../../data/hooks/useCollections";
import { useHabit, useProject } from "../../data/hooks/useEntity";
import { setHabitDone, updateHabit } from "../../data/repositories/habitsRepo";
import { useToday } from "../../lib/useNow";
import {
  buildHeatmapMonthLabels,
  buildHeatmapWeeks,
  buildMonthCalendarDays,
  formatHabitSchedule,
  formatMonthShort,
  formatMonthYear,
  formatStreak,
  formatStreakSuffix,
} from "../formatters";
import { computeHabitStats } from "../../domain/habits";

export function HabitDetailPage() {
  const { habitId } = useParams();
  const navigate = useNavigate();
  const today = useToday();
  const habit = useHabit(habitId);
  const project = useProject(habit?.projectId);
  const habitLogs = useHabitLogs();
  const monthStart = `${today.slice(0, 7)}-01`; // today is a local date key

  if (habit === undefined || !habitLogs) return null;

  if (!habit) {
    return (
      <div className="flex flex-1 flex-col gap-section">
        <BackHeader backTo="/habitos" backLabel="Voltar para Hábitos" />
        <EmptyState
          icon={Repeat}
          message="Hábito não encontrado."
          actionLabel="Voltar para Hábitos"
          onAction={() => navigate("/habitos")}
        />
      </div>
    );
  }

  const singleHabitLogs = habitLogs.filter((log) => log.habitId === habit.id);
  const doneToday = singleHabitLogs.some((log) => log.date === today);
  const stats = computeHabitStats(habit, habitLogs, today);
  const monthCalendar = buildMonthCalendarDays(habitLogs, habit.id, monthStart, today);
  const heatmapWeeks = buildHeatmapWeeks(singleHabitLogs, today, 1);
  const heatmapMonthLabels = buildHeatmapMonthLabels(heatmapWeeks);

  function handleToggleToday() {
    if (!habit) return;
    void setHabitDone(habit.id, today, !doneToday);
  }

  return (
    <div className="flex flex-1 flex-col gap-section">
      <BackHeader
        backTo="/habitos"
        backLabel="Voltar para Hábitos"
        right={
          <Button variant="text" onClick={() => navigate(`/habitos/${habit.id}/editar`)}>
            Editar
          </Button>
        }
      />

      <article className="bg-surface rounded-section p-card shadow-hairline flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <ScreenTitle className="break-words">{habit.name}</ScreenTitle>
          <div className="flex flex-wrap items-center gap-3 text-label text-secondary">
            {habit.archived && <Tag>Arquivado</Tag>}
            <span>{formatHabitSchedule(habit.schedule)}</span>
            {project && (
              <Link
                to={`/projetos/${project.id}`}
                className="inline-flex min-h-touch items-center text-accent-text underline-offset-2 hover:underline"
              >
                {project.name}
              </Link>
            )}
            {habit.reminderTime && (
              <span className="inline-flex items-center gap-1">
                <Bell size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>{habit.reminderTime}</span>
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-3">
            <span className="size-10 rounded-card bg-accent-tint text-accent-text inline-flex items-center justify-center shrink-0">
              <Flame size={20} strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-display text-primary">{stats.currentStreak}</span>
              <span className="text-body text-secondary">
                {formatStreakSuffix(stats.currentStreak, stats.streakUnit)}
              </span>
            </div>
          </div>
          <span
            className={[
              "rounded-pill px-2 py-0.75 text-caption font-semibold shrink-0",
              stats.currentStreak > 0 && stats.currentStreak === stats.bestStreak
                ? "bg-positive-tint text-positive-text"
                : "bg-surface-tint text-secondary",
            ].join(" ")}
          >
            {stats.currentStreak > 0 && stats.currentStreak === stats.bestStreak
              ? "Igual ao recorde"
              : `Recorde: ${formatStreak(stats.bestStreak, stats.streakUnit)}`}
          </span>
        </div>
      </article>

      <MonthCalendar
        monthLabel={formatMonthYear(monthStart)}
        leadingEmptyDays={monthCalendar.leadingEmptyDays}
        days={monthCalendar.days}
      />

      <Heatmap title="Últimas 12 semanas" weeks={heatmapWeeks} monthLabels={heatmapMonthLabels} />

      <section aria-label="Estatísticas do hábito" className="grid grid-cols-3 gap-2">
        <Card as="article" className="flex flex-col justify-between gap-2">
          <span className="text-caption text-secondary">Taxa (30d)</span>
          <span className="text-section-number text-primary">{stats.completionRate}%</span>
        </Card>
        <Card as="article" className="flex flex-col justify-between gap-2">
          <span className="text-caption text-secondary">
            Total ({stats.totalDone === 1 ? "dia" : "dias"})
          </span>
          <span className="text-section-number text-primary">{stats.totalDone}</span>
        </Card>
        <Card as="article" className="flex flex-col justify-between gap-2">
          <span className="text-caption text-secondary">Melhor mês</span>
          <span className="text-section-number text-primary">
            {formatMonthShort(stats.bestMonthKey)}
          </span>
        </Card>
      </section>

      <div className="mt-auto pt-2">
        {habit.archived ? (
          <Button
            variant="secondary"
            fullWidth
            onClick={() => void updateHabit(habit.id, { archived: false })}
          >
            Reativar hábito
          </Button>
        ) : (
          <button
            type="button"
            aria-pressed={doneToday}
            onClick={handleToggleToday}
            className={[
              "w-full h-button px-5 rounded-button text-body-strong inline-flex items-center justify-center gap-2 transition-[transform,background-color] active:scale-[0.98] cursor-pointer",
              doneToday
                ? "bg-positive-tint text-positive-text hover:opacity-85"
                : "bg-accent text-white hover:bg-accent-pressed active:bg-accent-pressed",
            ].join(" ")}
          >
            {doneToday && <Check size={16} strokeWidth={2.25} aria-hidden="true" />}
            {doneToday ? "Feito hoje" : "Marcar como feito hoje"}
          </button>
        )}
      </div>
    </div>
  );
}
