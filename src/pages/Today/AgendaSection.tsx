import { Link } from "react-router";
import { Agenda, type AgendaItem } from "../../components/calendar/Agenda";

export interface AgendaSectionProps {
  today: string;
  items: AgendaItem[];
  upcoming: AgendaItem[];
}

/** Today's timeline, the next days' events and the way to add one. */
export function AgendaSection({ today, items, upcoming }: AgendaSectionProps) {
  return (
    <section aria-labelledby="agenda-heading" className="flex flex-col gap-2">
      <div className="flex items-center justify-between pl-1">
        <h2 id="agenda-heading" className="text-label text-secondary">
          Agenda
        </h2>
        <Link
          to={`/agenda/novo?data=${today}`}
          className="min-h-touch px-2 -mr-2 inline-flex items-center text-label text-accent-pressed"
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
        <>
          <h3 className="text-label text-secondary pl-1 pt-2">Próximos dias</h3>
          <Agenda items={upcoming} />
        </>
      )}
    </section>
  );
}
