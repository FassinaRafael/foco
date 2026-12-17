import { useNavigate } from "react-router";
import type { QuickCaptureProps } from "../components/tasks/QuickCapture";
import { createHabit } from "../data/repositories/habitsRepo";
import { createNote } from "../data/repositories/notesRepo";
import { createTask } from "../data/repositories/tasksRepo";
import type { ID, Project } from "../data/types";

type CaptureHandlers = Pick<
  QuickCaptureProps,
  "onAddTask" | "onAddHabit" | "onAddNote" | "projects"
>;

/** Persists what QuickCapture creates. `fallbackProjectId` fills tasks and habits added inside a project. */
export function useQuickCaptureActions(
  projects: readonly Project[],
  fallbackProjectId?: ID,
): CaptureHandlers {
  const navigate = useNavigate();

  return {
    projects: projects
      .filter((project) => project.status === "active")
      .map((project) => ({ id: project.id, name: project.name })),
    onAddTask: (payload) =>
      createTask({
        ...payload,
        projectId: payload.projectId ?? fallbackProjectId,
        // A task captured with a time reminds at that time ("Lembrar" on the task changes it).
        remindBefore: payload.dueTime ? 0 : undefined,
      }),
    onAddHabit: (payload) =>
      createHabit({
        name: payload.name,
        schedule: { type: "daily" },
        projectId: fallbackProjectId,
      }),
    onAddNote: (payload) =>
      createNote({ title: payload.title, projectId: payload.projectId }).then((note) =>
        navigate(`/notas/${note.id}`),
      ),
  };
}
