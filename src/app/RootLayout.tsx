import { CalendarCheck, CalendarDays, FolderKanban, NotebookPen, Repeat } from "lucide-react";
import { useState } from "react";
import { Outlet, useLocation } from "react-router";
import { TabBar, type TabBarItem } from "../components/ui/TabBar";
import { useFocusHistory } from "../data/hooks/useFocusHistory";
import { useNoteTrashPurge } from "../data/hooks/useNoteTrashPurge";
import { useDayRefitSync } from "../data/hooks/useDayRefitSync";
import { useReminderSync } from "../data/hooks/useReminderSync";
import { useFocusSession } from "../lib/focusStore";
import { FocusPillSlot } from "./FocusPillSlot";
import { FocusLauncherProvider } from "./FocusLauncherProvider";
import { ToastProvider } from "./ToastProvider";

const TABS: TabBarItem[] = [
  { to: "/", label: "Hoje", icon: CalendarCheck, end: true },
  { to: "/agenda", label: "Agenda", icon: CalendarDays, end: true },
  { to: "/projetos", label: "Projetos", icon: FolderKanban },
  { to: "/notas", label: "Notas", icon: NotebookPen },
  { to: "/habitos", label: "Hábitos", icon: Repeat },
];

function shouldShowTabBar(pathname: string): boolean {
  if (
    pathname === "/" ||
    pathname === "/projetos" ||
    pathname === "/notas" ||
    pathname === "/habitos" ||
    pathname === "/agenda"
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
  const hasFab = showTabBar && pathname !== "/agenda";
  // The Agenda fills the screen and only its hour grid (or month) scrolls (DESIGN.md §6, Calendar).
  const fillsScreen = pathname === "/agenda";
  const widthClass =
    pathname === "/agenda"
      ? "max-w-calendar"
      : pathname === "/painel"
        ? "max-w-app lg:max-w-calendar"
        : "max-w-app";
  // The toast sits at the bottom, above whatever the screen keeps there (DESIGN.md §6, Toast).
  const toastPlacement = showTabBar
    ? hasFab || showPill
      ? "above-tabbar-fab"
      : "above-tabbar"
    : showPill
      ? "above-fab"
      : "bottom";
  useReminderSync();
  useFocusHistory();
  useNoteTrashPurge();
  useDayRefitSync();

  // Switching between tab screens: the new one comes in from the side of its tab (DESIGN.md §5).
  // The wrapper's key restarts the move on every switch.
  const tabIndex = TABS.findIndex((tab) => tab.to === pathname);
  const [previousTab, setPreviousTab] = useState(tabIndex);
  const [pageMove, setPageMove] = useState<"" | "moment-page-from-right" | "moment-page-from-left">(
    "",
  );
  if (tabIndex !== previousTab) {
    setPreviousTab(tabIndex);
    setPageMove(
      tabIndex >= 0 && previousTab >= 0
        ? tabIndex > previousTab
          ? "moment-page-from-right"
          : "moment-page-from-left"
        : "",
    );
  }

  return (
    <ToastProvider placement={toastPlacement}>
      <FocusLauncherProvider>
        <div
          className={[
            "mx-auto flex w-full flex-col",
            fillsScreen ? "h-dvh" : "min-h-dvh",
            widthClass,
          ].join(" ")}
        >
          <main
            tabIndex={-1}
            className={[
              "flex-1 flex flex-col overflow-x-clip focus:outline-none px-gutter pt-[calc(env(safe-area-inset-top)+var(--spacing-gutter-top))]",
              fillsScreen ? "min-h-0" : "",
              showTabBar
                ? showPill
                  ? "pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+var(--spacing-gutter)+var(--spacing-fab))]"
                  : "pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+var(--spacing-gutter))] has-[[data-fab]]:pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+var(--spacing-gutter)+var(--spacing-fab))]"
                : showPill
                  ? "pb-[calc(env(safe-area-inset-bottom)+var(--spacing-gutter-top)+var(--spacing-fab))]"
                  : "pb-[calc(env(safe-area-inset-bottom)+var(--spacing-gutter-top))]",
            ].join(" ")}
          >
            <div
              key={tabIndex >= 0 ? `tab-${tabIndex}` : "page"}
              className={["flex flex-1 flex-col min-w-0", fillsScreen ? "min-h-0" : "", pageMove]
                .filter(Boolean)
                .join(" ")}
            >
              <Outlet />
            </div>
          </main>
          {showPill && <FocusPillSlot aboveTabBar={showTabBar} hasFab={hasFab} />}
          {showTabBar && <TabBar items={TABS} />}
        </div>
      </FocusLauncherProvider>
    </ToastProvider>
  );
}
