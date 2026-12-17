import { CheckSquare, Link2, NotebookPen, Share2 } from "lucide-react";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useToast } from "../../app/toastContext";
import { BackHeader } from "../../components/ui/BackHeader";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/Input";
import { createNote } from "../../data/repositories/notesRepo";
import { createTask } from "../../data/repositories/tasksRepo";
import {
  isSharedEmpty,
  parseSharedContent,
  sharedNoteHtml,
  sharedTaskNotes,
} from "../../domain/share";

/**
 * "/compartilhar": what another app shared with the foco (the PWA share target), saved as a task
 * or a note.
 */
export function SharePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const showToast = useToast();
  const [content] = useState(() =>
    parseSharedContent({
      title: searchParams.get("title"),
      text: searchParams.get("text"),
      url: searchParams.get("url"),
    }),
  );
  const [title, setTitle] = useState(content.title);
  const [saving, setSaving] = useState(false);

  if (isSharedEmpty(content)) {
    return (
      <div className="flex flex-1 flex-col gap-section">
        <BackHeader backTo="/" title="Compartilhar" />
        <EmptyState
          icon={Share2}
          message="Nada foi compartilhado."
          actionLabel="Ir para Hoje"
          onAction={() => void navigate("/")}
        />
      </div>
    );
  }

  const finalTitle = title.trim() || content.title || "Compartilhado";
  const textShown = content.text.trim() !== finalTitle.trim() ? content.text : "";

  async function save(kind: "task" | "note") {
    if (saving) return;
    setSaving(true);
    try {
      if (kind === "task") {
        const notes = sharedTaskNotes(content, finalTitle);
        const task = await createTask({ title: finalTitle, ...(notes ? { notes } : {}) });
        void navigate(`/tarefas/${task.id}`, { replace: true });
      } else {
        const note = await createNote({
          title: finalTitle,
          content: sharedNoteHtml(content, finalTitle),
          format: "html",
        });
        void navigate(`/notas/${note.id}`, { replace: true });
      }
    } catch {
      setSaving(false);
      showToast({ message: "Não foi possível salvar o que foi compartilhado." });
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-section">
      <BackHeader backTo="/" backIcon="close" backLabel="Cancelar" title="Salvar no foco" />

      <Input label="Título" value={title} onChange={setTitle} placeholder={content.title} />

      {(textShown || content.link) && (
        <Card className="flex flex-col gap-2">
          {textShown && (
            <p className="text-body text-primary whitespace-pre-wrap break-words">{textShown}</p>
          )}
          {content.link && (
            <a
              href={content.link}
              target="_blank"
              rel="noreferrer"
              className="text-caption text-accent-text inline-flex items-center gap-1.5 break-all"
            >
              <Link2 size={16} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
              {content.link}
            </a>
          )}
        </Card>
      )}

      <div className="flex flex-col gap-2">
        <Button icon={CheckSquare} fullWidth disabled={saving} onClick={() => void save("task")}>
          Salvar como tarefa
        </Button>
        <Button
          variant="secondary"
          icon={NotebookPen}
          fullWidth
          disabled={saving}
          onClick={() => void save("note")}
        >
          Salvar como nota
        </Button>
      </div>
    </div>
  );
}
