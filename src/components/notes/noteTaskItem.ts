import { TaskItem } from "@tiptap/extension-list";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { Extension, type Editor } from "@tiptap/react";

/**
 * Checklist item that can be linked to a task: `taskId` is saved as `data-task-id`. Not copied
 * when Enter splits the item, so the new line is a plain item.
 */
export const LinkedTaskItem = TaskItem.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      taskId: {
        default: null,
        keepOnSplit: false,
        parseHTML: (element: HTMLElement) => element.getAttribute("data-task-id"),
        renderHTML: (attributes: Record<string, unknown>) =>
          typeof attributes.taskId === "string" && attributes.taskId
            ? { "data-task-id": attributes.taskId }
            : {},
      },
    };
  },
});

export interface TaskLinksOptions {
  /** True when the id names a task that exists (a deleted task's item reads as a plain item). */
  isLinked: (taskId: string) => boolean;
  /** Makes a task from the item's text. Returns its id, or null when it was not made. */
  onMakeTask: (title: string) => string | null;
  onOpenTask: (taskId: string) => void;
}

export interface TaskLinkHandlers {
  taskIds?: ReadonlySet<string> | undefined;
  onMakeTask?: ((title: string) => string | null) | undefined;
  onOpenTask?: ((taskId: string) => void) | undefined;
  onLinkedItemToggle?: ((taskId: string, checked: boolean) => void) | undefined;
}

/**
 * The editor is made once, but the page's task list and callbacks change. This object holds the
 * latest ones (set from an effect) and is what the TaskLinks options call into.
 */
export class TaskLinkBridge implements TaskLinksOptions {
  private handlers: TaskLinkHandlers = {};
  /** Tasks made here, until the task list catches up (so the tag shows at once). */
  private readonly madeIds = new Set<string>();

  update(handlers: TaskLinkHandlers): void {
    this.handlers = handlers;
    // Once the list has the task, it decides (an undone task loses its tag).
    for (const taskId of this.madeIds)
      if (handlers.taskIds?.has(taskId)) this.madeIds.delete(taskId);
  }

  isLinked = (taskId: string): boolean =>
    this.madeIds.has(taskId) || Boolean(this.handlers.taskIds?.has(taskId));

  onMakeTask = (title: string): string | null => {
    const taskId = this.handlers.onMakeTask?.(title) ?? null;
    if (taskId) this.madeIds.add(taskId);
    return taskId;
  };

  onOpenTask = (taskId: string): void => {
    this.handlers.onOpenTask?.(taskId);
  };

  /** A linked item was ticked or unticked in the note. */
  linkedItemToggled(taskId: string, checked: boolean): void {
    if (this.isLinked(taskId)) this.handlers.onLinkedItemToggle?.(taskId, checked);
  }
}

export const taskLinksKey = new PluginKey("taskLinks");

const SVG_NS = "http://www.w3.org/2000/svg";

/** Small stroke icon (lucide paths), drawn in the text color. */
function icon(paths: readonly string[]): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  for (const [name, value] of Object.entries({
    width: "14",
    height: "14",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true",
  })) {
    svg.setAttribute(name, value);
  }
  for (const d of paths) {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    svg.appendChild(path);
  }
  return svg;
}

function widgetButton(className: string, label: string, text: string, paths: readonly string[]) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.contentEditable = "false";
  button.setAttribute("aria-label", label);
  button.append(icon(paths), document.createTextNode(text));
  // Keeps the caret (and the keyboard) where it was.
  button.addEventListener("mousedown", (event) => event.preventDefault());
  return button;
}

/** The taskItem that holds the caret, if any. */
function caretItemPos(state: EditorState): number | null {
  const { $from } = state.selection;
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    if ($from.node(depth).type.name === "taskItem") return $from.before(depth);
  }
  return null;
}

/** First line (paragraph) of a checklist item: where the pill and the tag go. */
function firstLine(item: ProseMirrorNode): ProseMirrorNode | null {
  const first = item.firstChild;
  return first && first.type.name === "paragraph" ? first : null;
}

function makeTask(editor: Editor, options: TaskLinksOptions, itemPos: number) {
  const item = editor.state.doc.nodeAt(itemPos);
  const line = item && item.type.name === "taskItem" ? firstLine(item) : null;
  const title = line?.textContent.trim();
  if (!item || !title) return;
  const taskId = options.onMakeTask(title);
  if (!taskId) return;
  editor.view.dispatch(
    editor.state.tr.setNodeMarkup(itemPos, undefined, { ...item.attrs, taskId }),
  );
}

function buildDecorations(
  state: EditorState,
  editor: Editor,
  options: TaskLinksOptions,
): DecorationSet {
  const decorations: Decoration[] = [];
  const activePos = editor.isEditable && editor.isFocused ? caretItemPos(state) : null;

  state.doc.descendants((node, pos) => {
    if (node.type.name !== "taskItem") return true;
    const line = firstLine(node);
    if (!line) return true;
    const endOfLine = pos + line.nodeSize; // inside the paragraph, after its last character
    const taskId = typeof node.attrs.taskId === "string" ? node.attrs.taskId : null;

    if (taskId && options.isLinked(taskId)) {
      decorations.push(
        Decoration.widget(
          endOfLine,
          () => {
            const tag = widgetButton("note-task-tag", "Abrir tarefa", "Tarefa", [
              "M7 7h10v10",
              "M7 17 17 7",
            ]);
            tag.addEventListener("click", () => options.onOpenTask(taskId));
            return tag;
          },
          { side: 1, key: `tag-${taskId}`, ignoreSelection: true, stopEvent: () => true },
        ),
      );
    } else if (pos === activePos && !node.attrs.checked && line.textContent.trim()) {
      decorations.push(
        Decoration.widget(
          endOfLine,
          () => {
            const pill = widgetButton("note-task-make", "Virar tarefa", "Tarefa", [
              "M5 12h14",
              "M12 5v14",
            ]);
            pill.addEventListener("click", () => makeTask(editor, options, pos));
            return pill;
          },
          { side: 1, key: `make-${pos}`, ignoreSelection: true, stopEvent: () => true },
        ),
      );
    }
    return true;
  });

  return DecorationSet.create(state.doc, decorations);
}

/**
 * The "+ Tarefa" pill at the end of the checklist line that holds the caret, and the "↗ Tarefa"
 * tag on items already linked to a task. Both are decorations: nothing is saved in the HTML but
 * the item's `data-task-id`.
 */
export const TaskLinks = Extension.create<TaskLinksOptions>({
  name: "taskLinks",

  addOptions() {
    return {
      isLinked: () => false,
      onMakeTask: () => null,
      onOpenTask: () => undefined,
    };
  },

  addProseMirrorPlugins() {
    const editor = this.editor;
    const options = this.options;
    return [
      new Plugin({
        key: taskLinksKey,
        props: {
          decorations: (state) => buildDecorations(state, editor, options),
        },
      }),
    ];
  },
});

/** Linked items' ticked state by task id, for spotting a tick in the note. */
export function linkedItemStates(doc: ProseMirrorNode): Map<string, boolean> {
  const states = new Map<string, boolean>();
  doc.descendants((node) => {
    if (
      node.type.name === "taskItem" &&
      typeof node.attrs.taskId === "string" &&
      node.attrs.taskId
    ) {
      states.set(node.attrs.taskId, Boolean(node.attrs.checked));
    }
    return true;
  });
  return states;
}
