import { Repeat } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { RepeatPicker, type RepeatPickerRule } from "../tasks/RepeatPicker";
import { BackHeader } from "../ui/BackHeader";
import { BottomSheet } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { HabitField, type EventFormHabitOption } from "./HabitField";
import { Input } from "../ui/Input";
import { Switch } from "../ui/Switch";

export type { EventFormHabitOption } from "./HabitField";

export interface EventFormValues {
  title: string;
  /** Local date key ("2026-12-14"). */
  date: string;
  /** "HH:mm". */
  startTime: string;
  /** "HH:mm"; absent when the event has no end time. */
  endTime?: string;
  /** The whole day, with no times: `startTime` and `endTime` are then ignored. */
  allDay?: boolean;
  /** Repeats from `date` on; absent when it doesn't repeat. */
  repeat?: RepeatPickerRule;
  /** Last day of the repetition ("2027-06-30"); only with `repeat`. */
  repeatUntil?: string;
  /** Habit the block is reserved for. */
  habitId?: string;
}

export interface EventFormProps {
  title: string;
  onClose: () => void;
  closeLabel: string;
  submitLabel: string;
  initialValues: EventFormValues;
  /** Returns an error message to show, or nothing when saved. */
  onSubmit: (values: EventFormValues) => Promise<string | void> | string | void;
  /** Extra actions under the form (e.g. delete). */
  footer?: ReactNode;
  /** Label of a repeat rule ("Seg, Qua"); "Repete" when absent. */
  formatRepeat?: (rule: RepeatPickerRule) => string;
  /** Shown under the repeat row while the event repeats (e.g. that edits change every day). */
  repeatNotice?: string;
  /** Habits a block can be reserved for; the "Hábito" field is hidden when empty. */
  habits?: readonly EventFormHabitOption[];
}

function sameRule(a: RepeatPickerRule | undefined, b: RepeatPickerRule | undefined): boolean {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

/** Weekday (0 = Sunday) of a "2026-12-14" key, or Monday when the date is empty. */
function weekdayOf(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) return 1;
  return new Date(year, month - 1, day).getDay();
}

/** Create/edit form for a calendar event. Data in and out through props only. */
export function EventForm({
  title,
  onClose,
  closeLabel,
  submitLabel,
  initialValues,
  onSubmit,
  footer,
  formatRepeat,
  repeatNotice,
  habits = [],
}: EventFormProps) {
  const [name, setName] = useState(initialValues.title);
  const [date, setDate] = useState(initialValues.date);
  const [startTime, setStartTime] = useState(initialValues.startTime);
  const [endTime, setEndTime] = useState(initialValues.endTime ?? "");
  const [allDay, setAllDay] = useState(initialValues.allDay === true);
  const [repeat, setRepeat] = useState(initialValues.repeat);
  const [repeatUntil, setRepeatUntil] = useState(initialValues.repeatUntil ?? "");
  const [habitId, setHabitId] = useState(initialValues.habitId);
  const [repeatOpen, setRepeatOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const keepEditingRef = useRef<HTMLButtonElement>(null);

  const isDirty =
    name !== initialValues.title ||
    date !== initialValues.date ||
    startTime !== initialValues.startTime ||
    endTime !== (initialValues.endTime ?? "") ||
    allDay !== (initialValues.allDay === true) ||
    !sameRule(repeat, initialValues.repeat) ||
    (repeat !== undefined && repeatUntil !== (initialValues.repeatUntil ?? "")) ||
    habitId !== initialValues.habitId;
  const canSave = !saving && name.trim().length > 0 && date !== "" && (allDay || startTime !== "");

  /**
   * Picking a habit names the block after it (when the name is empty or still the last habit's)
   * and offers the habit's days as the repetition (when none was set).
   */
  function handleHabitChange(nextId: string | undefined) {
    const previous = habits.find((habit) => habit.id === habitId);
    const next = habits.find((habit) => habit.id === nextId);
    setHabitId(next?.id);
    if (!next) return;
    if (name.trim() === "" || name.trim() === previous?.name) setName(next.name);
    if (!repeat && next.repeat) setRepeat(next.repeat);
  }

  function handleCloseRequest() {
    if (isDirty && !saving) setConfirmDiscard(true);
    else onClose();
  }

  async function handleSave() {
    if (!canSave) return;
    setSaving(true);
    try {
      const message = await onSubmit({
        title: name.trim(),
        date,
        startTime,
        ...(allDay ? { allDay: true } : endTime ? { endTime } : {}),
        ...(repeat ? { repeat } : {}),
        ...(repeat && repeatUntil ? { repeatUntil } : {}),
        ...(habitId ? { habitId } : {}),
      });
      setError(message || null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-section">
      <BackHeader
        onBack={handleCloseRequest}
        backIcon="close"
        backLabel={closeLabel}
        title={title}
        right={
          <Button variant="text" onClick={() => void handleSave()} disabled={!canSave}>
            Salvar
          </Button>
        }
      />

      <form
        className="flex flex-1 flex-col gap-section"
        onSubmit={(event) => {
          event.preventDefault();
          void handleSave();
        }}
      >
        <Input
          label="Nome do evento"
          placeholder="Ex.: Aula de Compiladores"
          value={name}
          onChange={setName}
        />

        <HabitField habits={habits} value={habitId} onChange={handleHabitChange} />

        <Card as="article" className="flex flex-col gap-3">
          <Input label="Data" type="date" value={date} onChange={setDate} />
          <div className="flex items-center justify-between gap-3 pl-1">
            <span className="text-body text-primary">Dia todo</span>
            <Switch checked={allDay} onChange={setAllDay} label="Dia todo" />
          </div>
          {!allDay && (
            <div className="grid grid-cols-2 gap-3">
              <Input label="Início" type="time" value={startTime} onChange={setStartTime} />
              <Input label="Fim (opcional)" type="time" value={endTime} onChange={setEndTime} />
            </div>
          )}
          {!allDay && endTime && (
            <Button variant="text" className="self-start -ml-3" onClick={() => setEndTime("")}>
              Remover horário de fim
            </Button>
          )}
        </Card>

        <Card as="article" className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => setRepeatOpen(true)}
            className="flex min-h-row-min items-center justify-between gap-3 pl-1 text-left cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <Repeat size={20} strokeWidth={1.75} className="text-secondary" aria-hidden="true" />
              <span className="text-body text-primary">Repetir</span>
            </span>
            <span className="text-body text-secondary">
              {repeat ? (formatRepeat?.(repeat) ?? "Repete") : "Não repete"}
            </span>
          </button>
          {repeat && (
            <Input
              label="Termina em (opcional)"
              type="date"
              value={repeatUntil}
              onChange={setRepeatUntil}
            />
          )}
          {repeat && repeatNotice && (
            <p className="text-label text-secondary pl-1">{repeatNotice}</p>
          )}
        </Card>

        {error && (
          <p role="alert" className="text-label text-urgent-text pl-1">
            {error}
          </p>
        )}

        <div className="mt-auto pt-2 flex flex-col gap-2">
          <Button type="submit" variant="primary" fullWidth disabled={!canSave}>
            {submitLabel}
          </Button>
          {footer}
        </div>
      </form>

      <RepeatPicker
        open={repeatOpen}
        onClose={() => setRepeatOpen(false)}
        title="Repetir evento"
        value={repeat}
        defaultWeekday={weekdayOf(date)}
        onApply={setRepeat}
        hint="Repete a partir da data do evento, no mesmo horário."
      />

      <BottomSheet
        open={confirmDiscard}
        onClose={() => setConfirmDiscard(false)}
        initialFocusRef={keepEditingRef}
        title="Descartar alterações?"
      >
        <div className="flex flex-col gap-2">
          <h2 className="text-heading text-primary">Descartar alterações?</h2>
          <p className="text-body text-secondary">
            As alterações feitas neste evento serão perdidas.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Button variant="danger" fullWidth onClick={onClose}>
            Descartar
          </Button>
          <Button
            ref={keepEditingRef}
            variant="secondary"
            fullWidth
            onClick={() => setConfirmDiscard(false)}
          >
            Continuar editando
          </Button>
        </div>
      </BottomSheet>
    </div>
  );
}
