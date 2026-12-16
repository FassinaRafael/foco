import { useState, type ReactNode } from "react";
import { BackHeader } from "../ui/BackHeader";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Section } from "../ui/Section";
import { Switch } from "../ui/Switch";
import { HabitFrequencyField } from "./HabitFrequencyField";
import { HabitGoalField } from "./HabitGoalField";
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
  /** Absent for a plain done / not done habit. */
  goal?: { amount: number; unit?: string };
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

export type FrequencyMode = HabitFormSchedule["type"];

const ALL_DAYS = [1, 2, 3, 4, 5, 6, 0];
const DEFAULT_REMINDER = "08:00";
const DEFAULT_GOAL = 8;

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
  const [goalEnabled, setGoalEnabled] = useState(Boolean(initialValues.goal));
  const [goalAmount, setGoalAmount] = useState(initialValues.goal?.amount ?? DEFAULT_GOAL);
  const [goalUnit, setGoalUnit] = useState(initialValues.goal?.unit ?? "");
  const [nameTouched, setNameTouched] = useState(false);
  const [saving, setSaving] = useState(false);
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
        ...(goalEnabled
          ? { goal: { amount: goalAmount, ...(goalUnit.trim() ? { unit: goalUnit.trim() } : {}) } }
          : {}),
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

        <HabitFrequencyField
          mode={mode}
          onModeChange={handleModeChange}
          selectedDays={selectedDays}
          onToggleDay={toggleDay}
          timesPerWeek={timesPerWeek}
          onTimesPerWeekChange={setTimesPerWeek}
        />

        <HabitGoalField
          enabled={goalEnabled}
          onEnabledChange={setGoalEnabled}
          amount={goalAmount}
          onAmountChange={setGoalAmount}
          unit={goalUnit}
          onUnitChange={setGoalUnit}
        />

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
