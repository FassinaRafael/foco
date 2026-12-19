import { format } from "date-fns";
import type { ID, ISODate, ISODateTime } from "../data/types";

/**
 * Rules of the link to the Obsidian vault (spec `docs/specs/2026-12-19-obsidian-vault.md`): file
 * names and paths, the frontmatter, the day note's block in the journal and what changed in an
 * update. Pure: the Markdown comes from `lib/vaultMarkdown.ts` and the files from GitHub.
 */

export const INBOX_FOLDER = "01_Inbox";
export const JOURNAL_FOLDER = "05_Journal";
/** Longest file name the foco gives a note (without ".md"). */
export const VAULT_NAME_MAX = 80;
export const FOCO_BLOCK_START = "%% foco:início %%";
export const FOCO_BLOCK_END = "%% foco:fim %%";
/** Heading added before the foco's block when a day's journal file has none. */
export const FOCO_SECTION_HEADING = "## Do foco";

// Characters Obsidian refuses (or breaks links with) in a file name.
const FORBIDDEN = /[*"\\/<>:|?#^[\]]/g;

function withoutControlChars(text: string): string {
  return Array.from(text, (char) => (char.charCodeAt(0) < 32 ? " " : char)).join("");
}

/**
 * File name of a note in the vault (no ".md"): the title without the forbidden characters, at most
 * 80 letters. With no title: "Nota do foco 2026-12-19 1432", from when the note was created.
 */
export function vaultFileName(title: string, createdAt: ISODateTime): string {
  const clean = withoutControlChars(title).replace(FORBIDDEN, " ").replace(/\s+/g, " ").trim();
  const cut = Array.from(clean).slice(0, VAULT_NAME_MAX).join("").trim();
  // A name ending in dots or spaces is not portable (Windows drops them).
  const name = cut.replace(/[.\s]+$/, "");
  if (name) return name;
  return `Nota do foco ${format(new Date(createdAt), "yyyy-MM-dd HHmm")}`;
}

/**
 * The name to try at attempt `n` when the name is taken by a file that did not come from the foco:
 * "Ideias", then "Ideias (foco)", "Ideias (foco 2)"…
 */
export function vaultNameAttempt(name: string, attempt: number): string {
  if (attempt <= 0) return name;
  return attempt === 1 ? `${name} (foco)` : `${name} (foco ${attempt})`;
}

export function inboxPath(name: string): string {
  return `${INBOX_FOLDER}/${name}.md`;
}

export function journalPath(day: ISODate): string {
  return `${JOURNAL_FOLDER}/${day}.md`;
}

/** "01_Inbox/Ideias (foco).md" -> "Ideias (foco)": the name a wikilink uses. */
export function fileNameOfPath(path: string): string {
  const last = path.split("/").pop() ?? path;
  return last.replace(/\.md$/i, "");
}

/** Name of the update file of note `name`: "Atualização - Ideias". */
export function updateFileName(name: string): string {
  return `Atualização - ${name}`;
}

/**
 * Tag of a project in the vault's taxonomy: kebab-case without accents ("Finance Quest" ->
 * "proj/finance-quest", "MedFlow" -> "proj/medflow"). Words are split only where the name has a
 * space or a sign, never inside a word. Undefined when nothing is left.
 */
export function projectTag(projectName: string): string | undefined {
  const slug = projectName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug ? `proj/${slug}` : undefined;
}

/** True when the note's text carries "#private": it never goes to the vault (privacy rule). */
export function isPrivateNote(text: string): boolean {
  return /(^|[^\p{L}\p{N}_/-])#private(?![\p{L}\p{N}_/-])/iu.test(text);
}

function yamlString(value: string): string {
  return JSON.stringify(value);
}

function frontmatter(lines: readonly string[]): string {
  return ["---", ...lines, "---"].join("\n");
}

function tagLines(tag: string | undefined): string[] {
  return tag ? ["tags:", `  - ${tag}`] : [];
}

/** The id the foco writes in each file, so a file can be told apart from one the user made. */
export function focoIdOf(content: string): ID | undefined {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(content);
  if (!match?.[1]) return undefined;
  const line = /^foco_id:\s*"?([^"\r\n]+?)"?\s*$/m.exec(match[1]);
  return line?.[1];
}

export interface InboxNoteInput {
  focoId: ID;
  /** The note's title; the file name when it has none. */
  heading: string;
  /** The note's text in Markdown. */
  body: string;
  projectTag?: string;
}

/** A note in the Inbox: a minimal frontmatter, the title as H1 and the text. */
export function buildInboxNote(input: InboxNoteInput): string {
  const head = frontmatter([
    `foco_id: ${input.focoId}`,
    "type: fleeting",
    "status: draft",
    ...tagLines(input.projectTag),
  ]);
  const body = input.body.trim();
  return `${head}\n# ${input.heading}\n${body ? `\n${body}\n` : ""}`;
}

export interface UpdateNoteInput extends InboxNoteInput {
  /** Name of the vault file the update is for (its wikilink). */
  target: string;
  /** Lines of "O que mudou" (`changeSummary`). */
  changes: readonly string[];
}

/** An "Atualização - …" note: which note it updates, what changed and the whole new text. */
export function buildUpdateNote(input: UpdateNoteInput): string {
  const head = frontmatter([
    `foco_id: ${input.focoId}`,
    `foco_atualiza: ${yamlString(`[[${input.target}]]`)}`,
    "type: fleeting",
    "status: draft",
    ...tagLines(input.projectTag),
  ]);
  const body = input.body.trim();
  return [
    head,
    `# ${updateFileName(input.target)}`,
    "",
    "## O que mudou",
    ...input.changes,
    "",
    "## Versão atual",
    "",
    `# ${input.heading}`,
    ...(body ? ["", body] : []),
    "",
  ].join("\n");
}

/** At most this many lines in "O que mudou"; the rest becomes "…e mais N mudanças". */
export const CHANGE_LINES_MAX = 8;

function meaningfulLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/**
 * "O que mudou" between two versions of a note's Markdown, line by line: what is new ("Novo: …")
 * and what is gone ("Saiu: …"), in the order of each text.
 */
export function changeSummary(before: string, after: string): string[] {
  const old = new Set(meaningfulLines(before));
  const now = new Set(meaningfulLines(after));
  const changes = [
    ...[...now].filter((line) => !old.has(line)).map((line) => `- Novo: ${line}`),
    ...[...old].filter((line) => !now.has(line)).map((line) => `- Saiu: ${line}`),
  ];
  if (changes.length === 0) return ["- Nenhuma mudança no texto."];
  if (changes.length <= CHANGE_LINES_MAX) return changes;
  const rest = changes.length - (CHANGE_LINES_MAX - 1);
  return [...changes.slice(0, CHANGE_LINES_MAX - 1), `- …e mais ${rest} mudanças.`];
}

export interface DayBlockInput {
  /** The day note's text in Markdown ("" when it only has the summary). */
  body: string;
  tasks: readonly string[];
  habits: readonly string[];
  focusMinutes: number;
}

function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, "0")}`;
}

/** What goes between the markers in the journal: the day note's text, then the day's summary. */
export function buildDayBlock(input: DayBlockInput): string {
  const lines: string[] = [];
  const body = input.body.trim();
  if (body) lines.push(body, "");
  const summary: string[] = [
    ...input.tasks.map((title) => `- [x] ${title}`),
    ...input.habits.map((name) => `- [x] Hábito: ${name}`),
  ];
  if (input.focusMinutes > 0) summary.push(`- Foco: ${formatMinutes(input.focusMinutes)}`);
  if (summary.length > 0) lines.push("### Feito no dia", ...summary);
  return lines.join("\n").trim();
}

function block(content: string): string {
  return content
    ? `${FOCO_BLOCK_START}\n${content}\n${FOCO_BLOCK_END}`
    : `${FOCO_BLOCK_START}\n${FOCO_BLOCK_END}`;
}

/**
 * The day's journal file with the foco's block in place. Only what is between the markers
 * changes; without them, "## Do foco" and the block go at the end of the file.
 */
export function replaceFocoBlock(file: string, content: string): string {
  const start = file.indexOf(FOCO_BLOCK_START);
  const end = start === -1 ? -1 : file.indexOf(FOCO_BLOCK_END, start);
  if (start !== -1 && end !== -1) {
    return file.slice(0, start) + block(content) + file.slice(end + FOCO_BLOCK_END.length);
  }
  const trimmed = file.replace(/\s+$/, "");
  const separator = trimmed ? "\n\n" : "";
  return `${trimmed}${separator}${FOCO_SECTION_HEADING}\n\n${block(content)}\n`;
}

/**
 * A new journal file in the vault's daily schema (id, title, type, status, date, tag), with the
 * three sections of "Template - Daily" empty and the foco's section at the end.
 */
export function buildJournalFile(day: ISODate, content: string, now: ISODateTime): string {
  const id = `${day.replace(/-/g, "")}${format(new Date(now), "HHmm")}`;
  const head = frontmatter([
    `id: ${id}`,
    `title: ${yamlString(day)}`,
    "type: daily",
    "status: in-progress",
    `date: ${day}`,
    "tags:",
    "  - type/daily",
  ]);
  const template = [
    head,
    "",
    `# ${day}`,
    "",
    "## 1. Foco do Dia (máx. 3)",
    "- [ ] ",
    "",
    "---",
    "",
    "## 2. Log Rápido",
    "- ",
    "",
    "---",
    "",
    "## 3. Candidatos a Promover (`#promote`)",
    "- ",
  ].join("\n");
  return replaceFocoBlock(template, content);
}

/** Commit message of each send: "foco: <título>". */
export function commitMessage(kind: "note" | "update" | "day", name: string): string {
  if (kind === "update") return `foco: atualização de ${name}`;
  if (kind === "day") return `foco: nota do dia ${name}`;
  return `foco: ${name}`;
}

/** Minimal view of a note for the rules below. */
export interface VaultNoteInfo {
  id: ID;
  updatedAt: ISODateTime;
  deletedAt?: ISODateTime;
  day?: ISODate;
  /** The note has a title or text worth keeping. */
  hasText: boolean;
  /** The note carries #private. */
  private: boolean;
}

/** Minimal view of a link for the rules below. */
export interface VaultLinkInfo {
  state: "synced" | "detached";
  noteUpdatedAt: ISODateTime;
  sentAt: ISODateTime;
  update?: { sentAt: ISODateTime };
}

/**
 * Whether the foco sends this note on its own: only notes created or edited after linking
 * (`connectedAt`), with text, outside the trash and without #private, that are new to the vault or
 * edited since the last send while their file is still the foco's to write.
 */
export function needsAutoSend(
  note: VaultNoteInfo,
  link: VaultLinkInfo | undefined,
  connectedAt: ISODateTime,
): boolean {
  if (note.deletedAt || !note.hasText || note.private) return false;
  if (note.updatedAt <= connectedAt) return false;
  if (!link) return true;
  return link.state === "synced" && note.updatedAt > link.noteUpdatedAt;
}

export type VaultNoteStatus =
  | { kind: "private" }
  | { kind: "waiting" }
  | { kind: "sent"; sentAt: ISODateTime }
  | { kind: "curated"; canSendUpdate: boolean }
  | { kind: "update-in-inbox"; canSendUpdate: boolean };

/**
 * What the note editor shows about the vault. Undefined when the note is not part of it (the link
 * is off, or an old note never edited since linking).
 */
export function vaultNoteStatus(
  note: VaultNoteInfo,
  link: VaultLinkInfo | undefined,
  connectedAt: ISODateTime | undefined,
): VaultNoteStatus | undefined {
  if (!connectedAt || note.deletedAt) return undefined;
  if (link?.state === "detached") {
    const lastSent = link.update?.sentAt ?? link.sentAt;
    const canSendUpdate = note.hasText && !note.private && note.updatedAt > lastSent;
    return link.update
      ? { kind: "update-in-inbox", canSendUpdate }
      : { kind: "curated", canSendUpdate };
  }
  if (note.private) return { kind: "private" };
  if (needsAutoSend(note, link, connectedAt)) return { kind: "waiting" };
  if (link) return { kind: "sent", sentAt: link.sentAt };
  return undefined;
}
