import { useSearchParams } from "react-router";
import { EventForm, type EventFormValues } from "../../components/calendar/EventForm";
import { useHabits } from "../../data/hooks/useCollections";
import { createEvent } from "../../data/repositories/eventsRepo";
import { toDateKey } from "../../lib/dates";
import { useNow } from "../../lib/useNow";
import {
  eventTimesFromForm,
  habitOptions,
  nextFullHour,
  parseEventDraft,
  repeatFromForm,
  useGoBack,
  withDraftHabit,
} from "../eventFormHelpers";
import { formatRepeatRule } from "../formatters";

export function EventNewPage() {
  const now = useNow();
  const [searchParams] = useSearchParams();
  const goBack = useGoBack("/");
  const habits = useHabits();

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
      habitId: values.habitId,
    });
    goBack();
  }

  // The form reads its starting values once, so it waits for the habits.
  if (!habits) return null;
  const options = habitOptions(habits);

  return (
    <EventForm
      title="Novo evento"
      onClose={goBack}
      closeLabel="Fechar"
      submitLabel="Criar evento"
      initialValues={withDraftHabit(
        parseEventDraft(searchParams, { date: toDateKey(now), startTime: nextFullHour(now) }),
        searchParams.get("habito"),
        options,
      )}
      onSubmit={handleSubmit}
      formatRepeat={formatRepeatRule}
      habits={options}
    />
  );
}
