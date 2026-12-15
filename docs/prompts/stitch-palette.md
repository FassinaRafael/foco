# Prompt: duas cores novas para o foco (Stitch)

Para o **Antigravity**. Pedido do Rafael em 2026-12-15: o painel ([`docs/specs/2026-12-15-dashboard.md`](../specs/2026-12-15-dashboard.md)) precisa de 2 cores além do indigo, como na imagem de referência [`docs/references/dashboard/dashboard-reference.jpg`](../references/dashboard/dashboard-reference.jpg). Você propõe a paleta no Stitch e o Rafael escolhe.

> **Regra de parada.** Nada muda no código antes da aprovação do Rafael. Não edite `src/styles/theme.css`, `DESIGN.md` nem `AGENTS.md`, não crie tokens e não use as cores novas em nenhum componente até o Rafael dizer qual opção quer (por escrito, no chat ou no `HANDOFF.md`). Se ele pedir ajustes, gere de novo no Stitch e volte a perguntar.

## Passos

1. Leia o `DESIGN.md` (seção 2, cores e regras) e abra a imagem de referência e a spec do painel.
2. No projeto do Stitch do foco (onde estão as telas aprovadas), cole o prompt abaixo. Ele está em inglês porque o Stitch responde melhor assim; os textos das telas continuam em português.
3. Gere **2 ou 3 opções** de paleta, cada uma aplicada às mesmas telas (lista no prompt), em **claro e escuro**.
4. Mostre as opções ao Rafael: capturas das telas e, para cada opção, a tabela de hex (claro e escuro) com o contraste de cada par texto/fundo. Diga qual você recomenda e por quê, em uma frase.
5. **Pare e espere a escolha.**
6. Depois da aprovação, num branch `feat/palette` a partir da `main`:
   - tokens em `src/styles/theme.css` (claro + `:root.dark`), com os nomes aprovados (provisórios: `positive`, `positive-tint`, `positive-text`, `milestone`, `milestone-tint`, `milestone-text`; nenhum pode ter nome de utilidade do Tailwind, ver `AGENTS.md`);
   - `DESIGN.md`: as linhas novas na tabela da seção 2 e as **regras de uso** (onde cada cor pode e não pode aparecer), trocando "No extra accent colors" pela regra nova;
   - `AGENTS.md`: as classes novas na tabela de tokens;
   - capturas da opção aprovada em `docs/references/palette/` (para o painel e o calendário consultarem);
   - `HANDOFF.md`: qual opção foi aprovada e o que ela muda;
   - checks (`typecheck`, `lint`, `test`, `build`) e merge só quando o Rafael pedir;
   - só tokens e documentação nesta etapa.

   Usar as cores nas telas é trabalho do painel (`feat/dashboard`) e, depois, do calendário.

## Prompt para colar no Stitch

```text
Context: "Foco" is a personal, mobile-first productivity PWA (tasks, calendar, projects, notes, habits) for one person. UI language is Brazilian Portuguese. Font: Geist. The design is calm minimalism: a light neutral base, depth through tone (bg -> surface-tint -> surface) and hairline shadows, and ONE vivid accent, indigo. No gradients, no emoji, no all-caps labels, thin line icons (Lucide).

Current palette (keep all of it):
- Light: bg #F7F8FA, surface #FFFFFF, surface-tint #EEF1F6, text-primary #16181D, text-secondary #5A606B, track #E7EAF0, accent (indigo) #5E6AD2, accent-text #4651B8, accent-tint #E3E6FA, urgent (magenta, only for overdue/due today) text #B0105D on #FDE7F1, danger (red, only for destructive actions) #B42318.
- Dark: bg #111318, surface #1F232C, text-primary #F1F3F6, track #2B303C, accent #737EE6, accent-text #A5AEFA, accent-tint #252A47, urgent text #F9A8D0 on #3D1829, danger #F97066.

Task: propose 2 or 3 palette options that add exactly TWO new semantic colors, each as a family of three tokens (solid, tint background, text on tint):
1. GREEN ("positive"): done / on track / project delivered. Used for: filled segments of progress bars on the dashboard, past days in a weekly bar chart, "on track" days in a mini month calendar, a delivered project bar.
2. ORANGE ("milestone"): project deadlines (milestones) and, as an option to evaluate, the "now" marker (current-time line). Used for: deadline dots on the month calendar and on a project timeline, and the vertical "today" line of the timeline.

Constraints:
- Indigo stays the primary accent (actions, selection, focus). The new colors are semantic only, never decorative, never large background areas (no colored cards).
- The orange must be clearly different from the existing danger red (#B42318) and the urgent magenta (#B0105D), including for people with red-green color blindness; the green must be distinguishable from the orange in the same view.
- Give light AND dark values for each token. Text-on-tint pairs and white text on the solid color must pass WCAG AA (4.5:1) in both themes; report the contrast ratios.
- Muted, slightly desaturated tones that sit well next to #5E6AD2 indigo, not neon.

Show each option applied to the same screens, in light and dark (390px mobile and one 1280px desktop):
- "Painel" (dashboard): a "Foco do dia" card with a segmented progress bar (2/5) and a "Focar" button; a "Semana" card with 7 vertical bars Mon-Sun (past days in green with the % on top, today highlighted in the dark primary color, future days empty with the planned count); a "Projetos no tempo" timeline (one bar per project from start to deadline, % inside, an orange deadline marker, a vertical today line, one overdue project in the existing magenta urgent style, one delivered project in green); two "Em andamento" project cards with a big %; a mini month calendar with green "em dia" days, orange deadline dots and today highlighted.
- "Hoje": the existing progress ring card and the agenda "now" line, once with the indigo now line and once with the orange now line, so the choice can be compared.
Use realistic Portuguese content (e.g. projects "Monografia", "Estágio: relatório", "Site pessoal"; days "Seg 15" to "Dom 21").

For each option, give it a short name and output a token table: token | light hex | dark hex | contrast of its text pair.
```

## O que levar ao Rafael

- As 2 ou 3 opções, com capturas e a tabela de hex.
- As perguntas que a escolha responde (estão em "Decisões em aberto" da spec do painel): o laranja vira o "agora" do app inteiro? O verde fica só no painel e no calendário ou vai para os checks e o anel de Hoje? Listras nas partes vazias das barras entram como exceção?
- Nada de código ou token antes da resposta dele.
