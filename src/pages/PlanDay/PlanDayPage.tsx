import { useState } from "react";
import { useNavigate } from "react-router";
import { useToast } from "../../app/toastContext";
import { PlanTaskRow, type PlanTimeOption } from "../../components/today/PlanTaskRow";
import { BackHeader } from "../../components/ui/BackHeader";
import { Button } from "../../components/ui/Button";
import { Section } from "../../components/ui/Section";
import { useEvents, useProjects, useTasks } from "../../data/hooks/useCollections";
import { planTasksForDay, undoPlanTasks } from "../../data/repositories/tasksRepo";
import type { ID, Task } from "../../data/types";
import { formatMinuteOfDay } from "../../domain/blocks";
import { freeSlots, planningCandidates } from "../../domain/dayPlanning";
import { eventsOnDay } from "../../domain/events";
import { markDayPlanned } from "../../lib/dayPlanStore";
import { toDateKey } from "../../lib/dates";
import { useNow } from "../../lib/useNow";
import { formatOverdueLabel, formatWeekdayDate } from "../formatters";

/** Free starts offered per task. */
const MAX_TIME_OPTIONS = 4;

/** A checked task, with the time picked for it (undefined keeps its own time, or none). */
type Picks = Map<ID, string | undefined>;

/** "/planejar": choose which overdue, upcoming and undated tasks go into today, and when. */
export function PlanDayPage() {
  const now = useNow();
  const today = toDateKey(now);
  const tasks = useTasks();
  const events = useEvents();
  const projects = useProjects();
  const navigate = useNavigate();
  const showToast = useToast();
  const [picks, setPicks] = useState<Picks | null>(null);
  const [saving, setSaving] = useState(false);

  if (!tasks || !events || !projects) return null;
  const projectNames = new Map(projects.map((project) => [project.id, project.name]));
  const candidates = planningCandidates(tasks, today);
  // Overdue tasks start checked: they were meant for a day that has passed.
  const chosen: Picks = picks ?? new Map(candidates.overdue.map((task) => [task.id, undefined]));

  const fixedTimes = tasks
    .filter((task) => !task.parentId && !task.done && task.dueDate === today && task.dueTime)
    .map((task) => task.dueTime ?? "");
  const dayEvents = eventsOnDay(events, today);
  const allFree = freeSlots(now, dayEvents, fixedTimes);

  function update(next: (draft: Picks) => void) {
    const draft = new Map(chosen);
    next(draft);
    setPicks(draft);
  }

  function timeOptions(task: Task): PlanTimeOption[] {
    // Times picked for the other checked tasks are taken.
    const taken = [...chosen]
      .filter(([id, time]) => id !== task.id && time !== undefined)
      .map(([, time]) => time ?? "");
    const starts = freeSlots(now, dayEvents, [...fixedTimes, ...taken])
      .slice(0, MAX_TIME_OPTIONS)
      .map((slot) => formatMinuteOfDay(slot.startMin));
    const picked = chosen.get(task.id);
    if (picked && !starts.includes(picked)) starts.unshift(picked);
    return [
      { value: undefined, label: task.dueTime ?? "Sem horário" },
      ...starts
        .filter((start) => start !== task.dueTime)
        .map((start) => ({ value: start, label: start })),
    ];
  }

  function rows(list: Task[], meta: (task: Task) => string) {
    return (
      <ul className="flex flex-col gap-list">
        {list.map((task) => (
          <PlanTaskRow
            key={task.id}
            title={task.title}
            meta={meta(task)}
            checked={chosen.has(task.id)}
            onCheck={(checked) =>
              update((draft) => (checked ? draft.set(task.id, undefined) : draft.delete(task.id)))
            }
            timeOptions={timeOptions(task)}
            selectedTime={chosen.get(task.id)}
            onTime={(value) => update((draft) => draft.set(task.id, value))}
          />
        ))}
      </ul>
    );
  }

  const count = chosen.size;

  async function handleDone() {
    if (saving) return;
    markDayPlanned(today);
    if (count === 0) {
      void navigate("/");
      return;
    }
    setSaving(true);
    try {
      const snapshot = await planTasksForDay(
        [...chosen].map(([id, dueTime]) => ({ id, dueTime })),
        today,
      );
      void navigate("/");
      showToast({
        message: count === 1 ? "1 tarefa no seu dia" : `${count} tarefas no seu dia`,
        actionLabel: "Desfazer",
        onAction: async () => {
          try {
            await undoPlanTasks(snapshot);
          } catch {
            showToast({ message: "Não foi possível desfazer." });
          }
        },
      });
    } catch {
      setSaving(false);
      showToast({ message: "Não foi possível planejar o dia." });
    }
  }

  const empty =
    candidates.overdue.length + candidates.upcoming.length + candidates.undated.length === 0;

  return (
    <div className="flex flex-1 flex-col gap-section">
      <BackHeader backTo="/" backLabel="Voltar para Hoje" title="Planejar o dia" />
      <p className="text-body text-secondary">
        Escolha o que entra hoje e, se quiser, um horário livre para cada tarefa.
      </p>

      <Section label="Horários livres">
        <p className="px-2.5 pb-2 text-body text-primary">
          {allFree.length === 0
            ? "Nenhum horário livre até as 22h."
            : allFree
                .map(
                  (slot) => `${formatMinuteOfDay(slot.startMin)}–${formatMinuteOfDay(slot.endMin)}`,
                )
                .join(" · ")}
        </p>
      </Section>

      {empty && (
        <p className="text-body text-secondary">
          Nada atrasado, nada solto e nada nos próximos dias. Seu dia já está no lugar.
        </p>
      )}
      {candidates.overdue.length > 0 && (
        <Section label="Atrasadas" count={candidates.overdue.length}>
          {rows(candidates.overdue, (task) =>
            task.dueDate ? `Atrasada, ${formatOverdueLabel(task.dueDate, today)}` : "",
          )}
        </Section>
      )}
      {candidates.upcoming.length > 0 && (
        <Section label="Próximos dias" count={candidates.upcoming.length}>
          {rows(candidates.upcoming, (task) =>
            task.dueDate ? formatWeekdayDate(task.dueDate) : "",
          )}
        </Section>
      )}
      {candidates.undated.length > 0 && (
        <Section label="Sem data" count={candidates.undated.length}>
          {rows(
            candidates.undated,
            (task) => (task.projectId && projectNames.get(task.projectId)) || "Sem data",
          )}
        </Section>
      )}

      {/* Stays in reach while the lists scroll. */}
      <div className="sticky bottom-0 z-10 mt-auto -mx-gutter flex justify-end border-t border-border-subtle bg-surface-glass px-gutter py-3 backdrop-blur-md">
        <Button variant="primary" onClick={() => void handleDone()} disabled={saving}>
          {count === 0 ? "Pronto" : `Planejar · ${count === 1 ? "1 tarefa" : `${count} tarefas`}`}
        </Button>
      </div>
    </div>
  );
}
