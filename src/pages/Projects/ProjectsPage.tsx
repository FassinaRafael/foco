import { Briefcase, FolderKanban, GraduationCap, User, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { AreaGroup } from "../../components/projects/AreaGroup";
import { ProjectCard } from "../../components/projects/ProjectCard";
import { Chip } from "../../components/ui/Chip";
import { EmptyState } from "../../components/ui/EmptyState";
import { Fab } from "../../components/ui/Fab";
import { ScreenTitle } from "../../components/ui/ScreenTitle";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import type { ProjectArea, ProjectStatus } from "../../data/types";
import { computeProgress } from "../../domain/progress";
import { useAreas, useProjects, useTasks } from "../../data/hooks/useCollections";
import { useToday } from "../../lib/useNow";
import { isProjectDelivered, projectDeadline } from "../../domain/projectDeadline";
import { PROJECT_DEADLINE_TONE, formatRelativeDue } from "../formatters";

type AreaFilter = "all" | ProjectArea;

const AREA_ICONS: Record<string, LucideIcon> = {
  faculdade: GraduationCap,
  estagio: Briefcase,
  pessoal: User,
};

function getAreaIcon(areaId: string): LucideIcon {
  return AREA_ICONS[areaId] ?? FolderKanban;
}

export function ProjectsPage() {
  const [statusFilter, setStatusFilter] = useState<ProjectStatus>("active");
  const [areaFilter, setAreaFilter] = useState<AreaFilter>("all");
  const navigate = useNavigate();
  const today = useToday();
  const projects = useProjects();
  const tasks = useTasks();
  const areas = useAreas();
  if (!projects || !tasks || !areas) return null;

  const statusProjects = projects.filter((project) => project.status === statusFilter);
  const filteredProjects = statusProjects.filter((project) => {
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
          {projects.length > 0 && (
            <SegmentedControl
              role="tablist"
              ariaLabel="Status dos projetos"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: "active", label: "Ativos" },
                { value: "archived", label: "Arquivados" },
              ]}
              className="shrink-0"
            />
          )}
        </div>

        {projects.length > 0 && (
          <div className="flex flex-wrap items-center gap-2" aria-label="Filtrar por área">
            <Chip
              selected={areaFilter === "all"}
              count={statusProjects.length}
              onClick={() => setAreaFilter("all")}
            >
              Todos
            </Chip>
            {areas.map((area) => (
              <Chip
                key={area.id}
                selected={areaFilter === area.id}
                count={statusProjects.filter((project) => project.area === area.id).length}
                onClick={() => setAreaFilter(area.id)}
              >
                {area.name}
              </Chip>
            ))}
          </div>
        )}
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
            <AreaGroup
              key={group.area}
              label={group.label}
              icon={getAreaIcon(group.area)}
              count={group.projects.length}
            >
              {group.projects.map((project) => {
                const projectTasks = tasks.filter((task) => task.projectId === project.id);
                const progress = computeProgress(projectTasks);
                const nextTask = projectTasks.find((task) => !task.done && !task.parentId);

                const deadline = projectDeadline(project, progress, today);
                const dueLabel =
                  deadline === "archived"
                    ? "Arquivado"
                    : deadline === "delivered"
                      ? "Entregue"
                      : project.dueDate && deadline !== "none"
                        ? formatRelativeDue(project.dueDate, today)
                        : undefined;

                return (
                  <ProjectCard
                    key={project.id}
                    to={`/projetos/${project.id}`}
                    name={project.name}
                    percent={progress.percent}
                    progressText={`${progress.done} de ${progress.total} ${progress.total === 1 ? "tarefa" : "tarefas"}`}
                    compactProgressText={`${progress.done}/${progress.total}`}
                    nextTaskLabel={nextTask?.title}
                    segments={{ done: progress.done, total: progress.total }}
                    dueLabel={dueLabel}
                    dueTone={PROJECT_DEADLINE_TONE[deadline]}
                    delivered={isProjectDelivered(progress)}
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
