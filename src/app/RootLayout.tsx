import { CalendarCheck, FolderKanban, NotebookPen, Repeat, Settings } from "lucide-react";
import { Outlet, useLocation } from "react-router";
import { TabBar, type TabBarItem } from "../components/ui/TabBar";
import { useReminderSync } from "../data/hooks/useReminderSync";
import { useFocusSession } from "../lib/focusStore";
import { FocusPillSlot } from "./FocusPillSlot";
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
  return pathname !== "/projetos/novo" && /^\/projetos\/[^/]+$/.test(pathname);
}

export function RootLayout() {
  const { pathname } = useLocation();
  const showTabBar = shouldShowTabBar(pathname);
  // Hoje has the focus card; every other screen gets the pill.
  const showPill = useFocusSession() !== null && pathname !== "/";
  const hasFab = showTabBar && pathname !== "/ajustes";
  const widthClass =
    pathname === "/agenda"
      ? "max-w-calendar"
      : pathname === "/painel"
        ? "max-w-app lg:max-w-calendar"
        : "max-w-app";
  useReminderSync();

  return (
    <ToastProvider>
      <FocusLauncherProvider>
        <div className={["mx-auto flex min-h-dvh w-full flex-col", widthClass].join(" ")}>
          <main
            tabIndex={-1}
            className={[
              "flex-1 flex flex-col focus:outline-none px-gutter pt-[calc(env(safe-area-inset-top)+var(--spacing-gutter-top))]",
              showTabBar
                ? showPill
                  ? "pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+var(--spacing-gutter)+var(--spacing-fab))]"
                  : "pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+var(--spacing-gutter))] has-[[data-fab]]:pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+var(--spacing-gutter)+var(--spacing-fab))]"
                : showPill
                  ? "pb-[calc(env(safe-area-inset-bottom)+var(--spacing-gutter-top)+var(--spacing-fab))]"
                  : "pb-[calc(env(safe-area-inset-bottom)+var(--spacing-gutter-top))]",
            ].join(" ")}
          >
            <Outlet />
          </main>
          {showPill && <FocusPillSlot aboveTabBar={showTabBar} hasFab={hasFab} />}
          {showTabBar && <TabBar items={TABS} />}
        </div>
      </FocusLauncherProvider>
    </ToastProvider>
  );
}
