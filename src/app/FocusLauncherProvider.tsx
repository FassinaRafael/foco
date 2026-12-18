import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router";
import { FocusSheet } from "../components/focus/FocusSheet";
import { useTask } from "../data/hooks/useEntity";
import { setTaskDone, undoTaskDone, type TaskDoneResult } from "../data/repositories/tasksRepo";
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
import { celebrateFeedback } from "../lib/haptics";
import { runViewTransition } from "../lib/viewTransition";
import {
  FocusLauncherContext,
  type FocusCelebration,
  type FocusLauncher,
} from "./focusLauncherContext";
import { useToast } from "./toastContext";

/** How long Hoje's card shows the done moment before it moves on to what comes next. */
export const FOCUS_CELEBRATION_MS = 1800;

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
  const [celebration, setCelebration] = useState<FocusCelebration | null>(null);
  const showToast = useToast();
  const { pathname } = useLocation();
  const [sheetPath, setSheetPath] = useState(pathname);
  // The sheet belongs to the screen that opened it: leaving the screen closes it.
  if (sheetPath !== pathname) {
    setSheetPath(pathname);
    if (open) setOpen(false);
    if (nowOpen) setNowOpen(false);
  }

  // The session's task, to end the focus once it is done (here or anywhere else in the app).
  const loadedTask = useTask(session?.taskId);
  const focusTask = loadedTask && loadedTask.id === session?.taskId ? loadedTask : undefined;
  const canCompleteFocusTask = Boolean(focusTask && !focusTask.done);
  // Only a task seen open during this session ends it: a done task was done before the focus.
  const seenOpen = useRef<string | null>(null);
  // Completing from the focus itself: the effect below must not end it a second time.
  const completing = useRef<string | null>(null);

  const finishFocus = useCallback(
    (ended: FocusSession, taskId: string, title: string, result: TaskDoneResult) => {
      if (readFocusSession()?.id === ended.id) focusActions.stop();
      setOpen(false);
      setCelebration({ sessionId: ended.id, title });
      celebrateFeedback();
      showToast({
        message: `${title} concluída. Foco encerrado.`,
        actionLabel: "Desfazer",
        undoneMessage: "Tarefa reaberta",
        onAction: async () => {
          try {
            await undoTaskDone(taskId, result);
            focusActions.restore(ended);
            setCelebration(null);
          } catch {
            showToast({ message: "Não foi possível desfazer." });
          }
        },
      });
    },
    [showToast],
  );

  useEffect(() => {
    if (!session?.taskId || !focusTask) return;
    if (!focusTask.done) {
      seenOpen.current = session.id;
      return;
    }
    if (seenOpen.current !== session.id || completing.current === session.id) return;
    seenOpen.current = null;
    finishFocus(session, focusTask.id, focusTask.title, {});
  }, [session, focusTask, finishFocus]);

  useEffect(() => {
    if (!celebration) return;
    const timer = setTimeout(() => setCelebration(null), FOCUS_CELEBRATION_MS);
    return () => clearTimeout(timer);
  }, [celebration]);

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
      canCompleteFocusTask,
      completeFocusTask() {
        const current = readFocusSession();
        const taskId = current?.taskId;
        if (!current || !taskId) return;
        completing.current = current.id;
        setTaskDone(taskId, true)
          .then((result) => finishFocus(current, taskId, focusTask?.title ?? current.title, result))
          .catch(() => showToast({ message: "Não foi possível concluir a tarefa." }))
          .finally(() => {
            completing.current = null;
          });
      },
      celebration,
    };
  }, [
    session,
    open,
    nowOpen,
    canCompleteFocusTask,
    focusTask,
    finishFocus,
    showToast,
    celebration,
  ]);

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
        onCompleteTask={
          mode === "update" && target === null && canCompleteFocusTask
            ? launcher.completeFocusTask
            : undefined
        }
      />
      <FocusNowSheet open={nowOpen} onClose={() => runViewTransition(() => setNowOpen(false))} />
    </FocusLauncherContext.Provider>
  );
}
