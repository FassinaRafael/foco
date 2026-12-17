import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import { useFocusLauncher } from "../../app/focusLauncherContext";
import type { CalendarEvent, Task } from "../../data/types";
import { focusStatus } from "../../domain/focus";
import { pickUpNext, upNextFocusTarget } from "../../domain/upNext";
import { useFocusSession } from "../../lib/focusStore";

/** "Nova tarefa" shortcut of the app icon: `/?novo=tarefa`. */
export const NEW_TASK_PARAM = "novo";
export const NEW_TASK_VALUE = "tarefa";
/** "Focar" shortcut of the app icon: `/?focar=1`. */
export const FOCUS_PARAM = "focar";

/** True when Hoje was opened by one of the app icon's shortcuts. */
export function hasTodayShortcut(params: URLSearchParams): boolean {
  return params.get(NEW_TASK_PARAM) === NEW_TASK_VALUE || params.has(FOCUS_PARAM);
}

export interface TodayShortcuts {
  /** The quick capture was asked for by the "Nova tarefa" shortcut. */
  captureOpen: boolean;
  /** Removes the shortcut from the address, so a reload does not open it again. */
  closeCapture: () => void;
}

/**
 * Shortcuts of the app icon on Hoje. "Focar" opens the focus sheet once the lists are loaded:
 * to adjust a running session, else for the suggested next item, else a free session.
 */
export function useTodayShortcuts(
  tasks: Task[] | undefined,
  events: CalendarEvent[] | undefined,
  now: Date,
): TodayShortcuts {
  const [params, setParams] = useSearchParams();
  const { startFocus, adjustFocus } = useFocusLauncher();
  const session = useFocusSession();
  const wantsFocus = params.has(FOCUS_PARAM);
  const focusHandled = useRef(false);

  useEffect(() => {
    if (!wantsFocus) {
      focusHandled.current = false;
      return;
    }
    if (!tasks || !events || focusHandled.current) return;
    focusHandled.current = true;
    if (session && focusStatus(session, now) !== "finished") adjustFocus();
    else startFocus(upNextFocusTarget(pickUpNext(tasks, events, now)));
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete(FOCUS_PARAM);
        return next;
      },
      { replace: true },
    );
  }, [wantsFocus, tasks, events, session, now, startFocus, adjustFocus, setParams]);

  const captureOpen = params.get(NEW_TASK_PARAM) === NEW_TASK_VALUE;

  function closeCapture() {
    if (!captureOpen) return;
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete(NEW_TASK_PARAM);
        return next;
      },
      { replace: true },
    );
  }

  return { captureOpen, closeCapture };
}
