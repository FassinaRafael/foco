import { Folder } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BottomSheet } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Chip } from "../ui/Chip";
import { CaptureUnderstood, QuickCaptureTaskOptions } from "./QuickCaptureTaskOptions";
import { useCaptureFields, type CapturePriority } from "./useCaptureFields";

export type CaptureType = "task" | "habit" | "note";
export type { CapturePriority } from "./useCaptureFields";

export interface QuickCaptureProjectOption {
  id: string;
  name: string;
}

export interface QuickCaptureProps {
  open: boolean;
  onClose: () => void;
  projects: ReadonlyArray<QuickCaptureProjectOption>;
  defaultProjectId?: string;
  defaultTab?: CaptureType;
  todayIso: string;
  tomorrowIso: string;
  onAddTask?: (payload: {
    title: string;
    dueDate?: string;
    dueTime?: string;
    projectId?: string;
    priority: CapturePriority;
  }) => Promise<unknown> | void;
  onAddHabit?: (payload: { name: string }) => Promise<unknown> | void;
  onAddNote?: (payload: { title: string; projectId?: string }) => Promise<unknown> | void;
}

const PLACEHOLDERS: Record<CaptureType, string> = {
  task: "O que você precisa fazer?",
  habit: "Qual hábito deseja acompanhar?",
  note: "Escreva uma nota rápida...",
};

export function QuickCapture({
  open,
  onClose,
  projects,
  defaultProjectId,
  defaultTab = "task",
  todayIso,
  tomorrowIso,
  onAddTask,
  onAddHabit,
  onAddNote,
}: QuickCaptureProps) {
  const [activeTab, setActiveTab] = useState<CaptureType>(defaultTab);
  const [text, setText] = useState("");
  const [showTimeInput, setShowTimeInput] = useState(false);
  const [showProjectPicker, setShowProjectPicker] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [prevOpen, setPrevOpen] = useState(open);
  // A ref blocks synchronous double-taps before React commits the sheet closing.
  const submittingRef = useRef(false);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (!open) setSubmitting(false);
  }

  useEffect(() => {
    if (!open) submittingRef.current = false;
  }, [open]);

  // A chip the person tapped wins over what the text says, for its field.
  const fields = useCaptureFields({
    text,
    readText: activeTab === "task",
    todayIso,
    tomorrowIso,
    projects,
    defaultProjectId,
  });
  const selectedProject = projects.find((project) => project.id === fields.projectId);

  function resetForm() {
    setActiveTab(defaultTab);
    setText("");
    setShowTimeInput(false);
    setShowProjectPicker(false);
    fields.reset();
  }

  function handleClose() {
    resetForm();
    onClose();
  }

  function chooseProject(projectId: string | undefined) {
    fields.chooseProject(projectId);
    setShowProjectPicker(false);
  }

  function handleSubmit() {
    const trimmed = text.trim();
    if (!trimmed || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);

    if (activeTab === "task") {
      const { resolvedDate } = fields;
      void onAddTask?.({
        title: fields.title,
        dueDate: resolvedDate || undefined,
        // A time only makes sense with a date.
        dueTime: (resolvedDate && fields.time.trim()) || undefined,
        projectId: fields.projectId,
        priority: fields.priority,
      });
    } else if (activeTab === "habit") {
      void onAddHabit?.({ name: trimmed });
    } else {
      void onAddNote?.({ title: trimmed, projectId: fields.projectId });
    }

    handleClose();
  }

  return (
    <BottomSheet open={open} onClose={handleClose} title="Captura rápida">
      <div
        role="tablist"
        aria-label="Tipo de item"
        className="bg-surface-tint rounded-pill p-0.75 grid grid-cols-3 gap-0.5"
      >
        {(
          [
            { id: "task", label: "Tarefa" },
            { id: "habit", label: "Hábito" },
            { id: "note", label: "Nota" },
          ] as const
        ).map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={[
                "h-chip rounded-pill text-label transition-all active:scale-[0.98] cursor-pointer",
                selected
                  ? "bg-surface text-primary shadow-hairline"
                  : "text-secondary hover:text-primary",
              ].join(" ")}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <label className="block border-l-2 border-accent pl-3 py-0.5 min-h-16 transition-colors focus-within:border-accent-pressed">
        <span className="sr-only">Descrição do item</span>
        <textarea
          rows={2}
          value={text}
          enterKeyHint="done"
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              handleSubmit();
            }
          }}
          onChange={(event) => setText(event.target.value)}
          placeholder={PLACEHOLDERS[activeTab]}
          className="w-full rounded-tag border-0 bg-transparent p-0 text-heading text-primary placeholder:text-secondary resize-none"
        />
      </label>

      {activeTab === "task" && (
        <>
          <CaptureUnderstood parts={fields.understood} onIgnore={fields.ignoreText} />
          <QuickCaptureTaskOptions
            dateChoice={fields.date}
            onDateChoice={fields.chooseDate}
            customDate={fields.pickedDate}
            onCustomDate={fields.pickDate}
            dueTime={fields.time}
            onDueTime={fields.setTime}
            showTimeInput={showTimeInput}
            onToggleTimeInput={() => {
              // Opening the field keeps the time the text gave, now as the person's own.
              if (fields.textTime) fields.setTime(fields.textTime);
              setShowTimeInput((prev) => !prev);
            }}
            projectName={selectedProject?.name}
            onToggleProjectPicker={() => setShowProjectPicker((prev) => !prev)}
            priority={fields.priority}
            onCyclePriority={fields.cyclePriority}
          />
        </>
      )}

      {activeTab === "note" && (
        <div className="flex flex-wrap items-center gap-2">
          <Chip
            icon={Folder}
            selected={Boolean(selectedProject)}
            onClick={() => setShowProjectPicker((prev) => !prev)}
          >
            {selectedProject ? selectedProject.name : "Projeto"}
          </Chip>
        </div>
      )}

      {showProjectPicker && activeTab !== "habit" && projects.length > 0 && (
        <div
          className="rounded-card bg-surface-tint p-2.5 flex flex-wrap items-center gap-1.5"
          aria-label="Selecionar projeto"
        >
          <Chip selected={!fields.projectId} onClick={() => chooseProject(undefined)}>
            Nenhum
          </Chip>
          {projects.map((project) => (
            <Chip
              key={project.id}
              selected={fields.projectId === project.id}
              onClick={() => chooseProject(project.id)}
            >
              {project.name}
            </Chip>
          ))}
        </div>
      )}

      <div className="flex items-center justify-end gap-2 border-t border-border-subtle pt-3">
        <Button variant="secondary" onClick={handleClose}>
          Cancelar
        </Button>
        <Button variant="primary" onClick={handleSubmit} disabled={!text.trim() || submitting}>
          Adicionar
        </Button>
      </div>
    </BottomSheet>
  );
}
