import { FolderKanban } from "lucide-react";
import { useState } from "react";
import { AreaGroup } from "../../components/projects/AreaGroup";
import { ProjectCard } from "../../components/projects/ProjectCard";
import { QuickCapture } from "../../components/tasks/QuickCapture";
import { Chip } from "../../components/ui/Chip";
import { EmptyState } from "../../components/ui/EmptyState";
import { Fab } from "../../components/ui/Fab";
import { ScreenTitle } from "../../components/ui/ScreenTitle";
import type { ProjectArea, ProjectStatus } from "../../data/types";
import { computeProgress } from "../../domain/progress";
import { useProjects, useTasks } from "../../data/hooks/useCollections";
import { addDaysToKey } from "../../lib/dates";
import { useToday } from "../../lib/useNow";
import { useQuickCaptureActions } from "../useQuickCaptureActions";
import { AREA_LABELS, AREA_ORDER, formatShortDate } from "../formatters";

type AreaFilter = "all" | ProjectArea;

export function ProjectsPage() {
  const [statusFilter, setStatusFilter] = useState<ProjectStatus>("active");
  const [areaFilter, setAreaFilter] = useState<AreaFilter>("all");
  const [captureOpen, setCaptureOpen] = useState(false);
  const today = useToday();
  const projects = useProjects();
  const tasks = useTasks();
  const capture = useQuickCaptureActions(projects ?? []);
  if (!projects || !tasks) return null;

  const filteredProjects = projects.filter((project) => {
    if (project.status !== statusFilter) return false;
    if (areaFilter !== "all" && project.area !== areaFilter) return false;
    return true;
  });

  const groups = AREA_ORDER.map((area) => ({
    area,
    label: AREA_LABELS[area],
    projects: filteredProjects.filter((project) => project.area === area),
  })).filter((group) => group.projects.length > 0);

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
          {AREA_ORDER.map((area) => (
            <Chip key={area} selected={areaFilter === area} onClick={() => setAreaFilter(area)}>
              {AREA_LABELS[area]}
            </Chip>
          ))}
        </div>
      </header>

      {groups.length === 0 ? (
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

      <Fab onClick={() => setCaptureOpen(true)} label="Adicionar item rápido" />

      <QuickCapture
        open={captureOpen}
        onClose={() => setCaptureOpen(false)}
        todayIso={today}
        tomorrowIso={addDaysToKey(today, 1)}
        {...capture}
      />
    </div>
  );
}
