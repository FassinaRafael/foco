import { Play } from "lucide-react";
import { useState } from "react";
import { useFocusLauncher } from "../../app/focusLauncherContext";
import { Button } from "../../components/ui/Button";
import type { Task } from "../../data/types";
import { focusStatus } from "../../domain/focus";
import { focusSheetMode } from "../../domain/focusLaunch";
import { useFocusSession } from "../../lib/focusStore";
import { useTicker } from "../../lib/useTicker";

/** "Focar" on an open task; "Ajustar foco" while this task's session is live. */
export function TaskFocusButton({ task }: { task: Task }) {
  const session = useFocusSession();
  const { startFocus } = useFocusLauncher();
  const [ticking, setTicking] = useState(false);
  // The ticker only drives re-renders; the clock is read fresh, never from an idle tick.
  useTicker(ticking);
  const now = new Date();
  const target = { title: task.title, taskId: task.id };
  const adjusting = focusSheetMode(session, target, now) === "update";
  // Tick only while this task's session runs, so the label flips when it finishes.
  const running = adjusting && session !== null && focusStatus(session, now) === "running";
  if (ticking !== running) setTicking(running);
  if (task.done) return null;

  return (
    <Button variant="secondary" fullWidth icon={Play} onClick={() => startFocus(target)}>
      {adjusting ? "Ajustar foco" : "Focar"}
    </Button>
  );
}
