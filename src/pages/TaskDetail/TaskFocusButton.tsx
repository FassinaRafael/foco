import { Play } from "lucide-react";
import { useFocusLauncher } from "../../app/focusLauncherContext";
import { Button } from "../../components/ui/Button";
import type { Task } from "../../data/types";
import { focusSheetMode } from "../../domain/focusLaunch";
import { useFocusSession } from "../../lib/focusStore";

/** "Focar" on an open task; "Ajustar foco" while this task's session is live. */
export function TaskFocusButton({ task }: { task: Task }) {
  const session = useFocusSession();
  const { startFocus } = useFocusLauncher();
  if (task.done) return null;

  const target = { title: task.title, taskId: task.id };
  const adjusting = focusSheetMode(session, target, new Date()) === "update";
  return (
    <Button variant="secondary" fullWidth icon={Play} onClick={() => startFocus(target)}>
      {adjusting ? "Ajustar foco" : "Focar"}
    </Button>
  );
}
