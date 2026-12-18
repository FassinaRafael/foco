import { useEffect } from "react";
import { purgeExpiredNotes } from "../repositories/notesRepo";

/** Mounted once in the app shell: erases the notes whose 30 days in the trash are over. */
export function useNoteTrashPurge(): void {
  useEffect(() => {
    purgeExpiredNotes().catch(() => undefined);
  }, []);
}
