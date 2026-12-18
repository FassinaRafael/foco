import { ChevronRight, NotebookPen, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { NoteCard } from "../../components/notes/NoteCard";
import { Chip } from "../../components/ui/Chip";
import { EmptyState } from "../../components/ui/EmptyState";
import { Fab } from "../../components/ui/Fab";
import { Input } from "../../components/ui/Input";
import { ScreenTitle } from "../../components/ui/ScreenTitle";
import { Section } from "../../components/ui/Section";
import { groupNotesByRecency, type NoteGroupKey } from "../../domain/notes";
import type { Note, ProjectArea } from "../../data/types";
import { useAreas, useNotes, useProjects, useTrashedNotes } from "../../data/hooks/useCollections";
import { useAttachments } from "../../data/hooks/useAttachments";
import { countNoteAttachments } from "../../domain/attachments";
import {
  noteCardText,
  noteChecklistProgress,
  notePlainText,
  noteSnippet,
} from "../../lib/noteText";
import { useToday } from "../../lib/useNow";
import { formatNoteCardDate } from "../formatters";

const NO_PROJECT_FILTER = "__none__";
const DAY_NOTE_FILTER = "__day__";

const GROUP_LABELS: Record<NoteGroupKey, string> = {
  pinned: "Fixadas",
  today: "Hoje",
  last7: "Últimos 7 dias",
  last30: "Últimos 30 dias",
  older: "Mais antigas",
};
type NoteGroupId = typeof NO_PROJECT_FILTER | typeof DAY_NOTE_FILTER | ProjectArea;
type NoteAreaFilter = "all" | NoteGroupId;

export function NotesPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [areaFilter, setAreaFilter] = useState<NoteAreaFilter>("all");
  const today = useToday();

  const notes = useNotes();
  const projects = useProjects();
  const areas = useAreas();
  const trashed = useTrashedNotes();
  const attachments = useAttachments();
  if (!notes || !projects || !areas) return null;
  const trashCount = trashed?.length ?? 0;
  const fileCounts = countNoteAttachments(attachments ?? []);

  const areaIds = new Set(areas.map((area) => area.id));
  const projectById = new Map(projects.map((project) => [project.id, project]));
  const normalizedQuery = query.trim().toLowerCase();

  const textById = new Map(notes.map((note) => [note.id, notePlainText(note)]));
  const noteGroup = (note: Note): NoteGroupId => {
    // Day notes have their own chip ("Do dia"), not "Sem projeto".
    if (note.day) return DAY_NOTE_FILTER;
    const project = note.projectId ? projectById.get(note.projectId) : undefined;
    return project && areaIds.has(project.area) ? project.area : NO_PROJECT_FILTER;
  };

  const groupCounts = new Map<NoteGroupId, number>();
  for (const note of notes) {
    const group = noteGroup(note);
    groupCounts.set(group, (groupCounts.get(group) ?? 0) + 1);
  }
  const unassignedCount = groupCounts.get(NO_PROJECT_FILTER) ?? 0;
  const dayNoteCount = groupCounts.get(DAY_NOTE_FILTER) ?? 0;

  const activeFilter: NoteAreaFilter =
    areaFilter === "all" ||
    (areaFilter === NO_PROJECT_FILTER && unassignedCount > 0) ||
    (areaFilter === DAY_NOTE_FILTER && dayNoteCount > 0) ||
    areaIds.has(areaFilter)
      ? areaFilter
      : "all";

  const filteredNotes = notes.filter((note) => {
    const group = noteGroup(note);
    if (activeFilter !== "all" && group !== activeFilter) return false;
    if (!normalizedQuery) return true;
    const projectName = note.projectId ? (projectById.get(note.projectId)?.name ?? "") : "";
    return (
      note.title.toLowerCase().includes(normalizedQuery) ||
      (textById.get(note.id) ?? "").toLowerCase().includes(normalizedQuery) ||
      projectName.toLowerCase().includes(normalizedQuery)
    );
  });
  const groups = groupNotesByRecency(filteredNotes, today);

  const hasFilter = Boolean(normalizedQuery) || activeFilter !== "all";

  return (
    <div className="flex flex-1 flex-col gap-section">
      <header className="flex flex-col gap-3">
        <ScreenTitle>Notas</ScreenTitle>

        {notes.length > 0 && (
          <>
            <Input
              type="search"
              icon={Search}
              label="Buscar notas"
              hideLabel
              placeholder="Buscar notas"
              value={query}
              onChange={setQuery}
            />

            <div
              role="group"
              aria-label="Filtrar notas por área"
              className="flex flex-wrap items-center gap-2"
            >
              <Chip
                selected={activeFilter === "all"}
                count={notes.length}
                onClick={() => setAreaFilter("all")}
              >
                Todas
              </Chip>
              {dayNoteCount > 0 && (
                <Chip
                  selected={activeFilter === DAY_NOTE_FILTER}
                  count={dayNoteCount}
                  onClick={() => setAreaFilter(DAY_NOTE_FILTER)}
                >
                  Do dia
                </Chip>
              )}
              {areas
                .filter((area) => (groupCounts.get(area.id) ?? 0) > 0 || activeFilter === area.id)
                .map((area) => (
                  <Chip
                    key={area.id}
                    selected={activeFilter === area.id}
                    count={groupCounts.get(area.id) ?? 0}
                    onClick={() => setAreaFilter(area.id)}
                  >
                    {area.name}
                  </Chip>
                ))}
              {unassignedCount > 0 && (
                <Chip
                  selected={activeFilter === NO_PROJECT_FILTER}
                  count={unassignedCount}
                  onClick={() => setAreaFilter(NO_PROJECT_FILTER)}
                >
                  Sem projeto
                </Chip>
              )}
            </div>
          </>
        )}
      </header>

      {notes.length === 0 ? (
        <EmptyState
          icon={NotebookPen}
          message="Nenhuma nota ainda."
          actionLabel="Criar nota"
          onAction={() => navigate("/notas/nova")}
        />
      ) : filteredNotes.length === 0 ? (
        <EmptyState
          icon={NotebookPen}
          message="Nenhuma nota encontrada."
          actionLabel={hasFilter ? "Limpar filtros" : "Criar nota"}
          onAction={() => {
            if (hasFilter) {
              setQuery("");
              setAreaFilter("all");
            } else {
              navigate("/notas/nova");
            }
          }}
        />
      ) : (
        <div className="flex flex-col gap-section">
          {groups.map((group) => (
            <Section key={group.key} label={GROUP_LABELS[group.key]} count={group.notes.length}>
              {group.notes.map((note) => {
                const project = note.projectId ? projectById.get(note.projectId) : undefined;
                const card = noteCardText(note.title, textById.get(note.id) ?? "");
                return (
                  <NoteCard
                    key={note.id}
                    id={note.id}
                    to={`/notas/${note.id}`}
                    title={card.title}
                    preview={
                      normalizedQuery ? noteSnippet(card.preview, normalizedQuery) : card.preview
                    }
                    projectLabel={project?.name}
                    dayNote={Boolean(note.day)}
                    dateLabel={formatNoteCardDate(note.updatedAt, today)}
                    checklist={noteChecklistProgress(note)}
                    attachments={fileCounts.get(note.id)}
                    highlight={normalizedQuery}
                  />
                );
              })}
            </Section>
          ))}
        </div>
      )}

      {trashCount > 0 && (
        <Link
          to="/notas/lixeira"
          aria-label={`Lixeira, ${trashCount} ${trashCount === 1 ? "nota" : "notas"}`}
          className="min-h-touch flex items-center justify-between gap-2 rounded-card bg-surface px-3 shadow-hairline text-label text-secondary hover:text-primary transition-colors"
        >
          <span className="inline-flex items-center gap-2">
            <Trash2 size={16} strokeWidth={1.75} aria-hidden="true" />
            Lixeira · {trashCount} {trashCount === 1 ? "nota" : "notas"}
          </span>
          <ChevronRight size={16} strokeWidth={1.75} aria-hidden="true" />
        </Link>
      )}

      <Fab onClick={() => navigate("/notas/nova")} label="Criar nova nota" />
    </div>
  );
}
