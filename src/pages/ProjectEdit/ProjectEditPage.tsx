import { FolderKanban } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { useToast } from "../../app/toastContext";
import {
  DeleteProjectSheet,
  type DeleteProjectChoice,
} from "../../components/projects/DeleteProjectSheet";
import { ProjectForm, type ProjectFormValues } from "../../components/projects/ProjectForm";
import { BackHeader } from "../../components/ui/BackHeader";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { useProject } from "../../data/hooks/useEntity";
import {
  deleteProject,
  duplicateProject,
  restoreProject,
  setProjectSections,
  setProjectStatus,
  updateProject,
} from "../../data/repositories/projectsRepo";
import { useAreas, useTasks } from "../../data/hooks/useCollections";
import { useOwnerAttachments } from "../../data/hooks/useAttachments";
import { createArea } from "../../data/repositories/areasRepo";
import { projectsListPath } from "../Projects/projectsUrl";

export function ProjectEditPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const showToast = useToast();
  const project = useProject(projectId);
  const areas = useAreas();
  const tasks = useTasks();
  const projectFiles = useOwnerAttachments({ projectId: projectId ?? "" });
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (project === undefined || !areas || !tasks) return null;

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
  const taskCount = tasks.filter((task) => task.projectId === project.id).length;

  async function handleSubmit(values: ProjectFormValues) {
    if (!project) return;
    await updateProject(project.id, {
      name: values.name,
      area: values.area,
      dueDate: values.dueDate, // undefined removes the deadline
      description: values.description, // undefined removes it
      icon: values.icon,
    });
    await setProjectSections(project.id, values.sections);
    navigate(detailPath, { replace: true });
  }

  async function handleToggleArchived() {
    if (!project) return;
    await setProjectStatus(project.id, archived ? "active" : "archived");
    navigate(detailPath, { replace: true });
  }

  async function handleDuplicate() {
    if (!project) return;
    try {
      const copy = await duplicateProject(project.id);
      if (!copy) return;
      navigate(`/projetos/${copy.id}`, { replace: true });
      showToast({ message: "Projeto duplicado, com as tarefas abertas e sem datas." });
    } catch {
      showToast({ message: "Não foi possível duplicar o projeto." });
    }
  }

  async function handleDelete(choice: DeleteProjectChoice) {
    if (!project) return;
    setDeleteOpen(false);
    let snapshot;
    try {
      snapshot = await deleteProject(project.id, choice);
    } catch {
      showToast({ message: "Não foi possível excluir o projeto." });
      return;
    }
    if (!snapshot) return;
    const deleted = snapshot;
    navigate(projectsListPath(), { replace: true });
    showToast({
      message: "Projeto excluído.",
      actionLabel: "Desfazer",
      undoneMessage: "Projeto de volta",
      onAction: async () => {
        try {
          await restoreProject(deleted);
        } catch {
          showToast({ message: "Não foi possível desfazer." });
        }
      },
    });
  }

  async function handleCreateArea(name: string) {
    const area = await createArea(name);
    return area.id;
  }

  return (
    <>
      <ProjectForm
        key={project.id}
        title="Editar projeto"
        closeTo={detailPath}
        closeLabel="Cancelar edição"
        submitLabel="Salvar alterações"
        areas={areas.map((area) => ({ value: area.id, label: area.name }))}
        onCreateArea={handleCreateArea}
        initialValues={{
          name: project.name,
          area: project.area,
          sections: project.sections ?? [],
          ...(project.dueDate ? { dueDate: project.dueDate } : {}),
          ...(project.description ? { description: project.description } : {}),
          ...(project.icon ? { icon: project.icon } : {}),
        }}
        onSubmit={handleSubmit}
        footer={
          <>
            <Button variant="text" fullWidth onClick={() => void handleDuplicate()}>
              Duplicar projeto
            </Button>
            <Button variant="text" fullWidth onClick={() => void handleToggleArchived()}>
              {archived ? "Reativar projeto" : "Arquivar projeto"}
            </Button>
            <Button variant="danger-text" fullWidth onClick={() => setDeleteOpen(true)}>
              Excluir projeto
            </Button>
          </>
        }
      />
      <DeleteProjectSheet
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        projectName={project.name}
        taskCount={taskCount}
        fileCount={projectFiles?.length ?? 0}
        onDelete={(choice) => void handleDelete(choice)}
      />
    </>
  );
}
