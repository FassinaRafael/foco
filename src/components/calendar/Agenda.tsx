import { EventCard } from "./EventCard";
import { NowLine } from "./NowLine";

export type AgendaItem =
  | {
      kind: "event";
      id: string;
      timeLabel: string;
      title: string;
      dateLabel?: string;
      to?: string;
      past?: boolean;
      durationLabel?: string;
      countdownLabel?: string;
      /** Just created: enters with an animation and a brief highlight. */
      isNew?: boolean;
    }
  | { kind: "now"; id: string; timeLabel: string };

export interface AgendaProps {
  items: ReadonlyArray<AgendaItem>;
}

export function Agenda({ items }: AgendaProps) {
  return (
    <div className="flex flex-col gap-list">
      {items.map((item) =>
        item.kind === "now" ? (
          <NowLine key={item.id} timeLabel={item.timeLabel} />
        ) : (
          <EventCard
            key={item.id}
            timeLabel={item.timeLabel}
            title={item.title}
            dateLabel={item.dateLabel}
            to={item.to}
            past={item.past}
            durationLabel={item.durationLabel}
            countdownLabel={item.countdownLabel}
            isNew={item.isNew}
          />
        ),
      )}
    </div>
  );
}
