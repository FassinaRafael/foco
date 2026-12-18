import { Briefcase, FolderKanban, GraduationCap, User, type LucideIcon } from "lucide-react";
import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { AreaGroup } from "../../components/projects/AreaGroup";
import { ProjectCard } from "../../components/projects/ProjectCard";
import { Chip } from "../../components/ui/Chip";
import { EmptyState } from "../../components/ui/EmptyState";
import { Fab } from "../../components/ui/Fab";
import { ScreenTitle } from "../../components/ui/ScreenTitle";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import type { ProjectStatus } from "../../data/types";
import {
  compareProjects,
  countOverdueTasks,
  nextProjectTask,
  projectProgress,
  topLevelTasksByProject,
} from "../../domain/projectView";
import { useAreas, useProjects, useTasks } from "../../data/hooks/useCollections";
import { useToday } from "../../lib/useNow";
import { projectDeadline } from "../../domain/projectDeadline";
import { PROJECT_DEADLINE_TONE, formatOverdueCount, formatRelativeDue } from "../formatters";
import {
  formatProjectsSearch,
  parseProjectsFilters,
  rememberProjectsSearch,
  type ProjectsFilters,
} from "./projectsUrl";

const AREA_ICONS: Record<string, LucideIcon> = {
  faculdade: GraduationCap,
  estagio: Briefcase,
  pessoal: User,
};

function getAreaIcon(areaId: string): LucideIcon {
  return AREA_ICONS[areaId] ?? FolderKanban;
}

export function ProjectsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const today = useToday();
  const projects = useProjects();
  const tasks = useTasks();
  const areas = useAreas();
  const search = searchParams.toString();

  // The back arrow of a project returns to the list as it was left.
  useEffect(() => {
    rememberProjectsSearch(search ? `?${search}` : "");
  }, [search]);

  if (!projects || !tasks || !areas) return null;

  const parsed = parseProjectsFilters(searchParams);
  const filters: ProjectsFilters = {
    status: parsed.status,
    // An area that no longer exists reads as every area.
    area: areas.some((area) => area.id === parsed.area) ? parsed.area : "all",
  };

  function setFilters(next: ProjectsFilters) {
    // Filters replace the entry: the back button leaves Projetos instead of undoing taps.
    setSearchParams(new URLSearchParams(formatProjectsSearch(next)), { replace: true });
  }

  const statusProjects = projects.filter((project) => project.status === filters.status);
  const filteredProjects = statusProjects.filter(
    (project) => filters.area === "all" || project.area === filters.area,
  );
  const areaCounts = new Map<string, number>();
  for (const project of statusProjects) {
    areaCounts.set(project.area, (areaCounts.get(project.area) ?? 0) + 1);
  }
  // Areas without projects here stay out, unless chosen (so it can be cleared).
  const chipAreas = areas.filter(
    (area) => (areaCounts.get(area.id) ?? 0) > 0 || area.id === filters.area,
  );
  const showAreaChips = chipAreas.length > 1 || filters.area !== "all";
  const tasksByProject = topLevelTasksByProject(tasks);

  const groups = areas
    .map((area) => ({
      area: area.id,
      label: area.name,
      projects: filteredProjects
        .filter((project) => project.area === area.id)
        .sort(compareProjects),
    }))
    .filter((group) => group.projects.length > 0);

  const archivedTab = filters.status === "archived";

  return (
    <div className="flex flex-1 flex-col gap-section">
      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <ScreenTitle>Projetos</ScreenTitle>
          {projects.length > 0 && (
            <SegmentedControl<ProjectStatus>
              role="tablist"
              ariaLabel="Status dos projetos"
              value={filters.status}
              onChange={(status) => setFilters({ status, area: filters.area })}
              options={[
                { value: "active", label: "Ativos" },
                { value: "archived", label: "Arquivados" },
              ]}
              className="shrink-0"
            />
          )}
        </div>

        {projects.length > 0 && showAreaChips && (
          <div className="flex flex-wrap items-center gap-2" aria-label="Filtrar por área">
            <Chip
              selected={filters.area === "all"}
              count={statusProjects.length}
              onClick={() => setFilters({ status: filters.status, area: "all" })}
            >
              Todos
            </Chip>
            {chipAreas.map((area) => (
              <Chip
                key={area.id}
                selected={filters.area === area.id}
                count={areaCounts.get(area.id) ?? 0}
                onClick={() => setFilters({ status: filters.status, area: area.id })}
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
        statusProjects.length > 0 ? (
          <EmptyState
            icon={FolderKanban}
            message="Nenhum projeto nesta área."
            actionLabel="Ver todas as áreas"
            onAction={() => setFilters({ status: filters.status, area: "all" })}
          />
        ) : archivedTab ? (
          <EmptyState
            icon={FolderKanban}
            message="Nenhum projeto arquivado."
            actionLabel="Ver ativos"
            onAction={() => setFilters({ status: "active", area: "all" })}
          />
        ) : (
          <EmptyState
            icon={FolderKanban}
            message="Nenhum projeto ativo."
            actionLabel="Criar projeto"
            onAction={() => navigate("/projetos/novo")}
          />
        )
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
                const projectTasks = tasksByProject.get(project.id) ?? [];
                const progress = projectProgress(projectTasks);
                const nextTask = nextProjectTask(projectTasks);
                const overdue = archivedTab ? 0 : countOverdueTasks(projectTasks, today);

                const deadline = projectDeadline(project, progress, today);
                // In Arquivados every card is archived: no tag says so again.
                const dueLabel =
                  deadline === "delivered"
                    ? "Entregue"
                    : project.dueDate && (deadline === "urgent" || deadline === "upcoming")
                      ? formatRelativeDue(project.dueDate, today)
                      : undefined;

                return (
                  <ProjectCard
                    key={project.id}
                    id={project.id}
                    to={`/projetos/${project.id}`}
                    name={project.name}
                    icon={project.icon}
                    percent={progress.percent}
                    progressText={`${progress.done} de ${progress.total} ${progress.total === 1 ? "tarefa" : "tarefas"}`}
                    compactProgressText={`${progress.done}/${progress.total}`}
                    nextTaskLabel={nextTask?.title}
                    segments={{ done: progress.done, total: progress.total }}
                    dueLabel={dueLabel}
                    dueTone={PROJECT_DEADLINE_TONE[deadline]}
                    overdueLabel={overdue > 0 ? formatOverdueCount(overdue) : undefined}
                    empty={progress.total === 0}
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
