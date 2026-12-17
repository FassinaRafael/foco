import { useState } from "react";
import { Card } from "../../components/ui/Card";
import { updateTask } from "../../data/repositories/tasksRepo";
import type { Task } from "../../data/types";

/** The "Notas" block of a task: a local draft saved while typing. */
export function TaskNotesCard({ task }: { task: Task }) {
  const [notes, setNotes] = useState(task.notes ?? "");
  return (
    <section aria-labelledby="task-notes-heading" className="flex flex-col gap-2">
      <h2 id="task-notes-heading" className="text-label text-secondary pl-1">
        Notas
      </h2>
      <Card>
        <label className="block">
          <span className="sr-only">Anotações da tarefa</span>
          <textarea
            rows={3}
            value={notes}
            onChange={(event) => {
              setNotes(event.target.value);
              void updateTask(task.id, { notes: event.target.value });
            }}
            placeholder="Adicionar anotações…"
            className="w-full border-0 bg-transparent p-0 text-body text-primary placeholder:text-secondary focus:outline-none resize-none"
          />
        </label>
      </Card>
    </section>
  );
}
