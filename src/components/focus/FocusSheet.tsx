import { CalendarDays, Check, Clock, SkipForward } from "lucide-react";
import { BottomSheet } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Chip } from "../ui/Chip";
import { clampFocusMinutes } from "../../domain/focus";
import { DurationDial } from "./DurationDial";

/** What "Focar" suggests doing now: why this item, the free time and what comes after. */
export interface FocusSuggestion {
  /** "Encaixada para agora · 17:50 às 18:20". */
  reason: string;
  /** "40 min livres até Academia, às 18:30". */
  freeTime?: string;
  /** "Ler capítulo de testes, 19:40". */
  nextUp?: string;
  /** Marks the suggested task done, then the sheet shows the next one. */
  onDone?: () => void;
  /** Passes over the suggestion for now, without changing the day. */
  onSkip?: () => void;
  /** With nothing to suggest: go plan the day. */
  onPlanDay?: () => void;
  /** "Lista de exercícios concluída", with a way back. */
  notice?: { message: string; onUndo: () => void };
}

export interface FocusSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  minutes: number;
  onMinutesChange: (minutes: number) => void;
  onConfirm: () => void;
  confirmLabel: "Começar foco" | "Atualizar" | "Substituir foco";
  /** Title of the session that starting this one would replace. */
  replacingTitle?: string;
  /** Opened by "Focar": the sheet also says what to do now. */
  suggestion?: FocusSuggestion;
  /** Adjusting a session on an open task: finish the task, which ends the focus. */
  onCompleteTask?: () => void;
}

const ADJUSTMENTS = [
  { label: "−5 min", delta: -5 },
  { label: "+5 min", delta: 5 },
  { label: "+15 min", delta: 15 },
];

/** Bottom sheet to pick the focus duration on a draggable ring and start (or update) it. */
export function FocusSheet({
  open,
  onClose,
  title,
  minutes,
  onMinutesChange,
  onConfirm,
  confirmLabel,
  replacingTitle,
  suggestion,
  onCompleteTask,
}: FocusSheetProps) {
  return (
    <BottomSheet open={open} onClose={onClose} title={`Foco: ${title}`}>
      {suggestion?.notice && (
        <div
          role="status"
          className="flex min-h-touch items-center gap-2 rounded-card bg-surface-tint pl-3 text-label text-primary"
        >
          <Check size={16} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-accent" />
          <span className="flex-1">{suggestion.notice.message}</span>
          <Button variant="text" onClick={suggestion.notice.onUndo}>
            Desfazer
          </Button>
        </div>
      )}
      <div className="flex flex-col gap-0.5">
        <span className="text-label text-secondary">{suggestion?.reason ?? "Foco"}</span>
        <h2 className="text-heading text-primary break-words">{title}</h2>
        {suggestion?.freeTime && (
          <p className="mt-1 flex items-start gap-1.5 text-label text-secondary">
            <Clock size={16} strokeWidth={1.75} aria-hidden="true" className="mt-px shrink-0" />
            <span>{suggestion.freeTime}</span>
          </p>
        )}
      </div>
      <DurationDial minutes={minutes} onChange={onMinutesChange} viewTransitionName="focus-clock" />
      <div className="flex justify-center gap-2">
        {ADJUSTMENTS.map((adjustment) => (
          <Chip
            key={adjustment.label}
            onClick={() => onMinutesChange(clampFocusMinutes(minutes + adjustment.delta))}
          >
            {adjustment.label}
          </Chip>
        ))}
      </div>
      {replacingTitle && (
        <p className="text-label text-secondary text-center">
          Substituir a sessão de {replacingTitle}?
        </p>
      )}
      <div className="flex flex-col gap-2.5">
        <Button fullWidth onClick={onConfirm}>
          {confirmLabel}
        </Button>
        {(suggestion?.onDone || suggestion?.onSkip) && (
          <div className="grid grid-cols-2 gap-2.5 [&>:only-child]:col-span-2">
            {suggestion.onDone && (
              <Button variant="secondary" icon={Check} onClick={suggestion.onDone}>
                Já concluí
              </Button>
            )}
            {suggestion.onSkip && (
              <Button variant="secondary" icon={SkipForward} onClick={suggestion.onSkip}>
                Agora não
              </Button>
            )}
          </div>
        )}
        {onCompleteTask && (
          <Button variant="secondary" icon={Check} fullWidth onClick={onCompleteTask}>
            Concluir tarefa
          </Button>
        )}
        {suggestion?.onPlanDay && (
          <Button variant="secondary" icon={CalendarDays} fullWidth onClick={suggestion.onPlanDay}>
            Planejar o dia
          </Button>
        )}
      </div>
      {suggestion?.nextUp && (
        <p className="text-label text-secondary text-center">Depois: {suggestion.nextUp}</p>
      )}
    </BottomSheet>
  );
}
