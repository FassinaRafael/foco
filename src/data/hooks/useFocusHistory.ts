import { useEffect } from "react";
import { onFocusEnd, readFocusSession } from "../../lib/focusStore";
import { recordFocusSession } from "../repositories/focusRepo";

/**
 * Mounted once in the app shell: every focus session that ends goes to the history. A session
 * that went stale while the app was closed is saved when the app opens.
 */
export function useFocusHistory(): void {
  useEffect(() => {
    const unsubscribe = onFocusEnd((session, now) => {
      recordFocusSession(session, now).catch(() => undefined);
    });
    readFocusSession();
    return unsubscribe;
  }, []);
}
