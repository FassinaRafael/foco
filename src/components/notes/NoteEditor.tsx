import { TaskItem, TaskList } from "@tiptap/extension-list";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useLayoutEffect, useRef, useState } from "react";
import { NoteLinkSheet } from "./NoteLinkSheet";
import { NoteToolbar } from "./NoteToolbar";
import "./noteContent.css";

export interface NoteEditorProps {
  title: string;
  onTitleChange: (value: string) => void;
  /** HTML the editor starts with; later changes come from the editor itself. */
  initialContent: string;
  /** Called with the note's HTML, or "" when the note has no text. */
  onContentChange: (html: string) => void;
  updatedLabel: string;
}

/** Note title plus a rich-text body (bold, headings, lists, code...). */
export function NoteEditor({
  title,
  onTitleChange,
  initialContent,
  onContentChange,
  updatedLabel,
}: NoteEditorProps) {
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const [linkSheet, setLinkSheet] = useState<{ open: boolean; href?: string }>({ open: false });

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: { openOnClick: false, autolink: true },
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Placeholder.configure({ placeholder: "Escreva suas anotações..." }),
    ],
    content: initialContent,
    editorProps: {
      attributes: {
        class: "note-content flex-1 text-body text-primary focus:outline-none",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": "Conteúdo da nota",
      },
    },
    onUpdate: ({ editor: current }) => {
      onContentChange(current.isEmpty ? "" : current.getHTML());
    },
  });

  useLayoutEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [title]);

  return (
    <div className="flex flex-1 flex-col gap-3">
      <NoteToolbar
        editor={editor}
        onLink={() => {
          const href = editor.isActive("link")
            ? String(editor.getAttributes("link").href ?? "") || undefined
            : undefined;
          setLinkSheet({ open: true, href });
        }}
      />
      <div className="bg-surface rounded-section p-card flex flex-1 flex-col gap-3">
        <div className="flex flex-col gap-1">
          <label className="block">
            <span className="sr-only">Título da nota</span>
            <textarea
              ref={titleRef}
              rows={1}
              enterKeyHint="next"
              value={title}
              onChange={(event) => onTitleChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  editor?.view.dom.focus();
                  editor?.commands.focus("start");
                }
              }}
              placeholder="Título da nota"
              className="w-full border-0 bg-transparent p-0 text-title text-primary placeholder:text-secondary focus:outline-none resize-none overflow-hidden [overflow-wrap:anywhere]"
            />
          </label>
          <span className="text-label text-secondary">{updatedLabel}</span>
        </div>
        <EditorContent editor={editor} className="flex flex-1 flex-col pt-2" />
      </div>
      <NoteLinkSheet
        open={linkSheet.open}
        currentHref={linkSheet.href}
        onClose={() => setLinkSheet({ open: false })}
        onRemove={() => {
          editor.chain().focus().extendMarkRange("link").unsetLink().run();
          setLinkSheet({ open: false });
        }}
        onSave={(href) => {
          const chain = editor.chain().focus();
          if (editor.isActive("link")) {
            chain.extendMarkRange("link").setLink({ href }).run();
          } else if (editor.state.selection.empty) {
            // No text selected: the address itself becomes the linked text.
            chain
              .insertContent({
                type: "text",
                text: href,
                marks: [{ type: "link", attrs: { href } }],
              })
              .unsetMark("link")
              .run();
          } else {
            chain.setLink({ href }).run();
          }
          setLinkSheet({ open: false });
        }}
      />
    </div>
  );
}
