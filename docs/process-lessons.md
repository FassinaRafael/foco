# Lições de processo — do medflow para o foco

Leitura do histórico do **medflow** (128 commits, de 06 a 14/12/2026), olhando só **processo e desenvolvimento**, não o conteúdo do produto. Cada lição diz o que aconteceu, a evidência no repositório e o que muda no foco. As regras que saíram daqui estão no `AGENTS.md`; este arquivo guarda o porquê delas.

---

## O que deu errado

### 1. Começou grande demais e sem trilhos

- **Evidência:** o primeiro commit tinha **48 arquivos e 18.062 linhas** ("multi-semester PWA with responsive iPad UI and Supabase sync"). Não havia `AGENTS.md`, `CLAUDE.md` nem `DESIGN.md`, que só surgiram em 12/12, **6 dias e 28 commits depois**.
- **Consequência:** nos dias 2 e 3 vieram 4 commits de "resolve audit findings" com **~3.900 linhas adicionadas em 88 arquivos**. Os problemas não foram pegos na hora; viraram uma auditoria em lote.
- **No foco:** regras, design, tokens, lint e estrutura vieram **antes** da primeira tela. Cada feature passa por revisão ao terminar (`AGENTS.md` → _Como uma feature é feita_).

### 2. Testes chegaram depois do código

- **Evidência:** o primeiro arquivo de teste de verdade veio no commit de correção de auditoria. Dos 36 arquivos de teste, 21 foram criados num único dia (13/12). Nunca houve teste de componente.
- **No foco:** `domain/` exige teste desde o início. Um bug corrigido ganha um teste que o reproduz. Teste de componente é bem-vindo quando a interação for crítica (checkbox, captura rápida).

### 3. Componente "deus"

- **Evidência:** `App.tsx` com **2.103 linhas** (único lugar com `useLiveQuery`, estado global e navegação), mais 5 arquivos com mais de 1.250 linhas (`TodayScreen`, `repository.ts`, `FreeWindowPlannerSheet`, `ImportScheduleScreen`, `cloudSync.ts`). O próprio AGENTS do medflow teve que pedir "prefira extrair em vez de crescer".
- **No foco:** cada página busca seus dados pelos hooks de `data/hooks`. Há limite de tamanho: ~300 linhas por componente e ~500 por módulo, e a divisão acontece antes de crescer.

### 4. Tokens que quebram utilidades do Tailwind sem avisar

- **Evidência:** `--spacing-md: 12px` fez `max-w-md` valer 12px. Também foi preciso um commit só para definir um token usado mas inexistente (`fix: define the xxs spacing token`).
- **Aconteceu de novo no foco:** `--spacing-screen` fazia `h-screen`/`min-h-screen` valerem **16px**. Foi pego nesta análise e renomeado para `gutter`.
- **No foco:** lista de nomes proibidos no `AGENTS.md`. Os tokens vêm todos do `theme.css` e a paleta padrão do Tailwind foi removida, então um token inexistente simplesmente não gera classe; confira no navegador.

### 5. Datas e a virada do dia

- **Evidência:** 3 commits de correção ligados a tempo ("refresh the today screen when the day changes", "move the Grade selected day after midnight", "align the useNow tick to the full minute"), mais a armadilha documentada `toISOString().slice(0,10)`, que à noite em UTC−3 cai no dia seguinte.
- **No foco:** `src/lib/dates.ts` (date keys locais, com teste). `domain/` recebe `today`/`now` por parâmetro, e haverá um `useNow()` único. Está registrado em _Armadilhas conhecidas_.

### 6. Funcionalidades transversais adicionadas tarde

- **Evidência:** desfazer exclusões, backup, campos novos no backup e o tema escuro vieram depois das telas, e cada um exigiu passar por todas elas. Exemplo: "a new persisted field must also go into the backup schemas", aprendido depois.
- **No foco:** checklist de campo novo (tipo → `db.version` → repositório → backup → testes) e desfazer obrigatório nas exclusões, definidos **antes** de existirem telas com dados.

### 7. Branches e paralelismo bagunçados

- **Evidência:** 5 branches de feature já integradas continuam no remoto, mais 3 `claude/*`. O mesmo commit "add getting-started checklist" aparece duas vezes (merge de PR). Houve um merge de `main` dentro de uma branch de sessão remota. O medflow mistura commits direto na `main`, branches locais e um PR solto.
- **No foco:** uma branch por feature, a `main` trazida para a branch antes do merge, a branch apagada depois, e merge na `main` só quando o usuário pedir. Dois agentes nunca usam a mesma pasta; quem chega depois usa `git worktree`.

### 8. Dia de 69 commits

- **Evidência:** 13/12 teve **69 commits**. Muitos foram `fix:` logo depois do `feat:` da mesma funcionalidade ("keep the debrief prompt after quick captures", "harden practice note editor saves…").
- **Leitura:** a revisão funcionou, mas o volume indica fatias grandes demais por vez. Algumas correções eram casos de borda previsíveis (título curto, exclusão concorrente, edição de fora).
- **No foco:** o spec lista os estados e casos de borda antes de codar, e a revisão os confere.

---

## O que funcionou (manter)

| Prática do medflow                                                    | Por que funcionou                                       | Como fica no foco                                          |
| --------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------- |
| `AGENTS.md` como fonte única + `CLAUDE.md` só com `@AGENTS.md`        | Acabou com regras divergentes entre ferramentas         | Igual, desde o primeiro dia                                |
| `HANDOFF.md` curto, sobrescrito, com "Próximos passos"                | Antigravity e Claude Code retomavam sem reexplicar      | Criado, com gatilho extra: entrega entre agentes           |
| Fluxo spec → plano → feat → fix de revisão → docs (a partir de 13/12) | Commits menores, menos retrabalho e documentação em dia | Virou o fluxo padrão (`docs/specs`, `docs/plans`)          |
| Engines puras com data por parâmetro, testadas                        | Regras complexas (revisões, alertas) ficaram confiáveis | `domain/` com a mesma regra                                |
| Tabela "Key files" e "Conventions & gotchas" no AGENTS                | Cada armadilha descoberta virou regra e não se repetiu  | Seção _Armadilhas conhecidas_, atualizada na mesma entrega |
| Teste que falha quando um artefato gerado fica velho (`engine.js`)    | Transformou um passo manual esquecível em erro visível  | Usar o mesmo padrão para qualquer arquivo gerado           |
| "Pendências de validação no celular" no handoff                       | O que só aparece no aparelho não se perdeu              | Seção _Sem validar no celular_ no `HANDOFF.md`             |
| Conventional Commits descritivos                                      | `git log` legível como histórico                        | Igual                                                      |

---

## O que o foco já faz melhor desde o início

- `typecheck` e `lint` existem como scripts (o medflow não tem ESLint; o portão era só teste + build).
- O ESLint **impõe** as regras de arquitetura: componentes não importam dados nem Dexie, e hex/rgb são proibidos na UI.
- Tokens são a única paleta disponível.
- Commit automático só com checks **e** revisão completa (no medflow bastava teste + build).

## Ainda em aberto

- **CI:** nenhum dos dois projetos tem GitHub Actions. Um workflow simples (typecheck, lint, test, build em cada push/PR) protegeria a `main` independentemente do agente. Sugestão para o próximo passo de infraestrutura.
- **Deploy:** definir quando o foco vai para a Vercel e se cada PR terá preview.
