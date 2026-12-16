import { useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { BackHeader } from "../ui/BackHeader";
import { BottomSheet } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Input } from "../ui/Input";
import type { ProjectIcon } from "../../domain/projectIcons";
import { AreaField, type AreaFieldOption } from "./AreaField";
import { IconField } from "./IconField";
import { SectionsField, type SectionDraft } from "./SectionsField";

export interface ProjectFormValues {
  name: string;
  /** Area id. */
  area: string;
  /** Local date key ("2026-12-20"); absent when the project has no deadline. */
  dueDate?: string;
  /** Plain text; absent when empty. */
  description?: string;
  icon?: ProjectIcon;
  /** In display order; may hold blank names, which the repository drops. */
  sections: SectionDraft[];
}

export type ProjectFormAreaOption = AreaFieldOption;

export interface ProjectFormProps {
  title: string;
  closeTo: string;
  closeLabel: string;
  submitLabel: string;
  /** Areas in display order; the first one is the default for a new project. */
  areas: readonly ProjectFormAreaOption[];
  initialValues?: Partial<ProjectFormValues>;
  /** Creates an area and returns its id; enables the "Nova área" chip. */
  onCreateArea?: (name: string) => Promise<string>;
  onSubmit: (values: ProjectFormValues) => void | Promise<void>;
  /** Extra actions under the form (e.g. archive). */
  footer?: ReactNode;
}

/** Create/edit form for a project. Data in and out through props only. */
export function ProjectForm({
  title,
  closeTo,
  closeLabel,
  submitLabel,
  areas,
  initialValues,
  onCreateArea,
  onSubmit,
  footer,
}: ProjectFormProps) {
  const navigate = useNavigate();
  const initialName = initialValues?.name ?? "";
  const initialArea = initialValues?.area ?? areas[0]?.value ?? "";
  const initialDueDate = initialValues?.dueDate ?? "";
  const initialDescription = initialValues?.description ?? "";
  const initialIcon = initialValues?.icon;
  const [initialSections] = useState(() => initialValues?.sections ?? []);
  const [name, setName] = useState(initialName);
  const [area, setArea] = useState(initialArea);
  const [dueDate, setDueDate] = useState(initialDueDate);
  const [description, setDescription] = useState(initialDescription);
  const [icon, setIcon] = useState<ProjectIcon | undefined>(initialIcon);
  const [sections, setSections] = useState<SectionDraft[]>(initialSections);
  const [saving, setSaving] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const keepEditingRef = useRef<HTMLButtonElement>(null);

  const isDirty =
    name !== initialName ||
    area !== initialArea ||
    dueDate !== initialDueDate ||
    description !== initialDescription ||
    icon !== initialIcon ||
    JSON.stringify(sections) !== JSON.stringify(initialSections);
  const canSave = !saving && name.trim().length > 0 && area.length > 0;

  function handleClose() {
    if (isDirty) {
      setDiscardOpen(true);
    } else {
      navigate(closeTo);
    }
  }

  async function handleSave() {
    if (!canSave) return;
    setSaving(true);
    try {
      await onSubmit({
        name: name.trim(),
        area,
        ...(dueDate ? { dueDate } : {}),
        ...(description.trim() ? { description: description.trim() } : {}),
        ...(icon ? { icon } : {}),
        sections,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-section">
      <BackHeader
        onBack={handleClose}
        backIcon="close"
        backLabel={closeLabel}
        title={title}
        right={
          <Button variant="text" onClick={() => void handleSave()} disabled={!canSave}>
            Salvar
          </Button>
        }
      />

      <form
        className="flex flex-1 flex-col gap-section"
        onSubmit={(event) => {
          event.preventDefault();
          void handleSave();
        }}
      >
        <Input
          label="Nome do projeto"
          placeholder="Ex.: Trabalho de Compiladores"
          value={name}
          onChange={setName}
        />

        <Input
          label="Descrição (opcional)"
          placeholder="Objetivo ou o que conta como pronto"
          value={description}
          onChange={setDescription}
          multiline
          rows={3}
        />

        <AreaField areas={areas} value={area} onChange={setArea} onCreateArea={onCreateArea} />

        <Card as="article">
          <IconField value={icon} onChange={setIcon} />
        </Card>

        <Card as="article" className="flex flex-col gap-2">
          <Input label="Prazo (opcional)" type="date" value={dueDate} onChange={setDueDate} />
          {dueDate && (
            <Button variant="text" className="self-start -ml-3" onClick={() => setDueDate("")}>
              Remover prazo
            </Button>
          )}
        </Card>

        <Card as="article">
          <SectionsField value={sections} onChange={setSections} />
        </Card>

        <div className="mt-auto pt-2 flex flex-col gap-2">
          <Button type="submit" variant="primary" fullWidth disabled={!canSave}>
            {submitLabel}
          </Button>
          {footer}
        </div>
      </form>

      <BottomSheet
        open={discardOpen}
        onClose={() => setDiscardOpen(false)}
        initialFocusRef={keepEditingRef}
        title="Descartar alterações?"
      >
        <div className="flex flex-col gap-2">
          <h2 className="text-heading text-primary">Descartar alterações?</h2>
          <p className="text-body text-secondary">
            As alterações feitas neste projeto serão perdidas.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Button variant="danger" fullWidth onClick={() => navigate(closeTo)}>
            Descartar alterações
          </Button>
          <Button
            ref={keepEditingRef}
            variant="secondary"
            fullWidth
            onClick={() => setDiscardOpen(false)}
          >
            Continuar editando
          </Button>
        </div>
      </BottomSheet>
    </div>
  );
}
