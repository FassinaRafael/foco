import { useNavigate } from "react-router";
import { HabitForm, type HabitFormValues } from "../../components/habits/HabitForm";
import { createHabit } from "../../data/repositories/habitsRepo";

export function HabitNewPage() {
  const navigate = useNavigate();

  async function handleSubmit(values: HabitFormValues) {
    const habit = await createHabit(values);
    navigate(`/habitos/${habit.id}`, { replace: true });
  }

  return (
    <HabitForm
      title="Novo hábito"
      closeTo="/habitos"
      closeLabel="Fechar"
      submitLabel="Salvar hábito"
      onSubmit={handleSubmit}
    />
  );
}
