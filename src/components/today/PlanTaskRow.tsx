import { Checkbox } from "../ui/Checkbox";
import { Chip } from "../ui/Chip";

export interface PlanTimeOption {
  /** "14:00", or undefined to keep the task's own time (or none). */
  value?: string;
  label: string;
}

export interface PlanTaskRowProps {
  title: string;
  /** Where the task is now: "há 2 dias", "qui, 17 dez", "Sem data". */
  meta: string;
  checked: boolean;
  onCheck: (checked: boolean) => void;
  timeOptions: ReadonlyArray<PlanTimeOption>;
  selectedTime?: string;
  onTime: (value: string | undefined) => void;
}

/** One task on "Planejar o dia": a box to bring it into today and, once in, a time to give it. */
export function PlanTaskRow({
  title,
  meta,
  checked,
  onCheck,
  timeOptions,
  selectedTime,
  onTime,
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
        <div className="flex flex-wrap gap-1.5 pl-9" aria-label={`Horário de ${title}`}>
          {timeOptions.map((option) => (
            <Chip
              key={option.value ?? "keep"}
              selected={selectedTime === option.value}
              onClick={() => onTime(option.value)}
            >
              {option.label}
            </Chip>
          ))}
        </div>
      )}
    </li>
  );
}
