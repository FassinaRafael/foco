import type { useToast } from "../../app/toastContext";
import {
  createEvent,
  deleteEvent,
  restoreEvent,
  skipEventDay,
  unskipEventDay,
} from "../../data/repositories/eventsRepo";
import type { CalendarEvent, ISODate } from "../../data/types";
import { localParts, seriesIdOf, shiftEventDays } from "../../domain/events";
import { formatWeekdayDate } from "../formatters";

interface Options {
  /** Closes the event details. */
  close: () => void;
  showToast: ReturnType<typeof useToast>;
}

/** Duplicate and delete actions for the event (or one day of a repeating event) open in the agenda. */
export function selectedEventActions(
  event: CalendarEvent | undefined,
  { close, showToast }: Options,
) {
  function undoToast(message: string, undo: () => Promise<void>, undoneMessage?: string) {
    showToast({
      message,
      actionLabel: "Desfazer",
      undoneMessage,
      onAction: async () => {
        try {
          await undo();
        } catch {
          showToast({ message: "Não foi possível desfazer." });
        }
      },
    });
  }

  /** Copies the event; resolves with the copy's day, to show it. */
  async function duplicate(days: 1 | 7): Promise<ISODate | undefined> {
    if (!event) return undefined;
    let copy: CalendarEvent;
    try {
      // The copy is a one-off event, even when it comes from a repeating one.
      copy = await createEvent({
        title: event.title,
        ...shiftEventDays(event, days),
        habitId: event.habitId,
      });
    } catch {
      showToast({ message: "Não foi possível duplicar o evento." });
      return undefined;
    }
    const copyDay = localParts(copy.start).date;
    close();
    undoToast(`Evento duplicado para ${formatWeekdayDate(copyDay)}.`, () =>
      deleteEvent(copy.id).then(() => undefined),
    );
    return copyDay;
  }

  /** Deletes the event, or every day of a repeating one. */
  async function deleteAll() {
    if (!event) return;
    const removed = await deleteEvent(seriesIdOf(event));
    close();
    if (!removed) return;
    undoToast("Evento excluído.", () => restoreEvent(removed), "Evento de volta");
  }

  /** Removes only this day of a repeating event. */
  async function deleteDay() {
    if (!event) return;
    const seriesId = seriesIdOf(event);
    const day = localParts(event.start).date;
    try {
      await skipEventDay(seriesId, day);
    } catch {
      showToast({ message: "Não foi possível excluir o evento." });
      return;
    }
    close();
    undoToast(
      `Evento excluído de ${formatWeekdayDate(day)}.`,
      () => unskipEventDay(seriesId, day),
      "Evento de volta",
    );
  }

  return { duplicate, deleteAll, deleteDay };
}
