import { NotebookPen, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import { BackHeader } from "../../components/ui/BackHeader";
import { EmptyState } from "../../components/ui/EmptyState";
import { useProjects, useTasks } from "../../data/hooks/useCollections";
import { useDayNote, useNote } from "../../data/hooks/useEntity";
import type { ID, ISODate } from "../../data/types";
import { fromDateKey } from "../../lib/dates";
import { NoteDraft, TODAY_PATH } from "./NoteDraft";

const NEW_NOTE_ID = "nova";

/** Page a note was opened from (`state.returnTo`): a project page or Hoje. */
function openedFromPath(state: unknown): string | undefined {
  if (typeof state !== "object" || state === null || !("returnTo" in state)) return undefined;
  const { returnTo } = state;
  if (typeof returnTo !== "string") return undefined;
  return returnTo === TODAY_PATH || returnTo.startsWith("/projetos/") ? returnTo : undefined;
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
