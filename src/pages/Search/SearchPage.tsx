import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { SearchResultRow } from "../../components/search/SearchResultRow";
import { BackHeader } from "../../components/ui/BackHeader";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/Input";
import { Section } from "../../components/ui/Section";
import {
  useAreas,
  useEvents,
  useHabits,
  useNotes,
  useProjects,
  useTasks,
} from "../../data/hooks/useCollections";
import type { CalendarEvent, Habit, Project, Task } from "../../data/types";
import { localParts } from "../../domain/events";
import {
  buildSearchItems,
  foldText,
  highlightMatches,
  matchSnippet,
  searchItems,
  searchTerms,
  type SearchItem,
  type SearchKind,
  type TextPart,
} from "../../domain/search";
import { noteCardText, notePlainText } from "../../lib/noteText";
import {
  areaNames,
  formatEventTime,
  formatHabitSchedule,
  formatShortDate,
  formatWeekdayDate,
} from "../formatters";

/** Query parameter that keeps the search when coming back from a result. */
const QUERY_PARAM = "q";
/** Results shown per group before "Ver mais". */
const GROUP_PREVIEW = 5;

const GROUP_LABELS: Record<SearchKind, string> = {
  task: "Tarefas",
  note: "Notas",
  project: "Projetos",
  event: "Eventos",
  habit: "Hábitos",
};

const PATHS: Record<SearchKind, string> = {
  task: "/tarefas",
  note: "/notas",
  project: "/projetos",
  event: "/agenda",
  habit: "/habitos",
};

function plain(text: string): TextPart[] {
  return text ? [{ text, match: false }] : [];
}

function hasAllTerms(text: string, query: string): boolean {
  const folded = foldText(text);
  return searchTerms(query).every((term) => folded.includes(term));
}

/** "/busca": one field that finds tasks, notes, projects, events and habits. */
export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get(QUERY_PARAM) ?? "";
  const tasks = useTasks();
  const notes = useNotes();
  const projects = useProjects();
  const events = useEvents();
  const habits = useHabits();
  const areas = useAreas();
  const [expanded, setExpanded] = useState<ReadonlySet<SearchKind>>(new Set());

  const loaded = tasks && notes && projects && events && habits && areas;

  const noteTexts = useMemo(
    () =>
      new Map(
        (notes ?? []).map((note) => {
          const text = notePlainText(note);
          return [note.id, { text, card: noteCardText(note.title, text) }];
        }),
      ),
    [notes],
  );

  const items = useMemo(
    () =>
      buildSearchItems({
        tasks: tasks ?? [],
        notes: (notes ?? []).map((note) => ({
          id: note.id,
          title: noteTexts.get(note.id)?.card.title ?? note.title,
          text: noteTexts.get(note.id)?.text ?? "",
        })),
        projects: projects ?? [],
        events: events ?? [],
        habits: habits ?? [],
      }),
    [tasks, notes, noteTexts, projects, events, habits],
  );

  function setQuery(value: string) {
    setSearchParams(value ? { [QUERY_PARAM]: value } : {}, { replace: true });
    setExpanded(new Set());
  }

  function toggleGroup(kind: SearchKind) {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(kind)) next.delete(kind);
      else next.add(kind);
      return next;
    });
  }

  if (!loaded) return null;

  const taskById = new Map<string, Task>(tasks.map((task) => [task.id, task]));
  const projectById = new Map<string, Project>(projects.map((project) => [project.id, project]));
  const eventById = new Map<string, CalendarEvent>(events.map((event) => [event.id, event]));
  const habitById = new Map<string, Habit>(habits.map((habit) => [habit.id, habit]));
  const areaNameById = areaNames(areas);

  const groups = searchItems(items, query);
  const total = groups.reduce((sum, group) => sum + group.items.length, 0);
  const searching = searchTerms(query).length > 0;

  /** The line under a result: its context, or the text around the match when only the body has it. */
  function detailFor(item: SearchItem): TextPart[] {
    const bodyOnly = item.body && !hasAllTerms(item.title, query);
    const bodyMatch = bodyOnly ? highlightMatches(matchSnippet(item.body, query), query) : [];

    switch (item.kind) {
      case "task": {
        const task = taskById.get(item.id);
        if (!task) return [];
        if (bodyOnly) return bodyMatch;
        const project = task.projectId ? projectById.get(task.projectId) : undefined;
        const when = task.done
          ? "Concluída"
          : task.dueDate
            ? [formatShortDate(task.dueDate), task.dueTime].filter(Boolean).join(" ")
            : "";
        return plain([project?.name, when].filter(Boolean).join(" · "));
      }
      case "note": {
        const preview = noteTexts.get(item.id)?.card.preview ?? "";
        return highlightMatches(matchSnippet(preview, query), query);
      }
      case "project": {
        const project = projectById.get(item.id);
        if (!project) return [];
        if (bodyOnly) return bodyMatch;
        if (project.status === "archived") return plain("Arquivado");
        if (project.dueDate) return plain(`Prazo ${formatShortDate(project.dueDate)}`);
        return plain(areaNameById.get(project.area) ?? "");
      }
      case "event": {
        const event = eventById.get(item.id);
        if (!event) return [];
        const day = formatWeekdayDate(localParts(event.start).date);
        const parts = [
          day,
          event.allDay ? "" : formatEventTime(event),
          event.repeat ? "Repete" : "",
        ];
        return plain(parts.filter(Boolean).join(" · "));
      }
      case "habit": {
        const habit = habitById.get(item.id);
        return habit ? plain(formatHabitSchedule(habit.schedule)) : [];
      }
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-section">
      <header className="flex flex-col gap-3">
        <BackHeader backTo="/" title="Buscar" />
        <Input
          type="search"
          icon={Search}
          label="Buscar em tudo"
          hideLabel
          placeholder="Tarefas, notas, projetos, eventos…"
          value={query}
          onChange={setQuery}
          autoFocus
        />
      </header>

      {!searching ? (
        <EmptyState
          icon={Search}
          message="Busque por tarefas, notas, projetos, eventos e hábitos."
        />
      ) : total === 0 ? (
        <EmptyState icon={Search} message={`Nada encontrado para "${query.trim()}".`} />
      ) : (
        <>
          <p role="status" aria-live="polite" className="sr-only">
            {total === 1 ? "1 resultado" : `${total} resultados`}
          </p>
          {groups.map((group) => {
            const open = expanded.has(group.kind);
            const shown = open ? group.items : group.items.slice(0, GROUP_PREVIEW);
            return (
              <Section
                key={group.kind}
                label={GROUP_LABELS[group.kind]}
                count={group.items.length}
                action={
                  group.items.length > GROUP_PREVIEW && (
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.kind)}
                      className="min-h-touch px-2 -my-2 inline-flex items-center text-label text-accent-text hover:text-accent-pressed transition-colors cursor-pointer"
                    >
                      {open ? "Ver menos" : `Ver mais (${group.items.length})`}
                    </button>
                  )
                }
              >
                <ul className="flex flex-col gap-list">
                  {shown.map((item) => (
                    <li key={item.id}>
                      <SearchResultRow
                        to={`${PATHS[item.kind]}/${item.id}`}
                        title={highlightMatches(item.title, query)}
                        detail={detailFor(item)}
                        done={item.kind === "task" && Boolean(taskById.get(item.id)?.done)}
                      />
                    </li>
                  ))}
                </ul>
              </Section>
            );
          })}
        </>
      )}
    </div>
  );
}
