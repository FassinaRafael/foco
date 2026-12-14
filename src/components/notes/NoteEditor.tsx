import { Bold, CheckSquare, Code, Heading, List } from "lucide-react";
import { useRef } from "react";

export interface NoteEditorProps {
  title: string;
  onTitleChange: (value: string) => void;
  content: string;
  onContentChange: (value: string) => void;
  updatedLabel: string;
}

export function NoteEditor({
  title,
  onTitleChange,
  content,
  onContentChange,
  updatedLabel,
}: NoteEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function insertSnippet(snippet: string) {
    const textarea = textareaRef.current;
    if (!textarea) {
      onContentChange(content ? `${content}\n${snippet}` : snippet);
      return;
    }

    const start = textarea.selectionStart ?? content.length;
    const end = textarea.selectionEnd ?? content.length;
    const before = content.slice(0, start);
    const after = content.slice(end);
    const next = `${before}${snippet}${after}`;
    onContentChange(next);

    requestAnimationFrame(() => {
      textarea.focus();
      const cursor = start + snippet.length;
      textarea.setSelectionRange(cursor, cursor);
    });
  }

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="bg-surface rounded-section p-card flex flex-1 flex-col gap-3">
        <div className="flex flex-col gap-1">
          <label className="block">
            <span className="sr-only">Título da nota</span>
            <input
              type="text"
              value={title}
              onChange={(event) => onTitleChange(event.target.value)}
              placeholder="Título da nota"
              className="w-full border-0 bg-transparent p-0 text-title text-primary placeholder:text-secondary focus:outline-none"
            />
          </label>
          <span className="text-label text-secondary">{updatedLabel}</span>
        </div>

        <label className="flex flex-1 flex-col pt-2">
          <span className="sr-only">Conteúdo da nota</span>
          <textarea
            ref={textareaRef}
            rows={12}
            value={content}
            onChange={(event) => onContentChange(event.target.value)}
            placeholder="Escreva suas anotações..."
            className="w-full flex-1 border-0 bg-transparent p-0 text-body text-primary placeholder:text-secondary focus:outline-none resize-none"
          />
        </label>
      </div>

      <div className="flex justify-center">
        <div
          role="toolbar"
          aria-label="Formatação de texto"
          className="bg-surface border border-border-subtle rounded-pill px-2 py-1 inline-flex items-center gap-1"
        >
          <button
            type="button"
            aria-label="Título"
            onClick={() => insertSnippet("\n## ")}
            className="size-touch rounded-full text-secondary hover:bg-surface-tint inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <Heading size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Negrito"
            onClick={() => insertSnippet("**texto**")}
            className="size-touch rounded-full text-secondary hover:bg-surface-tint inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <Bold size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Lista com marcadores"
            onClick={() => insertSnippet("\n- ")}
            className="size-touch rounded-full text-secondary hover:bg-surface-tint inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <List size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Lista de tarefas"
            onClick={() => insertSnippet("\n- [ ] ")}
            className="size-touch rounded-full text-secondary hover:bg-surface-tint inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <CheckSquare size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Código"
            onClick={() => insertSnippet("`código`")}
            className="size-touch rounded-full text-secondary hover:bg-surface-tint inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <Code size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
