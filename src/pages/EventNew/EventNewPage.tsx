import { useSearchParams } from "react-router";
import { EventForm, type EventFormValues } from "../../components/calendar/EventForm";
import { createEvent } from "../../data/repositories/eventsRepo";
import { toDateKey } from "../../lib/dates";
import { useNow } from "../../lib/useNow";
import {
  eventTimesFromForm,
  nextFullHour,
  parseEventDraft,
  repeatFromForm,
  useGoBack,
} from "../eventFormHelpers";
import { formatRepeatRule } from "../formatters";

export function EventNewPage() {
  const now = useNow();
  const [searchParams] = useSearchParams();
  const goBack = useGoBack("/");

  async function handleSubmit(values: EventFormValues) {
    const times = eventTimesFromForm(values);
    if (!times.ok) return times.message;
    const repeat = repeatFromForm(values);
    if (!repeat.ok) return repeat.message;
    await createEvent({
      title: values.title,
      start: times.start,
      end: times.end,
      allDay: times.allDay,
      repeat: repeat.repeat,
      repeatUntil: repeat.repeatUntil,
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
      formatRepeat={formatRepeatRule}
    />
  );
}
