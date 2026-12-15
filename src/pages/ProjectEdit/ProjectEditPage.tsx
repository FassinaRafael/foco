import { FolderKanban } from "lucide-react";
import { useNavigate, useParams } from "react-router";
import { ProjectForm, type ProjectFormValues } from "../../components/projects/ProjectForm";
import { BackHeader } from "../../components/ui/BackHeader";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { useProject } from "../../data/hooks/useEntity";
import { setProjectStatus, updateProject } from "../../data/repositories/projectsRepo";
import { AREA_OPTIONS } from "../formatters";

export function ProjectEditPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const project = useProject(projectId);

  if (project === undefined) return null;

  if (!project) {
    return (
      <div className="flex flex-1 flex-col gap-section">
        <BackHeader backTo="/projetos" backLabel="Voltar para Projetos" />
        <EmptyState
          icon={FolderKanban}
          message="Projeto não encontrado."
          actionLabel="Voltar para Projetos"
          onAction={() => navigate("/projetos")}
        />
      </div>
    );
  }

  const detailPath = `/projetos/${project.id}`;
  const archived = project.status === "archived";

  async function handleSubmit(values: ProjectFormValues) {
    if (!project) return;
    await updateProject(project.id, {
      name: values.name,
      area: values.area,
      dueDate: values.dueDate, // undefined removes the deadline
    });
    navigate(detailPath, { replace: true });
  }

  async function handleToggleArchived() {
    if (!project) return;
    await setProjectStatus(project.id, archived ? "active" : "archived");
    navigate(detailPath, { replace: true });
  }

  return (
    <ProjectForm
      key={project.id}
      title="Editar projeto"
      closeTo={detailPath}
      closeLabel="Cancelar edição"
      submitLabel="Salvar alterações"
      areas={AREA_OPTIONS}
      initialValues={{
        name: project.name,
        area: project.area,
        ...(project.dueDate ? { dueDate: project.dueDate } : {}),
      }}
      onSubmit={handleSubmit}
      footer={
        <Button variant="text" fullWidth onClick={() => void handleToggleArchived()}>
          {archived ? "Reativar projeto" : "Arquivar projeto"}
        </Button>
      }
    />
  );
}
