import { CalendarCheck, CalendarDays, FolderKanban, NotebookPen, Repeat } from "lucide-react";
import { useState } from "react";
import { Outlet, useLocation, useNavigationType } from "react-router";
import { TabBar, type TabBarItem } from "../components/ui/TabBar";
import { useFocusHistory } from "../data/hooks/useFocusHistory";
import { useNoteTrashPurge } from "../data/hooks/useNoteTrashPurge";
import { useDayRefitSync } from "../data/hooks/useDayRefitSync";
import { useReminderSync } from "../data/hooks/useReminderSync";
import { useVaultSync } from "../data/hooks/useVaultSync";
import { useFocusSession } from "../lib/focusStore";
import { FocusPillSlot } from "./FocusPillSlot";
import { nextPageMove, type PageMove } from "./pageMove";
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
  const navigationType = useNavigationType();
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
  useVaultSync();
  useNoteTrashPurge();
  useDayRefitSync();

  // A new screen comes in with a short move: from the side of its tab between tabs, a step
  // forward into a detail screen and a step back out of it (DESIGN.md §5, src/app/pageMove.ts).
  // The wrapper's key restarts the move between tabs; detail screens alternate class names.
  const tabIndex = TABS.findIndex((tab) => tab.to === pathname);
  const [previousPath, setPreviousPath] = useState(pathname);
  const [previousTab, setPreviousTab] = useState(tabIndex);
  const [pageMove, setPageMove] = useState<PageMove>("");
  if (pathname !== previousPath) {
    setPreviousPath(pathname);
    setPreviousTab(tabIndex);
    setPageMove(
      nextPageMove({ fromTab: previousTab, toTab: tabIndex, navigationType, current: pageMove }),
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
          <FocusPillSlot visible={showPill} aboveTabBar={showTabBar} hasFab={hasFab} />
          {showTabBar && <TabBar items={TABS} />}
        </div>
      </FocusLauncherProvider>
    </ToastProvider>
  );
}
