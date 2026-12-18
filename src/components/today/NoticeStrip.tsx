import { X, type LucideIcon } from "lucide-react";

export interface NoticeStripProps {
  icon: LucideIcon;
  title: string;
  /** "2 atrasadas · 3 sem data · 1 nos próximos dias". */
  summary: string;
  actionLabel: string;
  onAction: () => void;
  /** A second, quieter choice ("Tirar o horário"); the buttons then go under the text. */
  secondaryLabel?: string;
  onSecondary?: () => void;
  /** "Agora não": hides this notice (the next one, if any, takes its place). */
  onDismiss: () => void;
}

const PRIMARY =
  "min-h-touch shrink-0 px-3 rounded-button bg-accent text-white text-label hover:bg-accent-pressed active:bg-accent-pressed transition-colors cursor-pointer";
const SECONDARY =
  "min-h-touch shrink-0 px-3 rounded-button bg-surface-tint text-primary text-label hover:bg-accent-tint active:bg-accent-tint transition-colors cursor-pointer";

/** Hoje's one-line notice (Revisão da semana, Planejar o dia): one at a time, at the top. */
export function NoticeStrip({
  icon: Icon,
  title,
  summary,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
  onDismiss,
}: NoticeStripProps) {
  const icon = (
    <span className="size-8 shrink-0 rounded-tag bg-accent-tint text-accent-text inline-flex items-center justify-center">
      <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
    </span>
  );
  const text = (
    <div className="flex min-w-0 flex-1 flex-col py-1">
      <h2 className="text-body-strong text-primary">{title}</h2>
      <p className="text-caption text-secondary break-words">{summary}</p>
    </div>
  );
  const action = (
    <button type="button" onClick={onAction} className={PRIMARY}>
      {actionLabel}
    </button>
  );
  const dismiss = (
    <button
      type="button"
      onClick={onDismiss}
      aria-label="Agora não"
      className="size-touch shrink-0 inline-flex items-center justify-center rounded-pill text-secondary hover:bg-surface-tint hover:text-primary transition-colors cursor-pointer"
    >
      <X size={18} strokeWidth={1.75} aria-hidden="true" />
    </button>
  );

  if (secondaryLabel && onSecondary) {
    return (
      <article className="bg-surface rounded-card shadow-hairline flex flex-col gap-1 py-1 pl-3 pr-1 pb-3">
        <div className="flex items-center gap-3">
          {icon}
          {text}
          {dismiss}
        </div>
        <div className="flex flex-wrap gap-2 pl-11 pr-2">
          {action}
          <button type="button" onClick={onSecondary} className={SECONDARY}>
            {secondaryLabel}
          </button>
        </div>
      </article>
    );
  }

  return (
    <article className="bg-surface rounded-card shadow-hairline flex items-center gap-3 py-1 pl-3 pr-1">
      {icon}
      {text}
      {action}
      {dismiss}
    </article>
  );
}
