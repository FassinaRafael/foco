import { useId, useState, type ReactNode } from "react";
import { BackHeader } from "../ui/BackHeader";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Chip } from "../ui/Chip";
import { Input } from "../ui/Input";

/** Same values as the data layer's ProjectArea (components do not import from data/). */
export type ProjectFormArea = "faculdade" | "estagio" | "pessoal";

export interface ProjectFormValues {
  name: string;
  area: ProjectFormArea;
  /** Local date key ("2026-12-20"); absent when the project has no deadline. */
  dueDate?: string;
}

export interface ProjectFormAreaOption {
  value: ProjectFormArea;
  label: string;
}

export interface ProjectFormProps {
  title: string;
  closeTo: string;
  closeLabel: string;
  submitLabel: string;
  /** Areas in display order; the first one is the default for a new project. */
  areas: readonly ProjectFormAreaOption[];
  initialValues?: ProjectFormValues;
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
  onSubmit,
  footer,
}: ProjectFormProps) {
  const [name, setName] = useState(initialValues?.name ?? "");
  const [area, setArea] = useState<ProjectFormArea>(
    initialValues?.area ?? areas[0]?.value ?? "pessoal",
  );
  const [dueDate, setDueDate] = useState(initialValues?.dueDate ?? "");
  const [saving, setSaving] = useState(false);
  const areaHeadingId = useId();

  const canSave = !saving && name.trim().length > 0;

  async function handleSave() {
    if (!canSave) return;
    setSaving(true);
    try {
      await onSubmit({
        name: name.trim(),
        area,
        ...(dueDate ? { dueDate } : {}),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-section">
      <BackHeader
        backTo={closeTo}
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

        <Card as="article" className="flex flex-col gap-3">
          <h2 id={areaHeadingId} className="text-label text-secondary">
            Área
          </h2>
          <div
            role="group"
            aria-labelledby={areaHeadingId}
            className="flex flex-wrap items-center gap-2"
          >
            {areas.map((option) => (
              <Chip
                key={option.value}
                selected={area === option.value}
                onClick={() => setArea(option.value)}
              >
                {option.label}
              </Chip>
            ))}
          </div>
        </Card>

        <Card as="article" className="flex flex-col gap-2">
          <Input label="Prazo (opcional)" type="date" value={dueDate} onChange={setDueDate} />
          {dueDate && (
            <Button variant="text" className="self-start -ml-3" onClick={() => setDueDate("")}>
              Remover prazo
            </Button>
          )}
        </Card>

        <div className="mt-auto pt-2 flex flex-col gap-2">
          <Button type="submit" variant="primary" fullWidth disabled={!canSave}>
            {submitLabel}
          </Button>
          {footer}
        </div>
      </form>
    </div>
  );
}
