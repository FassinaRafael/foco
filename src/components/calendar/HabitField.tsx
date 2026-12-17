import { useId } from "react";
import { Card } from "../ui/Card";
import { Chip } from "../ui/Chip";
import type { RepeatPickerRule } from "../tasks/RepeatPicker";

export interface EventFormHabitOption {
  id: string;
  name: string;
  /** Repetition that matches the habit's days, offered when it is picked. */
  repeat?: RepeatPickerRule;
}

interface HabitFieldProps {
  habits: readonly EventFormHabitOption[];
  value: string | undefined;
  onChange: (habitId: string | undefined) => void;
}

/** "Hábito" chips of the event form: none or one habit the block is reserved for. */
export function HabitField({ habits, value, onChange }: HabitFieldProps) {
  const headingId = useId();
  if (habits.length === 0) return null;

  return (
    <Card as="article" className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <h2 id={headingId} className="text-label text-secondary">
          Hábito
        </h2>
        <p className="text-caption text-secondary">
          Reserve o horário para um hábito e marque-o como feito pelo evento.
        </p>
      </div>
      <div role="group" aria-labelledby={headingId} className="flex flex-wrap items-center gap-2">
        <Chip selected={!value} onClick={() => onChange(undefined)}>
          Nenhum
        </Chip>
        {habits.map((habit) => (
          <Chip
            key={habit.id}
            selected={value === habit.id}
            onClick={() => onChange(habit.id)}
            className="max-w-full min-w-0 [&>span]:truncate"
          >
            {habit.name}
          </Chip>
        ))}
      </div>
    </Card>
  );
}
