import { Checkbox } from "../ui/Checkbox";
import { Stepper } from "../ui/Stepper";

export interface PlanTaskRowProps {
  title: string;
  /** Where the task is now: "há 2 dias", "qui, 17 dez", "Sem data". */
  meta: string;
  checked: boolean;
  onCheck: (checked: boolean) => void;
  /** How long it takes, in quarter hours (1 = 15 min). */
  steps: number;
  minSteps: number;
  maxSteps: number;
  onSteps: (steps: number) => void;
  /** "45 min", "1 h 15". */
  durationLabel: string;
}

/** One task on "Planejar o dia": a box to bring it into today and, once in, how long it takes. */
export function PlanTaskRow({
  title,
  meta,
  checked,
  onCheck,
  steps,
  minSteps,
  maxSteps,
  onSteps,
  durationLabel,
}: PlanTaskRowProps) {
  return (
    <li className="bg-surface rounded-card shadow-hairline px-3 py-2.5 flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <Checkbox checked={checked} onChange={onCheck} label={`${title} entra hoje`} />
        <div className="flex min-w-0 flex-col">
          <span className="text-body text-primary break-words">{title}</span>
          <span className="text-caption text-secondary">{meta}</span>
        </div>
      </div>
      {checked && (
        <div className="flex items-center justify-between gap-3 pl-9">
          <span className="text-caption text-secondary">Leva</span>
          <Stepper
            value={steps}
            min={minSteps}
            max={maxSteps}
            onChange={onSteps}
            label={`duração de ${title}`}
            display={durationLabel}
          />
        </div>
      )}
    </li>
  );
}
