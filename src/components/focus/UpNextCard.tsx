import { Check, Pause, Play, Square } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../ui/Button";
import { ProgressBar } from "../ui/ProgressBar";

export type UpNextCardProps = UpNextCardState & {
  /** Inside Hoje's progress card: no surface of its own. */
  embedded?: boolean;
};

type UpNextCardState =
  | { state: "idle"; title: string; contextLabel: string; onFocus: () => void }
  | {
      state: "running" | "paused";
      title: string;
      clock: string;
      progress: number; // 0–1
      onToggle: () => void;
      onStop: () => void;
      onOpen: () => void;
      /** Finish the session's task (ends the focus); absent without an open task. */
      onComplete?: () => void;
      /** View transition name of the clock; omit while the sheet shows the same number. */
      clockTransitionName?: string;
    }
  | {
      state: "finished";
      title: string;
      canCompleteTask: boolean;
      onCompleteTask: () => void;
      onExtend: () => void;
      onDismiss: () => void;
    }
  | { state: "completed"; title: string };

const STATE_LABELS = {
  idle: "A seguir",
  running: "Em foco",
  paused: "Pausado",
  finished: "Sessão concluída",
  completed: "Foco concluído",
} as const;

const ICON_BUTTON =
  "size-touch shrink-0 inline-flex items-center justify-center rounded-pill text-primary hover:bg-surface-tint cursor-pointer";

function Shell({
  label,
  embedded,
  children,
}: {
  label: string;
  embedded?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      aria-label="Foco"
      className={[
        "flex flex-col gap-3",
        embedded ? "" : "bg-surface rounded-section p-card shadow-hairline",
      ].join(" ")}
    >
      <span className="text-label text-secondary">{label}</span>
      {children}
    </section>
  );
}

/** Today's "up next" card, which turns into the live focus timer during a session. */
export function UpNextCard(props: UpNextCardProps) {
  const label = STATE_LABELS[props.state];

  if (props.state === "idle") {
    return (
      <Shell label={label} embedded={props.embedded}>
        <div className="flex items-center gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-body-strong text-primary truncate">{props.title}</span>
            <span className="text-label text-secondary">{props.contextLabel}</span>
          </div>
          <Button icon={Play} onClick={props.onFocus}>
            Focar
          </Button>
        </div>
      </Shell>
    );
  }

  if (props.state === "completed") {
    // The task-done moment (DESIGN.md §5, Moments 1): the fill springs, the check bounces in
    // and short strokes leave it, then Hoje moves on to what comes next.
    return (
      <Shell label={label} embedded={props.embedded}>
        <div className="flex items-center gap-3">
          <span className="relative inline-flex size-touch shrink-0 items-center justify-center moment-pop">
            <span
              aria-hidden="true"
              className="moment-fill-spring absolute inset-0 rounded-full bg-accent"
            />
            <Check
              size={22}
              strokeWidth={2.25}
              aria-hidden="true"
              className="moment-check-spring relative text-white"
            />
            <span aria-hidden="true" className="moment-burst">
              {Array.from({ length: 8 }).map((_, index) => (
                <span key={index} />
              ))}
            </span>
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-body-strong text-secondary truncate line-through">
              {props.title}
            </span>
            <span className="text-label text-secondary">Tarefa concluída</span>
          </div>
        </div>
      </Shell>
    );
  }

  if (props.state === "finished") {
    return (
      <Shell label={label} embedded={props.embedded}>
        <span className="text-body-strong text-primary break-words">{props.title}</span>
        <div className="flex flex-wrap gap-2">
          {props.canCompleteTask && <Button onClick={props.onCompleteTask}>Concluir tarefa</Button>}
          <Button variant="secondary" onClick={props.onExtend}>
            +5 min
          </Button>
          <Button variant="text" onClick={props.onDismiss}>
            Fechar
          </Button>
        </div>
      </Shell>
    );
  }

  const paused = props.state === "paused";
  return (
    <Shell label={label} embedded={props.embedded}>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={props.onOpen}
          aria-label={`Ajustar foco: ${props.title}`}
          className="flex min-w-0 flex-1 flex-col items-start gap-0.5 text-left rounded-card cursor-pointer"
        >
          <span className="text-body-strong text-primary truncate max-w-full">{props.title}</span>
          <span
            className={[
              "text-display tabular-nums",
              paused ? "text-secondary" : "text-primary",
            ].join(" ")}
            style={
              props.clockTransitionName
                ? { viewTransitionName: props.clockTransitionName }
                : undefined
            }
          >
            {props.clock}
          </span>
        </button>
        <button
          type="button"
          onClick={props.onToggle}
          aria-label={paused ? "Retomar" : "Pausar"}
          className={ICON_BUTTON}
        >
          {paused ? (
            <Play size={20} strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Pause size={20} strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>
        <button type="button" onClick={props.onStop} aria-label="Encerrar" className={ICON_BUTTON}>
          <Square size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
        {props.onComplete && (
          <button
            type="button"
            onClick={props.onComplete}
            aria-label="Concluir tarefa"
            className="size-touch shrink-0 inline-flex items-center justify-center rounded-pill bg-accent text-white hover:bg-accent-pressed active:bg-accent-pressed cursor-pointer"
          >
            <Check size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </div>
      <ProgressBar value={props.progress * 100} label="Progresso do foco" />
    </Shell>
  );
}
