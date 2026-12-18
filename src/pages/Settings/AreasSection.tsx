import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { useId, useState } from "react";
import { Section } from "../../components/ui/Section";
import { useAreas, useProjects } from "../../data/hooks/useCollections";
import { createArea, deleteArea, renameArea, restoreArea } from "../../data/repositories/areasRepo";
import type { Area } from "../../data/types";
import { useToast } from "../../app/toastContext";
import { useJustRestored } from "../../lib/recentlyRestored";

const FIELD_CLASS =
  "flex-1 min-w-0 h-input px-3 bg-surface rounded-input border border-border-subtle text-body text-primary placeholder:text-secondary focus:border-[1.5px] focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 transition-colors";

const ICON_BASE_CLASS =
  "size-touch shrink-0 rounded-button inline-flex items-center justify-center active:scale-95 transition-[transform,background-color] cursor-pointer";
const ICON_BUTTON_CLASS = `${ICON_BASE_CLASS} text-secondary hover:bg-surface-tint`;
const DANGER_ICON_BUTTON_CLASS = `${ICON_BASE_CLASS} text-danger hover:bg-danger-tint`;

/** Lists project areas in Ajustes: add, rename, and delete the ones no project uses. */
export function AreasSection() {
  const areas = useAreas();
  const projects = useProjects();
  const showToast = useToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  if (!areas || !projects) return null;

  const projectCount = new Map<string, number>();
  for (const project of projects) {
    projectCount.set(project.area, (projectCount.get(project.area) ?? 0) + 1);
  }

  async function handleDelete(area: Area) {
    setMessage(null);
    const result = await deleteArea(area.id);
    if (!result.ok) {
      if (result.reason === "inUse") {
        setMessage(`"${area.name}" tem projetos. Mova-os para outra área antes de excluir.`);
      }
      return;
    }
    const deleted = result.area;
    showToast({
      message: `Área "${deleted.name}" excluída.`,
      actionLabel: "Desfazer",
      undoneMessage: "Área de volta",
      onAction: () => restoreArea(deleted),
    });
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Section label="Áreas dos projetos">
        {areas.map((area) =>
          editingId === area.id ? (
            <AreaNameEditor
              key={area.id}
              label={`Novo nome para ${area.name}`}
              initialName={area.name}
              submitLabel="Salvar nome"
              onSubmit={async (name) => {
                await renameArea(area.id, name);
                setEditingId(null);
              }}
              onCancel={() => setEditingId(null)}
            />
          ) : (
            <AreaRow
              key={area.id}
              area={area}
              count={projectCount.get(area.id) ?? 0}
              onRename={() => {
                setMessage(null);
                setEditingId(area.id);
              }}
              onDelete={() => void handleDelete(area)}
            />
          ),
        )}
        <NewAreaRow
          onCreate={async (name) => {
            setMessage(null);
            await createArea(name);
          }}
        />
      </Section>
      {message && (
        <p role="status" className="text-label text-secondary pl-2.5">
          {message}
        </p>
      )}
    </div>
  );
}

interface AreaRowProps {
  area: Area;
  count: number;
  onRename: () => void;
  onDelete: () => void;
}

function AreaRow({ area, count, onRename, onDelete }: AreaRowProps) {
  const restored = useJustRestored(area.id);
  return (
    <div
      className={[
        "bg-surface rounded-card pl-row pr-1 py-1 min-h-row-min shadow-hairline flex items-center gap-2",
        restored ? "animate-restored" : "",
      ].join(" ")}
    >
      <span className="flex flex-1 min-w-0 flex-col">
        <span className="text-body text-primary truncate">{area.name}</span>
        <span className="text-label text-secondary">
          {count === 0 ? "Nenhum projeto" : count === 1 ? "1 projeto" : `${count} projetos`}
        </span>
      </span>
      <button
        type="button"
        aria-label={`Renomear área ${area.name}`}
        onClick={onRename}
        className={ICON_BUTTON_CLASS}
      >
        <Pencil size={18} strokeWidth={1.75} aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={`Excluir área ${area.name}`}
        onClick={onDelete}
        className={DANGER_ICON_BUTTON_CLASS}
      >
        <Trash2 size={18} strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  );
}

function NewAreaRow({ onCreate }: { onCreate: (name: string) => Promise<void> }) {
  const [adding, setAdding] = useState(false);

  if (adding) {
    return (
      <AreaNameEditor
        label="Nome da nova área"
        initialName=""
        submitLabel="Adicionar área"
        onSubmit={async (name) => {
          await onCreate(name);
          setAdding(false);
        }}
        onCancel={() => setAdding(false)}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setAdding(true)}
      className="bg-surface rounded-card px-row py-2.5 min-h-row-min w-full shadow-hairline flex items-center gap-3 text-left text-body text-accent-text hover:bg-surface/80 active:scale-[0.99] transition-[transform,background-color] cursor-pointer"
    >
      <Plus size={20} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
      Nova área
    </button>
  );
}

interface AreaNameEditorProps {
  label: string;
  initialName: string;
  submitLabel: string;
  onSubmit: (name: string) => Promise<void>;
  onCancel: () => void;
}

function AreaNameEditor({
  label,
  initialName,
  submitLabel,
  onSubmit,
  onCancel,
}: AreaNameEditorProps) {
  const inputId = useId();
  const [name, setName] = useState(initialName);
  const [saving, setSaving] = useState(false);
  const canSave = !saving && name.trim().length > 0;

  async function handleSubmit() {
    if (!canSave) return;
    setSaving(true);
    try {
      await onSubmit(name.trim());
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      className="bg-surface rounded-card pl-2 pr-1 py-1 min-h-row-min shadow-hairline flex items-center gap-1"
      onSubmit={(event) => {
        event.preventDefault();
        void handleSubmit();
      }}
    >
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      <input
        id={inputId}
        type="text"
        value={name}
        autoFocus
        placeholder="Ex.: Freelas"
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            onCancel();
          }
        }}
        className={FIELD_CLASS}
      />
      <button
        type="submit"
        aria-label={submitLabel}
        disabled={!canSave}
        className={`${ICON_BASE_CLASS} text-accent-text hover:bg-accent-tint disabled:opacity-50`}
      >
        <Check size={18} strokeWidth={1.75} aria-hidden="true" />
      </button>
      <button type="button" aria-label="Cancelar" onClick={onCancel} className={ICON_BUTTON_CLASS}>
        <X size={18} strokeWidth={1.75} aria-hidden="true" />
      </button>
    </form>
  );
}
