import { CalendarDays } from "lucide-react";
import { useNavigate, useParams } from "react-router";
import { EventForm, type EventFormValues } from "../../components/calendar/EventForm";
import { BackHeader } from "../../components/ui/BackHeader";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { useHabitLogs, useHabits } from "../../data/hooks/useCollections";
import { useEvent } from "../../data/hooks/useEntity";
import {
  deleteEvent,
  restoreEvent,
  updateEvent,
  type EventPatch,
} from "../../data/repositories/eventsRepo";
import { saveEventMovingHabit, undoHabitMove } from "../../data/repositories/habitMovesRepo";
import { planEventHabitMove } from "../../domain/habitMoves";
import { useToday } from "../../lib/useNow";
import { formatMoveDayRelative } from "../HabitMove/habitMoveFormat";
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
  const habitLogs = useHabitLogs();
  const today = useToday();

  if (event === undefined || !habits || !habitLogs) return null;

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
    const patch: EventPatch = {
      title: values.title,
      start: times.start,
      end: times.end,
      allDay: times.allDay,
      repeat: repeat.repeat,
      repeatUntil: repeat.repeatUntil,
      habitId: values.habitId,
      // Skipped days only make sense while it repeats.
      ...(repeat.repeat ? {} : { skipDates: undefined }),
    };

    // A one-day event of a habit that changes day takes the habit along ("Mudar o dia desta
    // vez"); a repeating one changes the whole series and leaves the habit's days alone.
    const habit =
      !event.repeat && !repeat.repeat && event.habitId && values.habitId === event.habitId
        ? habits?.find((item) => item.id === event.habitId)
        : undefined;
    const newDay = localParts(times.start).date;
    const plan = planEventHabitMove(habit, habitLogs ?? [], start.date, newDay, today);
    if (habit && plan.kind === "taken") {
      return `${habit.name} já está em ${formatMoveDayRelative(newDay, today)}. Escolha outro dia.`;
    }
    if (habit && plan.kind === "move") {
      try {
        const result = await saveEventMovingHabit(event.id, patch, habit.id, plan.from, plan.to);
        showToast({
          message: result.deleted
            ? `${habit.name} voltou para ${formatMoveDayRelative(plan.to, today)}.`
            : `${habit.name} foi junto para ${formatMoveDayRelative(plan.to, today)}.`,
          actionLabel: "Desfazer",
          onAction: async () => {
            try {
              await undoHabitMove(result.snapshot);
            } catch {
              showToast({ message: "Não foi possível desfazer." });
            }
          },
        });
      } catch {
        return "Não foi possível salvar. Tente de novo.";
      }
      goBack();
      return;
    }

    await updateEvent(event.id, patch);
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
