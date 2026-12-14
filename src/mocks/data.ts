/**
 * Example data for building screens before they are wired to Dexie.
 * Pages import from here; components never do (they receive props).
 *
 * All dates are relative to MOCK_TODAY (Monday, 14 Dec 2026) so the
 * screens look the same every day. Treat MOCK_TODAY as "hoje" in pages.
 */
import type { CalendarEvent, Habit, HabitLog, Note, Project, Task } from "../data/types";

export const MOCK_TODAY = "2026-12-14";
export const MOCK_NOW = "2026-12-14T10:30:00-03:00";

const CREATED = "2026-11-20T09:00:00-03:00";

// ─── Projects ────────────────────────────────────────────────────────────────

export const mockProjects: Project[] = [
  {
    id: "proj-compiladores",
    name: "Trabalho de Compiladores",
    area: "faculdade",
    dueDate: "2026-12-20",
    status: "active",
    createdAt: CREATED,
    updatedAt: "2026-12-13T21:10:00-03:00",
  },
  {
    id: "proj-bd",
    name: "Prova de Banco de Dados",
    area: "faculdade",
    dueDate: "2026-12-17",
    status: "active",
    createdAt: CREATED,
    updatedAt: "2026-12-12T18:00:00-03:00",
  },
  {
    id: "proj-dashboard",
    name: "Dashboard de métricas",
    area: "estagio",
    dueDate: "2026-12-23",
    status: "active",
    createdAt: CREATED,
    updatedAt: "2026-12-14T09:15:00-03:00",
  },
  {
    id: "proj-onboarding",
    name: "Onboarding do time",
    area: "estagio",
    status: "active",
    createdAt: CREATED,
    updatedAt: "2026-12-10T16:40:00-03:00",
  },
  {
    id: "proj-viagem",
    name: "Viagem de fim de ano",
    area: "pessoal",
    dueDate: "2026-12-27",
    status: "active",
    createdAt: CREATED,
    updatedAt: "2026-12-11T20:00:00-03:00",
  },
  {
    id: "proj-portfolio",
    name: "Portfólio pessoal",
    area: "pessoal",
    status: "archived",
    createdAt: "2026-09-01T10:00:00-03:00",
    updatedAt: "2026-11-02T10:00:00-03:00",
  },
];

// ─── Tasks ───────────────────────────────────────────────────────────────────

export const mockTasks: Task[] = [
  // Hoje
  {
    id: "task-analisador",
    title: "Terminar analisador sintático",
    projectId: "proj-compiladores",
    dueDate: MOCK_TODAY,
    priority: "high",
    done: false,
    notes: "Falta tratar precedência de operadores e a recuperação de erros.",
    createdAt: CREATED,
    updatedAt: CREATED,
  },
  {
    id: "task-analisador-testes",
    title: "Escrever testes da gramática",
    projectId: "proj-compiladores",
    parentId: "task-analisador",
    dueDate: MOCK_TODAY,
    priority: "medium",
    done: true,
    doneAt: "2026-12-14T09:40:00-03:00",
    createdAt: CREATED,
    updatedAt: "2026-12-14T09:40:00-03:00",
  },
  {
    id: "task-daily",
    title: "Daily do time",
    projectId: "proj-dashboard",
    dueDate: MOCK_TODAY,
    dueTime: "09:30",
    priority: "medium",
    done: true,
    doneAt: "2026-12-14T09:45:00-03:00",
    repeat: { type: "weekly", interval: 1, days: [1, 2, 3, 4, 5] },
    createdAt: CREATED,
    updatedAt: "2026-12-14T09:45:00-03:00",
  },
  {
    id: "task-grafico",
    title: "Ajustar gráfico de retenção",
    projectId: "proj-dashboard",
    dueDate: MOCK_TODAY,
    dueTime: "15:00",
    priority: "high",
    done: false,
    createdAt: CREATED,
    updatedAt: CREATED,
  },
  {
    id: "task-mercado",
    title: "Comprar frutas e café",
    dueDate: MOCK_TODAY,
    priority: "low",
    done: false,
    createdAt: CREATED,
    updatedAt: CREATED,
  },
  {
    id: "task-revisar-sql",
    title: "Revisar joins e subconsultas",
    projectId: "proj-bd",
    dueDate: MOCK_TODAY,
    priority: "medium",
    done: false,
    createdAt: CREATED,
    updatedAt: CREATED,
  },
  // Atrasada
  {
    id: "task-relatorio",
    title: "Enviar relatório semanal",
    projectId: "proj-dashboard",
    dueDate: "2026-12-12",
    priority: "high",
    done: false,
    createdAt: CREATED,
    updatedAt: CREATED,
  },
  // Próximos dias
  {
    id: "task-lista-bd",
    title: "Resolver lista 4 de normalização",
    projectId: "proj-bd",
    dueDate: "2026-12-15",
    priority: "medium",
    done: false,
    createdAt: CREATED,
    updatedAt: CREATED,
  },
  {
    id: "task-acesso-ferramentas",
    title: "Pedir acesso às ferramentas internas",
    projectId: "proj-onboarding",
    dueDate: "2026-12-16",
    priority: "low",
    done: false,
    createdAt: CREATED,
    updatedAt: CREATED,
  },
  {
    id: "task-passagens",
    title: "Comprar passagens de ônibus",
    projectId: "proj-viagem",
    dueDate: "2026-12-18",
    priority: "high",
    done: false,
    createdAt: CREATED,
    updatedAt: CREATED,
  },
  {
    id: "task-gerador",
    title: "Implementar gerador de código",
    projectId: "proj-compiladores",
    dueDate: "2026-12-19",
    priority: "high",
    done: false,
    createdAt: CREATED,
    updatedAt: CREATED,
  },
  {
    id: "task-mala",
    title: "Fazer lista da mala",
    projectId: "proj-viagem",
    dueDate: "2026-12-24",
    priority: "low",
    done: false,
    createdAt: CREATED,
    updatedAt: CREATED,
  },
  // Sem data
  {
    id: "task-livro",
    title: "Ler capítulo 3 de Clean Architecture",
    priority: "low",
    done: false,
    createdAt: CREATED,
    updatedAt: CREATED,
  },
  // Concluídas anteriormente
  {
    id: "task-lexico",
    title: "Analisador léxico",
    projectId: "proj-compiladores",
    dueDate: "2026-12-08",
    priority: "high",
    done: true,
    doneAt: "2026-12-07T22:10:00-03:00",
    createdAt: CREATED,
    updatedAt: "2026-12-07T22:10:00-03:00",
  },
  {
    id: "task-setup-repo",
    title: "Configurar ambiente local do projeto",
    projectId: "proj-onboarding",
    dueDate: "2026-12-09",
    priority: "medium",
    done: true,
    doneAt: "2026-12-09T14:00:00-03:00",
    createdAt: CREATED,
    updatedAt: "2026-12-09T14:00:00-03:00",
  },
];

// ─── Notes ───────────────────────────────────────────────────────────────────

export const mockNotes: Note[] = [
  {
    id: "note-gramatica",
    title: "Gramática da linguagem",
    content:
      "expr → term (('+' | '-') term)*\nterm → factor (('*' | '/') factor)*\nfactor → NUM | '(' expr ')'\n\nDúvida para a aula: como reportar mais de um erro por linha?",
    projectId: "proj-compiladores",
    pinned: true,
    createdAt: "2026-12-05T19:00:00-03:00",
    updatedAt: "2026-12-13T21:10:00-03:00",
  },
  {
    id: "note-1on1",
    title: "1:1 com a gestora",
    content:
      "- Feedback positivo no dashboard\n- Próximo passo: testes de componente\n- Pedir para acompanhar uma release",
    projectId: "proj-dashboard",
    pinned: false,
    createdAt: "2026-12-11T17:00:00-03:00",
    updatedAt: "2026-12-11T17:30:00-03:00",
  },
  {
    id: "note-resumo-bd",
    title: "Resumo de normalização",
    content:
      "1FN: valores atômicos.\n2FN: sem dependência parcial da chave.\n3FN: sem dependência transitiva.",
    projectId: "proj-bd",
    pinned: false,
    createdAt: "2026-12-09T20:00:00-03:00",
    updatedAt: "2026-12-12T18:00:00-03:00",
  },
  {
    id: "note-ideias",
    title: "Ideias soltas",
    content: "App de treino offline; refazer o portfólio com foco em projetos reais.",
    pinned: true,
    createdAt: "2026-11-28T23:00:00-03:00",
    updatedAt: "2026-12-06T23:15:00-03:00",
  },
  {
    id: "note-viagem",
    title: "Roteiro da viagem",
    content: "Dia 27: chegada\nDia 28: praia\nDia 29: trilha\nDia 30: volta",
    projectId: "proj-viagem",
    pinned: false,
    createdAt: "2026-12-10T21:00:00-03:00",
    updatedAt: "2026-12-11T20:00:00-03:00",
  },
];

// ─── Habits ──────────────────────────────────────────────────────────────────

export const mockHabits: Habit[] = [
  {
    id: "habit-agua",
    name: "Beber 2 L de água",
    schedule: { type: "daily" },
    archived: false,
    createdAt: "2026-11-01T08:00:00-03:00",
  },
  {
    id: "habit-leitura",
    name: "Ler 20 minutos",
    schedule: { type: "daily" },
    reminderTime: "22:00",
    archived: false,
    createdAt: "2026-11-01T08:00:00-03:00",
  },
  {
    id: "habit-academia",
    name: "Academia",
    schedule: { type: "weekdays", days: [1, 3, 5] },
    reminderTime: "18:30",
    archived: false,
    createdAt: "2026-11-01T08:00:00-03:00",
  },
  {
    id: "habit-ingles",
    name: "Estudar inglês",
    schedule: { type: "timesPerWeek", count: 3 },
    archived: false,
    createdAt: "2026-11-15T08:00:00-03:00",
  },
];

/** Logs for the last weeks (one per habit per completed day). */
export const mockHabitLogs: HabitLog[] = [
  // Água: sequência de 9 dias até hoje
  ...["06", "07", "08", "09", "10", "11", "12", "13", "14"].map((day) => ({
    id: `log-agua-${day}`,
    habitId: "habit-agua",
    date: `2026-12-${day}`,
  })),
  { id: "log-agua-03", habitId: "habit-agua", date: "2026-12-03" },
  { id: "log-agua-04", habitId: "habit-agua", date: "2026-12-04" },
  // Leitura: falhou ontem
  ...["08", "09", "10", "11", "12"].map((day) => ({
    id: `log-leitura-${day}`,
    habitId: "habit-leitura",
    date: `2026-12-${day}`,
  })),
  // Academia: seg/qua/sex
  ...["02", "04", "07", "09", "11"].map((day) => ({
    id: `log-academia-${day}`,
    habitId: "habit-academia",
    date: `2026-12-${day}`,
  })),
  // Inglês: 3x na semana passada, 1x nesta
  ...["08", "10", "11", "14"].map((day) => ({
    id: `log-ingles-${day}`,
    habitId: "habit-ingles",
    date: `2026-12-${day}`,
  })),
];

// ─── Calendar events ─────────────────────────────────────────────────────────

export const mockEvents: CalendarEvent[] = [
  {
    id: "event-daily",
    title: "Daily do time",
    start: "2026-12-14T09:30:00-03:00",
    end: "2026-12-14T09:45:00-03:00",
    source: "local",
  },
  {
    id: "event-aula-compiladores",
    title: "Aula de Compiladores",
    start: "2026-12-14T13:00:00-03:00",
    end: "2026-12-14T14:40:00-03:00",
    source: "local",
  },
  {
    id: "event-review",
    title: "Review do dashboard",
    start: "2026-12-14T16:00:00-03:00",
    end: "2026-12-14T16:30:00-03:00",
    source: "local",
  },
  {
    id: "event-prova-bd",
    title: "Prova de Banco de Dados",
    start: "2026-12-17T19:00:00-03:00",
    end: "2026-12-17T21:00:00-03:00",
    source: "local",
  },
];

// ─── Lookup helpers (pure, for pages) ────────────────────────────────────────

export function findMockProject(id: string | undefined): Project | undefined {
  return mockProjects.find((project) => project.id === id);
}

export function findMockNote(id: string | undefined): Note | undefined {
  return mockNotes.find((note) => note.id === id);
}

export function findMockHabit(id: string | undefined): Habit | undefined {
  return mockHabits.find((habit) => habit.id === id);
}

export function findMockTask(id: string | undefined): Task | undefined {
  return mockTasks.find((task) => task.id === id);
}
