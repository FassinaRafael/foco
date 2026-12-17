import { useLayoutEffect, useRef, useState } from "react";
import { Card } from "../../components/ui/Card";
import { Checkbox } from "../../components/ui/Checkbox";
import { setTaskDone, updateTask } from "../../data/repositories/tasksRepo";
import type { Task } from "../../data/types";

export interface TaskTitleCardProps {
  task: Task;
  /** Accessible name of the title field. */
  fieldLabel: string;
}

/** Checkbox + editable title. The title keeps a local draft and saves while typing. */
export function TaskTitleCard({ task, fieldLabel }: TaskTitleCardProps) {
  const [title, setTitle] = useState(task.title);
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const { done } = task;

  useLayoutEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = "auto";
    if (el.scrollHeight > 0) {
      el.style.height = `${el.scrollHeight}px`;
    }
  }, [title]);

  return (
    <Card className="flex items-center gap-3">
      <Checkbox
        checked={done}
        onChange={(next) => void setTaskDone(task.id, next)}
        shape="square"
        label={done ? `Desmarcar ${title}` : `Concluir ${title}`}
      />
      <label className="flex-1 min-w-0">
        <span className="sr-only">{fieldLabel}</span>
        <textarea
          ref={titleRef}
          rows={1}
          value={title}
          onChange={(event) => {
            const next = event.target.value.replace(/\r?\n/g, " ");
            setTitle(next);
            if (next.trim().length > 0) {
              void updateTask(task.id, { title: next });
            }
          }}
          onBlur={() => {
            if (title.trim().length === 0) {
              setTitle(task.title);
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.currentTarget.blur();
            }
          }}
          className={[
            "w-full border-0 bg-transparent p-0 text-heading focus:outline-none resize-none overflow-hidden",
            done ? "text-secondary line-through" : "text-primary",
          ].join(" ")}
        />
      </label>
    </Card>
  );
}
