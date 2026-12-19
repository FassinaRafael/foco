# foco → Obsidian (primeira versão)

Aprovada pelo Rafael em 2026-12-19 (doc "foco → Obsidian, primeira versão"). Esta versão só manda notas do foco para o vault (`FassinaRafael/vaultBiblioteca`). O caminho de volta fica para as próximas etapas.

## Como funciona

- O navegador escreve no GitHub direto, pela API de conteúdo (`GET`/`PUT /repos/{dono}/{repo}/contents/{caminho}`). Não passa nada pelo servidor do foco (`api/` não muda).
- A chave é um token _fine-grained_ do GitHub com acesso só ao repositório do vault e permissão **Contents: Read and write**. Fica só no aparelho (`localStorage` `foco_vault_v1`), nunca no backup. Se o GitHub recusar a chave, o envio para e Ajustes mostra o aviso com "Trocar chave"; as notas esperam.
- No PC, o plugin Obsidian Git com _auto-pull_ traz o que o foco mandou.

## Ajustes → Obsidian

- **Desligado:** linha "Ligar ao Obsidian". Abre a folha com o repositório (já com `FassinaRafael/vaultBiblioteca`), o campo de chave escondido, "Como criar a chave" e o botão "Testar e ligar". O teste lê o repositório e mostra um erro claro (chave recusada, repositório que a chave não vê, sem internet). Escrever só dá para testar escrevendo, então uma chave sem escrita aparece no primeiro envio.
- **Ligado:** "Ligado ao vaultBiblioteca", "Último envio: hoje, 14:32", quantas notas esperam ("3 notas esperando internet"), "Enviar agora" e "Desligar".
- **Erro de chave:** "Não consegui enviar: o GitHub recusou a chave." e "Trocar chave".

## Selo na nota

Acima do título: "Enviando para o Obsidian" (ou "Esperando internet" sem conexão), "No Obsidian", "No Obsidian, curada" e "Atualização na Inbox". Uma nota já curada que mudou no foco ganha o botão **Enviar atualização**. Abrir uma nota enviada confere o arquivo dela no vault uma vez, para o selo saber se ela foi curada.

## O que vai

- Notas comuns com texto, fora da lixeira, e a nota do dia.
- Tarefas só como checklist dentro da nota e no resumo do dia. Projetos, hábitos, eventos e anexos ficam no foco.
- Nota com `#private` no título ou no texto nunca vai.
- Só notas criadas ou editadas depois de ligar. Mexer só no pino ou no projeto não conta como edição (regra do `updateNote`).
- Quando: alguns segundos (4 s) depois da última mudança, ao abrir o app, quando a internet volta, ao voltar para o app e em "Enviar agora". Sem internet, tenta de novo esperando cada vez mais (30 s, dobrando até 15 min).

## Nota comum → `01_Inbox/<título>.md`

- Nome: o título sem os caracteres que o Obsidian recusa (`* " \ / < > : | ? # ^ [ ]`), até 80 letras. Sem título: "Nota do foco 2026-12-19 1432" (quando foi criada).
- Se já existe um arquivo com esse nome que não é desta nota, usa "Título (foco)", depois "Título (foco 2)"…
- O nome não muda depois do primeiro envio. Mudar o título só muda o H1.
- Conteúdo: frontmatter mínimo (`foco_id`, `type: fleeting`, `status: draft` e `tags: - proj/<slug>` quando a nota tem projeto), o título como H1 e o texto em Markdown.
- Conversão: parágrafos, títulos (um nível abaixo do H1 do título), negrito, itálico, riscado, código, citação, listas, links `http`/`mailto` e checklists (`- [ ]` / `- [x]`). Item ligado a uma tarefa ganha `[due:: AAAA-MM-DD] [priority:: high|medium|low]`.

## Nota do dia → `05_Journal/AAAA-MM-DD.md`

- Sem arquivo: cria no esquema diário do vault (`id`, `title`, `type: daily`, `status: in-progress`, `date`, `tags: type/daily`), com o H1 da data, as três seções do template vazias e a seção do foco no fim.
- Com arquivo: troca só o que está entre `%% foco:início %%` e `%% foco:fim %%`. Sem esse bloco, acrescenta "## Do foco" e o bloco no fim.
- O bloco tem o texto da nota do dia e "### Feito no dia": tarefas feitas, hábitos marcados e minutos de foco. O resumo muda ao longo do dia, então a nota do dia dos últimos 7 dias é reenviada quando o bloco muda.

## Atualizar sem sobrescrever

- O foco guarda o caminho e o `sha` de cada nota enviada (tabela `vaultLinks`).
- Enquanto a nota está na Inbox sem mudança no vault, cada edição reescreve o mesmo arquivo.
- Se o arquivo mudou ou saiu da Inbox, o foco para de mexer nele e mostra "Enviar atualização".
- O botão cria `01_Inbox/Atualização - <nome>.md` com `foco_id`, `foco_atualiza: "[[<nome>]]"`, "## O que mudou" (linhas novas e linhas que saíram) e "## Versão atual" (o texto inteiro).
- Uma atualização pendente por nota: enquanto ela está intocada na Inbox, reenviar reescreve a mesma. Depois que a curadoria usa (apaga ou muda), o próximo envio cria outra.
- O foco nunca apaga nada no vault.

## Dados

- Dexie v8: tabela `vaultLinks` (id = id da nota). Entra no backup como seção opcional; a chave não entra.
- Mensagem de commit: "foco: <título da nota>", "foco: atualização de <título>" e "foco: nota do dia AAAA-MM-DD".

## Diferenças em relação ao doc aprovado

- A tag do projeto é o nome em minúsculas, sem acento, com hífen só onde o nome tem espaço ou sinal: "Finance Quest" vira `proj/finance-quest`, mas "MedFlow" vira `proj/medflow` e "QuadraFácil" vira `proj/quadrafacil` (o vault usa `proj/quadra-facil`). Separar palavras grudadas erraria outros nomes.
- A conversão para Markdown ficou em `src/lib/vaultMarkdown.ts`, não em `domain/`, porque usa o `DOMParser`.

## Fora desta versão

- Obsidian → foco (etapa 2) e tarefas do vault no foco (etapa 3).
- Anexos, hubs, hábitos e eventos.
- Obsidian Git no celular.

## No vault (depende do sim do Rafael)

Ajuste no `/curate-inbox`: manter o `foco_id` ao promover uma nota, e tratar os arquivos "Atualização - …" como mudanças a juntar na nota apontada por `foco_atualiza`. Não foi feito nesta entrega.
