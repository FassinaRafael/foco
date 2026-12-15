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
    onAddTask: (payload) => {
      void createTask({ ...payload, projectId: payload.projectId ?? fallbackProjectId });
    },
    onAddHabit: (payload) => {
      void createHabit({
        name: payload.name,
        schedule: { type: "daily" },
        projectId: fallbackProjectId,
      });
    },
    onAddNote: (payload) => {
      void createNote({ title: payload.title, projectId: payload.projectId }).then((note) =>
        navigate(`/notas/${note.id}`),
      );
    },
  };
}
