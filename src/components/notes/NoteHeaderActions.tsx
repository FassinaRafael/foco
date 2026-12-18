import { Ellipsis, Pin } from "lucide-react";

export interface NoteHeaderActionsProps {
  /** Name of the note's project; `null` hides the project button (day notes have none). */
  projectName: string | null | undefined;
  projectSheetOpen: boolean;
  onOpenProject: () => void;
  pinned: boolean;
  onTogglePinned: () => void;
  /** "⋯" shows only once the note is saved. */
  showOptions: boolean;
  optionsOpen: boolean;
  onOpenOptions: () => void;
}

const QUIET =
  "bg-surface border border-border-subtle shadow-hairline text-secondary hover:bg-surface-tint";
const ACTIVE = "bg-accent-tint text-accent-text border border-transparent";

/** The note editor's header buttons: project, pin and "⋯". */
export function NoteHeaderActions({
  projectName,
  projectSheetOpen,
  onOpenProject,
  pinned,
  onTogglePinned,
  showOptions,
  optionsOpen,
  onOpenOptions,
}: NoteHeaderActionsProps) {
  return (
    <div className="flex items-center gap-1.5 min-w-0">
      {projectName !== null && (
        <button
          type="button"
          aria-label="Vincular projeto"
          aria-haspopup="dialog"
          aria-expanded={projectSheetOpen}
          onClick={onOpenProject}
          className={[
            "min-h-touch px-3.5 rounded-pill text-label inline-flex items-center justify-center gap-1.5 min-w-0 max-w-48 transition-[transform,background-color,border-color] active:scale-[0.98] cursor-pointer",
            projectName ? ACTIVE : QUIET,
          ].join(" ")}
        >
          <span className="truncate">{projectName ?? "Sem projeto"}</span>
        </button>
      )}
      <button
        type="button"
        aria-label={pinned ? "Desafixar nota" : "Fixar nota"}
        aria-pressed={pinned}
        onClick={onTogglePinned}
        className={[
          "size-touch shrink-0 rounded-button inline-flex items-center justify-center transition-[transform,background-color,color,border-color] active:scale-95 cursor-pointer",
          pinned ? ACTIVE : QUIET,
        ].join(" ")}
      >
        <Pin size={18} strokeWidth={1.75} aria-hidden="true" />
      </button>
      {showOptions && (
        <button
          type="button"
          aria-label="Mais opções"
          aria-haspopup="dialog"
          aria-expanded={optionsOpen}
          onClick={onOpenOptions}
          className={`size-touch shrink-0 rounded-button inline-flex items-center justify-center ${QUIET} transition-[transform,background-color] active:scale-95 cursor-pointer`}
        >
          <Ellipsis size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
