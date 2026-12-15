import { useNavigate, useSearchParams } from "react-router";
import { HabitForm, type HabitFormValues } from "../../components/habits/HabitForm";
import { useProjects } from "../../data/hooks/useCollections";
import { createHabit } from "../../data/repositories/habitsRepo";

export function HabitNewPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const projects = useProjects();
  if (!projects) return null;

  const activeProjects = projects.filter((project) => project.status === "active");
  // Opened from a project ("?projeto=<id>"): the habit starts in it.
  const fromProject = activeProjects.find((project) => project.id === searchParams.get("projeto"));
  const closeTo = fromProject ? `/projetos/${fromProject.id}` : "/habitos";

  async function handleSubmit(values: HabitFormValues) {
    const habit = await createHabit(values);
    navigate(`/habitos/${habit.id}`, { replace: true });
  }

  return (
    <HabitForm
      title="Novo hábito"
      closeTo={closeTo}
      closeLabel="Fechar"
      submitLabel="Salvar hábito"
      projects={activeProjects.map((project) => ({ id: project.id, name: project.name }))}
      defaultProjectId={fromProject?.id}
      onSubmit={handleSubmit}
    />
  );
}
