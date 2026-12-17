import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { BottomSheet } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Chip } from "../ui/Chip";

/** Same shape as the data layer's RepeatRule (components do not import from data/). */
export type RepeatPickerRule =
  | { type: "daily"; interval: number }
  | { type: "weekly"; interval: number; days: number[] }
  | { type: "monthly"; interval: number };

export interface RepeatPickerProps {
  open: boolean;
  onClose: () => void;
  value: RepeatPickerRule | undefined;
  /** Weekday (0 = Sunday) preselected when switching to weekly: the task's due date weekday. */
  defaultWeekday: number;
  /** Undefined means "do not repeat". */
  onApply: (rule: RepeatPickerRule | undefined) => void;
  /** Short hint under the options (e.g. that the repetition starts today). */
  hint?: string;
  /** Sheet title. Default "Repetir tarefa". */
  title?: string;
}

type Mode = "none" | RepeatPickerRule["type"];

const MODES: { mode: Mode; label: string }[] = [
  { mode: "none", label: "Não repetir" },
  { mode: "daily", label: "Diário" },
  { mode: "weekly", label: "Semanal" },
  { mode: "monthly", label: "Mensal" },
];

const UNITS: Record<RepeatPickerRule["type"], [singular: string, plural: string]> = {
  daily: ["dia", "dias"],
  weekly: ["semana", "semanas"],
  monthly: ["mês", "meses"],
};

const WEEK_DAYS = [
  { dayIndex: 1, letter: "S", name: "Segunda" },
  { dayIndex: 2, letter: "T", name: "Terça" },
  { dayIndex: 3, letter: "Q", name: "Quarta" },
  { dayIndex: 4, letter: "Q", name: "Quinta" },
  { dayIndex: 5, letter: "S", name: "Sexta" },
  { dayIndex: 6, letter: "S", name: "Sábado" },
  { dayIndex: 0, letter: "D", name: "Domingo" },
] as const;

const MAX_INTERVAL = 30;

/** Bottom sheet to choose how a task repeats. */
export function RepeatPicker({
  open,
  onClose,
  title = "Repetir tarefa",
  ...formProps
}: RepeatPickerProps) {
  return (
    <BottomSheet open={open} onClose={onClose} title={title}>
      {/* Mounted only while open, so each opening starts from the current value. */}
      <RepeatForm onClose={onClose} {...formProps} />
    </BottomSheet>
  );
}

type RepeatFormProps = Omit<RepeatPickerProps, "open" | "title">;

function RepeatForm({ onClose, value, defaultWeekday, onApply, hint }: RepeatFormProps) {
  const [mode, setMode] = useState<Mode>(value?.type ?? "none");
  const [interval, setRepeatInterval] = useState(value?.interval ?? 1);
  const [days, setDays] = useState<number[]>(
    value?.type === "weekly" ? value.days : [defaultWeekday],
  );

  const canApply = mode !== "weekly" || days.length > 0;

  function toggleDay(dayIndex: number) {
    setDays((prev) =>
      prev.includes(dayIndex) ? prev.filter((d) => d !== dayIndex) : [...prev, dayIndex],
    );
  }

  function handleApply() {
    if (!canApply) return;
    if (mode === "none") onApply(undefined);
    else if (mode === "weekly") {
      onApply({ type: "weekly", interval, days: [...days].sort((a, b) => a - b) });
    } else onApply({ type: mode, interval });
    onClose();
  }

  const unit = mode === "none" ? null : UNITS[mode];

  return (
    <>
      <h2 className="text-heading text-primary">Repetir</h2>

      <div role="group" aria-label="Frequência" className="flex flex-wrap items-center gap-2">
        {MODES.map((item) => (
          <Chip key={item.mode} selected={mode === item.mode} onClick={() => setMode(item.mode)}>
            {item.label}
          </Chip>
        ))}
      </div>

      {unit && (
        <div className="flex items-center justify-between">
          <span className="text-body-strong text-primary">A cada</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Diminuir intervalo"
              disabled={interval <= 1}
              onClick={() => setRepeatInterval((prev) => Math.max(1, prev - 1))}
              className="size-touch rounded-button bg-surface-tint hover:bg-border-subtle text-primary inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
            >
              <Minus size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <span className="text-body text-primary px-2 min-w-20 text-center" aria-live="polite">
              {interval} {interval === 1 ? unit[0] : unit[1]}
            </span>
            <button
              type="button"
              aria-label="Aumentar intervalo"
              disabled={interval >= MAX_INTERVAL}
              onClick={() => setRepeatInterval((prev) => Math.min(MAX_INTERVAL, prev + 1))}
              className="size-touch rounded-button bg-surface-tint hover:bg-border-subtle text-primary inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
            >
              <Plus size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {mode === "weekly" && (
        <div
          className="grid grid-cols-7 gap-1 justify-items-center"
          role="group"
          aria-label="Dias da semana"
        >
          {WEEK_DAYS.map((item) => {
            const pressed = days.includes(item.dayIndex);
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

      {hint && mode !== "none" && <p className="text-label text-secondary">{hint}</p>}

      <div className="flex items-center justify-end gap-2 pt-1">
        <Button variant="secondary" onClick={onClose}>
          Cancelar
        </Button>
        <Button variant="primary" onClick={handleApply} disabled={!canApply}>
          Aplicar
        </Button>
      </div>
    </>
  );
}
