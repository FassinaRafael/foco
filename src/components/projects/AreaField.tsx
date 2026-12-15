import { Plus } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Chip } from "../ui/Chip";

export interface AreaFieldOption {
  value: string;
  label: string;
}

export interface AreaFieldProps {
  areas: readonly AreaFieldOption[];
  value: string;
  onChange: (value: string) => void;
  /** Creates an area (or finds one with the same name) and returns its id. */
  onCreateArea?: (name: string) => Promise<string>;
}

/** Area chips for the project form, with an inline "Nova área" creator. */
export function AreaField({ areas, value, onChange, onCreateArea }: AreaFieldProps) {
  const headingId = useId();
  const inputId = useId();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [creating, setCreating] = useState(false);

  const canCreate = !creating && draft.trim().length > 0;

  async function handleCreate() {
    if (!onCreateArea || !canCreate) return;
    setCreating(true);
    try {
      const id = await onCreateArea(draft.trim());
      onChange(id);
      setDraft("");
      setAdding(false);
    } finally {
      setCreating(false);
    }
  }

  return (
    <Card as="article" className="flex flex-col gap-3">
      <h2 id={headingId} className="text-label text-secondary">
        Área
      </h2>
      <div role="group" aria-labelledby={headingId} className="flex flex-wrap items-center gap-2">
        {areas.map((option) => (
          <Chip
            key={option.value}
            selected={value === option.value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </Chip>
        ))}
        {onCreateArea && !adding && (
          <Chip icon={Plus} onClick={() => setAdding(true)}>
            Nova área
          </Chip>
        )}
      </div>
      {adding && (
        <div className="flex items-end gap-2">
          <label htmlFor={inputId} className="flex flex-1 flex-col gap-1.5">
            <span className="text-label text-secondary">Nome da nova área</span>
            <input
              id={inputId}
              type="text"
              value={draft}
              autoFocus
              placeholder="Ex.: Freelas"
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                // Enter adds the area instead of submitting the project form.
                if (event.key === "Enter") {
                  event.preventDefault();
                  void handleCreate();
                }
                if (event.key === "Escape") {
                  event.preventDefault();
                  setAdding(false);
                  setDraft("");
                }
              }}
              className="w-full h-input px-3 bg-surface rounded-input border border-border-subtle text-body text-primary placeholder:text-secondary focus:border-[1.5px] focus:border-accent focus:outline-none transition-colors"
            />
          </label>
          <Button variant="secondary" onClick={() => void handleCreate()} disabled={!canCreate}>
            Adicionar
          </Button>
        </div>
      )}
    </Card>
  );
}
