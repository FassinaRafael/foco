# Plano: foco → Obsidian (primeira versão)

Spec: `docs/specs/2026-12-19-obsidian-vault.md`. Branch `feat/obsidian-vault`.

1. **Regras puras** (`src/domain/vaultExport.ts` + testes): nome e caminho dos arquivos, frontmatter da Inbox e da atualização, bloco do foco no Journal e arquivo diário novo, "O que mudou", tag do projeto, `#private`, quando enviar (`needsAutoSend`) e o selo da nota (`vaultNoteStatus`).
2. **Markdown** (`src/lib/vaultMarkdown.ts` + testes): HTML do TipTap para Markdown, com os campos da tarefa nos itens ligados.
3. **GitHub** (`src/lib/githubVault.ts` + testes com `fetch` falso): `checkRepo`, `getFile`, `putFile`, base64 UTF-8 e `VaultError` com o tipo do erro (chave, conflito, rede, limite).
4. **Chave no aparelho** (`src/lib/vaultStore.ts` + testes): `foco_vault_v1` com repositório, chave, quando ligou, último envio e erro de chave.
5. **Banco**: `db.version(8)` com `vaultLinks`; `data/repositories/vaultLinksRepo.ts`; backup com seção opcional `vaultLinks`; teste de migração 7 → 8.
6. **Envio** (`src/data/vaultSync.ts` + testes com um GitHub em memória): `syncVault`, `sendVaultUpdate`, `refreshVaultLink`, `countPending`.
7. **Ganchos** (`src/data/hooks/useVaultSync.ts`): `useVaultSync` no `RootLayout` (4 s depois da mudança, ao abrir, `online`, ao voltar), nova tentativa de 30 s a 15 min, `requestVaultSync`, `requestVaultUpdate`, `useVaultSyncStatus`, `useVaultPendingCount`, `useNoteVaultStatus`.
8. **Telas**: `pages/Settings/ObsidianSection.tsx` (seção e folha de ligar/trocar chave) e `pages/NoteEditor/NoteVaultStatus.tsx` (selo e "Enviar atualização"), com testes. `Input` aceita `type="password"` e `autoComplete`.
9. **Docs**: esta spec e plano, `AGENTS.md` e `HANDOFF.md`.
