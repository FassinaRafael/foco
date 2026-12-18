import { useMemo, useState, type ReactNode } from "react";
import { useLocation } from "react-router";
import { FocusSheet } from "../components/focus/FocusSheet";
import { FocusNowSheet } from "./FocusNowSheet";
import { initialFocusMinutes } from "../domain/focus";
import type { FocusSession } from "../domain/focus";
import { focusSheetMode, type FocusSheetMode, type FocusTarget } from "../domain/focusLaunch";
import {
  focusActions,
  readFocusSession,
  readLastFocusMinutes,
  useFocusSession,
} from "../lib/focusStore";
import { runViewTransition } from "../lib/viewTransition";
import { FocusLauncherContext, type FocusLauncher } from "./focusLauncherContext";

const CONFIRM_LABELS = {
  start: "Começar foco",
  update: "Atualizar",
  replace: "Substituir foco",
} as const;

/** "Adjust" belongs to the session it was opened for; another session ends it. */
function sheetMode(
  session: FocusSession | null,
  target: FocusTarget | null,
  adjustingId: string | null,
): FocusSheetMode | null {
  if (target === null && session?.id !== adjustingId) return null;
  return focusSheetMode(session, target, new Date());
}

/** Owns the one focus sheet; the mode is recomputed from the live session on every render. */
export function FocusLauncherProvider({ children }: { children: ReactNode }) {
  const session = useFocusSession();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<FocusTarget | null>(null);
  const [minutes, setMinutes] = useState(25);
  const [adjustingId, setAdjustingId] = useState<string | null>(null);
  const [nowOpen, setNowOpen] = useState(false);
  const { pathname } = useLocation();
  const [sheetPath, setSheetPath] = useState(pathname);
  // The sheet belongs to the screen that opened it: leaving the screen closes it.
  if (sheetPath !== pathname) {
    setSheetPath(pathname);
    if (open) setOpen(false);
    if (nowOpen) setNowOpen(false);
  }

  const launcher = useMemo<FocusLauncher>(() => {
    function show(next: FocusTarget | null, nextMinutes: number) {
      setTarget(next);
      setAdjustingId(next === null && session ? session.id : null);
      setMinutes(nextMinutes);
      runViewTransition(() => setOpen(true));
    }
    return {
      startFocus(next) {
        const now = new Date();
        const mode = focusSheetMode(session, next, now);
        show(
          next,
          mode === "update" && session
            ? session.durationMinutes
            : initialFocusMinutes({
                now,
                eventEnd: next.eventEnd,
                lastMinutes: readLastFocusMinutes(),
              }),
        );
      },
      adjustFocus() {
        if (session) show(null, session.durationMinutes);
      },
      focusNow() {
        runViewTransition(() => setNowOpen(true));
      },
      sheetOpen: open || nowOpen,
    };
  }, [session, open, nowOpen]);

  const mode = sheetMode(session, target, adjustingId);
  // The session was cleared (e.g. in another tab) while adjusting it: nothing left to adjust.
  if (open && mode === null) setOpen(false);

  function close() {
    runViewTransition(() => setOpen(false));
  }

  function confirm() {
    runViewTransition(() => {
      // Re-read: the session may have finished or changed since the last render.
      const mode = sheetMode(readFocusSession(), target, adjustingId);
      if (mode === "update") {
        focusActions.setDuration(minutes);
      } else if (mode && target) {
        focusActions.start({
          title: target.title,
          durationMinutes: minutes,
          taskId: target.taskId,
          eventId: target.eventId,
        });
      }
      setOpen(false);
    });
  }

  return (
    <FocusLauncherContext.Provider value={launcher}>
      {children}
      <FocusSheet
        open={open}
        onClose={close}
        title={target?.title ?? session?.title ?? ""}
        minutes={minutes}
        onMinutesChange={setMinutes}
        onConfirm={confirm}
        confirmLabel={CONFIRM_LABELS[mode ?? "update"]}
        replacingTitle={mode === "replace" ? session?.title : undefined}
      />
      <FocusNowSheet open={nowOpen} onClose={() => runViewTransition(() => setNowOpen(false))} />
    </FocusLauncherContext.Provider>
  );
}
