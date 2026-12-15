import { NotebookPen, Search } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { NoteCard } from "../../components/notes/NoteCard";
import { Chip } from "../../components/ui/Chip";
import { EmptyState } from "../../components/ui/EmptyState";
import { Fab } from "../../components/ui/Fab";
import { Input } from "../../components/ui/Input";
import { ScreenTitle } from "../../components/ui/ScreenTitle";
import type { Note, ProjectArea } from "../../data/types";
import { useAreas, useNotes, useProjects } from "../../data/hooks/useCollections";
import { notePlainText } from "../../lib/noteText";
import { areaNames, formatShortDate } from "../formatters";

type NoteAreaFilter = "all" | ProjectArea;

export function NotesPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [areaFilter, setAreaFilter] = useState<NoteAreaFilter>("all");

  const notes = useNotes();
  const projects = useProjects();
  const areas = useAreas();
  if (!notes || !projects || !areas) return null;

  const areaNameById = areaNames(areas);

  const projectById = new Map(projects.map((project) => [project.id, project]));
  const normalizedQuery = query.trim().toLowerCase();

  const textById = new Map(notes.map((note) => [note.id, notePlainText(note)]));
  const noteArea = (note: Note): ProjectArea => {
    const project = note.projectId ? projectById.get(note.projectId) : undefined;
    return project ? project.area : "pessoal";
  };

  const areaCounts = new Map<ProjectArea, number>();
  for (const note of notes) {
    const area = noteArea(note);
    areaCounts.set(area, (areaCounts.get(area) ?? 0) + 1);
  }

  const filteredNotes = [...notes]
    .filter((note) => {
      const area = noteArea(note);
      if (areaFilter !== "all" && area !== areaFilter) return false;
      if (!normalizedQuery) return true;
      return (
        note.title.toLowerCase().includes(normalizedQuery) ||
        (textById.get(note.id) ?? "").toLowerCase().includes(normalizedQuery)
      );
    })
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return Number(b.pinned) - Number(a.pinned);
      return b.updatedAt.localeCompare(a.updatedAt);
    });

  const hasFilter = Boolean(normalizedQuery) || areaFilter !== "all";

  return (
    <div className="flex flex-1 flex-col gap-section">
      <header className="flex flex-col gap-3">
        <ScreenTitle>Notas</ScreenTitle>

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
          role="tablist"
          aria-label="Filtrar notas por área"
          className="flex flex-wrap items-center gap-2"
        >
          <Chip
            role="tab"
            selected={areaFilter === "all"}
            count={notes.length}
            onClick={() => setAreaFilter("all")}
          >
            Todas
          </Chip>
          {areas.map((area) => (
            <Chip
              key={area.id}
              role="tab"
              selected={areaFilter === area.id}
              count={areaCounts.get(area.id) ?? 0}
              onClick={() => setAreaFilter(area.id)}
            >
              {area.name}
            </Chip>
          ))}
        </div>
      </header>

      {filteredNotes.length === 0 ? (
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
        <section aria-label="Lista de notas" className="flex flex-col gap-2">
          {filteredNotes.map((note) => {
            const project = note.projectId ? projectById.get(note.projectId) : undefined;
            return (
              <NoteCard
                key={note.id}
                to={`/notas/${note.id}`}
                title={note.title}
                preview={textById.get(note.id) ?? ""}
                projectLabel={project ? areaNameById.get(project.area) : undefined}
                dateLabel={formatShortDate(note.updatedAt)}
                pinned={note.pinned}
              />
            );
          })}
        </section>
      )}

      <Fab onClick={() => navigate("/notas/nova")} label="Criar nova nota" />
    </div>
  );
}
