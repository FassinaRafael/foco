# Plano: momentos marcantes

Spec: `docs/specs/2026-12-16-motion-moments.md`. Um commit por passo; checks verdes antes do push.

1. **Base:** `src/styles/moments.css` (importado por `index.css`), `celebrateFeedback` em `lib/haptics.ts`, `useCountUp` + `CountUp`. Testes de CSS (≤ 420 ms, tudo desligado em movimento reduzido) e do hook.
2. **Tarefa e dia:** `Checkbox` (pop, ripple, check), risco em `TaskRow`/`HabitRow`, `ProgressRing` (varredura, `celebrate`), `ProgressCard` ("+1", fechar o dia). Testes.
3. **Hábito:** `HabitCounterButton` (aperto, número, meta), `HabitRow` (fundo, ponto, sequência). Testes.
4. **Painel:** cascata nas colunas, barras da semana, `ProgressBar.animateIn`, números contando. Testes.
5. **Abas:** indicador deslizante e pulo do ícone em `TabBar`; entrada da tela por direção em `RootLayout`. Testes.
6. **Docs:** `DESIGN.md` §5 (exceção), `AGENTS.md`, `HANDOFF.md`. Revisão do diff.
