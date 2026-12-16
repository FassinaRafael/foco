import { useId, type KeyboardEvent } from "react";
import { Card } from "../ui/Card";
import { Chip } from "../ui/Chip";
import { Stepper } from "../ui/Stepper";
import type { FrequencyMode } from "./HabitForm";

const FREQ_MODES: readonly FrequencyMode[] = ["daily", "weekdays", "timesPerWeek"];

const WEEK_DAYS = [
  { dayIndex: 1, letter: "S", name: "Segunda" },
  { dayIndex: 2, letter: "T", name: "Terça" },
  { dayIndex: 3, letter: "Q", name: "Quarta" },
  { dayIndex: 4, letter: "Q", name: "Quinta" },
  { dayIndex: 5, letter: "S", name: "Sexta" },
  { dayIndex: 6, letter: "S", name: "Sábado" },
  { dayIndex: 0, letter: "D", name: "Domingo" },
] as const;

export interface HabitFrequencyFieldProps {
  mode: FrequencyMode;
  onModeChange: (mode: FrequencyMode) => void;
  selectedDays: readonly number[];
  onToggleDay: (dayIndex: number) => void;
  timesPerWeek: number;
  onTimesPerWeekChange: (count: number) => void;
}

/** "Frequência": every day, specific days or times per week (tabs + days / weekly target). */
export function HabitFrequencyField({
  mode,
  onModeChange,
  selectedDays,
  onToggleDay,
  timesPerWeek,
  onTimesPerWeekChange,
}: HabitFrequencyFieldProps) {
  const panelId = useId();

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
    if (nextMode) onModeChange(nextMode);
    tabs[nextIndex]?.focus();
  }

  return (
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
          onClick={() => onModeChange("daily")}
        >
          Todos os dias
        </Chip>
        <Chip
          role="tab"
          ariaControls={panelId}
          selected={mode === "weekdays"}
          onClick={() => onModeChange("weekdays")}
        >
          Dias específicos
        </Chip>
        <Chip
          role="tab"
          ariaControls={panelId}
          selected={mode === "timesPerWeek"}
          onClick={() => onModeChange("timesPerWeek")}
        >
          Vezes por semana
        </Chip>
      </div>

      <div id={panelId} role="tabpanel" aria-label="Configuração de frequência">
        {mode === "timesPerWeek" ? (
          <div className="flex items-center justify-between pt-1">
            <span className="text-body-strong text-primary">Meta semanal</span>
            <Stepper
              value={timesPerWeek}
              onChange={onTimesPerWeekChange}
              min={1}
              max={7}
              label="meta semanal"
              display={`${timesPerWeek} ${timesPerWeek === 1 ? "vez" : "vezes"}`}
            />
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
                  onClick={() => onToggleDay(item.dayIndex)}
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
  );
}
