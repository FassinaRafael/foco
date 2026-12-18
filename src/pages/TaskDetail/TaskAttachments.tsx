import type { ID } from "../../data/types";
import { OwnerAttachments } from "../OwnerAttachments";

/** The "Anexos" block on a task or subtask page, with its sheet and photo viewer. */
export function TaskAttachments({ taskId }: { taskId: ID }) {
  return <OwnerAttachments owner={{ taskId }} />;
}
