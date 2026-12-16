import type { NoteFormat } from "../data/types";

interface NoteBody {
  content: string;
  format?: NoteFormat;
}

/** Elements that start a new line in the plain-text version of a note. */
const BLOCK_TAGS = new Set([
  "P",
  "H1",
  "H2",
  "H3",
  "LI",
  "PRE",
  "BLOCKQUOTE",
  "UL",
  "OL",
  "DIV",
  "BR",
  "HR",
]);

/** Elements whose text is never shown. */
const SKIPPED_TAGS = new Set(["SCRIPT", "STYLE", "TEMPLATE"]);

/**
 * Plain text of a note, for previews and search. Rich notes are parsed with DOMParser (never
 * inserted into the page), so their markup is not shown and cannot run.
 */
export function notePlainText(note: NoteBody): string {
  if (note.format !== "html") return note.content;
  const doc = new DOMParser().parseFromString(note.content, "text/html");
  const lines: string[] = [];
  let current = "";
  const flush = () => {
    const line = current.replace(/\s+/g, " ").trim();
    if (line) lines.push(line);
    current = "";
  };
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      current += node.textContent ?? "";
      return;
    }
    if (!(node instanceof Element) || SKIPPED_TAGS.has(node.tagName)) return;
    const block = BLOCK_TAGS.has(node.tagName);
    if (block) flush();
    node.childNodes.forEach(walk);
    if (block) flush();
  };
  doc.body.childNodes.forEach(walk);
  flush();
  return lines.join("\n");
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** HTML for the rich editor. A plain-text note becomes one paragraph per line. */
export function noteEditorHtml(note: NoteBody): string {
  if (note.format === "html") return note.content;
  if (!note.content) return "";
  return note.content
    .split("\n")
    .map((line) => (line ? `<p>${escapeHtml(line)}</p>` : "<p></p>"))
    .join("");
}

export interface NoteCardText {
  title: string;
  preview: string;
}

/**
 * Title and preview for a note card. A note without a title uses the first line of its text as
 * the title and the rest as the preview.
 */
export function noteCardText(title: string, plainText: string): NoteCardText {
  const trimmedTitle = title.trim();
  if (trimmedTitle) return { title: trimmedTitle, preview: plainText };
  const lines = plainText.split("\n").filter((line) => line.trim());
  const [first, ...rest] = lines;
  if (!first) return { title: "Sem título", preview: "" };
  return { title: first.trim(), preview: rest.join("\n") };
}
