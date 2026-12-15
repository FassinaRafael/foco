# Refinamento visual (Antigravity)

Proposta aprovada pelo Rafael em 2026-12-15 (canvas com antes e depois de Hoje, Hábitos e Projetos, no claro e no escuro). Objetivo: o foco ficar mais detalhado, moderno e com cara própria **sem mudar o design**. É uma camada de acabamento por cima do que já existe.

## O que não muda

- Paleta, fonte (só Geist), escala de texto, raios, espaçamentos e estrutura das telas. Nenhuma tela nova, nenhuma navegação nova.
- Regras do `DESIGN.md`: sem gradiente, sem emoji, sem caixa alta, magenta só para urgência, ícones Lucide com traço 1.75, profundidade por tom (bg → surface-tint → surface).
- Cores só por token: hex/rgb só em `src/styles/theme.css` (o ESLint barra no resto).
- Dados e lógica: nada no Dexie, nos hooks de dados ou nas rotas. Se um item precisar de dado novo (ex.: trilha de 7 dias do hábito), derive do que já existe e teste a função pura.

## Tokens novos (`src/styles/theme.css`)

- `--shadow-hairline`: claro `0 0 0 1px rgba(22,24,29,0.05), 0 1px 2px rgba(22,24,29,0.04)`; escuro `inset 0 1px 0 rgba(255,255,255,0.04), 0 0 0 1px rgba(255,255,255,0.03)` (mesmo padrão do `.shadow-float` no `:root.dark`).
- `--shadow-float` do FAB com tom de indigo no claro: `0 8px 24px rgba(70,81,184,0.28)` (pode ser um `--shadow-fab` separado para não mexer no bottom sheet).
- Duração e curva das animações, se ajudar (ex.: `--ease-out-soft`).

Atualize o `DESIGN.md` junto: a regra "sem sombra exceto FAB e bottom sheet" passa a aceitar a sombra hairline nos cartões.

## Mudanças, por ordem de trabalho

1. **Base (tokens + cartões):** `shadow-hairline` nas superfícies brancas sobre o tint (`Card`, `TaskRow`, `HabitRow`, `ProjectCard`, `EventCard`, cartão do progresso em Hoje). No escuro a hairline substitui a borda, sem dobrar.
2. **Progresso em segmentos (assinatura 1):**
   - `ProgressRing`: novo modo `segments={total}` + `done={n}`. Um arco por item com folga pequena entre eles (no canvas: 9 itens, `stroke-dasharray` por segmento, ~1.5 de folga); feitos em `accent`, o próximo em `accent-tint`, o resto em `track`. Com `total` 0 ou acima de ~24, cai no anel contínuo de hoje.
   - `ProgressBar`: mesmo modo segmentado (segmentos de 6px de altura, 3px de gap, `rounded`), usado em `ProjectCard` e no detalhe do projeto. Mesmo fallback.
   - Em Hoje, ao lado do anel: "3 de 9 feitos", "Faltam 6 para fechar o dia" e dois mini chips ("2 de 6 tarefas", "1 de 3 hábitos") com ícone.
3. **Trilha da semana nos hábitos (assinatura 2):** `HabitRow` ganha à direita 7 pontinhos (6px) dos últimos 7 dias: feito `accent`, não feito `track`, hoje com anel de 2px `accent-tint`. Abaixo do nome, linha secundária com a sequência ("9 dias seguidos") no lugar do rótulo solto da direita. Só conta dias em que o hábito estava agendado; dias fora da agenda ficam como pontinho vazado.
4. **Cabeçalhos e navegação:**
   - `Section`: contador em pílula ao lado do título (texto caption, fundo `surface`).
   - `TabBar`: aba ativa com pílula `accent-tint` 56×30 atrás do ícone.
   - Cartão de sequência em Hábitos: ícone em quadradinho `accent-tint`, número grande e chip "Igual ao recorde"/"Novo recorde" quando valer.
5. **Tarefas e agenda:**
   - `TaskRow` feita: fundo transparente com borda interna sutil, texto `secondary` riscado (some um pouco, mas continua legível).
   - Tag urgente com pontinho antes do texto; horário com ícone de relógio.
   - `NowLine`: hora atual numa pílula `accent-tint` e o ponto com halo `accent-tint`.
   - Próximo evento com chip "em 2 h 47"; eventos passados com `surface` mais apagado e duração visível.
   - Chips de filtro em Projetos com contagem; cabeçalho de área com ícone e contador; linha "Próxima: …" com a próxima tarefa e o prazo em chip.
6. **Estados vazios:** `EmptyState` com ícone dentro de um círculo `accent-tint` (40px), título e uma frase.
7. **Microinterações** (todas desligadas com `prefers-reduced-motion: reduce`):
   - `Checkbox`: o check se desenha (~180ms, `stroke-dashoffset`).
   - Texto riscado anima da esquerda para a direita (~200ms).
   - Segmento do anel e da barra preenche ao marcar.
   - Toque em cartões e linhas: `scale(0.98)` rápido.
   - `Fab`: brilho interno sutil e o "+" gira 45° quando a captura rápida está aberta.

## Arquivos prováveis

`src/styles/theme.css`, `DESIGN.md`, `components/ui/{ProgressRing,ProgressBar,Section,TabBar,EmptyState,Checkbox,Fab,Card,Chip,Tag}.tsx`, `components/tasks/TaskRow.tsx`, `components/habits/{HabitRow,WeekStrip,Heatmap}.tsx`, `components/projects/{ProjectCard,AreaGroup}.tsx`, `components/calendar/{NowLine,EventCard}.tsx`, `pages/Today/TodayPage.tsx` e a página de Hábitos (cartão de sequência).

## Critérios de aceite

- Hoje, Hábitos e Projetos ficam como no canvas aprovado, no claro e no escuro, sem mudar layout nem fluxo.
- Leitores de tela: anel e barra segmentados mantêm `aria-label`/`role` com "X de Y"; pontinhos da trilha têm rótulo ("Últimos 7 dias: 5 feitos") e são `aria-hidden` individualmente.
- Contraste AA nos textos novos (pílulas, chips, contadores) nos dois temas.
- Com movimento reduzido, nenhuma animação nova roda.
- `npm run typecheck`, `npm run lint`, `npm run test` e `npm run build` passando; testes para a função pura da trilha de 7 dias e para a divisão em segmentos.
- Trabalhe num branch `feat/ui-refinement` e deixe o Rafael ver o preview da Vercel antes de juntar na `main`.
