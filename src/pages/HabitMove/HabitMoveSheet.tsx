import { useMemo, useState } from "react";
import { BottomSheet } from "../../components/ui/BottomSheet";
import { Button } from "../../components/ui/Button";
import { Chip } from "../../components/ui/Chip";
import { Stepper } from "../../components/ui/Stepper";
import { Switch } from "../../components/ui/Switch";
import { useToast } from "../../app/toastContext";
import type { CalendarEvent, Habit, HabitLog, ISODate } from "../../data/types";
import { moveHabitDay, undoHabitMove } from "../../data/repositories/habitMovesRepo";
import { eventsOnDay, localParts } from "../../domain/events";
import {
  defaultHabitMoveSource,
  habitMoveSources,
  habitMoveTargets,
  movedInFrom,
} from "../../domain/habitMoves";
import { tapFeedback } from "../../lib/haptics";
import { formatEventTime } from "../formatters";
import {
  formatMinutes,
  formatMoveDayButton,
  formatMoveDayChip,
  formatMoveDayName,
  formatMoveDayRelative,
} from "./habitMoveFormat";

export interface HabitMoveSheetProps {
  open: boolean;
  onClose: () => void;
  habit: Habit;
  logs: readonly HabitLog[];
  events: readonly CalendarEvent[];
  today: ISODate;
  /** The day to move, fixed (from an event of that day). Absent: picked in the sheet. */
  fixedFrom?: ISODate;
}

const STEP_MINUTES = 15;

/**
 * "Mudar o dia desta vez": moves one day of a "dias da semana" habit to one of the next 6
 * days, with its Agenda event of that day (same time, adjustable).
 */
export function HabitMoveSheet(props: HabitMoveSheetProps) {
  return (
    <BottomSheet open={props.open} onClose={props.onClose} title="Mudar o dia desta vez">
      {props.open && <HabitMoveForm {...props} />}
    </BottomSheet>
  );
}

function HabitMoveForm({ onClose, habit, logs, events, today, fixedFrom }: HabitMoveSheetProps) {
  const showToast = useToast();
  const habitLogs = useMemo(() => logs.filter((log) => log.habitId === habit.id), [logs, habit.id]);
  const sources = fixedFrom ? [fixedFrom] : habitMoveSources(habit, habitLogs, today);
  const [from, setFrom] = useState<ISODate | undefined>(
    fixedFrom ?? defaultHabitMoveSource(habit, habitLogs, today),
  );
  const [to, setTo] = useState<ISODate | undefined>(undefined);
  const [moveEvent, setMoveEvent] = useState(true);
  const [steps, setSteps] = useState(0);
  const [saving, setSaving] = useState(false);

  if (!from) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-body text-secondary">
          Nenhum dia deste hábito pode mudar agora: os próximos já estão feitos ou já passaram.
        </p>
        <Button variant="secondary" fullWidth onClick={onClose}>
          Fechar
        </Button>
      </div>
    );
  }

  const targets = habitMoveTargets(habit, from, today);
  const dayEvents = eventsOnDay(events, from).filter((event) => event.habitId === habit.id);
  const firstEvent = dayEvents[0];
  const timed = firstEvent && !firstEvent.allDay;
  const startMinutes = timed ? minutesOf(firstEvent.start) : 0;
  const endMinutes =
    timed && firstEvent.end ? startMinutes + durationMinutes(firstEvent) : startMinutes;
  const minSteps = -Math.floor(startMinutes / STEP_MINUTES);
  const maxSteps = Math.floor((24 * 60 - 1 - Math.min(endMinutes, 24 * 60 - 1)) / STEP_MINUTES);
  const origin = movedInFrom(habit, from);

  async function handleMove() {
    if (!from || !to || saving) return;
    setSaving(true);
    tapFeedback();
    try {
      const snapshot = await moveHabitDay(habit.id, from, to, {
        moveEvents: moveEvent,
        shiftMinutes: moveEvent && timed ? steps * STEP_MINUTES : 0,
      });
      onClose();
      showToast({
        message: `${habit.name} foi para ${formatMoveDayRelative(to, today)}.`,
        actionLabel: "Desfazer",
        onAction: async () => {
          try {
            await undoHabitMove(snapshot);
          } catch {
            showToast({ message: "Não foi possível desfazer." });
          }
        },
      });
    } catch {
      setSaving(false);
      showToast({ message: "Não foi possível mudar o dia." });
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {sources.length > 1 ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="text-label text-secondary mb-2">Qual dia sai</legend>
          <div className="flex flex-wrap gap-2">
            {sources.map((date) => (
              <Chip
                key={date}
                selected={date === from}
                onClick={() => {
                  setFrom(date);
                  setTo(undefined);
                  setSteps(0);
                }}
              >
                {formatMoveDayChip(date, today)}
              </Chip>
            ))}
          </div>
        </fieldset>
      ) : (
        <p className="text-body text-primary">
          {habit.name} de <strong>{formatMoveDayRelative(from, today)}</strong>
          {origin ? ` (vinda de ${formatMoveDayName(origin)})` : ""} vai para:
        </p>
      )}

      <fieldset className="flex flex-col gap-2">
        <legend className="text-label text-secondary mb-2">
          {sources.length > 1 ? "Vai para" : "Escolha o dia"}
        </legend>
        <div className="grid grid-cols-3 gap-2">
          {targets.map((target) => {
            const label = formatMoveDayButton(target.date);
            const selected = target.date === to;
            return (
              <button
                key={target.date}
                type="button"
                disabled={target.taken}
                aria-pressed={selected}
                aria-label={`${formatMoveDayName(target.date)}, dia ${label.day}${target.taken ? ", já tem" : ""}`}
                onClick={() => setTo(target.date)}
                className={[
                  "min-h-14 rounded-card flex flex-col items-center justify-center gap-0.5 border motion-safe:transition-[transform,background-color,border-color] motion-safe:duration-150 active:scale-[0.98] cursor-pointer disabled:cursor-default",
                  selected
                    ? "bg-accent text-white border-transparent"
                    : target.taken
                      ? "bg-surface-tint text-secondary border-transparent opacity-60"
                      : "bg-surface text-primary border-border-subtle hover:bg-surface-tint",
                ].join(" ")}
              >
                <span className="text-caption">{label.weekday}</span>
                <span className="text-body-strong tabular-nums">
                  {target.taken ? "já tem" : label.day}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {firstEvent && (
        <div className="flex flex-col gap-2 rounded-card bg-surface-tint px-3 py-2">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex flex-col">
              <span className="text-body-strong text-primary">Levar o evento da Agenda</span>
              <span className="text-caption text-secondary truncate">
                {firstEvent.title} · {formatEventTime(firstEvent)}
              </span>
            </div>
            <Switch checked={moveEvent} onChange={setMoveEvent} label="Levar o evento da Agenda" />
          </div>
          {moveEvent && timed && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-label text-secondary">Início</span>
              <Stepper
                value={steps}
                onChange={setSteps}
                min={minSteps}
                max={maxSteps}
                label="início"
                display={formatMinutes(startMinutes + steps * STEP_MINUTES)}
              />
            </div>
          )}
        </div>
      )}

      <p className="text-caption text-secondary">
        {habit.reminderTime ? `O lembrete das ${habit.reminderTime} vai junto. ` : ""}
        {formatMoveDayRelative(from, today).replace(/^./, (c) => c.toUpperCase())} não conta como
        falta, e o novo dia conta como um dia normal do hábito.
      </p>

      <Button fullWidth disabled={!to || saving} onClick={() => void handleMove()}>
        {to ? `Mover para ${formatMoveDayRelative(to, today)}` : "Escolha um dia"}
      </Button>
    </div>
  );
}

function minutesOf(iso: string): number {
  const [hours, minutes] = localParts(iso).time.split(":").map(Number);
  return (hours ?? 0) * 60 + (minutes ?? 0);
}

function durationMinutes(event: CalendarEvent): number {
  if (!event.end) return 0;
  return Math.max(0, Math.round((Date.parse(event.end) - Date.parse(event.start)) / 60_000));
}
