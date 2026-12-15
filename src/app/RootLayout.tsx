import { CalendarCheck, FolderKanban, NotebookPen, Repeat, Settings } from "lucide-react";
import { Outlet, useLocation } from "react-router";
import { TabBar, type TabBarItem } from "../components/ui/TabBar";
import { useReminderSync } from "../data/hooks/useReminderSync";
import { FocusLauncherProvider } from "./FocusLauncherProvider";
import { ToastProvider } from "./ToastProvider";

const TABS: TabBarItem[] = [
  { to: "/", label: "Hoje", icon: CalendarCheck, end: true },
  { to: "/projetos", label: "Projetos", icon: FolderKanban },
  { to: "/notas", label: "Notas", icon: NotebookPen },
  { to: "/habitos", label: "Hábitos", icon: Repeat },
  { to: "/ajustes", label: "Ajustes", icon: Settings },
];

function shouldShowTabBar(pathname: string): boolean {
  if (
    pathname === "/" ||
    pathname === "/projetos" ||
    pathname === "/notas" ||
    pathname === "/habitos" ||
    pathname === "/ajustes"
  ) {
    return true;
  }
  return /^\/projetos\/[^/]+$/.test(pathname);
}

export function RootLayout() {
  const { pathname } = useLocation();
  const showTabBar = shouldShowTabBar(pathname);
  useReminderSync();

  return (
    <ToastProvider aboveTabBar={showTabBar}>
      <FocusLauncherProvider>
        <div className="mx-auto flex min-h-dvh w-full max-w-app flex-col">
          <main
            className={[
              "flex-1 flex flex-col px-gutter pt-[calc(env(safe-area-inset-top)+var(--spacing-gutter-top))]",
              showTabBar
                ? "pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+var(--spacing-gutter)+var(--spacing-fab))]"
                : "pb-[calc(env(safe-area-inset-bottom)+var(--spacing-gutter-top))]",
            ].join(" ")}
          >
            <Outlet />
          </main>
          {showTabBar && <TabBar items={TABS} />}
        </div>
      </FocusLauncherProvider>
    </ToastProvider>
  );
}
