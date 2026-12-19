import type { ID, ISODate, NoteFormat, TaskPriority } from "../data/types";

/**
 * A note's text in the Markdown the Obsidian vault uses (spec
 * `docs/specs/2026-12-19-obsidian-vault.md`). It lives in `lib/`, not `domain/`, because it reads
 * the note's HTML with DOMParser (never inserted into the page, so nothing in it can run).
 *
 * Covers what the note editor makes: paragraphs, headings, bold, italic, strikethrough, code,
 * quotes, lists, links, rules and checklists. A checklist item linked to a task carries the task's
 * date and priority as Dataview fields: `- [ ] Ligar [due:: 2026-12-20] [priority:: high]`.
 */

export interface LinkedTaskFields {
  dueDate?: ISODate;
  priority: TaskPriority;
}

export interface MarkdownOptions {
  /** Tasks linked to checklist items, by task id. */
  tasks?: ReadonlyMap<ID, LinkedTaskFields>;
}

interface NoteBody {
  content: string;
  format?: NoteFormat;
}

const SKIPPED_TAGS = new Set(["SCRIPT", "STYLE", "TEMPLATE"]);
const SAFE_LINK = /^(https?:|mailto:)/i;
/** Elements that make their own block (paragraph, list, heading…) in Markdown. */
const BLOCK_TAGS = new Set([
  "P",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "UL",
  "OL",
  "PRE",
  "BLOCKQUOTE",
  "HR",
  "DIV",
]);

function inline(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return (node.textContent ?? "").replace(/\s+/g, " ");
  if (!(node instanceof Element) || SKIPPED_TAGS.has(node.tagName)) return "";
  const inner = () => Array.from(node.childNodes, inline).join("");
  switch (node.tagName) {
    case "BR":
      return "\n";
    case "STRONG":
    case "B":
      return wrap(inner(), "**");
    case "EM":
    case "I":
      return wrap(inner(), "*");
    case "S":
    case "DEL":
      return wrap(inner(), "~~");
    case "CODE":
      return node.textContent ? `\`${node.textContent}\`` : "";
    case "A": {
      const text = inner().trim();
      const href = node.getAttribute("href") ?? "";
      if (!SAFE_LINK.test(href)) return text;
      return text && text !== href
        ? `[${text}](${href.replace(/[()\s]/g, encodeURIComponent)})`
        : href;
    }
    default:
      return inner();
  }
}

/** `**text**` with the spaces kept outside the markers, so Markdown still reads it as bold. */
function wrap(text: string, marker: string): string {
  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
  if (!match?.[2]) return text;
  return `${match[1]}${marker}${match[2]}${marker}${match[3]}`;
}

function inlineText(element: Element): string {
  return Array.from(element.childNodes, inline)
    .join("")
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .trim();
}

function indent(text: string, prefix: string, firstPrefix = prefix): string {
  return text
    .split("\n")
    .map((line, i) => (i === 0 ? firstPrefix : line ? prefix : prefix.trimEnd()) + line)
    .join("\n");
}

function taskSuffix(item: Element, options: MarkdownOptions): string {
  const taskId = item.getAttribute("data-task-id");
  const task = taskId ? options.tasks?.get(taskId) : undefined;
  if (!task) return "";
  const due = task.dueDate ? ` [due:: ${task.dueDate}]` : "";
  return `${due} [priority:: ${task.priority}]`;
}

/** One list item: its first paragraph on the marker's line, the rest (nested lists too) below. */
function listItem(item: Element, marker: string, options: MarkdownOptions): string {
  const parts: string[] = [];
  let head = "";
  let headTaken = false;
  for (const child of Array.from(item.childNodes)) {
    if (child instanceof Element && child.tagName === "LABEL") continue; // checkbox of a taskItem
    const isBlock = child instanceof Element && BLOCK_TAGS.has(child.tagName);
    if (!isBlock) {
      head += inline(child);
      continue;
    }
    const element = child as Element;
    if (!headTaken && element.tagName === "P" && !head.trim()) {
      head = inlineText(element);
      headTaken = true;
      continue;
    }
    if (element.tagName === "DIV") {
      // TipTap wraps a taskItem's content in a div.
      const inner = listItemBody(element, options);
      if (!headTaken && !head.trim()) {
        const [first = "", ...rest] = inner;
        head = first;
        headTaken = true;
        parts.push(...rest);
      } else {
        parts.push(...inner);
      }
      continue;
    }
    const text = block(element, options);
    if (text) parts.push(text);
  }
  const first = head.trim() + (marker.includes("[") ? taskSuffix(item, options) : "");
  const pad = " ".repeat(marker.length);
  const lines = [indent(first, pad, marker), ...parts.map((part) => indent(part, pad))];
  return lines.join("\n");
}

function listItemBody(container: Element, options: MarkdownOptions): string[] {
  const out: string[] = [];
  let loose = "";
  for (const child of Array.from(container.childNodes)) {
    if (child instanceof Element && BLOCK_TAGS.has(child.tagName)) {
      if (loose.trim()) out.push(loose.trim());
      loose = "";
      const text = child.tagName === "P" ? inlineText(child) : block(child, options);
      if (text) out.push(text);
    } else {
      loose += inline(child);
    }
  }
  if (loose.trim()) out.push(loose.trim());
  return out;
}

function list(element: Element, options: MarkdownOptions): string {
  const ordered = element.tagName === "OL";
  const isTaskList = element.getAttribute("data-type") === "taskList";
  const start = Number(element.getAttribute("start") ?? "1") || 1;
  const items = Array.from(element.children).filter((child) => child.tagName === "LI");
  return items
    .map((item, i) => {
      let marker = "- ";
      if (isTaskList || item.getAttribute("data-type") === "taskItem") {
        marker = item.getAttribute("data-checked") === "true" ? "- [x] " : "- [ ] ";
      } else if (ordered) {
        marker = `${start + i}. `;
      }
      return listItem(item, marker, options);
    })
    .join("\n");
}

function block(element: Element, options: MarkdownOptions): string {
  switch (element.tagName) {
    case "P":
      return inlineText(element);
    case "H1":
    case "H2":
    case "H3":
    case "H4":
    case "H5":
    case "H6": {
      // The note's title is the file's H1, so the note's own headings go one level down.
      const level = Math.min(Number(element.tagName[1]) + 1, 6);
      const text = inlineText(element).replace(/\n/g, " ");
      return text ? `${"#".repeat(level)} ${text}` : "";
    }
    case "UL":
    case "OL":
      return list(element, options);
    case "PRE": {
      const code = (element.textContent ?? "").replace(/\n$/, "");
      const fence = code.includes("```") ? "~~~" : "```";
      return `${fence}\n${code}\n${fence}`;
    }
    case "BLOCKQUOTE": {
      const inner = blocks(element.childNodes, options);
      return inner ? indent(inner, "> ") : "";
    }
    case "HR":
      return "---";
    default:
      return blocks(element.childNodes, options);
  }
}

function blocks(nodes: NodeListOf<ChildNode>, options: MarkdownOptions): string {
  const out: string[] = [];
  let loose = "";
  const flush = () => {
    const text = loose
      .split("\n")
      .map((line) => line.trim())
      .join("\n")
      .trim();
    if (text) out.push(text);
    loose = "";
  };
  for (const node of Array.from(nodes)) {
    if (node instanceof Element && SKIPPED_TAGS.has(node.tagName)) continue;
    if (node instanceof Element && BLOCK_TAGS.has(node.tagName)) {
      flush();
      const text = block(node, options);
      if (text) out.push(text);
    } else {
      loose += inline(node);
    }
  }
  flush();
  return out.join("\n\n");
}

/** The note's text as Markdown ("" when it is empty). Plain-text notes go as they are. */
export function noteToMarkdown(note: NoteBody, options: MarkdownOptions = {}): string {
  if (note.format !== "html") return note.content.trim();
  const doc = new DOMParser().parseFromString(note.content, "text/html");
  return blocks(doc.body.childNodes, options);
}
