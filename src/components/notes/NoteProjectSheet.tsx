import { Check } from "lucide-react";
import { BottomSheet } from "../ui/BottomSheet";

export interface NoteProjectOption {
  id: string;
  name: string;
  archived: boolean;
}

export interface NoteProjectSheetProps {
  open: boolean;
  onClose: () => void;
  /** Projects that can be picked: the active ones, plus the current one if it is archived. */
  projects: readonly NoteProjectOption[];
  selectedId?: string;
  onSelect: (projectId: string | undefined) => void;
}

/** Links a note to a project (or to none). */
export function NoteProjectSheet({
  open,
  onClose,
  projects,
  selectedId,
  onSelect,
}: NoteProjectSheetProps) {
  return (
    <BottomSheet open={open} onClose={onClose} title="Vincular projeto">
      <h2 className="text-heading text-primary">Vincular projeto</h2>
      <div className="flex flex-col gap-list">
        <ProjectOption
          label="Sem projeto"
          selected={!selectedId}
          onClick={() => onSelect(undefined)}
        />
        {projects.map((project) => (
          <ProjectOption
            key={project.id}
            label={project.archived ? `${project.name} (Arquivado)` : project.name}
            selected={selectedId === project.id}
            onClick={() => onSelect(project.id)}
          />
        ))}
      </div>
      {projects.length === 0 && (
        <p className="text-label text-secondary">Nenhum projeto ativo disponível.</p>
      )}
    </BottomSheet>
  );
}

interface ProjectOptionProps {
  label: string;
  selected: boolean;
  onClick: () => void;
}

function ProjectOption({ label, selected, onClick }: ProjectOptionProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "w-full min-h-row-min px-row rounded-card flex items-center justify-between gap-2 text-left text-body transition-[transform,background-color] active:scale-[0.99] cursor-pointer",
        selected
          ? "bg-accent-tint text-accent-text font-medium"
          : "bg-surface-tint text-primary hover:bg-surface-dim",
      ].join(" ")}
    >
      <span className="truncate">{label}</span>
      {selected && <Check size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />}
    </button>
  );
}
