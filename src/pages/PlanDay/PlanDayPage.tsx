import { useState } from "react";
import { useNavigate } from "react-router";
import { useToast } from "../../app/toastContext";
import {
  FitTimeline,
  type FitTimeOption,
  type FitTimelineItem,
} from "../../components/today/FitTimeline";
import { PlanTaskRow } from "../../components/today/PlanTaskRow";
import { BackHeader } from "../../components/ui/BackHeader";
import { Button } from "../../components/ui/Button";
import { Section } from "../../components/ui/Section";
import { useEvents, useProjects, useTasks } from "../../data/hooks/useCollections";
import {
  planTasksForDay,
  undoPlanTasks,
  type DayPlanItem,
} from "../../data/repositories/tasksRepo";
import type { ID, Task } from "../../data/types";
import {
  eventMinuteRange,
  formatMinuteOfDay,
  parseMinuteOfDay,
  type MinuteRange,
} from "../../domain/blocks";
import {
  freeSlots,
  PLAN_DAY_END,
  planningCandidates,
  TASK_SLOT_MIN,
} from "../../domain/dayPlanning";
import { eventsOnDay } from "../../domain/events";
import {
  dayBusy,
  fitCandidatesToday,
  fitStarts,
  formatDuration,
  MAX_TASK_STEPS,
  MIN_TASK_STEPS,
  minuteOfDay,
  previewFit,
  TASK_MIN_STEP,
  taskMinutes,
  type FitOverride,
} from "../../domain/fitDay";
import { markDayPlanned } from "../../lib/dayPlanStore";
import { resetRefit } from "../../lib/dayRefitStore";
import { toDateKey } from "../../lib/dates";
import { useNow } from "../../lib/useNow";
import { formatOverdueLabel, formatWeekdayDate } from "../formatters";

/** Other starts offered per task on the preview. */
const MAX_TIME_OPTIONS = 4;
/** Free time shorter than this isn't drawn on the preview. */
const MIN_FREE_SHOWN = 15;

/** Checked tasks, with how long each takes in minutes. */
type Picks = Map<ID, number>;

type TimelineSpan = MinuteRange & { item: Omit<FitTimelineItem, "time"> };

function plural(count: number): string {
  return count === 1 ? "1 tarefa" : `${count} tarefas`;
}

function rangeLabel(startMin: number, endMin: number): string {
  return `${formatMinuteOfDay(startMin)}–${formatMinuteOfDay(endMin)}`;
}

function freeItem(startMin: number, endMin: number): FitTimelineItem {
  return {
    key: `free-${startMin}`,
    kind: "free",
    time: rangeLabel(startMin, endMin),
    detail: `livre · ${formatDuration(endMin - startMin)}`,
  };
}

/** Puts the spans in order from now and fills the gaps between them with free time. */
function buildTimeline(spans: TimelineSpan[], nowMin: number): FitTimelineItem[] {
  const timeline: FitTimelineItem[] = [];
  let cursor = Math.ceil(nowMin / 5) * 5;
  for (const span of [...spans].sort((a, b) => a.startMin - b.startMin)) {
    if (span.startMin - cursor >= MIN_FREE_SHOWN) timeline.push(freeItem(cursor, span.startMin));
    timeline.push({ ...span.item, time: rangeLabel(span.startMin, span.endMin) });
    cursor = Math.max(cursor, span.endMin);
  }
  if (PLAN_DAY_END - cursor >= MIN_FREE_SHOWN) timeline.push(freeItem(cursor, PLAN_DAY_END));
  return timeline;
}

/**
 * "/planejar": choose what goes into today and how long each task takes, then "Encaixar no dia"
 * puts each one in a free spot of the Agenda. The preview can be changed before saving.
 */
export function PlanDayPage() {
  const now = useNow();
  const today = toDateKey(now);
  const tasks = useTasks();
  const events = useEvents();
  const projects = useProjects();
  const navigate = useNavigate();
  const showToast = useToast();
  const [picks, setPicks] = useState<Picks | null>(null);
  const [preview, setPreview] = useState(false);
  const [overrides, setOverrides] = useState<Map<ID, FitOverride>>(new Map());
  const [openKey, setOpenKey] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  if (!tasks || !events || !projects) return null;
  const projectNames = new Map(projects.map((project) => [project.id, project.name]));
  const candidates = planningCandidates(tasks, today);
  const todayTasks = fitCandidatesToday(tasks, today);
  const todayIds = new Set(todayTasks.map((task) => task.id));
  // Overdue tasks and today's loose ones start checked.
  const chosen: Picks =
    picks ??
    new Map([...candidates.overdue, ...todayTasks].map((task) => [task.id, taskMinutes(task)]));
  // The order the lists show is the order the tasks are fitted in.
  const ordered = [
    ...candidates.overdue,
    ...todayTasks,
    ...candidates.upcoming,
    ...candidates.undated,
  ];
  const titles = new Map(ordered.map((task) => [task.id, task.title]));

  const nowMin = minuteOfDay(now);
  const dayEvents = eventsOnDay(events, today);
  const busy = dayBusy(dayEvents, tasks, today);
  // Today's tasks with a time of the person's own: they stay where they are.
  const fixedTasks = tasks.filter(
    (task) =>
      !task.parentId &&
      !task.done &&
      task.dueDate === today &&
      task.dueTime &&
      !todayIds.has(task.id),
  );
  const allFree = freeSlots(
    now,
    dayEvents,
    fixedTasks.map((task) => task.dueTime ?? ""),
  );

  const items = ordered
    .filter((task) => chosen.has(task.id))
    .map((task) => ({ id: task.id, minutes: chosen.get(task.id) ?? taskMinutes(task) }));
  const count = items.length;
  const totalMin = items.reduce((sum, item) => sum + item.minutes, 0);
  const fit = previewFit(items, overrides, busy, nowMin);

  function update(next: (draft: Picks) => void) {
    const draft = new Map(chosen);
    next(draft);
    setPicks(draft);
  }

  function rows(list: Task[], meta: (task: Task) => string) {
    return (
      <ul className="flex flex-col gap-list">
        {list.map((task) => {
          const minutes = chosen.get(task.id) ?? taskMinutes(task);
          return (
            <PlanTaskRow
              key={task.id}
              title={task.title}
              meta={meta(task)}
              checked={chosen.has(task.id)}
              onCheck={(checked) =>
                update((draft) =>
                  checked ? draft.set(task.id, taskMinutes(task)) : draft.delete(task.id),
                )
              }
              steps={Math.max(MIN_TASK_STEPS, Math.round(minutes / TASK_MIN_STEP))}
              minSteps={MIN_TASK_STEPS}
              maxSteps={MAX_TASK_STEPS}
              onSteps={(steps) => update((draft) => draft.set(task.id, steps * TASK_MIN_STEP))}
              durationLabel={formatDuration(minutes)}
            />
          );
        })}
      </ul>
    );
  }

  function openPreview() {
    setOverrides(new Map());
    setOpenKey(undefined);
    setPreview(true);
  }

  function handleDone() {
    markDayPlanned(today);
    void navigate("/");
  }

  async function handleConfirm() {
    if (saving) return;
    const spots = new Map(fit.placed.map((spot) => [spot.id, spot]));
    const planItems: DayPlanItem[] = items.map((item) => {
      const spot = spots.get(item.id);
      if (!spot) return { id: item.id, noTime: true, minutes: item.minutes };
      return {
        id: item.id,
        dueTime: formatMinuteOfDay(spot.startMin),
        minutes: item.minutes,
        // A start picked by hand on the preview is the person's: the foco won't move it.
        fitted: !overrides.has(item.id),
      };
    });
    markDayPlanned(today);
    setSaving(true);
    try {
      const snapshot = await planTasksForDay(planItems, today);
      // A new plan for the day: moving late tasks is back on.
      resetRefit();
      void navigate("/");
      showToast({
        message: `${plural(count)} no seu dia`,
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
      showToast({ message: "Não foi possível encaixar o dia." });
    }
  }

  function timeOptions(id: ID): FitTimeOption[] {
    const minutes = items.find((item) => item.id === id)?.minutes ?? taskMinutes({});
    const own = fit.placed.find((spot) => spot.id === id);
    // Everything else on the preview stays put while this one looks for another spot.
    const others: MinuteRange[] = fit.placed.filter((spot) => spot.id !== id);
    const starts = fitStarts(minutes, [...busy, ...others], nowMin, MAX_TIME_OPTIONS + 1)
      .filter((start) => start !== own?.startMin)
      .slice(0, MAX_TIME_OPTIONS)
      .map((start) => ({ value: formatMinuteOfDay(start), label: formatMinuteOfDay(start) }));
    return [...starts, { value: null, label: "Sem horário" }];
  }

  function pickTime(value: FitOverride) {
    if (!openKey) return;
    setOverrides(new Map(overrides).set(openKey, value));
    setOpenKey(undefined);
  }

  if (preview) {
    const spans: TimelineSpan[] = fit.placed.map((spot) => ({
      ...spot,
      item: {
        key: spot.id,
        kind: "task",
        title: titles.get(spot.id) ?? "",
        detail: formatDuration(spot.endMin - spot.startMin),
      },
    }));
    for (const event of dayEvents) {
      if (event.allDay) continue;
      const range = eventMinuteRange(event);
      if (Math.max(range.endMin, range.startMin) <= nowMin) continue;
      spans.push({
        ...range,
        item: { key: `event-${event.id}`, kind: "event", title: event.title, detail: "Agenda" },
      });
    }
    for (const task of fixedTasks) {
      const start = parseMinuteOfDay(task.dueTime ?? "");
      if (start === null) continue;
      const end = start + (task.minutes ?? TASK_SLOT_MIN);
      if (end <= nowMin) continue;
      spans.push({
        startMin: start,
        endMin: end,
        item: { key: `fixed-${task.id}`, kind: "event", title: task.title, detail: "Seu horário" },
      });
    }
    const timeline = buildTimeline(spans, nowMin);
    const leftOut = [...fit.unplaced, ...fit.untimed];

    return (
      <div className="flex flex-1 flex-col gap-section">
        <BackHeader
          onBack={() => setPreview(false)}
          backLabel="Voltar para a escolha"
          title="Seu dia encaixado"
        />
        <p className="text-body text-secondary">
          Toque numa tarefa para mudar o horário. Se algo atrasar, eu reorganizo o resto e aviso no
          Hoje.
        </p>

        <Section ariaLabel="Seu dia encaixado">
          <FitTimeline
            items={timeline}
            openKey={openKey}
            onToggle={(key) => setOpenKey(openKey === key ? undefined : key)}
            options={openKey ? timeOptions(openKey) : []}
            onOption={pickTime}
          />
        </Section>

        {leftOut.length > 0 && (
          <Section label="Sem horário hoje" count={leftOut.length}>
            <ul className="flex flex-col gap-list">
              {leftOut.map((id) => (
                <li
                  key={id}
                  className="bg-surface rounded-card shadow-hairline px-3 py-2.5 flex flex-col"
                >
                  <span className="text-body text-primary break-words">{titles.get(id)}</span>
                  <span className="text-caption text-secondary">
                    {fit.unplaced.includes(id)
                      ? "Não coube até as 22h. Fica hoje, sem horário."
                      : "Fica hoje, sem horário."}
                  </span>
                </li>
              ))}
            </ul>
          </Section>
        )}

        <div className="sticky bottom-0 z-10 mt-auto -mx-gutter flex justify-end gap-2 border-t border-border-subtle bg-surface-glass px-gutter py-3 backdrop-blur-md">
          <Button variant="secondary" onClick={openPreview} disabled={saving}>
            Refazer
          </Button>
          <Button variant="primary" onClick={() => void handleConfirm()} disabled={saving}>
            {`Confirmar · ${plural(count)}`}
          </Button>
        </div>
      </div>
    );
  }

  const empty = ordered.length === 0;

  return (
    <div className="flex flex-1 flex-col gap-section">
      <BackHeader backTo="/" backLabel="Voltar para Hoje" title="Planejar o dia" />
      <p className="text-body text-secondary">
        Escolha o que entra hoje e quanto tempo cada tarefa leva. Eu encaixo tudo nos horários
        livres da Agenda.
      </p>

      <Section label="Horários livres">
        <p className="px-2.5 pb-2 text-body text-primary">
          {allFree.length === 0
            ? "Nenhum horário livre até as 22h."
            : allFree.map((slot) => rangeLabel(slot.startMin, slot.endMin)).join(" · ")}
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
      {todayTasks.length > 0 && (
        <Section label="Hoje" count={todayTasks.length}>
          {rows(todayTasks, (task) =>
            task.dueTime ? `Encaixada às ${task.dueTime}` : "Hoje, sem horário",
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
      <div className="sticky bottom-0 z-10 mt-auto -mx-gutter flex items-center justify-between gap-3 border-t border-border-subtle bg-surface-glass px-gutter py-3 backdrop-blur-md">
        <span className="text-caption text-secondary">
          {count === 0 ? "Nada escolhido" : `${plural(count)} · ${formatDuration(totalMin)}`}
        </span>
        {count === 0 ? (
          <Button variant="primary" onClick={handleDone}>
            Pronto
          </Button>
        ) : (
          <Button variant="primary" onClick={openPreview}>
            Encaixar no dia
          </Button>
        )}
      </div>
    </div>
  );
}
