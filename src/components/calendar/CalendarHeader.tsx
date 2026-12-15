import { ArrowLeft, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Link } from "react-router";
import type { CalendarView } from "../../domain/calendar";
import { BackHeader } from "../ui/BackHeader";
import { SegmentedControl, type SegmentedControlOption } from "../ui/SegmentedControl";

export interface CalendarHeaderProps {
  titleMain: string;
  titleYear: string;
  view: CalendarView;
  onViewChange: (view: CalendarView) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  todayDisabled: boolean;
  onNewEvent: () => void;
  backTo?: string;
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
  onViewChange,
  onPrev,
  onNext,
  onToday,
  todayDisabled,
  onNewEvent,
  backTo = "/",
}: CalendarHeaderProps) {
  return (
    <header className="flex flex-col gap-3">
      <div className="lg:hidden">
        <BackHeader
          backTo={backTo}
          backLabel="Voltar para Hoje"
          title="Agenda"
          right={
            <button
              type="button"
              onClick={onNewEvent}
              className="min-h-touch px-2 -mr-2 inline-flex items-center gap-1 text-label font-medium text-accent-text hover:text-accent-pressed transition-colors cursor-pointer"
            >
              <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>Novo evento</span>
            </button>
          }
        />
      </div>

      <div className="hidden lg:flex items-center justify-between">
        <Link
          to={backTo}
          className="min-h-touch inline-flex items-center gap-1.5 text-label text-secondary hover:text-primary transition-colors -ml-1.5 px-1.5 rounded-button"
        >
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
          <span>Hoje</span>
        </Link>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-start lg:gap-3 min-w-0">
          <h1 className="text-title text-primary min-w-0 truncate">
            {titleMain}
            <span className="text-secondary font-normal"> {titleYear}</span>
          </h1>
          <div className="flex items-center gap-1.5 shrink-0">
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
        </div>

        <div className="flex items-center gap-2">
          <SegmentedControl
            options={VIEW_OPTIONS}
            value={view}
            onChange={onViewChange}
            ariaLabel="Visualização da agenda"
            className="w-full lg:w-auto [&>button]:flex-1 lg:[&>button]:flex-initial"
          />
          <button
            type="button"
            onClick={onNewEvent}
            className="hidden lg:inline-flex min-h-touch px-3.5 rounded-button bg-accent hover:bg-accent-pressed text-white text-label font-medium items-center gap-1.5 transition-colors cursor-pointer shrink-0 active:scale-[0.98]"
          >
            <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Novo evento</span>
          </button>
        </div>
      </div>
    </header>
  );
}
