import { useNavigate } from "react-router";
import { ProjectForm, type ProjectFormValues } from "../../components/projects/ProjectForm";
import { createProject } from "../../data/repositories/projectsRepo";
import { AREA_OPTIONS } from "../formatters";

export function ProjectNewPage() {
  const navigate = useNavigate();

  async function handleSubmit(values: ProjectFormValues) {
    const project = await createProject(values);
    navigate(`/projetos/${project.id}`, { replace: true });
  }

  return (
    <ProjectForm
      title="Novo projeto"
      closeTo="/projetos"
      closeLabel="Fechar"
      submitLabel="Criar projeto"
      areas={AREA_OPTIONS}
      onSubmit={handleSubmit}
    />
  );
}
