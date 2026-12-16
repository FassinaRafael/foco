import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import type { MonthGridDay } from "../../domain/calendar";
import { MiniMonth } from "../calendar/MiniMonth";
import { DashboardCard } from "./DashboardCard";

export interface MonthCardProps {
  monthMain: string;
  monthYear: string;
  weeks: ReadonlyArray<ReadonlyArray<MonthGridDay>>;
  today: string;
  milestoneDays: ReadonlySet<string>;
  formatDayAriaLabel?: (date: string, flags: { isToday: boolean; hasMilestone: boolean }) => string;
  onSelectDay: (date: string) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
}

/** Month overview card reusing MiniMonth: today in accent-text and project deadlines as dots. */
export function MonthCard({
  monthMain,
  monthYear,
  weeks,
  today,
  milestoneDays,
  formatDayAriaLabel,
  onSelectDay,
  onPrevMonth,
  onNextMonth,
}: MonthCardProps) {
  return (
    <DashboardCard
      icon={Calendar}
      title="Mês"
      subtitle={`${monthMain} ${monthYear}`}
      headingId="dashboard-month"
      right={
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label="Mês anterior"
            className="size-touch rounded-button bg-surface-tint text-secondary hover:text-primary hover:bg-track inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onNextMonth}
            aria-label="Próximo mês"
            className="size-touch rounded-button bg-surface-tint text-secondary hover:text-primary hover:bg-track inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      }
    >
      <MiniMonth
        monthMain={monthMain}
        monthYear={monthYear}
        weeks={weeks}
        today={today}
        milestoneDays={milestoneDays}
        hideHeader
        alwaysShowLegend
        touchCells
        formatDayAriaLabel={formatDayAriaLabel}
        onSelectDay={onSelectDay}
        onPrevMonth={onPrevMonth}
        onNextMonth={onNextMonth}
      />
    </DashboardCard>
  );
}
