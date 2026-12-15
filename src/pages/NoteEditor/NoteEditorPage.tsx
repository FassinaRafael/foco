import { NotebookPen, Pin } from "lucide-react";
import { useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { NoteEditor } from "../../components/notes/NoteEditor";
import { BackHeader } from "../../components/ui/BackHeader";
import { Chip } from "../../components/ui/Chip";
import { EmptyState } from "../../components/ui/EmptyState";
import { useProjects } from "../../data/hooks/useCollections";
import { useNote } from "../../data/hooks/useEntity";
import { createNote, updateNote, type NotePatch } from "../../data/repositories/notesRepo";
import type { ID, Note, Project } from "../../data/types";
import { useNow } from "../../lib/useNow";
import { toDateKey } from "../../lib/dates";
import { noteEditorHtml } from "../../lib/noteText";
import { formatNoteDate } from "../formatters";

const NEW_NOTE_ID = "nova";

export function NoteEditorPage() {
  const { noteId } = useParams();
  const navigate = useNavigate();
  const isNew = noteId === NEW_NOTE_ID;
  // Id of a note created by the draft on this page visit: its editor keeps going after "nova" -> id.
  // In memory only, so a reload loads the note normally.
  const [createdId, setCreatedId] = useState<ID | null>(null);
  const continuing = !isNew && createdId !== null && createdId === noteId;
  const note = useNote(isNew ? undefined : noteId);
  const projects = useProjects();

  if (!projects) return null;
  if (!isNew && !continuing && note === undefined) return null;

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
  const draftKey = isNew || continuing ? NEW_NOTE_ID : (noteId ?? NEW_NOTE_ID);
  return (
    <NoteDraft key={draftKey} note={note ?? null} projects={projects} onCreated={setCreatedId} />
  );
}

interface NoteDraftProps {
  note: Note | null;
  projects: readonly Project[];
  onCreated: (id: ID) => void;
}

function NoteDraft({ note, projects, onCreated }: NoteDraftProps) {
  const navigate = useNavigate();
  const now = useNow();
  const [title, setTitle] = useState(note?.title ?? "");
  // Rich text (HTML) from here on; a plain-text note is converted when it is first edited.
  const [initialContent] = useState(() => (note ? noteEditorHtml(note) : ""));
  const [content, setContent] = useState(initialContent);
  const [pinned, setPinned] = useState(note?.pinned ?? false);
  const [projectId, setProjectId] = useState<ID | undefined>(note?.projectId);
  const savedId = useRef<ID | null>(note?.id ?? null);
  const creating = useRef<Promise<ID> | null>(null);

  /** Saves the change. A new note is only created once it has a title or text. */
  async function persist(patch: NotePatch, draft: { title: string; content: string }) {
    if (savedId.current) {
      await updateNote(savedId.current, patch);
      return;
    }
    if (!draft.title.trim() && !draft.content.trim()) return;
    if (!creating.current) {
      creating.current = createNote({
        title: draft.title,
        content: draft.content,
        format: "html",
        pinned,
        projectId,
      }).then((created) => {
        savedId.current = created.id;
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

  function cycleProject() {
    if (activeProjects.length === 0) return;
    const idx = projectId ? activeProjects.findIndex((project) => project.id === projectId) : -1;
    const next = activeProjects[idx + 1]?.id;
    setProjectId(next);
    void persist({ projectId: next }, { title, content });
  }

  function togglePinned() {
    const next = !pinned;
    setPinned(next);
    void persist({ pinned: next }, { title, content });
  }

  return (
    <div className="flex flex-1 flex-col gap-3">
      <BackHeader
        backTo="/notas"
        backLabel="Voltar para Notas"
        right={
          <div className="flex items-center gap-1.5">
            <Chip
              selected={Boolean(selectedProject)}
              onClick={cycleProject}
              className={selectedProject ? undefined : "shadow-hairline"}
            >
              {selectedProject ? selectedProject.name : "Sem projeto"}
            </Chip>
            <button
              type="button"
              aria-label={pinned ? "Desafixar nota" : "Fixar nota"}
              aria-pressed={pinned}
              onClick={togglePinned}
              className={[
                "size-touch rounded-button inline-flex items-center justify-center transition-[transform,background-color,color,border-color] active:scale-95 cursor-pointer",
                pinned
                  ? "bg-accent-tint text-accent-text border border-transparent"
                  : "bg-surface border border-border-subtle shadow-hairline text-secondary hover:bg-surface-tint",
              ].join(" ")}
            >
              <Pin size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        }
      />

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
      />
    </div>
  );
}
