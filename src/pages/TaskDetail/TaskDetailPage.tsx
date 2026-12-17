import { ListChecks } from "lucide-react";
import { useNavigate, useParams } from "react-router";
import { BackHeader } from "../../components/ui/BackHeader";
import { EmptyState } from "../../components/ui/EmptyState";
import { useAreas, useProjects, useTasks } from "../../data/hooks/useCollections";
import { useTask } from "../../data/hooks/useEntity";
import { subtasksOf } from "../../domain/subtasks";
import { SubtaskEditor } from "./SubtaskEditor";
import { TaskEditor } from "./TaskEditor";

export function TaskDetailPage() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const task = useTask(taskId);
  const tasks = useTasks();
  const projects = useProjects();
  const areas = useAreas();

  if (task === undefined || !tasks || !projects || !areas) return null;

  if (!task) {
    return (
      <div className="flex flex-1 flex-col gap-section">
        <BackHeader backTo="/" backLabel="Voltar para Hoje" />
        <EmptyState
          icon={ListChecks}
          message="Tarefa não encontrada."
          actionLabel="Voltar para Hoje"
          onAction={() => navigate("/")}
        />
      </div>
    );
  }

  if (task.parentId) {
    return (
      <SubtaskEditor
        key={task.id}
        task={task}
        parent={tasks.find((item) => item.id === task.parentId)}
      />
    );
  }

  return (
    <TaskEditor
      key={task.id}
      task={task}
      subtasks={subtasksOf(tasks, task.id)}
      projects={projects}
      areas={areas}
    />
  );
}
