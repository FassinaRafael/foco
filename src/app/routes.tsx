import type { RouteObject } from "react-router";
import { RootLayout } from "./RootLayout";
import { TodayPage } from "../pages/Today/TodayPage";
import { ProjectsPage } from "../pages/Projects/ProjectsPage";
import { ProjectDetailPage } from "../pages/ProjectDetail/ProjectDetailPage";
import { ProjectNewPage } from "../pages/ProjectNew/ProjectNewPage";
import { ProjectEditPage } from "../pages/ProjectEdit/ProjectEditPage";
import { NotesPage } from "../pages/Notes/NotesPage";
import { NotesTrashPage } from "../pages/NotesTrash/NotesTrashPage";
import { HabitsPage } from "../pages/Habits/HabitsPage";
import { HabitNewPage } from "../pages/HabitNew/HabitNewPage";
import { HabitDetailPage } from "../pages/HabitDetail/HabitDetailPage";
import { HabitEditPage } from "../pages/HabitEdit/HabitEditPage";
import { TaskDetailPage } from "../pages/TaskDetail/TaskDetailPage";
import { CalendarPage } from "../pages/Calendar/CalendarPage";
import { EventNewPage } from "../pages/EventNew/EventNewPage";
import { EventEditPage } from "../pages/EventEdit/EventEditPage";
import { DashboardPage } from "../pages/Dashboard/DashboardPage";
import { NotFoundPage } from "../pages/NotFound/NotFoundPage";
import { PlanDayPage } from "../pages/PlanDay/PlanDayPage";
import { WeekReviewPage } from "../pages/WeekReview/WeekReviewPage";
import { SearchPage } from "../pages/Search/SearchPage";
import { SharePage } from "../pages/Share/SharePage";

export const routes: RouteObject[] = [
  {
    path: "/",
    element: <RootLayout />,
    errorElement: <NotFoundPage />,
    children: [
      { index: true, element: <TodayPage /> },
      { path: "projetos", element: <ProjectsPage /> },
      { path: "projetos/novo", element: <ProjectNewPage /> },
      { path: "projetos/:projectId", element: <ProjectDetailPage /> },
      { path: "projetos/:projectId/editar", element: <ProjectEditPage /> },
      { path: "notas", element: <NotesPage /> },
      { path: "notas/lixeira", element: <NotesTrashPage /> },
      {
        // Loaded on demand: the rich-text editor (TipTap) is only needed here.
        path: "notas/:noteId",
        lazy: async () => ({
          Component: (await import("../pages/NoteEditor/NoteEditorPage")).NoteEditorPage,
        }),
      },
      { path: "habitos", element: <HabitsPage /> },
      { path: "habitos/novo", element: <HabitNewPage /> },
      { path: "habitos/:habitId", element: <HabitDetailPage /> },
      { path: "habitos/:habitId/editar", element: <HabitEditPage /> },
      { path: "tarefas/:taskId", element: <TaskDetailPage /> },
      { path: "agenda", element: <CalendarPage /> },
      { path: "agenda/novo", element: <EventNewPage /> },
      { path: "agenda/:eventId", element: <EventEditPage /> },
      { path: "painel", element: <DashboardPage /> },
      { path: "planejar", element: <PlanDayPage /> },
      { path: "semana", element: <WeekReviewPage /> },
      { path: "busca", element: <SearchPage /> },
      { path: "compartilhar", element: <SharePage /> },
      {
        // Loaded on demand: backup validation (zod) is only needed here.
        path: "ajustes",
        lazy: async () => ({
          Component: (await import("../pages/Settings/SettingsPage")).SettingsPage,
        }),
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];
