import { ArrowRight, Bell, CalendarPlus, CalendarSync, Check, Flame, Repeat } from "lucide-react";
import { addMonths, format, parseISO } from "date-fns";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { HabitDayCounter } from "../../components/habits/HabitDayCounter";
import { MonthCalendar } from "../../components/habits/MonthCalendar";
import { BackHeader } from "../../components/ui/BackHeader";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { ScreenTitle } from "../../components/ui/ScreenTitle";
import { Tag } from "../../components/ui/Tag";
import { useEvents, useHabitCounts, useHabitLogs } from "../../data/hooks/useCollections";
import { useHabit, useProject } from "../../data/hooks/useEntity";
import { setHabitCount, setHabitDone, updateHabit } from "../../data/repositories/habitsRepo";
import { moveHabitDay, undoHabitMove } from "../../data/repositories/habitMovesRepo";
import { useToast } from "../../app/toastContext";
import { canMoveHabitDays, movedAwayTo, pendingHabitMoves } from "../../domain/habitMoves";
import { HabitMoveSheet } from "../HabitMove/HabitMoveSheet";
import { formatMoveDayName, formatMoveDayRelative } from "../HabitMove/habitMoveFormat";
import type { HabitMove } from "../../data/types";
import { HABIT_COUNT_MAX } from "../../domain/habitGoal";
import { tapFeedback } from "../../lib/haptics";
import { useToday } from "../../lib/useNow";
import {
  buildMonthCalendarDays,
  formatHabitSchedule,
  formatMonthShort,
  formatMonthYear,
  formatStreak,
  formatStreakSuffix,
} from "../formatters";
import { formatHabitGoal, habitCountsOn } from "../habitRows";
import {
  computeHabitStats,
  firstHabitDay,
  isHabitDueOn,
  isHabitScheduledOn,
  weekProgress,
} from "../../domain/habits";

export function HabitDetailPage() {
  const { habitId } = useParams();
  const navigate = useNavigate();
  const today = useToday();
  const habit = useHabit(habitId);
  const project = useProject(habit?.projectId);
  const habitLogs = useHabitLogs();
  const habitCounts = useHabitCounts();
  const events = useEvents();
  const showToast = useToast();
  const [moveOpen, setMoveOpen] = useState(false);
  // Month shown in the calendar; null follows the current month (also across midnight).
  const [viewedMonth, setViewedMonth] = useState<string | null>(null);
  const currentMonth = `${today.slice(0, 7)}-01`; // today is a local date key

  if (habit === undefined || !habitLogs || !habitCounts || !events) return null;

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
  const firstMonth = `${firstHabitDay(habit, singleHabitLogs).slice(0, 7) || today.slice(0, 7)}-01`;
  const monthStart = clampMonth(viewedMonth ?? currentMonth, firstMonth, currentMonth);
  const monthCalendar = buildMonthCalendarDays(habit, singleHabitLogs, monthStart, today);
  const todayNotice = habit.archived ? null : offDayNotice();

  function offDayNotice(): string | null {
    if (!habit || doneToday) return null;
    const movedTo = movedAwayTo(habit, today);
    if (movedTo && !isHabitScheduledOn(habit, today)) {
      return `Hoje foi para ${formatMoveDayRelative(movedTo, today)}.`;
    }
    if (!isHabitScheduledOn(habit, today)) return "Hoje não está na agenda deste hábito.";
    if (!isHabitDueOn(habit, singleHabitLogs, today)) {
      const week = weekProgress(habit, singleHabitLogs, today);
      return week ? `Meta da semana já batida (${week.done} de ${week.target}).` : null;
    }
    return null;
  }

  function shiftMonth(months: number) {
    const next = format(addMonths(parseISO(monthStart), months), "yyyy-MM-dd");
    setViewedMonth(next === currentMonth ? null : next);
  }

  function handleToggleDay(date: string, done: boolean) {
    if (!habit) return;
    tapFeedback();
    void setHabitDone(habit.id, date, done);
  }

  function handleToggleToday() {
    handleToggleDay(today, !doneToday);
  }

  // A day marked done without counts (calendar, notification) shows the goal as reached.
  const countToday = habit.goal
    ? (habitCountsOn(habitCounts, today).get(habit.id) ?? (doneToday ? habit.goal.amount : 0))
    : 0;

  const movable = canMoveHabitDays(habit);
  const pendingMoves = movable ? pendingHabitMoves(habit, singleHabitLogs, today) : [];

  async function handleMoveBack(move: HabitMove) {
    if (!habit) return;
    tapFeedback();
    try {
      const snapshot = await moveHabitDay(habit.id, move.to, move.from);
      showToast({
        message: `${habit.name} voltou para ${formatMoveDayRelative(move.from, today)}.`,
        actionLabel: "Desfazer",
        onAction: async () => {
          try {
            await undoHabitMove(snapshot);
          } catch {
            showToast({ message: "Não foi possível desfazer." });
          }
        },
      });
    } catch {
      showToast({ message: "Não foi possível voltar o dia." });
    }
  }

  function handleCountToday(count: number) {
    if (!habit) return;
    tapFeedback();
    void setHabitCount(habit.id, today, count);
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
          <span className="bg-surface-tint text-secondary rounded-pill px-2 py-0.75 text-caption font-semibold shrink-0">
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
        onToggleDay={habit.archived ? undefined : handleToggleDay}
        onPrevMonth={() => shiftMonth(-1)}
        onNextMonth={() => shiftMonth(1)}
        prevDisabled={monthStart <= firstMonth}
        nextDisabled={monthStart >= currentMonth}
      />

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

      {pendingMoves.length > 0 && (
        <section
          aria-label="Dias mudados"
          className="bg-surface rounded-section p-card shadow-hairline flex flex-col gap-2"
        >
          {pendingMoves.map((move) => (
            <div key={move.from} className="flex items-center justify-between gap-3">
              <span className="min-w-0 inline-flex items-center gap-1.5 text-body text-primary">
                <span className="capitalize">{formatMoveDayName(move.from)}</span>
                <ArrowRight
                  size={16}
                  strokeWidth={1.75}
                  className="text-secondary shrink-0"
                  aria-label="foi para"
                />
                <span>{formatMoveDayRelative(move.to, today)}</span>
              </span>
              <Button variant="text" className="-mr-3" onClick={() => void handleMoveBack(move)}>
                {`Voltar para ${formatMoveDayName(move.from)}`}
              </Button>
            </div>
          ))}
        </section>
      )}

      {!habit.archived && (
        <div className="flex flex-col items-start -ml-3">
          {movable && (
            <Button variant="text" icon={CalendarSync} onClick={() => setMoveOpen(true)}>
              Mudar o dia desta vez
            </Button>
          )}
          <Button
            variant="text"
            icon={CalendarPlus}
            onClick={() => navigate(`/agenda/novo?habito=${encodeURIComponent(habit.id)}`)}
          >
            Reservar horário na Agenda
          </Button>
        </div>
      )}

      {movable && (
        <HabitMoveSheet
          open={moveOpen}
          onClose={() => setMoveOpen(false)}
          habit={habit}
          logs={habitLogs}
          events={events}
          today={today}
        />
      )}

      <div className="mt-auto pt-2 flex flex-col gap-2">
        {todayNotice && <p className="text-label text-secondary text-center">{todayNotice}</p>}
        {habit.archived ? (
          <Button
            variant="secondary"
            fullWidth
            onClick={() => void updateHabit(habit.id, { archived: false })}
          >
            Reativar hábito
          </Button>
        ) : habit.goal ? (
          <HabitDayCounter
            count={countToday}
            goal={habit.goal.amount}
            goalText={formatHabitGoal(habit.goal)}
            onChange={handleCountToday}
            max={HABIT_COUNT_MAX}
          />
        ) : (
          <button
            type="button"
            aria-pressed={doneToday}
            onClick={handleToggleToday}
            className={[
              "w-full h-button px-5 rounded-button text-body-strong inline-flex items-center justify-center gap-2 transition-[transform,background-color] active:scale-[0.98] cursor-pointer",
              doneToday
                ? "bg-accent-tint text-accent-text hover:opacity-85"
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

/** Keeps a month key ("2026-12-01") between the first and the current month. */
function clampMonth(month: string, first: string, current: string): string {
  if (month > current) return current;
  if (month < first) return first;
  return month;
}
