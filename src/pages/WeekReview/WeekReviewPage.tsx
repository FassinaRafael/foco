import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useToast } from "../../app/toastContext";
import { ReviewTaskRow, type ReviewOption } from "../../components/review/ReviewTaskRow";
import { BackHeader } from "../../components/ui/BackHeader";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Section } from "../../components/ui/Section";
import { useFocusRecordsSince, useProjects, useTasks } from "../../data/hooks/useCollections";
import { applyWeekReview, undoWeekReview } from "../../data/repositories/tasksRepo";
import type { ID } from "../../data/types";
import { focusWeek } from "../../domain/focusHistory";
import {
  leftBehindTasks,
  nextWeekItems,
  reviewChoicesFor,
  reviewWeekRange,
  weekDoneTasks,
  type ReviewChoice,
  type WeekReviewItem,
} from "../../domain/weekReview";
import { fromDateKey, toDateKey } from "../../lib/dates";
import { useNow } from "../../lib/useNow";
import { markWeekReviewed } from "../../lib/weekReviewStore";
import {
  formatFocusMinutes,
  formatOverdueLabel,
  formatWeekRange,
  formatWeekdayDate,
} from "../formatters";

/** Done tasks shown before "Ver todas". */
const DONE_PREVIEW = 5;

const CHOICE_LABELS: Record<ReviewChoice, string> = {
  keep: "Manter",
  monday: "Segunda",
  undated: "Sem data",
  drop: "Largar",
};

const ROW_LINK =
  "bg-surface rounded-card shadow-hairline px-3 py-2.5 flex flex-col min-w-0 hover:bg-surface-tint transition-colors";

function isReviewChoice(value: string): value is ReviewChoice {
  return value in CHOICE_LABELS;
}

/** "/semana": what got done this week, what was left behind and what comes next week. */
export function WeekReviewPage() {
  const now = useNow();
  const today = toDateKey(now);
  const { week, next } = reviewWeekRange(today);
  const tasks = useTasks();
  const projects = useProjects();
  const focusRecords = useFocusRecordsSince(fromDateKey(week.start).toISOString());
  const navigate = useNavigate();
  const showToast = useToast();
  const [choices, setChoices] = useState<Map<ID, ReviewChoice>>(new Map());
  const [showAllDone, setShowAllDone] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!tasks || !projects || !focusRecords) return null;
  const done = weekDoneTasks(tasks, today);
  const behind = leftBehindTasks(tasks, today);
  const upcoming = nextWeekItems(tasks, projects, today);
  const focusMinutes = focusWeek(focusRecords, projects, today).totalMinutes;
  const projectNames = new Map(projects.map((project) => [project.id, project.name]));

  const changes: WeekReviewItem[] = behind.flatMap((task) => {
    const choice = choices.get(task.id) ?? "keep";
    return choice === "keep" ? [] : [{ id: task.id, choice }];
  });
  const count = changes.length;

  function select(id: ID, value: string) {
    if (!isReviewChoice(value)) return;
    const draft = new Map(choices);
    draft.set(id, value);
    setChoices(draft);
  }

  async function handleDone() {
    if (saving) return;
    markWeekReviewed(week.start);
    if (count === 0) {
      void navigate("/");
      return;
    }
    setSaving(true);
    try {
      const snapshot = await applyWeekReview(changes, next.start);
      void navigate("/");
      showToast({
        message: count === 1 ? "1 tarefa revisada" : `${count} tarefas revisadas`,
        actionLabel: "Desfazer",
        onAction: async () => {
          try {
            await undoWeekReview(snapshot);
          } catch {
            showToast({ message: "Não foi possível desfazer." });
          }
        },
      });
    } catch {
      setSaving(false);
      showToast({ message: "Não foi possível revisar a semana." });
    }
  }

  const shownDone = showAllDone ? done : done.slice(0, DONE_PREVIEW);
  const empty = done.length === 0 && behind.length === 0 && upcoming.length === 0;
  const stats = [
    { label: done.length === 1 ? "feita" : "feitas", value: String(done.length) },
    { label: "de foco", value: focusMinutes > 0 ? formatFocusMinutes(focusMinutes) : "0 min" },
    { label: "para trás", value: String(behind.length) },
  ];

  return (
    <div className="flex flex-1 flex-col gap-section">
      <BackHeader backTo="/" backLabel="Voltar para Hoje" title="Revisão da semana" />
      <p className="text-body text-secondary">{formatWeekRange([week.start, week.end])}</p>

      <Card className="grid grid-cols-3 gap-2" as="div">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col items-center text-center">
            <span className="text-heading text-primary tabular-nums">{stat.value}</span>
            <span className="text-caption text-secondary">{stat.label}</span>
          </div>
        ))}
      </Card>

      {empty && (
        <p className="text-body text-secondary">
          Semana tranquila: nada feito para mostrar, nada para trás e nada marcado para a semana que
          vem.
        </p>
      )}

      {done.length > 0 && (
        <Section
          label="Feitas na semana"
          count={done.length}
          action={
            done.length > DONE_PREVIEW && (
              <button
                type="button"
                onClick={() => setShowAllDone(!showAllDone)}
                className="min-h-touch px-2 -my-2 inline-flex items-center text-label text-accent-text hover:text-accent-pressed transition-colors cursor-pointer"
              >
                {showAllDone ? "Ver menos" : `Ver todas (${done.length})`}
              </button>
            )
          }
        >
          <ul className="flex flex-col gap-list">
            {shownDone.map(({ task, doneOn }) => (
              <li key={task.id}>
                <Link to={`/tarefas/${task.id}`} className={ROW_LINK}>
                  <span className="text-body text-primary break-words">{task.title}</span>
                  <span className="text-caption text-secondary">
                    Feita {formatWeekdayDate(doneOn).toLowerCase()}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {behind.length > 0 && (
        <Section label="Ficou para trás" count={behind.length}>
          <ul className="flex flex-col gap-list">
            {behind.map((task) => {
              const options: ReviewOption[] = reviewChoicesFor(task).map((choice) => ({
                value: choice,
                label: CHOICE_LABELS[choice],
              }));
              return (
                <ReviewTaskRow
                  key={task.id}
                  title={task.title}
                  meta={task.dueDate ? `Atrasada, ${formatOverdueLabel(task.dueDate, today)}` : ""}
                  options={options}
                  selected={choices.get(task.id) ?? "keep"}
                  onSelect={(value) => select(task.id, value)}
                />
              );
            })}
          </ul>
        </Section>
      )}

      {upcoming.length > 0 && (
        <Section label="Semana que vem" count={upcoming.length}>
          <ul className="flex flex-col gap-list">
            {upcoming.map((item) =>
              item.kind === "task" ? (
                <li key={`task-${item.task.id}`}>
                  <Link to={`/tarefas/${item.task.id}`} className={ROW_LINK}>
                    <span className="text-body text-primary break-words">{item.task.title}</span>
                    <span className="text-caption text-secondary">
                      {[
                        formatWeekdayDate(item.date),
                        item.task.dueTime,
                        item.task.projectId ? projectNames.get(item.task.projectId) : undefined,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </Link>
                </li>
              ) : (
                <li key={`project-${item.project.id}`}>
                  <Link to={`/projetos/${item.project.id}`} className={ROW_LINK}>
                    <span className="text-body text-primary break-words">{item.project.name}</span>
                    <span className="text-caption text-secondary">
                      Prazo do projeto · {formatWeekdayDate(item.date)}
                    </span>
                  </Link>
                </li>
              ),
            )}
          </ul>
        </Section>
      )}

      {/* Stays in reach while the lists scroll. */}
      <div className="sticky bottom-0 z-10 mt-auto -mx-gutter flex justify-end border-t border-border-subtle bg-surface-glass px-gutter py-3 backdrop-blur-md">
        <Button variant="primary" onClick={() => void handleDone()} disabled={saving}>
          {count === 0
            ? "Concluir revisão"
            : `Revisar · ${count === 1 ? "1 tarefa" : `${count} tarefas`}`}
        </Button>
      </div>
    </div>
  );
}
