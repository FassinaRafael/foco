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

const ALLOWED_LINK_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);

/**
 * Address for a link typed by the user: "exemplo.com" becomes "https://exemplo.com". Only http,
 * https and mailto are accepted; anything else (javascript:, data:...) or an invalid address
 * returns null.
 */
export function normalizeLinkUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;
  // A scheme is "word:" not followed by a digit: "localhost:3000" and "site.com:8080" are addresses.
  const hasScheme = /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return null;
  }
  if (!ALLOWED_LINK_PROTOCOLS.has(url.protocol)) return null;
  if (url.protocol === "mailto:") return url.pathname.includes("@") ? candidate : null;
  return url.hostname.includes(".") || url.hostname === "localhost" ? candidate : null;
}

export interface ChecklistProgress {
  done: number;
  total: number;
}

/** Checked and total items of the task lists in a rich note; null when it has none. */
export function noteChecklistProgress(note: NoteBody): ChecklistProgress | null {
  if (note.format !== "html" || !note.content.includes("taskItem")) return null;
  const doc = new DOMParser().parseFromString(note.content, "text/html");
  const items = doc.querySelectorAll('li[data-type="taskItem"]');
  if (items.length === 0) return null;
  let done = 0;
  items.forEach((item) => {
    if (item.getAttribute("data-checked") === "true") done += 1;
  });
  return { done, total: items.length };
}

/** Characters kept before the first match when the preview is cut around it. */
const SNIPPET_LEAD = 30;

/**
 * Preview for a search result: the text around the first match (case ignored), starting at a word
 * and with "…" when it is cut. Without a match the text is returned as it is.
 */
export function noteSnippet(text: string, query: string): string {
  const needle = query.trim().toLowerCase();
  if (!needle) return text;
  const index = text.toLowerCase().indexOf(needle);
  if (index <= SNIPPET_LEAD) return text;
  let start = index - SNIPPET_LEAD;
  const space = text.slice(start, index).search(/\s\S/);
  if (space >= 0) start += space + 1;
  return `…${text.slice(start).replace(/\n/g, " ")}`;
}

export interface HighlightPart {
  text: string;
  match: boolean;
}

/** Splits text into the parts that match the query (case ignored) and the rest. */
export function highlightParts(text: string, query: string): HighlightPart[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return text ? [{ text, match: false }] : [];
  const lower = text.toLowerCase();
  const parts: HighlightPart[] = [];
  let from = 0;
  for (let index = lower.indexOf(needle); index >= 0; index = lower.indexOf(needle, from)) {
    if (index > from) parts.push({ text: text.slice(from, index), match: false });
    parts.push({ text: text.slice(index, index + needle.length), match: true });
    from = index + needle.length;
  }
  if (from < text.length) parts.push({ text: text.slice(from), match: false });
  return parts;
}
