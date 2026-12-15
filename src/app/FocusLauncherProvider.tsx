import { useMemo, useState, type ReactNode } from "react";
import { FocusSheet } from "../components/focus/FocusSheet";
import { initialFocusMinutes } from "../domain/focus";
import { focusSheetMode, type FocusTarget } from "../domain/focusLaunch";
import { focusActions, readLastFocusMinutes, useFocusSession } from "../lib/focusStore";
import { runViewTransition } from "../lib/viewTransition";
import { FocusLauncherContext, type FocusLauncher } from "./focusLauncherContext";

const CONFIRM_LABELS = {
  start: "Começar foco",
  update: "Atualizar",
  replace: "Substituir foco",
} as const;

/** Owns the one focus sheet; the mode is recomputed from the live session on every render. */
export function FocusLauncherProvider({ children }: { children: ReactNode }) {
  const session = useFocusSession();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<FocusTarget | null>(null);
  const [minutes, setMinutes] = useState(25);

  const launcher = useMemo<FocusLauncher>(() => {
    function show(next: FocusTarget | null, nextMinutes: number) {
      setTarget(next);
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
      sheetOpen: open,
    };
  }, [session, open]);

  const mode = focusSheetMode(session, target, new Date());
  // The session was cleared (e.g. in another tab) while adjusting it: nothing left to adjust.
  if (open && mode === null) setOpen(false);

  function close() {
    runViewTransition(() => setOpen(false));
  }

  function confirm() {
    runViewTransition(() => {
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
    </FocusLauncherContext.Provider>
  );
}
