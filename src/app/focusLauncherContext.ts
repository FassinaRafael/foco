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
}

export const FocusLauncherContext = createContext<FocusLauncher | null>(null);

/** The single focus sheet of the app shell. */
export function useFocusLauncher(): FocusLauncher {
  const launcher = useContext(FocusLauncherContext);
  if (!launcher) throw new Error("useFocusLauncher must be used inside FocusLauncherProvider");
  return launcher;
}
