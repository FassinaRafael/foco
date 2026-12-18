import { CalendarDays, Ellipsis, NotebookPen, Pin, Trash2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import { useToast } from "../../app/toastContext";
import { NoteEditor } from "../../components/notes/NoteEditor";
import { NoteOptionsSheet } from "../../components/notes/NoteOptionsSheet";
import { NoteProjectSheet } from "../../components/notes/NoteProjectSheet";
import { BackHeader } from "../../components/ui/BackHeader";
import { Tag } from "../../components/ui/Tag";
import { EmptyState } from "../../components/ui/EmptyState";
import { useProjects, useTasks } from "../../data/hooks/useCollections";
import { useDayNote, useNote } from "../../data/hooks/useEntity";
import {
  createNote,
  deleteNote,
  duplicateNote,
  moveNoteToTrash,
  restoreNote,
  restoreNoteFromTrash,
  updateNote,
  type NotePatch,
} from "../../data/repositories/notesRepo";
import { createTask, deleteTask, setTaskDone } from "../../data/repositories/tasksRepo";
import type { ID, ISODate, Note, Project, Task } from "../../data/types";
import { fromDateKey, toDateKey } from "../../lib/dates";
import { newId } from "../../lib/ids";
import { noteEditorHtml, notePlainText } from "../../lib/noteText";
import { shareText } from "../../lib/share";
import { useNow } from "../../lib/useNow";
import { formatDayNoteTitle, formatNoteDate } from "../formatters";
import { DayNoteSummary } from "./DayNoteSummary";

const NEW_NOTE_ID = "nova";

const TODAY_PATH = "/";

/** Page a note was opened from (`state.returnTo`): a project page or Hoje. */
function openedFromPath(state: unknown): string | undefined {
  if (typeof state !== "object" || state === null || !("returnTo" in state)) return undefined;
  const { returnTo } = state;
  if (typeof returnTo !== "string") return undefined;
  return returnTo === TODAY_PATH || returnTo.startsWith("/projetos/") ? returnTo : undefined;
}

function hasNoteText(title: string, content: string): boolean {
  return Boolean(title.trim() || notePlainText({ content, format: "html" }).trim());
}

/** "?dia=2026-12-18" of a new day note, when it is a real date. */
function dayParam(value: string | null): ISODate | undefined {
  if (!value) return undefined;
  try {
    fromDateKey(value);
    return value;
  } catch {
    return undefined;
  }
}

export function NoteEditorPage() {
  const { noteId } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const isNew = noteId === NEW_NOTE_ID;
  // Id of a note created by the draft on this page visit: its editor keeps going after "nova" -> id.
  // In memory only, so a reload loads the note normally.
  const [createdId, setCreatedId] = useState<ID | null>(null);
  const continuing = !isNew && createdId !== null && createdId === noteId;
  const note = useNote(isNew ? undefined : noteId);
  // A new day note ("nova?dia=..."): when that day already has its note, that one opens instead.
  const newDay = isNew ? dayParam(searchParams.get("dia")) : undefined;
  const existingDayNote = useDayNote(newDay);
  const projects = useProjects();
  const tasks = useTasks();
  const taskIds = useMemo(() => new Set((tasks ?? []).map((task) => task.id)), [tasks]);

  if (!projects || !tasks) return null;
  if (newDay && existingDayNote === undefined) return null;
  if (newDay && existingDayNote && !createdId) {
    return <Navigate to={`/notas/${existingDayNote.id}`} replace state={location.state} />;
  }
  if (!isNew && !continuing && note === undefined) return null;
  // Right after moving to another note, useLiveQuery still returns the previous one for a moment:
  // wait, or the new editor would start with (and save into) the wrong note.
  if (note && note.id !== noteId) return null;

  // Opened by its address while in the trash: it is edited only after it is restored.
  if (!isNew && !continuing && note?.deletedAt) {
    return (
      <div className="flex flex-1 flex-col gap-section">
        <BackHeader backTo="/notas" backLabel="Voltar para Notas" />
        <EmptyState
          icon={Trash2}
          message="Esta nota está na lixeira."
          actionLabel="Abrir a lixeira"
          onAction={() => navigate("/notas/lixeira")}
        />
      </div>
    );
  }

  if (!isNew && !continuing && !note) {
    return (
      <div className="flex flex-1 flex-col gap-section">
        <BackHeader backTo="/notas" backLabel="Voltar para Notas" />
        <EmptyState
          icon={NotebookPen}
          message="Nota não encontrada."
          actionLabel="Voltar para Notas"
          onAction={() => navigate("/notas")}
        />
      </div>
    );
  }

  // The editor keeps its own draft, keyed by note so another note starts fresh. A new note keeps
  // the same editor after it is created ("nova" -> id), so typing is never interrupted.
  const fromProject = isNew
    ? projects.find(
        (project) => project.id === searchParams.get("projeto") && project.status === "active",
      )
    : undefined;
  const draftKey = isNew || continuing ? NEW_NOTE_ID : (noteId ?? NEW_NOTE_ID);
  return (
    <NoteDraft
      key={draftKey}
      note={note ?? null}
      projects={projects}
      fromProjectId={fromProject?.id}
      returnTo={fromProject ? `/projetos/${fromProject.id}` : openedFromPath(location.state)}
      day={note?.day ?? newDay}
      onCreated={setCreatedId}
      taskIds={taskIds}
      tasks={tasks}
    />
  );
}

interface NoteDraftProps {
  note: Note | null;
  projects: readonly Project[];
  /** New note opened from a project ("?projeto=<id>"): starts in it. */
  fromProjectId?: ID;
  /** Page to go back to (a project or Hoje, when opened from it); otherwise back goes to Notas. */
  returnTo?: string;
  /** The day of a day note: fixed date title, the day's summary and no project. */
  day?: ISODate;
  onCreated: (id: ID) => void;
  /** Ids of the tasks that exist (linked checklist items show their tag). */
  taskIds: ReadonlySet<ID>;
  /** Every task (the day note's summary). */
  tasks: readonly Task[];
}

function NoteDraft({
  note,
  projects,
  fromProjectId,
  returnTo,
  onCreated,
  taskIds,
  tasks,
  day,
}: NoteDraftProps) {
  const navigate = useNavigate();
  const showToast = useToast();
  const now = useNow();
  const [title, setTitle] = useState(note?.title ?? (day ? formatDayNoteTitle(day) : ""));
  // Rich text (HTML) from here on; a plain-text note is converted when it is first edited.
  const [initialContent] = useState(() => (note ? noteEditorHtml(note) : ""));
  const [content, setContent] = useState(initialContent);
  const [pinned, setPinned] = useState(note?.pinned ?? false);
  const [projectId, setProjectId] = useState<ID | undefined>(note?.projectId ?? fromProjectId);
  // Kept from the first render: creating the note replaces the URL and drops "?projeto".
  const [back] = useState(() =>
    returnTo === TODAY_PATH
      ? { to: returnTo, label: "Voltar para Hoje" }
      : returnTo
        ? { to: returnTo, label: "Voltar para o projeto" }
        : { to: "/notas", label: "Voltar para Notas" },
  );
  // A day note's title is its date: only the text makes it worth keeping.
  const hasDraftText = (draft: { title: string; content: string }) =>
    hasNoteText(day ? "" : draft.title, draft.content);
  const [persisted, setPersisted] = useState(Boolean(note));
  const [projectSheetOpen, setProjectSheetOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const savedId = useRef<ID | null>(note?.id ?? null);
  const creating = useRef<Promise<ID> | null>(null);

  /** Saves the change. A new note is only created once it has a title or text. */
  async function persist(patch: NotePatch, draft: { title: string; content: string }) {
    if (savedId.current) {
      await updateNote(savedId.current, patch);
      return;
    }
    if (!hasDraftText(draft)) return;
    if (!creating.current) {
      creating.current = createNote({
        title: draft.title,
        content: draft.content,
        format: "html",
        pinned,
        projectId,
        day,
      }).then((created) => {
        savedId.current = created.id;
        setPersisted(true);
        onCreated(created.id);
        navigate(`/notas/${created.id}`, { replace: true });
        return created.id;
      });
      return;
    }
    const id = await creating.current;
    await updateNote(id, patch);
  }

  const activeProjects = projects.filter((project) => project.status === "active");
  const selectedProject = projects.find((project) => project.id === projectId);
  const selectableProjects =
    selectedProject && selectedProject.status === "archived"
      ? [selectedProject, ...activeProjects]
      : activeProjects;
  const hasText = hasDraftText({ title, content });
  const showDraftHint = !persisted && !hasText && (pinned || Boolean(projectId));

  function selectProject(next: ID | undefined) {
    setProjectId(next);
    setProjectSheetOpen(false);
    void persist({ projectId: next }, { title, content });
  }

  function togglePinned() {
    const next = !pinned;
    setPinned(next);
    void persist({ pinned: next }, { title, content });
  }

  async function handleShare() {
    setOptionsOpen(false);
    const result = await shareText(title, notePlainText({ content, format: "html" }));
    if (result === "copied") showToast({ message: "Texto copiado." });
    if (result === "failed") showToast({ message: "Não foi possível compartilhar." });
  }

  async function handleDuplicate() {
    setOptionsOpen(false);
    try {
      const copy = await duplicateNote({ title, content, format: "html", projectId });
      showToast({ message: "Nota duplicada." });
      navigate(`/notas/${copy.id}`, { state: returnTo ? { returnTo } : undefined });
    } catch {
      showToast({ message: "Não foi possível duplicar." });
    }
  }

  async function handleTrash() {
    setOptionsOpen(false);
    const id = savedId.current ?? (creating.current ? await creating.current : null);
    if (!id) return;
    try {
      await moveNoteToTrash(id);
    } catch {
      showToast({ message: "Não foi possível mover para a lixeira." });
      return;
    }
    showToast({
      message: "Nota movida para a lixeira.",
      actionLabel: "Desfazer",
      undoneMessage: "Nota de volta",
      onAction: async () => {
        try {
          await restoreNoteFromTrash(id);
        } catch {
          showToast({ message: "Não foi possível desfazer." });
        }
      },
    });
    navigate(back.to, { replace: true });
  }

  /** "+ Tarefa" on a checklist line: an undated task in the note's project, linked to the note. */
  function makeTask(taskTitle: string): ID {
    const taskId = newId();
    void (async () => {
      try {
        const noteId = savedId.current ?? (creating.current ? await creating.current : undefined);
        await createTask({ id: taskId, title: taskTitle, projectId, noteId });
        showToast({
          message: "Tarefa criada.",
          actionLabel: "Desfazer",
          onAction: async () => {
            try {
              await deleteTask(taskId);
            } catch {
              showToast({ message: "Não foi possível desfazer." });
            }
          },
        });
      } catch {
        showToast({ message: "Não foi possível criar a tarefa." });
      }
    })();
    return taskId;
  }

  async function handleBack() {
    const id = savedId.current ?? (creating.current ? await creating.current : null);
    if (id && !hasText) {
      const snapshot = await deleteNote(id);
      showToast({
        message: "Nota vazia removida.",
        actionLabel: "Desfazer",
        undoneMessage: "Nota de volta",
        onAction: async () => {
          try {
            await restoreNote(snapshot);
          } catch {
            showToast({ message: "Não foi possível desfazer." });
          }
        },
      });
    } else if (!id && !hasText && (pinned || projectId)) {
      showToast({ message: "Nota vazia não foi salva." });
    }
    navigate(back.to);
  }

  return (
    <div className="flex flex-1 flex-col gap-3">
      <BackHeader
        onBack={() => void handleBack()}
        backLabel={back.label}
        right={
          <div className="flex items-center gap-1.5 min-w-0">
            {!day && (
              <button
                type="button"
                aria-label="Vincular projeto"
                aria-haspopup="dialog"
                aria-expanded={projectSheetOpen}
                onClick={() => setProjectSheetOpen(true)}
                className={[
                  "min-h-touch px-3.5 rounded-pill text-label inline-flex items-center justify-center gap-1.5 min-w-0 max-w-48 transition-[transform,background-color,border-color] active:scale-[0.98] cursor-pointer",
                  selectedProject
                    ? "bg-accent-tint text-accent-text border border-transparent"
                    : "bg-surface border border-border-subtle shadow-hairline text-secondary hover:bg-surface-tint",
                ].join(" ")}
              >
                <span className="truncate">
                  {selectedProject ? selectedProject.name : "Sem projeto"}
                </span>
              </button>
            )}
            <button
              type="button"
              aria-label={pinned ? "Desafixar nota" : "Fixar nota"}
              aria-pressed={pinned}
              onClick={togglePinned}
              className={[
                "size-touch shrink-0 rounded-button inline-flex items-center justify-center transition-[transform,background-color,color,border-color] active:scale-95 cursor-pointer",
                pinned
                  ? "bg-accent-tint text-accent-text border border-transparent"
                  : "bg-surface border border-border-subtle shadow-hairline text-secondary hover:bg-surface-tint",
              ].join(" ")}
            >
              <Pin size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
            {persisted && (
              <button
                type="button"
                aria-label="Mais opções"
                aria-haspopup="dialog"
                aria-expanded={optionsOpen}
                onClick={() => setOptionsOpen(true)}
                className="size-touch shrink-0 rounded-button inline-flex items-center justify-center bg-surface border border-border-subtle shadow-hairline text-secondary hover:bg-surface-tint transition-[transform,background-color] active:scale-95 cursor-pointer"
              >
                <Ellipsis size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            )}
          </div>
        }
      />

      {showDraftHint && (
        <p role="status" className="text-label text-secondary px-1">
          {day
            ? "Escreva algo para salvar a nota do dia."
            : "Digite um título ou texto para salvar esta nota."}
        </p>
      )}

      <NoteEditor
        title={title}
        onTitleChange={(value) => {
          setTitle(value);
          void persist({ title: value }, { title: value, content });
        }}
        initialContent={initialContent}
        onContentChange={(value) => {
          setContent(value);
          void persist({ content: value, format: "html" }, { title, content: value });
        }}
        updatedLabel={formatNoteDate(note?.updatedAt ?? now.toISOString(), toDateKey(now))}
        taskIds={taskIds}
        onMakeTask={makeTask}
        onOpenTask={(taskId) => navigate(`/tarefas/${taskId}`)}
        onLinkedItemToggle={(taskId, checked) => {
          setTaskDone(taskId, checked).catch(() =>
            showToast({ message: "Não foi possível atualizar a tarefa." }),
          );
        }}
        fixedTitle={day ? title : undefined}
        badge={
          day ? (
            <Tag tone="project" icon={CalendarDays} className="self-start">
              Nota do dia
            </Tag>
          ) : undefined
        }
        aside={day ? <DayNoteSummary day={day} tasks={tasks} /> : undefined}
      />

      <NoteProjectSheet
        open={projectSheetOpen}
        onClose={() => setProjectSheetOpen(false)}
        projects={selectableProjects.map((project) => ({
          id: project.id,
          name: project.name,
          archived: project.status === "archived",
        }))}
        selectedId={projectId}
        onSelect={selectProject}
      />

      <NoteOptionsSheet
        open={optionsOpen}
        onClose={() => setOptionsOpen(false)}
        onShare={() => void handleShare()}
        onDuplicate={() => void handleDuplicate()}
        onTrash={() => void handleTrash()}
      />
    </div>
  );
}
