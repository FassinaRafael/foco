import { FolderKanban } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { AreaGroup } from "../../components/projects/AreaGroup";
import { ProjectCard } from "../../components/projects/ProjectCard";
import { Chip } from "../../components/ui/Chip";
import { EmptyState } from "../../components/ui/EmptyState";
import { Fab } from "../../components/ui/Fab";
import { ScreenTitle } from "../../components/ui/ScreenTitle";
import type { ProjectArea, ProjectStatus } from "../../data/types";
import { computeProgress } from "../../domain/progress";
import { useAreas, useProjects, useTasks } from "../../data/hooks/useCollections";
import { useToday } from "../../lib/useNow";
import { formatShortDate } from "../formatters";

type AreaFilter = "all" | ProjectArea;

export function ProjectsPage() {
  const [statusFilter, setStatusFilter] = useState<ProjectStatus>("active");
  const [areaFilter, setAreaFilter] = useState<AreaFilter>("all");
  const navigate = useNavigate();
  const today = useToday();
  const projects = useProjects();
  const tasks = useTasks();
  const areas = useAreas();
  if (!projects || !tasks || !areas) return null;

  const filteredProjects = projects.filter((project) => {
    if (project.status !== statusFilter) return false;
    if (areaFilter !== "all" && project.area !== areaFilter) return false;
    return true;
  });

  const groups = areas
    .map((area) => ({
      area: area.id,
      label: area.name,
      projects: filteredProjects.filter((project) => project.area === area.id),
    }))
    .filter((group) => group.projects.length > 0);

  return (
    <div className="flex flex-1 flex-col gap-section">
      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <ScreenTitle>Projetos</ScreenTitle>
          <div
            role="tablist"
            aria-label="Status dos projetos"
            className="flex items-center gap-1 shrink-0"
          >
            <Chip
              role="tab"
              selected={statusFilter === "active"}
              onClick={() => setStatusFilter("active")}
            >
              Ativos
            </Chip>
            <Chip
              role="tab"
              selected={statusFilter === "archived"}
              onClick={() => setStatusFilter("archived")}
            >
              Arquivados
            </Chip>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2" aria-label="Filtrar por área">
          <Chip selected={areaFilter === "all"} onClick={() => setAreaFilter("all")}>
            Todos
          </Chip>
          {areas.map((area) => (
            <Chip
              key={area.id}
              selected={areaFilter === area.id}
              onClick={() => setAreaFilter(area.id)}
            >
              {area.name}
            </Chip>
          ))}
        </div>
      </header>

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          message="Nenhum projeto ainda."
          actionLabel="Criar projeto"
          onAction={() => navigate("/projetos/novo")}
        />
      ) : groups.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          message="Nenhum projeto encontrado neste filtro."
          actionLabel="Limpar filtros"
          onAction={() => {
            setStatusFilter("active");
            setAreaFilter("all");
          }}
        />
      ) : (
        <div className="flex flex-col gap-section">
          {groups.map((group) => (
            <AreaGroup key={group.area} label={group.label}>
              {group.projects.map((project) => {
                const projectTasks = tasks.filter((task) => task.projectId === project.id);
                const progress = computeProgress(projectTasks);

                let dueLabel: string | undefined;
                let dueTone: "neutral" | "urgent" = "neutral";

                if (project.status === "archived") {
                  dueLabel = "Arquivado";
                } else if (project.dueDate) {
                  if (project.dueDate < today) {
                    dueLabel = "atrasado";
                    dueTone = "urgent";
                  } else if (project.dueDate === today) {
                    dueLabel = "vence hoje";
                    dueTone = "urgent";
                  } else {
                    dueLabel = formatShortDate(project.dueDate);
                  }
                }

                return (
                  <ProjectCard
                    key={project.id}
                    to={`/projetos/${project.id}`}
                    name={project.name}
                    percent={progress.percent}
                    progressText={`${progress.done} de ${progress.total} tarefas`}
                    dueLabel={dueLabel}
                    dueTone={dueTone}
                  />
                );
              })}
            </AreaGroup>
          ))}
        </div>
      )}

      <Fab onClick={() => navigate("/projetos/novo")} label="Novo projeto" />
    </div>
  );
}
