import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { useId, useState } from "react";
import { moveSection } from "../../domain/projectSections";
import { newId } from "../../lib/ids";
import { Button } from "../ui/Button";

export interface SectionDraft {
  id: string;
  name: string;
}

export interface SectionsFieldProps {
  value: readonly SectionDraft[];
  onChange: (value: SectionDraft[]) => void;
}

const ICON_BUTTON =
  "min-h-touch min-w-touch inline-flex items-center justify-center rounded-button text-secondary hover:bg-surface-dim disabled:opacity-40 disabled:cursor-default cursor-pointer focus-visible:outline-2 focus-visible:outline-accent";

/**
 * Sections of a project (stages, modules, milestones), edited in the project form:
 * rename in place, reorder with ↑ / ↓, remove, and add at the end.
 */
export function SectionsField({ value, onChange }: SectionsFieldProps) {
  const headingId = useId();
  const [draft, setDraft] = useState("");

  function rename(id: string, name: string) {
    onChange(value.map((section) => (section.id === id ? { ...section, name } : section)));
  }

  function add() {
    const name = draft.trim();
    if (!name) return;
    onChange([...value, { id: newId(), name }]);
    setDraft("");
  }

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <div className="flex flex-col gap-0.5">
        <h2 id={headingId} className="text-label text-secondary">
          Seções (opcional)
        </h2>
        <p className="text-caption text-secondary">
          Etapas ou módulos. As tarefas de uma seção removida ficam no projeto.
        </p>
      </div>

      {value.length > 0 && (
        <ul className="flex flex-col gap-1">
          {value.map((section, index) => (
            <li key={section.id} className="flex items-center gap-1">
              <input
                aria-label={`Nome da seção ${index + 1}`}
                value={section.name}
                onChange={(event) => rename(section.id, event.target.value)}
                className="min-w-0 flex-1 h-input px-3 bg-surface rounded-input border border-border-subtle text-body text-primary focus:border-[1.5px] focus:border-accent focus:outline-none"
              />
              <button
                type="button"
                aria-label={`Subir ${section.name}`}
                disabled={index === 0}
                onClick={() => onChange(moveSection(value, section.id, -1))}
                className={ICON_BUTTON}
              >
                <ArrowUp size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`Descer ${section.name}`}
                disabled={index === value.length - 1}
                onClick={() => onChange(moveSection(value, section.id, 1))}
                className={ICON_BUTTON}
              >
                <ArrowDown size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`Remover ${section.name}`}
                onClick={() => onChange(value.filter((item) => item.id !== section.id))}
                className={ICON_BUTTON}
              >
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-center gap-2">
        <input
          aria-label="Nova seção"
          placeholder="Nova seção"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              add();
            }
          }}
          className="min-w-0 flex-1 h-input px-3 bg-surface rounded-input border border-border-subtle text-body text-primary placeholder:text-secondary focus:border-[1.5px] focus:border-accent focus:outline-none"
        />
        <Button variant="secondary" icon={Plus} onClick={add} disabled={draft.trim().length === 0}>
          Adicionar
        </Button>
      </div>
    </section>
  );
}
