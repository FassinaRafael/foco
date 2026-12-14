import { CalendarCheck, FolderKanban, NotebookPen, Repeat } from "lucide-react";
import { Outlet } from "react-router";
import { TabBar, type TabBarItem } from "../components/ui/TabBar";

const TABS: TabBarItem[] = [
  { to: "/", label: "Hoje", icon: CalendarCheck, end: true },
  { to: "/projetos", label: "Projetos", icon: FolderKanban },
  { to: "/notas", label: "Notas", icon: NotebookPen },
  { to: "/habitos", label: "Hábitos", icon: Repeat },
];

export function RootLayout() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-app flex-col">
      <main className="flex-1 px-gutter pt-[calc(env(safe-area-inset-top)+var(--spacing-gutter-top))] pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+var(--spacing-gutter))]">
        <Outlet />
      </main>
      <TabBar items={TABS} />
    </div>
  );
}
