import { CalendarDays } from "lucide-react";
import { useNavigate, useParams } from "react-router";
import { EventForm, type EventFormValues } from "../../components/calendar/EventForm";
import { BackHeader } from "../../components/ui/BackHeader";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { useHabits } from "../../data/hooks/useCollections";
import { useEvent } from "../../data/hooks/useEntity";
import { deleteEvent, restoreEvent, updateEvent } from "../../data/repositories/eventsRepo";
import { localParts } from "../../domain/events";
import { useToast } from "../../app/toastContext";
import { eventTimesFromForm, habitOptions, repeatFromForm, useGoBack } from "../eventFormHelpers";
import { formatRepeatRule } from "../formatters";

export function EventEditPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const event = useEvent(eventId);
  const showToast = useToast();
  const goBack = useGoBack("/");
  const habits = useHabits();

  if (event === undefined || !habits) return null;

  if (!event) {
    return (
      <div className="flex flex-1 flex-col gap-section">
        <BackHeader backTo="/" backLabel="Voltar para Hoje" />
        <EmptyState
          icon={CalendarDays}
          message="Evento não encontrado."
          actionLabel="Voltar para Hoje"
          onAction={() => navigate("/")}
        />
      </div>
    );
  }

  const start = localParts(event.start);
  const end = event.end ? localParts(event.end) : undefined;
  const options = habitOptions(habits, event.habitId);
  // A habit deleted since reads as no habit.
  const habitId = options.some((option) => option.id === event.habitId) ? event.habitId : undefined;

  async function handleSubmit(values: EventFormValues) {
    if (!event) return;
    const times = eventTimesFromForm(values);
    if (!times.ok) return times.message;
    const repeat = repeatFromForm(values);
    if (!repeat.ok) return repeat.message;
    await updateEvent(event.id, {
      title: values.title,
      start: times.start,
      end: times.end,
      allDay: times.allDay,
      repeat: repeat.repeat,
      repeatUntil: repeat.repeatUntil,
      habitId: values.habitId,
      // Skipped days only make sense while it repeats.
      ...(repeat.repeat ? {} : { skipDates: undefined }),
    });
    goBack();
  }

  async function handleDelete() {
    if (!event) return;
    const snapshot = await deleteEvent(event.id);
    if (snapshot) {
      showToast({
        message: "Evento excluído.",
        actionLabel: "Desfazer",
        undoneMessage: "Evento de volta",
        onAction: async () => {
          try {
            await restoreEvent(snapshot);
          } catch {
            showToast({ message: "Não foi possível desfazer." });
          }
        },
      });
    }
    goBack();
  }

  return (
    <EventForm
      key={event.id}
      title="Editar evento"
      onClose={goBack}
      closeLabel="Cancelar edição"
      submitLabel="Salvar alterações"
      initialValues={{
        title: event.title,
        date: start.date,
        // An all-day event starts at midnight: offer 09:00 if it is made timed again.
        startTime: event.allDay ? "09:00" : start.time,
        ...(event.allDay ? { allDay: true } : end ? { endTime: end.time } : {}),
        ...(event.repeat ? { repeat: event.repeat } : {}),
        ...(event.repeat && event.repeatUntil ? { repeatUntil: event.repeatUntil } : {}),
        ...(habitId ? { habitId } : {}),
      }}
      onSubmit={handleSubmit}
      formatRepeat={formatRepeatRule}
      habits={options}
      repeatNotice={
        event.repeat ? "As mudanças valem para todos os dias em que ele se repete." : undefined
      }
      footer={
        <Button variant="danger-text" fullWidth onClick={() => void handleDelete()}>
          {event.repeat ? "Excluir todos os dias" : "Excluir evento"}
        </Button>
      }
    />
  );
}
