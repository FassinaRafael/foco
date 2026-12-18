import { Calendar, CalendarSync, Check, Copy, Flame, Repeat, X } from "lucide-react";
import type { RefObject } from "react";
import { Button } from "../ui/Button";

/** The habit an event block was reserved for. */
export interface EventDetailsHabit {
  name: string;
  /** Done on the event's day. */
  done: boolean;
  /** Absent when the day can't be marked; `unavailableLabel` says why. */
  onToggle?: () => void;
  /** "Marca no dia" (a future day) or "Arquivado". */
  unavailableLabel?: string;
  onOpen: () => void;
}

export interface EventDetailsProps {
  title: string;
  dateLabel: string;
  timeLabel: string;
  durationLabel: string;
  statusLabel?: string;
  statusTone?: "accent" | "neutral";
  /** How the event repeats ("Seg, Qua"); absent when it doesn't. */
  repeatLabel?: string;
  habit?: EventDetailsHabit;
  canFocus: boolean;
  onFocus: () => void;
  onEdit: () => void;
  /** Moves the habit's day (and this event) to another day; given when the habit can move. */
  onMoveDay?: () => void;
  /** Copies the event 1 (tomorrow) or 7 (next week) days later, at the same time. */
  onDuplicate?: (days: 1 | 7) => void;
  /** Deletes the event, or every day of a repeating one. */
  onDelete: () => void;
  /** Deletes only this day; given for a repeating event. */
  onDeleteDay?: () => void;
  onClose?: () => void;
  headingRef?: RefObject<HTMLHeadingElement | null>;
}

const STATUS_TONE_CLASSES: Record<NonNullable<EventDetailsProps["statusTone"]>, string> = {
  accent: "bg-accent-tint text-accent-text",
  neutral: "bg-surface-tint text-secondary",
};

/** Dumb event detail content shown inside BottomSheet (mobile) or Dialog (desktop). */
export function EventDetails({
  title,
  dateLabel,
  timeLabel,
  durationLabel,
  statusLabel,
  statusTone = "accent",
  repeatLabel,
  habit,
  canFocus,
  onFocus,
  onEdit,
  onMoveDay,
  onDuplicate,
  onDelete,
  onDeleteDay,
  onClose,
  headingRef,
}: EventDetailsProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-label text-secondary">
          <Calendar size={16} strokeWidth={1.75} aria-hidden="true" />
          <span>Agenda</span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes"
            className="size-touch -mr-2 -my-2 rounded-button text-secondary hover:text-primary hover:bg-surface-tint inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-heading text-primary break-words focus:outline-none"
        >
          {title}
        </h2>
        {statusLabel && (
          <span
            className={[
              "self-start rounded-pill px-2.5 py-0.5 text-caption font-semibold tabular-nums",
              STATUS_TONE_CLASSES[statusTone],
            ].join(" ")}
          >
            {statusLabel}
          </span>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-4 border-y border-border-subtle py-3">
        <div className="flex flex-col gap-0.5 min-w-0">
          <dt className="text-caption text-secondary">Data e hora</dt>
          <dd className="text-body-strong text-primary">{dateLabel}</dd>
          <dd className="text-label text-secondary tabular-nums">{timeLabel}</dd>
        </div>
        <div className="flex flex-col gap-0.5 min-w-0 border-l border-border-subtle pl-4">
          <dt className="text-caption text-secondary">Duração</dt>
          <dd className="text-body-strong text-primary tabular-nums">{durationLabel}</dd>
        </div>
      </dl>

      {repeatLabel && (
        <p className="-mt-1 inline-flex items-center gap-1.5 text-label text-secondary">
          <Repeat size={16} strokeWidth={1.75} aria-hidden="true" />
          <span>Repete: {repeatLabel}</span>
        </p>
      )}

      {habit && <HabitRow habit={habit} />}

      <div className="flex flex-col gap-1.5 pt-1">
        {canFocus && (
          <Button type="button" fullWidth onClick={onFocus}>
            Focar
          </Button>
        )}
        <Button type="button" variant="secondary" fullWidth onClick={onEdit}>
          Editar
        </Button>
        {onMoveDay && (
          <Button type="button" variant="text" icon={CalendarSync} fullWidth onClick={onMoveDay}>
            Mover para outro dia
          </Button>
        )}
        {onDuplicate && (
          <>
            <Button
              type="button"
              variant="text"
              icon={Copy}
              fullWidth
              onClick={() => onDuplicate(1)}
            >
              Duplicar para amanhã
            </Button>
            <Button
              type="button"
              variant="text"
              icon={Copy}
              fullWidth
              onClick={() => onDuplicate(7)}
            >
              Duplicar para a próxima semana
            </Button>
          </>
        )}
        {onDeleteDay ? (
          <>
            <Button type="button" variant="danger-text" fullWidth onClick={onDeleteDay}>
              Excluir só neste dia
            </Button>
            <Button type="button" variant="danger-text" fullWidth onClick={onDelete}>
              Excluir todos os dias
            </Button>
          </>
        ) : (
          <Button type="button" variant="danger-text" fullWidth onClick={onDelete}>
            Excluir evento
          </Button>
        )}
      </div>
    </div>
  );
}

function HabitRow({ habit }: { habit: EventDetailsHabit }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-card bg-surface-tint pl-3 pr-1.5 py-1.5">
      <button
        type="button"
        onClick={habit.onOpen}
        aria-label={`Abrir o hábito ${habit.name}`}
        className="min-w-0 min-h-touch flex items-center gap-2.5 text-left cursor-pointer"
      >
        <Flame
          size={18}
          strokeWidth={1.75}
          className="text-accent-text shrink-0"
          aria-hidden="true"
        />
        <span className="min-w-0 flex flex-col">
          <span className="text-caption text-secondary">Hábito</span>
          <span className="text-body-strong text-primary truncate">{habit.name}</span>
        </span>
      </button>
      {habit.onToggle ? (
        <button
          type="button"
          aria-pressed={habit.done}
          onClick={habit.onToggle}
          className={[
            "shrink-0 min-h-touch px-3 rounded-button text-label font-semibold inline-flex items-center gap-1.5 transition-[transform,background-color] active:scale-[0.98] cursor-pointer",
            habit.done
              ? "bg-accent-tint text-accent-text hover:opacity-85"
              : "bg-accent text-white hover:bg-accent-pressed active:bg-accent-pressed",
          ].join(" ")}
        >
          {habit.done && <Check size={16} strokeWidth={2.25} aria-hidden="true" />}
          {habit.done ? "Feito" : "Marcar como feito"}
        </button>
      ) : (
        habit.unavailableLabel && (
          <span className="shrink-0 pr-2 text-caption text-secondary">
            {habit.unavailableLabel}
          </span>
        )
      )}
    </div>
  );
}
