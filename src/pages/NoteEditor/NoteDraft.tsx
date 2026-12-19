import { CalendarDays } from "lucide-react";
import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useToast } from "../../app/toastContext";
import { NoteEditor } from "../../components/notes/NoteEditor";
import { NoteHeaderActions } from "../../components/notes/NoteHeaderActions";
import { NoteOptionsSheet } from "../../components/notes/NoteOptionsSheet";
import { NoteProjectSheet } from "../../components/notes/NoteProjectSheet";
import { BackHeader } from "../../components/ui/BackHeader";
import { Tag } from "../../components/ui/Tag";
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
import { toDateKey } from "../../lib/dates";
import { newId } from "../../lib/ids";
import { noteEditorHtml, notePlainText } from "../../lib/noteText";
import { shareText } from "../../lib/share";
import { useNow } from "../../lib/useNow";
import { formatDayNoteTitle, formatNoteDate } from "../formatters";
import { DayNoteSummary } from "./DayNoteSummary";
import { useOwnerAttachments } from "../../data/hooks/useAttachments";
import { OwnerAttachments } from "../OwnerAttachments";
import { NoteVaultStatus } from "./NoteVaultStatus";

/** Hoje's path: a note opened from it goes back there. */
export const TODAY_PATH = "/";

function hasNoteText(title: string, content: string): boolean {
  return Boolean(title.trim() || notePlainText({ content, format: "html" }).trim());
}

export interface NoteDraftProps {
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

/** The editor of one note (or of a new one): it creates the note once it has text, and keeps it saved. */
export function NoteDraft({
  note,
  projects,
  fromProjectId,
  returnTo,
  onCreated,
  taskIds,
  tasks,
  day: dayProp,
}: NoteDraftProps) {
  const navigate = useNavigate();
  const showToast = useToast();
  const now = useNow();
  // Kept from the first render: while "nova" becomes the note's id, the note is still loading.
  const [day] = useState(dayProp);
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
  const [attachOpen, setAttachOpen] = useState(false);
  // The saved note's id, for its files (a new note gets one once it has text).
  const [noteId, setNoteId] = useState<ID | undefined>(note?.id);
  const noteFiles = useOwnerAttachments({ noteId: noteId ?? "" });
  const fileCount = noteId ? (noteFiles?.length ?? 0) : 0;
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
        setNoteId(created.id);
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
      // The copy takes the note's files too.
      const fromId = savedId.current ?? undefined;
      const copy = await duplicateNote({ title, content, format: "html", projectId }, fromId);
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
    // A note with files is kept even without text: the files are its content.
    if (id && !hasText && fileCount === 0) {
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
          <NoteHeaderActions
            projectName={day ? null : selectedProject?.name}
            projectSheetOpen={projectSheetOpen}
            onOpenProject={() => setProjectSheetOpen(true)}
            pinned={pinned}
            onTogglePinned={togglePinned}
            showOptions={persisted}
            optionsOpen={optionsOpen}
            onOpenOptions={() => setOptionsOpen(true)}
          />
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
          ) : noteId ? (
            <NoteVaultStatus noteId={noteId} />
          ) : undefined
        }
        aside={day ? <DayNoteSummary day={day} tasks={tasks} /> : undefined}
      />

      {noteId && (
        <OwnerAttachments
          owner={{ noteId }}
          hideWhenEmpty
          sheetOpen={attachOpen}
          onSheetOpenChange={setAttachOpen}
        />
      )}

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
        onAttach={() => {
          setOptionsOpen(false);
          setAttachOpen(true);
        }}
        onShare={() => void handleShare()}
        onDuplicate={() => void handleDuplicate()}
        onTrash={() => void handleTrash()}
      />
    </div>
  );
}
