import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { BackHeader } from "../../components/ui/BackHeader";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Chip } from "../../components/ui/Chip";
import { Input } from "../../components/ui/Input";
import { Section } from "../../components/ui/Section";
import { createHabit } from "../../data/repositories/habitsRepo";
import type { HabitSchedule } from "../../data/types";

type FrequencyMode = "daily" | "weekdays" | "timesPerWeek";

const WEEK_DAYS = [
  { dayIndex: 1, letter: "S", name: "Segunda" },
  { dayIndex: 2, letter: "T", name: "Terça" },
  { dayIndex: 3, letter: "Q", name: "Quarta" },
  { dayIndex: 4, letter: "Q", name: "Quinta" },
  { dayIndex: 5, letter: "S", name: "Sexta" },
  { dayIndex: 6, letter: "S", name: "Sábado" },
  { dayIndex: 0, letter: "D", name: "Domingo" },
] as const;

export function HabitNewPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [mode, setMode] = useState<FrequencyMode>("daily");
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 2, 3, 4, 5, 6, 0]);
  const [timesPerWeek, setTimesPerWeek] = useState(3);
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderTime, setReminderTime] = useState("08:00");

  const canSave = name.trim().length > 0 && (mode !== "weekdays" || selectedDays.length > 0);

  function handleModeChange(nextMode: FrequencyMode) {
    setMode(nextMode);
    if (nextMode === "daily") {
      setSelectedDays([1, 2, 3, 4, 5, 6, 0]);
    } else if (nextMode === "weekdays" && selectedDays.length === 7) {
      setSelectedDays([1, 3, 5]);
    }
  }

  function toggleDay(dayIndex: number) {
    if (mode === "daily") {
      setMode("weekdays");
    }
    setSelectedDays((prev) =>
      prev.includes(dayIndex) ? prev.filter((d) => d !== dayIndex) : [...prev, dayIndex],
    );
  }

  async function handleSave() {
    if (!canSave) return;
    const schedule: HabitSchedule =
      mode === "weekdays"
        ? { type: "weekdays", days: [...selectedDays].sort((a, b) => a - b) }
        : mode === "timesPerWeek"
          ? { type: "timesPerWeek", count: timesPerWeek }
          : { type: "daily" };
    const habit = await createHabit({
      name,
      schedule,
      reminderTime: reminderEnabled ? reminderTime : undefined,
    });
    navigate(`/habitos/${habit.id}`, { replace: true });
  }

  return (
    <div className="flex flex-1 flex-col gap-section">
      <BackHeader
        backTo="/habitos"
        backIcon="close"
        backLabel="Fechar"
        title="Novo hábito"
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
          onChange={setName}
        />

        <Card as="article" className="flex flex-col gap-3">
          <h2 className="text-label text-secondary">Frequência</h2>

          <div
            role="tablist"
            aria-label="Tipo de frequência"
            className="flex flex-wrap items-center gap-2"
          >
            <Chip role="tab" selected={mode === "daily"} onClick={() => handleModeChange("daily")}>
              Todo dia
            </Chip>
            <Chip
              role="tab"
              selected={mode === "weekdays"}
              onClick={() => handleModeChange("weekdays")}
            >
              Dias específicos
            </Chip>
            <Chip
              role="tab"
              selected={mode === "timesPerWeek"}
              onClick={() => handleModeChange("timesPerWeek")}
            >
              X vezes por semana
            </Chip>
          </div>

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
        </Card>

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
                    className="bg-accent-tint text-accent-pressed text-label rounded-tag px-2 py-1 border-0 focus:outline-none"
                  />
                </label>
              )}
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={reminderEnabled}
              aria-label="Ativar lembrete"
              onClick={() => setReminderEnabled((prev) => !prev)}
              className={[
                "w-12 h-7 rounded-pill p-1 flex items-center transition-colors cursor-pointer",
                reminderEnabled ? "bg-accent" : "bg-control-off",
              ].join(" ")}
            >
              <span
                className={[
                  "size-5 rounded-full bg-surface transition-transform",
                  reminderEnabled ? "translate-x-5" : "translate-x-0",
                ].join(" ")}
              />
            </button>
          </div>
        </Section>

        <div className="mt-auto pt-2">
          <Button type="submit" variant="primary" fullWidth disabled={!canSave}>
            Salvar hábito
          </Button>
        </div>
      </form>
    </div>
  );
}
