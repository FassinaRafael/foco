import { Calendar, Clock, Flag, Folder, Sparkles } from "lucide-react";
import { Chip } from "../ui/Chip";
import { Input } from "../ui/Input";
import { PRIORITY_LABELS, type CaptureDateChoice, type CapturePriority } from "./useCaptureFields";

export interface QuickCaptureTaskOptionsProps {
  dateChoice: CaptureDateChoice;
  onDateChoice: (choice: CaptureDateChoice) => void;
  customDate: string;
  onCustomDate: (date: string) => void;
  dueTime: string;
  onDueTime: (time: string) => void;
  showTimeInput: boolean;
  onToggleTimeInput: () => void;
  projectName?: string;
  onToggleProjectPicker: () => void;
  priority: CapturePriority;
  onCyclePriority: () => void;
}

/** The chips under the text on the Tarefa tab: date, project, time and priority. */
export function QuickCaptureTaskOptions({
  dateChoice,
  onDateChoice,
  customDate,
  onCustomDate,
  dueTime,
  onDueTime,
  showTimeInput,
  onToggleTimeInput,
  projectName,
  onToggleProjectPicker,
  priority,
  onCyclePriority,
}: QuickCaptureTaskOptionsProps) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-2" aria-label="Opções da tarefa">
        <Chip
          icon={Calendar}
          selected={dateChoice === "today"}
          onClick={() => onDateChoice("today")}
        >
          Hoje
        </Chip>
        <Chip selected={dateChoice === "tomorrow"} onClick={() => onDateChoice("tomorrow")}>
          Amanhã
        </Chip>
        <Chip selected={dateChoice === "custom"} onClick={() => onDateChoice("custom")}>
          Escolher
        </Chip>
        <Chip selected={dateChoice === "none"} onClick={() => onDateChoice("none")}>
          Sem data
        </Chip>
        <Chip icon={Folder} selected={Boolean(projectName)} onClick={onToggleProjectPicker}>
          {projectName ?? "Projeto"}
        </Chip>
        {dateChoice !== "none" && (
          <Chip
            icon={Clock}
            selected={showTimeInput || Boolean(dueTime)}
            onClick={onToggleTimeInput}
          >
            {dueTime ? dueTime : "Horário"}
          </Chip>
        )}
        <Chip icon={Flag} selected={priority === "high"} onClick={onCyclePriority}>
          {PRIORITY_LABELS[priority]}
        </Chip>
      </div>

      {dateChoice === "custom" && (
        <Input
          type="date"
          label="Escolher data"
          hideLabel
          value={customDate}
          onChange={onCustomDate}
        />
      )}

      {showTimeInput && dateChoice !== "none" && (
        <Input type="time" label="Horário" hideLabel value={dueTime} onChange={onDueTime} />
      )}
    </div>
  );
}

export interface CaptureUnderstoodProps {
  parts: ReadonlyArray<string>;
  onIgnore: () => void;
}

/** "Entendi: sex, 18 dez · 15:00 · Pessoal · Alta", with a way to turn the reading off. */
export function CaptureUnderstood({ parts, onIgnore }: CaptureUnderstoodProps) {
  if (parts.length === 0) return null;
  return (
    <div
      className="flex items-center gap-2 rounded-tag bg-accent-tint px-2.5 py-1.5 text-label text-accent-text"
      aria-live="polite"
    >
      <Sparkles size={14} aria-hidden className="shrink-0" />
      <span className="min-w-0 flex-1 truncate">Entendi: {parts.join(" · ")}</span>
      <button
        type="button"
        onClick={onIgnore}
        className="shrink-0 text-secondary underline-offset-2 hover:text-primary hover:underline cursor-pointer"
      >
        Ignorar
      </button>
    </div>
  );
}
