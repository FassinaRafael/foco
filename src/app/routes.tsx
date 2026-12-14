import type { RouteObject } from "react-router";
import { RootLayout } from "./RootLayout";
import { TodayPage } from "../pages/Today/TodayPage";
import { ProjectsPage } from "../pages/Projects/ProjectsPage";
import { ProjectDetailPage } from "../pages/ProjectDetail/ProjectDetailPage";
import { NotesPage } from "../pages/Notes/NotesPage";
import { NoteEditorPage } from "../pages/NoteEditor/NoteEditorPage";
import { HabitsPage } from "../pages/Habits/HabitsPage";
import { HabitDetailPage } from "../pages/HabitDetail/HabitDetailPage";
import { SettingsPage } from "../pages/Settings/SettingsPage";

export const routes: RouteObject[] = [
  {
    path: "/",
    element: <RootLayout />,
    children: [
      { index: true, element: <TodayPage /> },
      { path: "projetos", element: <ProjectsPage /> },
      { path: "projetos/:projectId", element: <ProjectDetailPage /> },
      { path: "notas", element: <NotesPage /> },
      { path: "notas/:noteId", element: <NoteEditorPage /> },
      { path: "habitos", element: <HabitsPage /> },
      { path: "habitos/:habitId", element: <HabitDetailPage /> },
      { path: "ajustes", element: <SettingsPage /> },
    ],
  },
];
