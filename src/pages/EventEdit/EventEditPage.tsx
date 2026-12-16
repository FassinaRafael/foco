import { CalendarDays } from "lucide-react";
import { useNavigate, useParams } from "react-router";
import { EventForm, type EventFormValues } from "../../components/calendar/EventForm";
import { BackHeader } from "../../components/ui/BackHeader";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { useEvent } from "../../data/hooks/useEntity";
import { deleteEvent, restoreEvent, updateEvent } from "../../data/repositories/eventsRepo";
import { localParts } from "../../domain/events";
import { useToast } from "../../app/toastContext";
import { eventTimesFromForm, useGoBack } from "../eventFormHelpers";

export function EventEditPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const event = useEvent(eventId);
  const showToast = useToast();
  const goBack = useGoBack("/");

  if (event === undefined) return null;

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

  async function handleSubmit(values: EventFormValues) {
    if (!event) return;
    const times = eventTimesFromForm(values);
    if (!times.ok) return times.message;
    await updateEvent(event.id, {
      title: values.title,
      start: times.start,
      end: times.end,
      allDay: times.allDay,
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
      }}
      onSubmit={handleSubmit}
      footer={
        <Button variant="danger-text" fullWidth onClick={() => void handleDelete()}>
          Excluir evento
        </Button>
      }
    />
  );
}
