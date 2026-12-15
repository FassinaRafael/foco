import { Link } from "react-router";
import { Agenda, type AgendaItem } from "../../components/calendar/Agenda";

export interface AgendaSectionProps {
  today: string;
  items: AgendaItem[];
  upcoming: AgendaItem[];
}

/** Today's timeline, the next days' events and the way to add one. */
export function AgendaSection({ today, items, upcoming }: AgendaSectionProps) {
  const todayEventCount = items.filter((item) => item.kind === "event").length;

  return (
    <section aria-labelledby="agenda-heading" className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between pl-1">
        <div className="flex items-center gap-1.5">
          <h2 id="agenda-heading" className="text-label text-secondary">
            Agenda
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
        <Link
          to={`/agenda/novo?data=${today}`}
          className="min-h-touch px-2 -mr-2 inline-flex items-center text-label text-accent-text hover:text-accent-pressed transition-colors"
        >
          Novo evento
        </Link>
      </div>
      {items.length > 0 ? (
        <Agenda items={items} />
      ) : (
        <p className="text-body text-secondary pl-1">Nenhum evento hoje.</p>
      )}
      {upcoming.length > 0 && (
        <div className="flex flex-col gap-2 pt-1.5">
          <h3 className="text-label text-secondary pl-1">Próximos dias</h3>
          <Agenda items={upcoming} />
        </div>
      )}
    </section>
  );
}
