---
description: Verifica ou aplica atualizações do núcleo MEF a partir do repositório central GitHub.
agent: mef-orchestrator
---

Execute a atualização do MEF no projeto atual (raiz do projeto consumidor):

node .opencode/scripts/mef-update.mjs $ARGUMENTS

## Modos
- Sem argumentos ou `--check`: diagnóstico somente leitura; compara `VERSION` local x remota e lista diferenças por categoria (SOBRESCREVER, PROTEGIDO, PROIBIDO). Não altera arquivos.
- `--apply`: aplica apenas os arquivos Core permitidos (`.opencode/agents/*`, `.opencode/commands/*`, `.opencode/scripts/*`, `.opencode/schemas/*`), solicitando confirmação explícita antes de gravar. Use `--yes` apenas se o usuário autorizou expressamente.
- `--core <dir>`, `--remote <url>`, `--ref <branch>`, `--project <dir>`, `--json`, `--help`: opções adicionais documentadas em `docs/mef/MEF-UPDATE-GUIDE.md`.

## Fluxo obrigatório
1. Confirme que o diretório atual é a raiz de um projeto com MEF instalado e com `VERSION` válido.
2. Execute primeiro `node .opencode/scripts/mef-update.mjs --check` e apresente o relatório ao usuário.
3. Antes de `--apply`, confirme: backup/commit prévio do projeto e aceitação explícita da lista de arquivos a sobrescrever.
4. Após `--apply`, apresente `git status` e `git diff --stat` e liste os arquivos PROTEGIDO que exigem merge manual (`AGENTS.md`, `opencode.jsonc`, `standards/*`, `templates/*`).

## Restrições
- Nunca altere `docs/mef/PROJECT_PROFILE.md`, `opencode.jsonc`, `AGENTS.md` existente, `.env*`, segredos ou código do produto.
- Nunca execute `git push`, deploy, migração ou exclusão fora da pasta temporária.
- Se o usuário pedir apenas "atualizar", inicie em modo `--check` e aguarde aprovação antes de aplicar.
