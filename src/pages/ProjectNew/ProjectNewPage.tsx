import { useNavigate } from "react-router";
import { ProjectForm, type ProjectFormValues } from "../../components/projects/ProjectForm";
import { createProject } from "../../data/repositories/projectsRepo";
import { useAreas } from "../../data/hooks/useCollections";
import { createArea } from "../../data/repositories/areasRepo";

export function ProjectNewPage() {
  const navigate = useNavigate();
  const areas = useAreas();
  if (!areas) return null;

  async function handleSubmit(values: ProjectFormValues) {
    const project = await createProject(values);
    navigate(`/projetos/${project.id}`, { replace: true });
  }

  async function handleCreateArea(name: string) {
    const area = await createArea(name);
    return area.id;
  }

  return (
    <ProjectForm
      title="Novo projeto"
      closeTo="/projetos"
      closeLabel="Fechar"
      submitLabel="Criar projeto"
      areas={areas.map((area) => ({ value: area.id, label: area.name }))}
      onCreateArea={handleCreateArea}
      onSubmit={handleSubmit}
    />
  );
}
