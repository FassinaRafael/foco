import { Check, Pause, Play } from "lucide-react";
import { Link } from "react-router";

export interface FocusPillProps {
  status: "running" | "paused" | "finished";
  title: string;
  /** Remaining time, e.g. "24:12"; not shown once finished. */
  clock?: string;
  minutesLeft?: number;
  to: string;
  /** Sit in the FAB row above the tab bar (left of the FAB) instead of at the bottom. */
  aboveTabBar: boolean;
  /** Whether a FAB shares the same row on this screen (reserves right clearance). */
  hasFab?: boolean;
  /** Sinking away (no longer shown here): plays animate-pill-out and takes no taps. */
  leaving?: boolean;
}

const ICONS = { running: Play, paused: Pause, finished: Check };

function minutesText(minutes: number): string {
  return minutes === 1 ? "1 minuto restante" : `${minutes} minutos restantes`;
}

function accessibleName({ status, title, minutesLeft = 0 }: FocusPillProps): string {
  if (status === "finished") return `Foco concluído: ${title}. Abrir Hoje`;
  const state = status === "paused" ? "pausado" : "em andamento";
  return `Foco ${state}: ${title}, ${minutesText(minutesLeft)}. Abrir Hoje`;
}

/** Floating link that shows the focus session on every screen but Hoje. */
export function FocusPill(props: FocusPillProps) {
  const { status, title, clock, to, aboveTabBar, hasFab = aboveTabBar, leaving = false } = props;
  const Icon = ICONS[status];
  return (
    <div
      aria-hidden={leaving || undefined}
      className={[
        "fixed inset-x-0 z-20 mx-auto flex h-fab w-full max-w-app items-center pl-gutter pointer-events-none",
        aboveTabBar
          ? "bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+var(--spacing-gutter))]"
          : "bottom-[calc(env(safe-area-inset-bottom)+var(--spacing-gutter))]",
        hasFab ? "pr-[calc(var(--spacing-gutter)*2+var(--spacing-fab))]" : "pr-gutter",
      ].join(" ")}
    >
      <Link
        to={to}
        aria-label={accessibleName(props)}
        tabIndex={leaving ? -1 : undefined}
        className={[
          "inline-flex h-touch max-w-full items-center gap-2 rounded-pill bg-surface px-4 text-label text-primary shadow-float focus-visible:outline-2 focus-visible:outline-accent",
          leaving ? "pointer-events-none animate-pill-out" : "pointer-events-auto animate-toast-in",
        ].join(" ")}
      >
        <Icon size={16} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-accent" />
        <span className="truncate">
          {status === "paused" && "Pausado · "}
          {status === "finished" && "Concluída · "}
          {clock && status !== "finished" && <span className="tabular-nums">{clock} · </span>}
          {title}
        </span>
      </Link>
    </div>
  );
}
