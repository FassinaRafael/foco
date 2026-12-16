import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { ISODate } from "../data/types";
import { addDaysToKey, fromDateKey, toDateKey } from "../lib/dates";

/**
 * Reads a quick-capture line written the way one speaks ("Dentista sexta 15h #pessoal !")
 * and pulls out the date, time, project and high priority. Pure: `today` comes in.
 */

export interface CaptureProjectOption {
  id: string;
  name: string;
}

export interface ParsedCapture {
  /** The text without what was understood. Never empty for a non-empty input. */
  title: string;
  dueDate?: ISODate;
  dueTime?: string;
  projectId?: string;
  highPriority?: true;
}

/** Lower case, no accents, no trailing punctuation: how tokens are compared. */
export function normalizeWord(word: string): string {
  return word
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[.,;:!?]+$/u, "");
}

const WEEKDAYS: Record<string, number> = {
  domingo: 0,
  segunda: 1,
  terca: 2,
  quarta: 3,
  quinta: 4,
  sexta: 5,
  sabado: 6,
};

/** Words that go with a date ("na sexta", "para amanhã", "até dia 20"). */
const DATE_LEADS = new Set(["na", "no", "em", "para", "pra", "ate", "de"]);
/** Words that go with a time ("às 15h", "a partir das 9h" is not read). */
const TIME_LEADS = new Set(["as", "a"]);

interface Match {
  /** Tokens taken, counted from the start index. */
  length: number;
  value: string;
}

function isValidKey(year: number, month: number, day: number): ISODate | null {
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day)
    return null;
  return toDateKey(date);
}

function weekdayIndex(word: string): number | undefined {
  const base = word.endsWith("-feira") ? word.slice(0, -"-feira".length) : word;
  return WEEKDAYS[base];
}

function nextWeekday(today: ISODate, weekday: number, skipToday: boolean): ISODate {
  const current = fromDateKey(today).getDay();
  let offset = (weekday - current + 7) % 7;
  if (offset === 0 && skipToday) offset = 7;
  return addDaysToKey(today, offset);
}

function nextDayOfMonth(today: ISODate, day: number): ISODate | null {
  if (day < 1 || day > 31) return null;
  const base = fromDateKey(today);
  // Twelve months always find a month with that day (31 exists in 7 of them).
  for (let step = 0; step < 13; step++) {
    const date = new Date(base.getFullYear(), base.getMonth() + step, 1);
    const key = isValidKey(date.getFullYear(), date.getMonth() + 1, day);
    if (key && key >= today) return key;
  }
  return null;
}

function matchDate(words: readonly string[], i: number, today: ISODate): Match | null {
  const w = words[i] ?? "";
  const next = words[i + 1] ?? "";
  if (w === "hoje") return { length: 1, value: today };
  if (w === "amanha") return { length: 1, value: addDaysToKey(today, 1) };
  if (w === "depois" && next === "de" && words[i + 2] === "amanha")
    return { length: 3, value: addDaysToKey(today, 2) };

  const isNext = w === "proxima" || w === "proximo";
  const dayWord = isNext ? next : w;
  const weekday = weekdayIndex(dayWord);
  if (weekday !== undefined) {
    let length = isNext ? 2 : 1;
    if (words[i + length] === "feira") length++;
    return { length, value: nextWeekday(today, weekday, isNext) };
  }

  if (w === "dia" && /^\d{1,2}$/.test(next)) {
    const key = nextDayOfMonth(today, Number(next));
    return key ? { length: 2, value: key } : null;
  }

  const slash = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/.exec(w);
  if (slash) {
    const [, d, m, y] = slash;
    const year = y ? Number(y) : fromDateKey(today).getFullYear();
    let key = isValidKey(year, Number(m), Number(d));
    if (key && !y && key < today) key = isValidKey(year + 1, Number(m), Number(d));
    return key ? { length: 1, value: key } : null;
  }
  return null;
}

function timeValue(hour: number, minute: number): string | null {
  if (hour > 23 || minute > 59) return null;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function readTimeToken(word: string): string | null {
  const withH = /^(\d{1,2})h(\d{2})?$/.exec(word);
  if (withH) return timeValue(Number(withH[1]), Number(withH[2] ?? 0));
  const withColon = /^(\d{1,2}):(\d{2})$/.exec(word);
  if (withColon) return timeValue(Number(withColon[1]), Number(withColon[2]));
  return null;
}

function matchTime(words: readonly string[], raw: readonly string[], i: number): Match | null {
  const token = readTimeToken(words[i] ?? "");
  if (token) return { length: 1, value: token };
  // "às 15": only with the accent, so "as 3 camisas" stays a title.
  if (raw[i]?.toLowerCase() === "às" && /^\d{1,2}$/.test(words[i + 1] ?? "")) {
    const value = timeValue(Number(words[i + 1]), 0);
    return value ? { length: 2, value } : null;
  }
  return null;
}

function compact(name: string): string {
  return normalizeWord(name).replace(/[^\p{L}\p{N}]/gu, "");
}

function matchProject(word: string, projects: readonly CaptureProjectOption[]): string | null {
  if (!word.startsWith("#") || word.length < 2) return null;
  const wanted = compact(word.slice(1));
  if (!wanted) return null;
  const exact = projects.find((project) => compact(project.name) === wanted);
  if (exact) return exact.id;
  const prefixed = projects.filter((project) => compact(project.name).startsWith(wanted));
  return prefixed.length === 1 ? (prefixed[0]?.id ?? null) : null;
}

export function parseCapture(
  text: string,
  today: ISODate,
  projects: readonly CaptureProjectOption[],
): ParsedCapture {
  const raw = text.trim().split(/\s+/u).filter(Boolean);
  const words = raw.map(normalizeWord);
  const taken = new Array<boolean>(raw.length).fill(false);
  const result: Omit<ParsedCapture, "title"> = {};

  function take(start: number, length: number, leads: ReadonlySet<string>) {
    for (let k = start; k < start + length; k++) taken[k] = true;
    const before = start - 1;
    if (before >= 0 && !taken[before] && leads.has(words[before] ?? "")) taken[before] = true;
  }

  for (let i = 0; i < raw.length; i++) {
    if (taken[i]) continue;
    if (!result.dueDate) {
      const date = matchDate(words, i, today);
      if (date) {
        result.dueDate = date.value;
        take(i, date.length, DATE_LEADS);
        i += date.length - 1;
        continue;
      }
    }
    if (!result.dueTime) {
      const time = matchTime(words, raw, i);
      if (time) {
        result.dueTime = time.value;
        take(i, time.length, TIME_LEADS);
        i += time.length - 1;
        continue;
      }
    }
    if (!result.projectId) {
      const projectId = matchProject(raw[i] ?? "", projects);
      if (projectId) {
        result.projectId = projectId;
        take(i, 1, new Set());
        continue;
      }
    }
    if (!result.highPriority && (raw[i] === "!" || raw[i] === "!!")) {
      result.highPriority = true;
      take(i, 1, new Set());
    }
  }

  const title = raw.filter((_, k) => !taken[k]).join(" ");
  // Nothing left to name the task: keep the text as written, nothing read.
  if (!title) return { title: text.trim() };
  return { title, ...result };
}

const SHORT_WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"] as const;

/** "hoje", "amanhã" or "sex, 18 dez" for the line that says what was understood. */
export function formatCaptureDate(date: ISODate, today: ISODate): string {
  if (date === today) return "hoje";
  if (date === addDaysToKey(today, 1)) return "amanhã";
  const value = fromDateKey(date);
  const sameYear = value.getFullYear() === fromDateKey(today).getFullYear();
  const weekday = SHORT_WEEKDAYS[value.getDay()] ?? "";
  const rest = format(value, sameYear ? "d MMM" : "d MMM yyyy", { locale: ptBR }).replace(
    /\./g,
    "",
  );
  return `${weekday}, ${rest}`;
}
