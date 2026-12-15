export interface DayEventListItem {
  id: string;
  title: string;
  timeLabel: string;
  past: boolean;
  current: boolean;
}

export interface DayMilestoneItem {
  id: string;
  name: string;
}

export interface DayEventListProps {
  title: string;
  events: ReadonlyArray<DayEventListItem>;
  milestones?: ReadonlyArray<DayMilestoneItem>;
  onSelectEvent: (id: string) => void;
}

/** Focused day's event summary (past items struck through), used in sidebar and mobile month view. */
export function DayEventList({ title, events, milestones = [], onSelectEvent }: DayEventListProps) {
  return (
    <section className="flex flex-col gap-2" aria-label={`Eventos: ${title}`}>
      <h2 className="text-label text-secondary px-1">{title}</h2>

      {milestones.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-1">
          {milestones.map((item) => (
            <span
              key={item.id}
              className="inline-flex items-center gap-1.5 rounded-tag bg-milestone-tint px-2 py-0.5 text-caption font-semibold text-milestone-text"
            >
              <span className="size-1.25 rounded-full bg-milestone shrink-0" aria-hidden="true" />
              <span>Prazo: {item.name}</span>
            </span>
          ))}
        </div>
      )}

      {events.length === 0 ? (
        <p className="text-label text-secondary px-1 py-1">Nenhum evento.</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {events.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onSelectEvent(item.id)}
                className="w-full min-h-touch rounded-card px-2 py-1.5 text-left hover:bg-surface transition-colors flex flex-col justify-center gap-0.5 cursor-pointer"
              >
                <span
                  className={[
                    "text-body-strong truncate",
                    item.past ? "line-through text-secondary" : "text-primary",
                  ].join(" ")}
                >
                  {item.title}
                </span>
                <span className="inline-flex items-center gap-1.5 text-label text-secondary tabular-nums">
                  {item.current && (
                    <span
                      className="size-1.5 rounded-full bg-milestone shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span>{item.timeLabel}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
