import { useSearchParams } from "react-router";
import { EventForm, type EventFormValues } from "../../components/calendar/EventForm";
import { createEvent } from "../../data/repositories/eventsRepo";
import { toDateKey } from "../../lib/dates";
import { useNow } from "../../lib/useNow";
import { eventTimesFromForm, nextFullHour, parseEventDraft, useGoBack } from "../eventFormHelpers";

export function EventNewPage() {
  const now = useNow();
  const [searchParams] = useSearchParams();
  const goBack = useGoBack("/");

  async function handleSubmit(values: EventFormValues) {
    const times = eventTimesFromForm(values);
    if (!times.ok) return times.message;
    await createEvent({
      title: values.title,
      start: times.start,
      end: times.end,
      allDay: times.allDay,
    });
    goBack();
  }

  return (
    <EventForm
      title="Novo evento"
      onClose={goBack}
      closeLabel="Fechar"
      submitLabel="Criar evento"
      initialValues={parseEventDraft(searchParams, {
        date: toDateKey(now),
        startTime: nextFullHour(now),
      })}
      onSubmit={handleSubmit}
    />
  );
}
