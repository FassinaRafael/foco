# CLAUDE.md — Foco

Regras e convenções deste repositório. Vale para qualquer agente (Claude Code, Antigravity) e para mim.

## Visão geral

**Foco** é um app pessoal de produtividade (uso só meu), inspirado no Beam: tarefas, agenda, projetos, notas e hábitos num lugar só.

- **Plataforma:** PWA mobile-first (uso principal no celular, também no desktop).
- **Dados:** 100% locais no aparelho (IndexedDB). Sem backend, sem login, sem sincronização por enquanto. Backup manual via exportar/importar JSON.
- **Idioma da interface:** português do Brasil. **Código** (nomes de variáveis, tipos, funções, arquivos): inglês.
- **Design:** seguir `DESIGN.md` (raiz do repo) à risca. As telas aprovadas estão no projeto do Stitch.

## Stack

- Vite + React 19 + TypeScript (strict)
- Tailwind CSS v4 (tokens em `src/styles/theme.css` via `@theme`)
- React Router
- Dexie (IndexedDB) + `dexie-react-hooks` (`useLiveQuery`)
- date-fns com locale `pt-BR`
- vite-plugin-pwa
- Vitest + Testing Library
- ESLint + Prettier
- Ícones: lucide-react (traço fino, sem emoji)
- Fonte: Geist (via `@fontsource-variable/geist` ou pacote `geist`)

Não adicionar dependências novas sem necessidade clara. Se adicionar, explicar o motivo no resumo da tarefa.

## Comandos

```bash
npm run dev        # servidor de desenvolvimento
npm run build      # build de produção
npm run preview    # testar o build (inclui PWA)
npm run test       # Vitest
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
```

## Estrutura de pastas

```
src/
  app/            # rotas, layout raiz, providers
  pages/          # uma pasta por tela (Today, Projects, ProjectDetail, Notes, NoteEditor, Habits, HabitDetail, Settings)
  components/
    ui/           # componentes visuais genéricos (Button, Card, Section, Tag, Checkbox, ProgressBar, ProgressRing, Chip, Input, TabBar, Fab, BottomSheet, EmptyState)
    <feature>/    # componentes específicos de uma área (tasks/, habits/, notes/, projects/, calendar/)
  data/
    db.ts         # instância do Dexie e schema/versões
    types.ts      # tipos do domínio
    repositories/ # funções de leitura/escrita por entidade (tasksRepo, projectsRepo...)
    hooks/        # hooks de dados (useTodayTasks, useProject, useHabitStreak...)
  domain/         # regras de negócio puras, sem React e sem Dexie (streaks, recorrência, progresso)
  lib/            # utilitários (datas, ids, backup)
  styles/
    theme.css     # tokens do DESIGN.md
```

## Regras de arquitetura

1. **Componentes de UI são burros.** `components/` só recebe dados e callbacks por props. Nada de acessar o Dexie ou chamar repositórios dentro deles.
2. **Telas (`pages/`) conectam.** Uma página usa hooks de `data/hooks` e passa os dados para os componentes.
3. **Regra de negócio em `domain/`.** Funções puras e testáveis (cálculo de sequência, próxima ocorrência de tarefa repetida, % de progresso). Toda função em `domain/` tem teste.
4. **Banco só via repositórios.** Escritas passam por `data/repositories`. Mudança de schema = nova `db.version(n)` com migração, nunca editar versão antiga.
5. **Cores e medidas só por token.** Proibido hex solto nos componentes. Usar as classes geradas pelos tokens (`bg-surface`, `text-secondary`, `bg-accent`...).

## Modelo de dados (rascunho inicial)

```ts
type ID = string; // crypto.randomUUID()
type ISODate = string; // "2026-12-14"
type ISODateTime = string;

interface Project {
  id: ID;
  name: string;
  area: "faculdade" | "estagio" | "pessoal";
  dueDate?: ISODate;
  status: "active" | "archived";
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}
interface Task {
  id: ID;
  title: string;
  projectId?: ID;
  dueDate?: ISODate;
  dueTime?: string;
  priority: "low" | "medium" | "high";
  done: boolean;
  doneAt?: ISODateTime;
  notes?: string;
  parentId?: ID;
  repeat?: RepeatRule;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}
interface Note {
  id: ID;
  title: string;
  content: string;
  projectId?: ID;
  pinned: boolean;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}
interface Habit {
  id: ID;
  name: string;
  schedule:
    | { type: "daily" }
    | { type: "weekdays"; days: number[] }
    | { type: "timesPerWeek"; count: number };
  reminderTime?: string;
  archived: boolean;
  createdAt: ISODateTime;
}
interface HabitLog {
  id: ID;
  habitId: ID;
  date: ISODate;
} // um registro por hábito por dia concluído
interface CalendarEvent {
  id: ID;
  title: string;
  start: ISODateTime;
  end?: ISODateTime;
  source: "local";
}
```

Pode evoluir, mas mudanças no modelo devem ser registradas aqui.

## Design (resumo do DESIGN.md)

- Fundo `#F7F8FA`, seções `#EEF1F6`, cards `#FFFFFF`. Profundidade por tom, **sem sombra** (exceto FAB e bottom sheet).
- Texto `#16181D` / `#5A606B`. Único destaque: índigo `#5E6AD2` (ações, progresso, concluído, selecionado). Magenta (`#FDE7F1` / `#B0105D`) **só** para urgência.
- Geist. Raios: seção 16, card 12, tag 6, chips pill.
- Alvos de toque ≥ 44px. Contraste AA.
- Na dúvida, o `DESIGN.md` vence.

## Divisão de trabalho entre agentes

- **Antigravity:** importar telas do Stitch, transformar em componentes de `components/` e `pages/` com dados de exemplo, ajustes visuais e responsividade.
- **Claude Code:** setup, tokens, `data/`, `domain/`, ligar telas aos dados, testes, PWA, backup, deploy e revisão.
- Cada agente trabalha em **sua própria branch**. Nunca os dois nos mesmos arquivos ao mesmo tempo.

## Fluxo de trabalho

- Branches: `feat/<area>-<descricao>`, `fix/...`, `chore/...`.
- Commits no padrão Conventional Commits, em português ou inglês (consistente dentro do commit).
- Antes de dizer que terminou: `npm run typecheck && npm run lint && npm run test` passando.
- Ao fim de cada tarefa, resumir: o que mudou, arquivos principais, decisões tomadas e o que ficou pendente.
- Não fazer commit/push sem eu pedir.

## Definição de pronto

- Funciona no celular (390px) e no desktop.
- Segue o `DESIGN.md`.
- Sem erros de tipo, lint ou testes.
- Dados persistem após recarregar a página.
