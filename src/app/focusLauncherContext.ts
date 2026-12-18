import { createContext, useContext } from "react";
import type { FocusTarget } from "../domain/focusLaunch";

export interface FocusLauncher {
  /** Opens the focus sheet for an item: start, update or replace, decided by the sheet. */
  startFocus: (target: FocusTarget) => void;
  /** Opens the focus sheet to change the current session's duration. */
  adjustFocus: () => void;
  /** "Focar" with no item: the sheet opens on what to do now (Hoje's card, the app icon). */
  focusNow: () => void;
  sheetOpen: boolean;
  /** The session's task is open, so "Concluir tarefa" can be offered. */
  canCompleteFocusTask: boolean;
  /** Marks the session's task done and ends the focus, with an undo toast. */
  completeFocusTask: () => void;
  /** A focus that just ended because its task was done: Hoje shows it for a moment. */
  celebration: FocusCelebration | null;
}

export interface FocusCelebration {
  sessionId: string;
  title: string;
}

export const FocusLauncherContext = createContext<FocusLauncher | null>(null);

/** The single focus sheet of the app shell. */
export function useFocusLauncher(): FocusLauncher {
  const launcher = useContext(FocusLauncherContext);
  if (!launcher) throw new Error("useFocusLauncher must be used inside FocusLauncherProvider");
  return launcher;
}
