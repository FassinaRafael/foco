import type { CalendarEvent, Habit, Project, Task } from "../data/types";

/** Kinds of result, in the order the groups are shown. */
export const SEARCH_KINDS = ["task", "note", "project", "event", "habit"] as const;
export type SearchKind = (typeof SEARCH_KINDS)[number];

/** One searchable thing: what is matched and what decides its place in its group. */
export interface SearchItem {
  kind: SearchKind;
  id: string;
  title: string;
  /** Other text that also counts (task notes, note text, project description). */
  body: string;
  /** Lower comes first after the title matches (open tasks before done ones). */
  rank: number;
}

export interface SearchGroup {
  kind: SearchKind;
  items: SearchItem[];
}

/** A note as the search sees it: its title and its plain text, worked out by the caller. */
export interface SearchNote {
  id: string;
  title: string;
  text: string;
}

export interface SearchSources {
  tasks: readonly Task[];
  notes: readonly SearchNote[];
  projects: readonly Project[];
  events: readonly CalendarEvent[];
  habits: readonly Habit[];
}

interface FoldedText {
  text: string;
  /** For each character of `text`, the index of the original character it came from. */
  origin: number[];
}

function foldWithOrigin(value: string): FoldedText {
  let text = "";
  const origin: number[] = [];
  let index = 0;
  for (const char of value) {
    const folded = char.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    for (const piece of folded) {
      text += piece;
      for (let unit = 0; unit < piece.length; unit += 1) origin.push(index);
    }
    index += char.length;
  }
  return { text, origin };
}

/** Text without accents and in lower case, so "Reunião" and "reuniao" match. */
export function foldText(value: string): string {
  return foldWithOrigin(value).text;
}

/** The words of a query, folded; empty when there is nothing to look for. */
export function searchTerms(query: string): string[] {
  return foldText(query)
    .split(/\s+/)
    .filter((term) => term.length > 0);
}

function hasAll(text: string, terms: readonly string[]): boolean {
  return terms.every((term) => text.includes(term));
}

/** Everything the app can find, one item per task, note, project, event and habit. */
export function buildSearchItems(sources: SearchSources): SearchItem[] {
  return [
    ...sources.tasks.map((task) => ({
      kind: "task" as const,
      id: task.id,
      title: task.title,
      body: task.notes ?? "",
      rank: task.done ? 1 : 0,
    })),
    ...sources.notes.map((note) => ({
      kind: "note" as const,
      id: note.id,
      title: note.title,
      body: note.text,
      rank: 0,
    })),
    ...sources.projects.map((project) => ({
      kind: "project" as const,
      id: project.id,
      title: project.name,
      body: project.description ?? "",
      rank: project.status === "archived" ? 1 : 0,
    })),
    ...sources.events.map((event) => ({
      kind: "event" as const,
      id: event.id,
      title: event.title,
      body: "",
      rank: 0,
    })),
    ...sources.habits.map((habit) => ({
      kind: "habit" as const,
      id: habit.id,
      title: habit.name,
      body: "",
      rank: 0,
    })),
  ];
}

/**
 * Items that have every word of the query (accents and case ignored), in groups by kind. In a
 * group, items with every word in the title come first, then by rank, then by title.
 */
export function searchItems(items: readonly SearchItem[], query: string): SearchGroup[] {
  const terms = searchTerms(query);
  if (terms.length === 0) return [];
  const matched = items
    .map((item) => {
      const title = foldText(item.title);
      const inTitle = hasAll(title, terms);
      return {
        item,
        inTitle,
        matches: inTitle || hasAll(`${title}\n${foldText(item.body)}`, terms),
      };
    })
    .filter((entry) => entry.matches);

  return SEARCH_KINDS.map((kind) => ({
    kind,
    items: matched
      .filter((entry) => entry.item.kind === kind)
      .sort(
        (a, b) =>
          Number(b.inTitle) - Number(a.inTitle) ||
          a.item.rank - b.item.rank ||
          a.item.title.localeCompare(b.item.title, "pt-BR"),
      )
      .map((entry) => entry.item),
  })).filter((group) => group.items.length > 0);
}

export interface TextPart {
  text: string;
  match: boolean;
}

/** Splits text into the parts that match a word of the query (accents and case ignored). */
export function highlightMatches(text: string, query: string): TextPart[] {
  if (!text) return [];
  const terms = searchTerms(query);
  const folded = foldWithOrigin(text);
  const marked = new Array<boolean>(text.length).fill(false);
  for (const term of terms) {
    for (let at = folded.text.indexOf(term); at >= 0; at = folded.text.indexOf(term, at + 1)) {
      const start = folded.origin[at] ?? 0;
      const lastOrigin = folded.origin[at + term.length - 1] ?? start;
      // The original character may be longer than one unit (an emoji, a decomposed letter).
      let end = lastOrigin + 1;
      while (end < text.length && folded.origin.indexOf(end) === -1) end += 1;
      for (let index = start; index < end; index += 1) marked[index] = true;
    }
  }
  const parts: TextPart[] = [];
  for (let index = 0; index < text.length; index += 1) {
    const match = marked[index] ?? false;
    const last = parts[parts.length - 1];
    if (last && last.match === match) last.text += text[index];
    else parts.push({ text: text[index] ?? "", match });
  }
  return parts;
}

/** Characters kept before the first match when the text is cut around it. */
const SNIPPET_LEAD = 30;

/**
 * One line of text around the first word of the query found in it, starting at a word and with
 * "…" when cut. Without a match, the start of the text.
 */
export function matchSnippet(text: string, query: string): string {
  const line = text.replace(/\s+/g, " ").trim();
  const folded = foldWithOrigin(line);
  const found = searchTerms(query)
    .map((term) => folded.text.indexOf(term))
    .filter((at) => at >= 0);
  if (found.length === 0) return line;
  const index = folded.origin[Math.min(...found)] ?? 0;
  if (index <= SNIPPET_LEAD) return line;
  let start = index - SNIPPET_LEAD;
  const space = line.slice(start, index).search(/\s\S/);
  if (space >= 0) start += space + 1;
  return `…${line.slice(start)}`;
}
