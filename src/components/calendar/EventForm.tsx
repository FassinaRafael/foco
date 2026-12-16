import { useRef, useState, type ReactNode } from "react";
import { BackHeader } from "../ui/BackHeader";
import { BottomSheet } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Input } from "../ui/Input";
import { Switch } from "../ui/Switch";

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
}: EventFormProps) {
  const [name, setName] = useState(initialValues.title);
  const [date, setDate] = useState(initialValues.date);
  const [startTime, setStartTime] = useState(initialValues.startTime);
  const [endTime, setEndTime] = useState(initialValues.endTime ?? "");
  const [allDay, setAllDay] = useState(initialValues.allDay === true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const keepEditingRef = useRef<HTMLButtonElement>(null);

  const isDirty =
    name !== initialValues.title ||
    date !== initialValues.date ||
    startTime !== initialValues.startTime ||
    endTime !== (initialValues.endTime ?? "") ||
    allDay !== (initialValues.allDay === true);
  const canSave = !saving && name.trim().length > 0 && date !== "" && (allDay || startTime !== "");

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
