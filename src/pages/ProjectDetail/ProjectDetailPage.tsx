import {
  Briefcase,
  Calendar,
  Check,
  FolderKanban,
  GraduationCap,
  ListChecks,
  User,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useToast } from "../../app/toastContext";
import { CollapsibleTasksSection } from "../../components/tasks/CollapsibleTasksSection";
import { HabitRow } from "../../components/habits/HabitRow";
import { NoteCard } from "../../components/notes/NoteCard";
import { QuickCapture } from "../../components/tasks/QuickCapture";
import type { TaskListItem } from "../../components/tasks/TaskList";
import { TaskSection } from "../../components/tasks/TaskSection";
import { BackHeader } from "../../components/ui/BackHeader";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Fab } from "../../components/ui/Fab";
import { ProjectIconGlyph } from "../../components/projects/ProjectIconGlyph";
import { ProjectProgressCard } from "../../components/projects/ProjectProgressCard";
import { ScreenTitle } from "../../components/ui/ScreenTitle";
import { Section } from "../../components/ui/Section";
import { Card } from "../../components/ui/Card";
import { Tag } from "../../components/ui/Tag";
import { groupTasksBySection } from "../../domain/projectSections";
import { countSubtasks, projectProgress, splitProjectTasks } from "../../domain/projectView";
import { countAttachments, countNoteAttachments } from "../../domain/attachments";
import { OwnerAttachments } from "../OwnerAttachments";
import { useAttachments } from "../../data/hooks/useAttachments";
import {
  useAreas,
  useHabitCounts,
  useHabitLogs,
  useHabits,
  useNotes,
  useProjects,
  useTasks,
} from "../../data/hooks/useCollections";
import { setHabitCount, setHabitDone } from "../../data/repositories/habitsRepo";
import { tapFeedback } from "../../lib/haptics";
import { buildHabitRowModel, habitCountsOn } from "../habitRows";
import { useProject } from "../../data/hooks/useEntity";
import { setProjectStatus } from "../../data/repositories/projectsRepo";
import { addDaysToKey } from "../../lib/dates";
import { useToday } from "../../lib/useNow";
import { useQuickCaptureActions } from "../useQuickCaptureActions";
import { noteCardText, noteChecklistProgress, notePlainText } from "../../lib/noteText";
import { isProjectDelivered, projectDeadline } from "../../domain/projectDeadline";
import type { Task } from "../../data/types";
import {
  PROJECT_DEADLINE_TONE,
  buildHabitTrail,
  formatNoteCardDate,
  formatOverdueLabel,
  formatProjectTaskDue,
  formatRelativeDue,
  formatShortDate,
} from "../formatters";
import { projectsListPath } from "../Projects/projectsUrl";
import { useTaskToggleWithUndo } from "../useTaskToggleWithUndo";
import { markRestored } from "../../lib/recentlyRestored";

const AREA_ICONS: Record<string, LucideIcon> = {
  faculdade: GraduationCap,
  estagio: Briefcase,
  pessoal: User,
};

function getAreaIcon(areaId: string): LucideIcon {
  return AREA_ICONS[areaId] ?? FolderKanban;
}

export function ProjectDetailPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const today = useToday();
  const project = useProject(projectId);
  const projects = useProjects();
  const tasks = useTasks();
  const attachments = useAttachments();
  const notes = useNotes();
  const habits = useHabits();
  const habitLogs = useHabitLogs();
  const habitCounts = useHabitCounts();
  const areas = useAreas();
  const [captureOpen, setCaptureOpen] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const capture = useQuickCaptureActions(projects ?? [], projectId);
  const toggleTask = useTaskToggleWithUndo(tasks);
  const showToast = useToast();
  const listPath = projectsListPath();

  if (
    project === undefined ||
    !projects ||
    !tasks ||
    !notes ||
    !habits ||
    !habitLogs ||
    !habitCounts ||
    !areas
  ) {
    return null;
  }

  if (!project) {
    return (
      <div className="flex flex-1 flex-col gap-section">
        <BackHeader backTo={listPath} backLabel="Voltar para Projetos" />
        <EmptyState
          icon={FolderKanban}
          message="Projeto não encontrado."
          actionLabel="Voltar para Projetos"
          onAction={() => navigate(listPath)}
        />
      </div>
    );
  }

  const isArchived = project.status === "archived";
  const areaName = areas.find((area) => area.id === project.area)?.name ?? "Sem área";
  const areaIcon = getAreaIcon(project.area);
  const projectTasks = tasks.filter((task) => task.projectId === project.id);
  const { open: openTasks, done: doneTasks } = splitProjectTasks(projectTasks);
  const progress = projectProgress(projectTasks);
  const delivered = !isArchived && isProjectDelivered(progress);
  // Pinned first, then the most recently edited.
  const linkedNotes = notes
    .filter((note) => note.projectId === project.id)
    .sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) || Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
    );
  const projectHabits = habits.filter((habit) => habit.projectId === project.id && !habit.archived);
  const countsToday = habitCountsOn(habitCounts, today);
  const subtaskCounts = countSubtasks(projectTasks);
  const attachmentCounts = countAttachments(attachments ?? [], tasks);
  const noteFileCounts = countNoteAttachments(attachments ?? []);
  const projectFileCount = (attachments ?? []).filter(
    (item) => item.projectId === project.id,
  ).length;

  function toTaskItem(task: Task): TaskListItem {
    const isOverdue = Boolean(task.dueDate && task.dueDate < today && !task.done);
    return {
      id: task.id,
      title: task.title,
      done: task.done,
      to: `/tarefas/${task.id}`,
      urgentLabel: isOverdue && task.dueDate ? formatOverdueLabel(task.dueDate, today) : undefined,
      dueLabel: formatProjectTaskDue(task, today),
      highPriority: task.priority === "high" && !task.done,
      repeating: Boolean(task.repeat),
      subtasks: subtaskCounts.get(task.id),
      attachments: attachmentCounts.get(task.id),
      readOnly: isArchived,
    };
  }
  const openItems = openTasks.map(toTaskItem);
  const doneItems = doneTasks.map(toTaskItem);
  // Open tasks by section. Every group renders a TaskSection, which hides itself while empty,
  // so a section whose last task is ticked stays until that row has folded away.
  const openGroups = groupTasksBySection(project.sections, openTasks);
  if (openGroups[0]?.section !== undefined) openGroups.unshift({ tasks: [] });

  const deadline = projectDeadline(project, progress, today);
  const dueTagTone = PROJECT_DEADLINE_TONE[deadline];
  const dueTagLabel = !project.dueDate
    ? undefined
    : deadline === "archived"
      ? formatShortDate(project.dueDate)
      : deadline === "delivered"
        ? `Entregue · prazo ${formatShortDate(project.dueDate)}`
        : formatRelativeDue(project.dueDate, today);

  function handleToggleTask(taskId: string, done: boolean) {
    if (isArchived) return;
    toggleTask(taskId, done);
  }

  async function changeStatus(status: "active" | "archived") {
    if (!project) return;
    const id = project.id;
    try {
      await setProjectStatus(id, status);
    } catch {
      showToast({ message: "Não foi possível salvar o projeto." });
      return;
    }
    if (status === "active") return;
    showToast({
      message: "Projeto arquivado.",
      actionLabel: "Desfazer",
      undoneMessage: "Projeto de volta",
      onAction: async () => {
        try {
          markRestored([id]);
          await setProjectStatus(id, "active");
        } catch {
          showToast({ message: "Não foi possível desfazer." });
        }
      },
    });
  }

  const emptyHabits = projectHabits.length === 0;
  const emptyNotes = linkedNotes.length === 0;
  // Until the files load, no "Anexar" that would vanish a moment later.
  const emptyFiles = attachments !== undefined && projectFileCount === 0;
  const missing = [
    emptyHabits ? "hábitos" : undefined,
    emptyNotes ? "notas" : undefined,
    emptyFiles ? "anexos" : undefined,
  ].filter((word): word is string => word !== undefined);

  return (
    <div className="flex flex-1 flex-col gap-section">
      <header className="flex flex-col gap-3">
        <BackHeader
          backTo={listPath}
          backLabel="Voltar para Projetos"
          right={
            <Button variant="text" onClick={() => navigate(`/projetos/${project.id}/editar`)}>
              Editar
            </Button>
          }
        />

        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            {project.icon && <ProjectIconGlyph icon={project.icon} size="md" />}
            <ScreenTitle>{project.name}</ScreenTitle>
          </div>
          {project.description && (
            <p className="text-body text-secondary whitespace-pre-line">{project.description}</p>
          )}
          <div className="flex flex-wrap items-center gap-1.5">
            <Tag tone="project" icon={areaIcon}>
              {areaName}
            </Tag>
            {isArchived && <Tag tone="neutral">Arquivado</Tag>}
            {dueTagLabel && (
              <Tag
                tone={dueTagTone}
                icon={
                  deadline === "delivered"
                    ? Check
                    : deadline === "archived" || deadline === "urgent"
                      ? undefined
                      : Calendar
                }
              >
                {dueTagLabel}
              </Tag>
            )}
          </div>
        </div>

        <ProjectProgressCard
          projectName={project.name}
          done={progress.done}
          total={progress.total}
          percent={progress.percent}
        />
      </header>

      {isArchived && (
        <Card as="article" className="flex flex-col gap-3">
          <p className="text-body text-secondary">
            Projeto arquivado. As tarefas ficam só para consulta.
          </p>
          <Button variant="secondary" fullWidth onClick={() => void changeStatus("active")}>
            Reativar projeto
          </Button>
        </Card>
      )}

      {delivered && (
        <Card as="article" className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="text-heading text-primary">Tudo concluído</h2>
            <p className="text-body text-secondary">
              Todas as tarefas deste projeto estão feitas. Arquive para tirá-lo dos ativos.
            </p>
          </div>
          <Button variant="primary" fullWidth onClick={() => void changeStatus("archived")}>
            Arquivar projeto
          </Button>
        </Card>
      )}

      {openItems.length === 0 && doneItems.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          message="Nenhuma tarefa ainda."
          actionLabel={isArchived ? undefined : "Adicionar primeira tarefa"}
          onAction={isArchived ? undefined : () => setCaptureOpen(true)}
        />
      ) : (
        <>
          {openGroups.map((group) => (
            <TaskSection
              key={group.section?.id ?? "tarefas"}
              label={group.section?.name ?? "Tarefas"}
              items={group.tasks.map(toTaskItem)}
              onToggle={handleToggleTask}
            />
          ))}
          <CollapsibleTasksSection
            label="Concluídas"
            items={doneItems}
            onToggle={handleToggleTask}
            defaultExpanded={openItems.length === 0}
          />
        </>
      )}

      {!emptyHabits && (
        <Section
          label="Hábitos"
          count={projectHabits.length}
          action={isArchived ? undefined : <NewHabitLink projectId={project.id} />}
        >
          <ul className="flex flex-col gap-list">
            {projectHabits.map((habit) => {
              const row = buildHabitRowModel(habit, habitLogs, countsToday, today);
              const trail = buildHabitTrail(habitLogs, habit.id, today);
              const trailDoneCount = trail.filter((day) => day.done).length;
              const counter = row.counter;
              return (
                <HabitRow
                  key={habit.id}
                  id={habit.id}
                  name={habit.name}
                  done={row.done}
                  to={`/habitos/${habit.id}`}
                  streakLabel={row.streakLabel}
                  trail={trail}
                  trailLabel={`${trailDoneCount} de ${trail.length} últimos dias`}
                  onToggle={(next) => {
                    tapFeedback();
                    void setHabitDone(habit.id, today, next);
                  }}
                  counter={
                    counter && {
                      ...counter,
                      onTap: () => {
                        tapFeedback();
                        void setHabitCount(habit.id, today, counter.next);
                      },
                    }
                  }
                />
              );
            })}
          </ul>
        </Section>
      )}

      {!emptyNotes && (
        <Section
          label="Notas do projeto"
          count={linkedNotes.length}
          action={isArchived ? undefined : <NewNoteLink projectId={project.id} />}
        >
          <div className="flex flex-col gap-list">
            {linkedNotes.map((note) => {
              const card = noteCardText(note.title, notePlainText(note));
              return (
                <NoteCard
                  key={note.id}
                  id={note.id}
                  to={`/notas/${note.id}`}
                  title={card.title}
                  preview={card.preview}
                  dateLabel={formatNoteCardDate(note.updatedAt, today)}
                  pinned={note.pinned}
                  checklist={noteChecklistProgress(note)}
                  attachments={noteFileCounts.get(note.id)}
                  linkState={{ returnTo: `/projetos/${project.id}` }}
                />
              );
            })}
          </div>
        </Section>
      )}

      <OwnerAttachments
        owner={{ projectId: project.id }}
        readOnly={isArchived}
        hideWhenEmpty
        sheetOpen={attachOpen}
        onSheetOpenChange={setAttachOpen}
      />

      {!isArchived && missing.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 px-2.5">
          <p className="text-label text-secondary">{missingLine(missing)}</p>
          <div className="flex items-center gap-1">
            {emptyHabits && <NewHabitLink projectId={project.id} />}
            {emptyNotes && <NewNoteLink projectId={project.id} />}
            {emptyFiles && (
              <button
                type="button"
                onClick={() => setAttachOpen(true)}
                className={`${ADD_LINK_CLASSES} cursor-pointer`}
              >
                Anexar
              </button>
            )}
          </div>
        </div>
      )}

      {!isArchived && (
        <>
          <Fab
            onClick={() => setCaptureOpen(true)}
            label="Adicionar tarefa ao projeto"
            expanded={captureOpen}
          />

          <QuickCapture
            open={captureOpen}
            onClose={() => setCaptureOpen(false)}
            defaultProjectId={project.id}
            todayIso={today}
            tomorrowIso={addDaysToKey(today, 1)}
            {...capture}
          />
        </>
      )}
    </div>
  );
}

/** "Sem hábitos, notas nem anexos.", "Sem notas nem anexos.", "Sem hábitos." */
function missingLine(words: readonly string[]): string {
  if (words.length <= 1) return `Sem ${words.join("")}.`;
  return `Sem ${words.slice(0, -1).join(", ")} nem ${words[words.length - 1]}.`;
}

const ADD_LINK_CLASSES =
  "min-h-touch px-2 -my-2 inline-flex items-center text-label text-accent-text";

function NewHabitLink({ projectId }: { projectId: string }) {
  return (
    <Link to={`/habitos/novo?projeto=${projectId}`} className={ADD_LINK_CLASSES}>
      Novo hábito
    </Link>
  );
}

function NewNoteLink({ projectId }: { projectId: string }) {
  return (
    <Link to={`/notas/nova?projeto=${projectId}`} className={ADD_LINK_CLASSES}>
      Nova nota
    </Link>
  );
}
