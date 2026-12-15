import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import {
  Bold,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  List,
  ListChecks,
  ListOrdered,
  Quote,
  SquareCode,
  Strikethrough,
  Underline,
  type LucideIcon,
} from "lucide-react";

interface ToolbarAction {
  label: string;
  icon: LucideIcon;
  isActive: (editor: Editor) => boolean;
  run: (editor: Editor) => void;
}

const GROUPS: readonly (readonly ToolbarAction[])[] = [
  [
    {
      label: "Negrito",
      icon: Bold,
      isActive: (e) => e.isActive("bold"),
      run: (e) => e.chain().focus().toggleBold().run(),
    },
    {
      label: "Itálico",
      icon: Italic,
      isActive: (e) => e.isActive("italic"),
      run: (e) => e.chain().focus().toggleItalic().run(),
    },
    {
      label: "Sublinhado",
      icon: Underline,
      isActive: (e) => e.isActive("underline"),
      run: (e) => e.chain().focus().toggleUnderline().run(),
    },
    {
      label: "Tachado",
      icon: Strikethrough,
      isActive: (e) => e.isActive("strike"),
      run: (e) => e.chain().focus().toggleStrike().run(),
    },
  ],
  [
    {
      label: "Título grande",
      icon: Heading1,
      isActive: (e) => e.isActive("heading", { level: 1 }),
      run: (e) => e.chain().focus().toggleHeading({ level: 1 }).run(),
    },
    {
      label: "Título médio",
      icon: Heading2,
      isActive: (e) => e.isActive("heading", { level: 2 }),
      run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      label: "Título pequeno",
      icon: Heading3,
      isActive: (e) => e.isActive("heading", { level: 3 }),
      run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run(),
    },
  ],
  [
    {
      label: "Lista com marcadores",
      icon: List,
      isActive: (e) => e.isActive("bulletList"),
      run: (e) => e.chain().focus().toggleBulletList().run(),
    },
    {
      label: "Lista numerada",
      icon: ListOrdered,
      isActive: (e) => e.isActive("orderedList"),
      run: (e) => e.chain().focus().toggleOrderedList().run(),
    },
    {
      label: "Lista de tarefas",
      icon: ListChecks,
      isActive: (e) => e.isActive("taskList"),
      run: (e) => e.chain().focus().toggleTaskList().run(),
    },
  ],
  [
    {
      label: "Citação",
      icon: Quote,
      isActive: (e) => e.isActive("blockquote"),
      run: (e) => e.chain().focus().toggleBlockquote().run(),
    },
    {
      label: "Código",
      icon: Code,
      isActive: (e) => e.isActive("code"),
      run: (e) => e.chain().focus().toggleCode().run(),
    },
    {
      label: "Bloco de código",
      icon: SquareCode,
      isActive: (e) => e.isActive("codeBlock"),
      run: (e) => e.chain().focus().toggleCodeBlock().run(),
    },
  ],
];

const ALL_ACTIONS = GROUPS.flat();

/** Formatting buttons for the note editor. Scrolls sideways on narrow screens. */
export function NoteToolbar({ editor }: { editor: Editor | null }) {
  const active = useEditorState({
    editor,
    selector: ({ editor: current }) =>
      current ? ALL_ACTIONS.map((action) => action.isActive(current)) : [],
  });

  return (
    <div
      role="toolbar"
      aria-label="Formatação de texto"
      className="sticky top-0 z-10 -mx-gutter px-gutter py-1 bg-bg overflow-x-auto"
    >
      <div className="bg-surface border border-border-subtle rounded-pill shadow-hairline px-1.5 py-0.5 inline-flex items-center gap-0.5">
        {GROUPS.map((group, groupIndex) => (
          <div key={groupIndex} className="flex items-center gap-0.5">
            {groupIndex > 0 && (
              <span aria-hidden="true" className="mx-1 h-5 w-px bg-border-subtle" />
            )}
            {group.map((action) => {
              const index = ALL_ACTIONS.indexOf(action);
              const pressed = active?.[index] ?? false;
              const Icon = action.icon;
              return (
                <button
                  key={action.label}
                  type="button"
                  aria-label={action.label}
                  aria-pressed={pressed}
                  disabled={!editor}
                  // Keep the text selection: the editor must not lose focus on tap.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => editor && action.run(editor)}
                  className={[
                    "size-touch shrink-0 rounded-full inline-flex items-center justify-center transition-[transform,background-color,color] active:scale-95 disabled:active:scale-100 cursor-pointer disabled:opacity-50",
                    pressed
                      ? "bg-accent-tint text-accent-text"
                      : "text-secondary hover:bg-surface-tint",
                  ].join(" ")}
                >
                  <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
