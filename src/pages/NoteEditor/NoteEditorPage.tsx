import { NotebookPen, Pin } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { NoteEditor } from "../../components/notes/NoteEditor";
import { BackHeader } from "../../components/ui/BackHeader";
import { Chip } from "../../components/ui/Chip";
import { EmptyState } from "../../components/ui/EmptyState";
import { MOCK_NOW, MOCK_TODAY, findMockNote, mockProjects } from "../../mocks/data";
import { formatNoteDate } from "../formatters";

export function NoteEditorPage() {
  const { noteId } = useParams();
  const navigate = useNavigate();
  const isNew = noteId === "nova";
  const existing = isNew ? undefined : findMockNote(noteId);

  const [title, setTitle] = useState(existing?.title ?? "");
  const [content, setContent] = useState(existing?.content ?? "");
  const [pinned, setPinned] = useState(existing?.pinned ?? false);
  const [projectId, setProjectId] = useState<string | undefined>(existing?.projectId);

  if (!isNew && !existing) {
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

  const activeProjects = mockProjects.filter((project) => project.status === "active");
  const selectedProject = activeProjects.find((project) => project.id === projectId);

  function cycleProject() {
    if (activeProjects.length === 0) return;
    if (!projectId) {
      setProjectId(activeProjects[0]?.id);
      return;
    }
    const idx = activeProjects.findIndex((project) => project.id === projectId);
    const next = activeProjects[idx + 1];
    setProjectId(next?.id);
  }

  return (
    <div className="flex flex-1 flex-col gap-3">
      <BackHeader
        backTo="/notas"
        backLabel="Voltar para Notas"
        right={
          <div className="flex items-center gap-1.5">
            <Chip selected={Boolean(selectedProject)} onClick={cycleProject}>
              {selectedProject ? selectedProject.name : "Sem projeto"}
            </Chip>
            <button
              type="button"
              aria-label={pinned ? "Desafixar nota" : "Fixar nota"}
              aria-pressed={pinned}
              onClick={() => setPinned((prev) => !prev)}
              className={[
                "size-touch rounded-button inline-flex items-center justify-center transition-colors cursor-pointer",
                pinned
                  ? "bg-accent-tint text-accent-pressed"
                  : "text-secondary hover:bg-surface-tint",
              ].join(" ")}
            >
              <Pin size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        }
      />

      <NoteEditor
        title={title}
        onTitleChange={setTitle}
        content={content}
        onContentChange={setContent}
        updatedLabel={formatNoteDate(existing?.updatedAt ?? MOCK_NOW, MOCK_TODAY)}
      />
    </div>
  );
}
