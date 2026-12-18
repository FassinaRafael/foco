import { Repeat } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { HabitForm, type HabitFormValues } from "../../components/habits/HabitForm";
import { BackHeader } from "../../components/ui/BackHeader";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { useProjects } from "../../data/hooks/useCollections";
import { useHabit } from "../../data/hooks/useEntity";
import { deleteHabit, restoreHabit, updateHabit } from "../../data/repositories/habitsRepo";
import { useToast } from "../../app/toastContext";

export function HabitEditPage() {
  const { habitId } = useParams();
  const navigate = useNavigate();
  const habit = useHabit(habitId);
  const projects = useProjects();
  const showToast = useToast();
  const [busy, setBusy] = useState(false);

  if (habit === undefined || !projects) return null;

  if (!habit) {
    return (
      <div className="flex flex-1 flex-col gap-section">
        <BackHeader backTo="/habitos" backLabel="Voltar para Hábitos" />
        <EmptyState
          icon={Repeat}
          message="Hábito não encontrado."
          actionLabel="Voltar para Hábitos"
          onAction={() => navigate("/habitos")}
        />
      </div>
    );
  }

  const detailPath = `/habitos/${habit.id}`;

  async function handleSubmit(values: HabitFormValues) {
    if (!habit || busy) return;
    setBusy(true);
    try {
      await updateHabit(habit.id, {
        name: values.name,
        schedule: values.schedule,
        reminderTime: values.reminderTime, // undefined removes the reminder
        goal: values.goal, // undefined turns counting off
        projectId: values.projectId, // undefined removes the project
      });
      navigate(detailPath, { replace: true });
    } finally {
      setBusy(false);
    }
  }

  async function handleArchive() {
    if (!habit || busy) return;
    setBusy(true);
    try {
      await updateHabit(habit.id, { archived: true });
      navigate(detailPath, { replace: true });
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!habit || busy) return;
    setBusy(true);
    try {
      const snapshot = await deleteHabit(habit.id);
      if (snapshot) {
        showToast({
          message: "Hábito excluído.",
          actionLabel: "Desfazer",
          undoneMessage: "Hábito de volta",
          onAction: async () => {
            try {
              await restoreHabit(snapshot);
            } catch {
              showToast({ message: "Não foi possível desfazer." });
            }
          },
        });
      }
      // The detail page of a deleted habit no longer exists: go to the list.
      navigate("/habitos", { replace: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <HabitForm
      key={habit.id}
      title="Editar hábito"
      closeTo={detailPath}
      closeLabel="Cancelar edição"
      submitLabel="Salvar alterações"
      initialValues={{
        name: habit.name,
        schedule: habit.schedule,
        ...(habit.reminderTime ? { reminderTime: habit.reminderTime } : {}),
        ...(habit.goal ? { goal: habit.goal } : {}),
        ...(habit.projectId ? { projectId: habit.projectId } : {}),
      }}
      // Active projects, plus the current one even if it was archived since.
      projects={projects
        .filter((project) => project.status === "active" || project.id === habit.projectId)
        .map((project) => ({ id: project.id, name: project.name }))}
      onSubmit={handleSubmit}
      footer={
        <>
          {!habit.archived && (
            <Button variant="text" fullWidth disabled={busy} onClick={() => void handleArchive()}>
              Arquivar hábito
            </Button>
          )}
          <Button
            variant="danger-text"
            fullWidth
            disabled={busy}
            onClick={() => void handleDelete()}
          >
            Excluir hábito
          </Button>
        </>
      }
    />
  );
}
