import { Calendar, Clock, Flag, Folder } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BottomSheet } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Chip } from "../ui/Chip";
import { Input } from "../ui/Input";

export type CaptureType = "task" | "habit" | "note";
export type CapturePriority = "low" | "medium" | "high";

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

const PRIORITY_LABELS: Record<CapturePriority, string> = {
  low: "Baixa",
  medium: "Média",
  high: "Alta",
};

const PRIORITY_ORDER: CapturePriority[] = ["medium", "high", "low"];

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
  const [dateChoice, setDateChoice] = useState<"today" | "tomorrow" | "custom" | "none">("today");
  const [customDate, setCustomDate] = useState(todayIso);
  const [showTimeInput, setShowTimeInput] = useState(false);
  const [dueTime, setDueTime] = useState("");
  const [showProjectPicker, setShowProjectPicker] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | undefined>(defaultProjectId);
  const [priority, setPriority] = useState<CapturePriority>("medium");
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

  const selectedProject = projects.find((project) => project.id === selectedProjectId);

  function resetForm() {
    setActiveTab(defaultTab);
    setText("");
    setDateChoice("today");
    setCustomDate(todayIso);
    setShowTimeInput(false);
    setDueTime("");
    setShowProjectPicker(false);
    setSelectedProjectId(defaultProjectId);
    setPriority("medium");
  }

  function handleClose() {
    resetForm();
    onClose();
  }

  function cyclePriority() {
    const idx = PRIORITY_ORDER.indexOf(priority);
    const next = PRIORITY_ORDER[(idx + 1) % PRIORITY_ORDER.length] ?? "medium";
    setPriority(next);
  }

  function handleSubmit() {
    const trimmed = text.trim();
    if (!trimmed || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);

    if (activeTab === "task") {
      const resolvedDate =
        dateChoice === "today"
          ? todayIso
          : dateChoice === "tomorrow"
            ? tomorrowIso
            : dateChoice === "custom"
              ? customDate
              : "";
      void onAddTask?.({
        title: trimmed,
        dueDate: resolvedDate || undefined,
        // A time only makes sense with a date.
        dueTime: (resolvedDate && dueTime.trim()) || undefined,
        projectId: selectedProjectId,
        priority,
      });
    } else if (activeTab === "habit") {
      void onAddHabit?.({ name: trimmed });
    } else {
      void onAddNote?.({ title: trimmed, projectId: selectedProjectId });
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
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center gap-2" aria-label="Opções da tarefa">
            <Chip
              icon={Calendar}
              selected={dateChoice === "today"}
              onClick={() => setDateChoice("today")}
            >
              Hoje
            </Chip>
            <Chip selected={dateChoice === "tomorrow"} onClick={() => setDateChoice("tomorrow")}>
              Amanhã
            </Chip>
            <Chip selected={dateChoice === "custom"} onClick={() => setDateChoice("custom")}>
              Escolher
            </Chip>
            <Chip selected={dateChoice === "none"} onClick={() => setDateChoice("none")}>
              Sem data
            </Chip>
            <Chip
              icon={Folder}
              selected={Boolean(selectedProject)}
              onClick={() => setShowProjectPicker((prev) => !prev)}
            >
              {selectedProject ? selectedProject.name : "Projeto"}
            </Chip>
            {dateChoice !== "none" && (
              <Chip
                icon={Clock}
                selected={showTimeInput || Boolean(dueTime)}
                onClick={() => setShowTimeInput((prev) => !prev)}
              >
                {dueTime ? dueTime : "Horário"}
              </Chip>
            )}
            <Chip icon={Flag} selected={priority === "high"} onClick={cyclePriority}>
              {PRIORITY_LABELS[priority]}
            </Chip>
          </div>

          {dateChoice === "custom" && (
            <Input
              type="date"
              label="Escolher data"
              hideLabel
              value={customDate}
              onChange={setCustomDate}
            />
          )}

          {showTimeInput && dateChoice !== "none" && (
            <Input type="time" label="Horário" hideLabel value={dueTime} onChange={setDueTime} />
          )}
        </div>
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
          <Chip
            selected={!selectedProjectId}
            onClick={() => {
              setSelectedProjectId(undefined);
              setShowProjectPicker(false);
            }}
          >
            Nenhum
          </Chip>
          {projects.map((project) => (
            <Chip
              key={project.id}
              selected={selectedProjectId === project.id}
              onClick={() => {
                setSelectedProjectId(project.id);
                setShowProjectPicker(false);
              }}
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
