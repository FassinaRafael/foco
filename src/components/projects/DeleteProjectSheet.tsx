import { useRef } from "react";
import { BottomSheet } from "../ui/BottomSheet";
import { Button } from "../ui/Button";

export type DeleteProjectChoice = "delete" | "unlink";

export interface DeleteProjectSheetProps {
  open: boolean;
  onClose: () => void;
  projectName: string;
  /** Tasks of the project, subtasks included. */
  taskCount: number;
  onDelete: (choice: DeleteProjectChoice) => void;
}

function tasksLabel(count: number): string {
  return count === 1 ? "1 tarefa" : `${count} tarefas`;
}

/** Asks what to do with the project's tasks before deleting it. Cancel has the focus. */
export function DeleteProjectSheet({
  open,
  onClose,
  projectName,
  taskCount,
  onDelete,
}: DeleteProjectSheetProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const hasTasks = taskCount > 0;

  return (
    <BottomSheet open={open} onClose={onClose} initialFocusRef={cancelRef} title="Excluir projeto?">
      <div className="flex flex-col gap-2">
        <h2 className="text-heading text-primary">Excluir {projectName}?</h2>
        <p className="text-body text-secondary">
          {hasTasks
            ? `O projeto tem ${tasksLabel(taskCount)}. Notas e hábitos ficam, sem projeto.`
            : "Notas e hábitos ficam, sem projeto."}
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <Button variant="danger" fullWidth onClick={() => onDelete("delete")}>
          {hasTasks ? "Excluir com as tarefas" : "Excluir projeto"}
        </Button>
        {hasTasks && (
          <Button variant="secondary" fullWidth onClick={() => onDelete("unlink")}>
            Excluir e manter as tarefas
          </Button>
        )}
        <Button ref={cancelRef} variant="text" fullWidth onClick={onClose}>
          Cancelar
        </Button>
      </div>
    </BottomSheet>
  );
}
