import { Minus, Plus } from "lucide-react";
import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { BackHeader } from "../ui/BackHeader";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Chip } from "../ui/Chip";
import { Input } from "../ui/Input";
import { Section } from "../ui/Section";
import { Switch } from "../ui/Switch";
import { ProjectField, type HabitFormProjectOption } from "./ProjectField";

/** Same shape as the data layer's HabitSchedule (components do not import from data/). */
export type HabitFormSchedule =
  | { type: "daily" }
  | { type: "weekdays"; days: number[] }
  | { type: "timesPerWeek"; count: number };

export interface HabitFormValues {
  name: string;
  schedule: HabitFormSchedule;
  /** Absent when the reminder is off. */
  reminderTime?: string;
  /** Absent when the habit is not part of a project. */
  projectId?: string;
}

export type { HabitFormProjectOption } from "./ProjectField";

export interface HabitFormProps {
  title: string;
  closeTo: string;
  closeLabel: string;
  submitLabel: string;
  initialValues?: HabitFormValues;
  /** Project preselected for a new habit (ignored with `initialValues`). */
  defaultProjectId?: string;
  /** Projects the habit can belong to (active ones). No picker when empty. */
  projects?: readonly HabitFormProjectOption[];
  onSubmit: (values: HabitFormValues) => void | Promise<void>;
  /** Extra actions under the form (e.g. archive). */
  footer?: ReactNode;
}

type FrequencyMode = HabitFormSchedule["type"];

const ALL_DAYS = [1, 2, 3, 4, 5, 6, 0];
const DEFAULT_REMINDER = "08:00";

const WEEK_DAYS = [
  { dayIndex: 1, letter: "S", name: "Segunda" },
  { dayIndex: 2, letter: "T", name: "Terça" },
  { dayIndex: 3, letter: "Q", name: "Quarta" },
  { dayIndex: 4, letter: "Q", name: "Quinta" },
  { dayIndex: 5, letter: "S", name: "Sexta" },
  { dayIndex: 6, letter: "S", name: "Sábado" },
  { dayIndex: 0, letter: "D", name: "Domingo" },
] as const;

const NEW_HABIT: HabitFormValues = {
  name: "",
  schedule: { type: "daily" },
  reminderTime: DEFAULT_REMINDER,
};

/** Create/edit form for a habit. Data in and out through props only. */
export function HabitForm({
  title,
  closeTo,
  closeLabel,
  submitLabel,
  initialValues: initialValuesProp,
  defaultProjectId,
  projects = [],
  onSubmit,
  footer,
}: HabitFormProps) {
  const initialValues =
    initialValuesProp ??
    (defaultProjectId ? { ...NEW_HABIT, projectId: defaultProjectId } : NEW_HABIT);
  const initialSchedule = initialValues.schedule;
  const [name, setName] = useState(initialValues.name);
  const [mode, setMode] = useState<FrequencyMode>(initialSchedule.type);
  const [selectedDays, setSelectedDays] = useState<number[]>(
    initialSchedule.type === "weekdays" ? initialSchedule.days : ALL_DAYS,
  );
  const [timesPerWeek, setTimesPerWeek] = useState(
    initialSchedule.type === "timesPerWeek" ? initialSchedule.count : 3,
  );
  const [reminderEnabled, setReminderEnabled] = useState(Boolean(initialValues.reminderTime));
  const [reminderTime, setReminderTime] = useState(initialValues.reminderTime ?? DEFAULT_REMINDER);
  const [projectId, setProjectId] = useState(initialValues.projectId);
  const [nameTouched, setNameTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const panelId = useId();

  const FREQ_MODES: readonly FrequencyMode[] = ["daily", "weekdays", "timesPerWeek"];

  function handleTabListKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const tabs = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'),
    );
    const currentIndex = tabs.indexOf(document.activeElement as HTMLButtonElement);
    if (currentIndex === -1) return;

    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % tabs.length;
    else if (event.key === "ArrowLeft") nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = tabs.length - 1;

    if (nextIndex === null) return;
    event.preventDefault();
    const nextMode = FREQ_MODES[nextIndex];
    if (nextMode) handleModeChange(nextMode);
    tabs[nextIndex]?.focus();
  }

  const missingName = name.trim().length === 0;
  const missingDays = mode === "weekdays" && selectedDays.length === 0;
  const missingReminder = reminderEnabled && reminderTime === "";
  const canSave = !saving && !missingName && !missingDays && !missingReminder;

  const validationHint =
    nameTouched && missingName
      ? "Informe o nome do hábito."
      : missingDays
        ? "Escolha pelo menos um dia da semana."
        : missingReminder
          ? "Informe o horário do lembrete."
          : null;

  function handleModeChange(nextMode: FrequencyMode) {
    setMode(nextMode);
    if (nextMode === "daily") {
      setSelectedDays(ALL_DAYS);
    } else if (nextMode === "weekdays" && selectedDays.length === 7) {
      setSelectedDays([1, 3, 5]);
    }
  }

  function toggleDay(dayIndex: number) {
    if (mode === "daily") setMode("weekdays");
    setSelectedDays((prev) =>
      prev.includes(dayIndex) ? prev.filter((d) => d !== dayIndex) : [...prev, dayIndex],
    );
  }

  async function handleSave() {
    if (!canSave) return;
    const schedule: HabitFormSchedule =
      mode === "weekdays"
        ? { type: "weekdays", days: [...selectedDays].sort((a, b) => a - b) }
        : mode === "timesPerWeek"
          ? { type: "timesPerWeek", count: timesPerWeek }
          : { type: "daily" };
    setSaving(true);
    try {
      await onSubmit({
        name: name.trim(),
        schedule,
        ...(reminderEnabled ? { reminderTime } : {}),
        ...(projectId ? { projectId } : {}),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-section">
      <BackHeader
        backTo={closeTo}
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
          label="Nome do hábito"
          placeholder="Ex.: Ler 20 páginas"
          value={name}
          onChange={(value) => {
            setNameTouched(true);
            setName(value);
          }}
        />

        <Card as="article" className="flex flex-col gap-3">
          <h2 className="text-label text-secondary">Frequência</h2>

          <div
            role="tablist"
            aria-label="Tipo de frequência"
            onKeyDown={handleTabListKeyDown}
            className="flex flex-wrap items-center gap-2"
          >
            <Chip
              role="tab"
              ariaControls={panelId}
              selected={mode === "daily"}
              onClick={() => handleModeChange("daily")}
            >
              Todos os dias
            </Chip>
            <Chip
              role="tab"
              ariaControls={panelId}
              selected={mode === "weekdays"}
              onClick={() => handleModeChange("weekdays")}
            >
              Dias específicos
            </Chip>
            <Chip
              role="tab"
              ariaControls={panelId}
              selected={mode === "timesPerWeek"}
              onClick={() => handleModeChange("timesPerWeek")}
            >
              Vezes por semana
            </Chip>
          </div>

          <div id={panelId} role="tabpanel" aria-label="Configuração de frequência">
            {mode === "timesPerWeek" ? (
              <div className="flex items-center justify-between pt-1">
                <span className="text-body-strong text-primary">Meta semanal</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Diminuir meta semanal"
                    onClick={() => setTimesPerWeek((prev) => Math.max(1, prev - 1))}
                    className="size-touch rounded-button bg-surface-tint hover:bg-border-subtle text-primary inline-flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Minus size={18} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                  <span className="text-body text-primary px-2">
                    {timesPerWeek} {timesPerWeek === 1 ? "vez" : "vezes"}
                  </span>
                  <button
                    type="button"
                    aria-label="Aumentar meta semanal"
                    onClick={() => setTimesPerWeek((prev) => Math.min(7, prev + 1))}
                    className="size-touch rounded-button bg-surface-tint hover:bg-border-subtle text-primary inline-flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Plus size={18} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <div
                className="grid grid-cols-7 gap-1 justify-items-center pt-1"
                role="group"
                aria-label="Dias da semana"
              >
                {WEEK_DAYS.map((item) => {
                  const pressed = selectedDays.includes(item.dayIndex);
                  return (
                    <button
                      key={item.dayIndex}
                      type="button"
                      aria-label={item.name}
                      aria-pressed={pressed}
                      onClick={() => toggleDay(item.dayIndex)}
                      className="size-touch flex items-center justify-center rounded-full cursor-pointer"
                    >
                      <span
                        className={[
                          "size-9 rounded-full flex items-center justify-center text-label transition-colors",
                          pressed
                            ? "bg-accent text-white"
                            : "bg-surface-tint text-secondary hover:text-primary",
                        ].join(" ")}
                      >
                        {item.letter}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </Card>

        <ProjectField projects={projects} value={projectId} onChange={setProjectId} />

        <Section ariaLabel="Configurações adicionais">
          <div className="bg-surface rounded-card px-row py-2.5 min-h-row-min flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="text-body-strong text-primary">Lembrete</span>
              {reminderEnabled && (
                <label className="inline-flex items-center">
                  <span className="sr-only">Horário do lembrete</span>
                  <input
                    type="time"
                    value={reminderTime}
                    onChange={(event) => setReminderTime(event.target.value)}
                    className="min-h-touch bg-accent-tint text-accent-text text-label rounded-input px-3 border-0 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
                  />
                </label>
              )}
            </div>

            <Switch
              checked={reminderEnabled}
              onChange={setReminderEnabled}
              label="Ativar lembrete"
            />
          </div>
        </Section>

        <div className="mt-auto pt-2 flex flex-col gap-2">
          {validationHint && (
            <p aria-live="polite" className="text-label text-secondary text-center">
              {validationHint}
            </p>
          )}
          <Button type="submit" variant="primary" fullWidth disabled={!canSave}>
            {submitLabel}
          </Button>
          {footer}
        </div>
      </form>
    </div>
  );
}
