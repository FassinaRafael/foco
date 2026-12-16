import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import type { CalendarView } from "../../domain/calendar";
import { SegmentedControl, type SegmentedControlOption } from "../ui/SegmentedControl";

export interface CalendarHeaderProps {
  titleMain: string;
  titleYear: string;
  view: CalendarView;
  /** The Day view only exists from 1024px; on a phone the Week view already shows one day. */
  showDayView: boolean;
  onViewChange: (view: CalendarView) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  todayDisabled: boolean;
  onNewEvent: () => void;
}

const VIEW_OPTIONS: ReadonlyArray<SegmentedControlOption<CalendarView>> = [
  { value: "day", label: "Dia" },
  { value: "week", label: "Semana" },
  { value: "month", label: "Mês" },
];

/** Top navigation, period switcher, Today button, and Day/Week/Month view selector. */
export function CalendarHeader({
  titleMain,
  titleYear,
  view,
  showDayView,
  onViewChange,
  onPrev,
  onNext,
  onToday,
  todayDisabled,
  onNewEvent,
}: CalendarHeaderProps) {
  // Mobile: "Agenda" and the period arrows share the first line, the date has its own, and the
  // view switcher sits beside Novo evento, so the hour grid keeps most of the screen. Desktop: one
  // line, date and arrows on the left, view switcher and Novo evento on the right.
  return (
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2.5 [grid-template-areas:'h1_nav'_'title_title'_'views_views'] lg:grid-cols-[auto_auto_minmax(0,1fr)] lg:gap-x-3 lg:[grid-template-areas:'title_nav_views']">
      <h1 className="[grid-area:h1] lg:[grid-area:auto] text-heading text-primary truncate lg:sr-only">
        Agenda
      </h1>

      <h2 className="[grid-area:title] text-title text-primary min-w-0 truncate">
        {titleMain}
        <span className="text-secondary font-normal"> {titleYear}</span>
      </h2>

      <div className="[grid-area:nav] flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onPrev}
          aria-label="Período anterior"
          className="size-touch rounded-button bg-surface border border-border-subtle text-primary shadow-hairline hover:bg-surface-tint inline-flex items-center justify-center transition-colors cursor-pointer active:scale-[0.98]"
        >
          <ChevronLeft size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onNext}
          aria-label="Próximo período"
          className="size-touch rounded-button bg-surface border border-border-subtle text-primary shadow-hairline hover:bg-surface-tint inline-flex items-center justify-center transition-colors cursor-pointer active:scale-[0.98]"
        >
          <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onToday}
          disabled={todayDisabled}
          className="min-h-touch px-3.5 rounded-button bg-surface border border-border-subtle text-label font-medium text-primary shadow-hairline hover:bg-surface-tint disabled:opacity-45 disabled:cursor-default transition-colors cursor-pointer active:scale-[0.98]"
        >
          Hoje
        </button>
      </div>

      <div className="[grid-area:views] flex items-center gap-2 min-w-0 lg:justify-self-end">
        <SegmentedControl
          options={showDayView ? VIEW_OPTIONS : VIEW_OPTIONS.filter((o) => o.value !== "day")}
          value={view}
          onChange={onViewChange}
          ariaLabel="Visualização da agenda"
          className="flex-1 min-w-0 lg:flex-initial [&>button]:flex-1 lg:[&>button]:flex-initial"
        />
        <button
          type="button"
          onClick={onNewEvent}
          className="min-h-touch px-2 -mr-2 inline-flex items-center gap-1 text-label font-medium text-accent-text hover:text-accent-pressed lg:mr-0 lg:px-3.5 lg:gap-1.5 lg:rounded-button lg:bg-accent lg:hover:bg-accent-pressed lg:text-white lg:hover:text-white transition-colors cursor-pointer shrink-0 active:scale-[0.98]"
        >
          <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
          <span>Novo evento</span>
        </button>
      </div>
    </header>
  );
}
