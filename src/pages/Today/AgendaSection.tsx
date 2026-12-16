import { ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useToast } from "../../app/toastContext";
import { Agenda, type AgendaItem } from "../../components/calendar/Agenda";
import { QuickBlockSheet } from "../../components/calendar/QuickBlockSheet";
import { createEvent } from "../../data/repositories/eventsRepo";
import type { CalendarEvent } from "../../data/types";
import {
  busySlots,
  timedEventFields,
  type EventTiming,
  type MinuteRange,
} from "../../domain/blocks";
import { eventsOnDay } from "../../domain/events";
import { formatWeekdayDate } from "../formatters";

const HIGHLIGHT_MS = 1600;

export interface AgendaSectionProps {
  today: string;
  now: Date;
  items: AgendaItem[];
  upcoming: AgendaItem[];
  /** All events, to warn about a clash on the day picked in Novo bloco. */
  events: CalendarEvent[];
  /** Titles of today's open tasks offered as block names. */
  suggestions: string[];
}

/** Today's timeline, the next days' events and the quick block sheet to add one. */
export function AgendaSection({
  today,
  now,
  items,
  upcoming,
  events,
  suggestions,
}: AgendaSectionProps) {
  const showToast = useToast();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [newEventId, setNewEventId] = useState<string | null>(null);
  // A ref, not state: a double tap fires twice before React re-renders.
  const saving = useRef(false);
  const todayEventCount = items.filter((item) => item.kind === "event").length;

  useEffect(() => {
    if (!newEventId) return;
    const timeout = setTimeout(() => setNewEventId(null), HIGHLIGHT_MS);
    return () => clearTimeout(timeout);
  }, [newEventId]);

  const visibleItems = newEventId
    ? items.map((item) => (item.id === newEventId ? { ...item, isNew: true } : item))
    : items;

  async function handleSubmit(input: {
    title: string;
    block: MinuteRange;
    day: string;
    timing: EventTiming;
  }) {
    // The sheet stays open (with the typed title) until the event is really saved.
    if (saving.current) return;
    saving.current = true;
    try {
      const event = await createEvent({
        title: input.title,
        ...timedEventFields(input.day, input.block, input.timing),
      });
      setSheetOpen(false);
      if (input.day === today) setNewEventId(event.id);
      else showToast({ message: `Evento criado em ${formatWeekdayDate(input.day)}.` });
    } catch {
      showToast({ message: "Não foi possível criar o evento." });
    } finally {
      saving.current = false;
    }
  }

  return (
    <section aria-labelledby="agenda-heading" className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between pl-1">
        <div className="flex items-center gap-1.5">
          <h2 id="agenda-heading" className="text-label text-secondary">
            <Link
              to="/agenda"
              className="min-h-touch -my-2 inline-flex items-center gap-0.5 hover:text-primary transition-colors"
            >
              <span>Agenda</span>
              <ChevronRight size={14} strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </h2>
          {todayEventCount > 0 && (
            <span
              className="rounded-pill bg-surface px-1.75 py-0.25 text-caption font-semibold text-primary shadow-hairline"
              aria-hidden="true"
            >
              {todayEventCount}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="min-h-touch px-2 -mr-2 inline-flex items-center text-label text-accent-text hover:text-accent-pressed transition-colors cursor-pointer"
        >
          Novo evento
        </button>
      </div>
      {visibleItems.length > 0 ? (
        <Agenda items={visibleItems} />
      ) : (
        <p className="text-body text-secondary pl-1">Nenhum evento hoje.</p>
      )}
      {upcoming.length > 0 && (
        <div className="flex flex-col gap-2 pt-1.5">
          <h3 className="text-label text-secondary pl-1">Próximos dias</h3>
          <Agenda items={upcoming} />
        </div>
      )}
      <QuickBlockSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        now={now}
        today={today}
        busyOn={(day) => busySlots(eventsOnDay(events, day))}
        describeDay={(day) => (day === today ? "Hoje" : formatWeekdayDate(day))}
        suggestions={suggestions}
        onSubmit={(input) => void handleSubmit(input)}
      />
    </section>
  );
}
