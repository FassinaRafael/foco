/** What another app sent with "Compartilhar" (the share target's query). */
export interface SharedParams {
  title?: string | null;
  text?: string | null;
  url?: string | null;
}

export interface SharedContent {
  /** Suggested title: the shared title, else the first line of the text, else the link's site. */
  title: string;
  /** The shared text, without the link when the link came inside it. */
  text: string;
  /** The first http(s) link, from `url` or found in the text. */
  link?: string;
}

const LINK_PATTERN = /https?:\/\/[^\s<>"]+/i;
/** Punctuation that usually closes a sentence, not the link. */
const TRAILING_PUNCTUATION = /[.,;:!?)\]]+$/;
const TITLE_MAX = 120;

function cleanLink(value: string): string | undefined {
  const candidate = value.trim().replace(TRAILING_PUNCTUATION, "");
  try {
    const url = new URL(candidate);
    return url.protocol === "http:" || url.protocol === "https:" ? candidate : undefined;
  } catch {
    return undefined;
  }
}

function linkSite(link: string): string {
  return new URL(link).hostname.replace(/^www\./, "");
}

function cut(value: string): string {
  return value.length > TITLE_MAX ? `${value.slice(0, TITLE_MAX - 1).trimEnd()}…` : value;
}

/** Title, text and link from what was shared. Many apps send the link inside the text. */
export function parseSharedContent(params: SharedParams): SharedContent {
  const sharedTitle = (params.title ?? "").trim();
  let text = (params.text ?? "").trim();
  let link = params.url ? cleanLink(params.url) : undefined;

  if (!link) {
    const found = LINK_PATTERN.exec(text);
    const cleaned = found ? cleanLink(found[0]) : undefined;
    if (found && cleaned) {
      link = cleaned;
      text = (text.slice(0, found.index) + text.slice(found.index + cleaned.length))
        .replace(/[ \t]+([.,;:!?\n])/g, "$1")
        .trim();
    }
  } else if (text.includes(link)) {
    text = text.replace(link, "").trim();
  }

  const firstLine =
    text
      .split("\n")
      .find((line) => line.trim())
      ?.trim() ?? "";
  const title = cut(sharedTitle || firstLine || (link ? linkSite(link) : ""));
  return { title, text, ...(link ? { link } : {}) };
}

/** True when nothing usable arrived. */
export function isSharedEmpty(content: SharedContent): boolean {
  return !content.title && !content.text && !content.link;
}

/** The task's notes: the text (when it is more than the title) and the link, one per line. */
export function sharedTaskNotes(content: SharedContent, title: string): string {
  const text = content.text.trim() === title.trim() ? "" : content.text;
  return [text, content.link ?? ""].filter(Boolean).join("\n\n");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** The note's body as editor HTML: one paragraph per line of text, then the link. */
export function sharedNoteHtml(content: SharedContent, title: string): string {
  const text = content.text.trim() === title.trim() ? "" : content.text;
  const paragraphs = text
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => `<p>${escapeHtml(line.trim())}</p>`);
  if (content.link) {
    const href = escapeHtml(content.link);
    paragraphs.push(`<p><a href="${href}">${href}</a></p>`);
  }
  return paragraphs.join("");
}
