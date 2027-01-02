# Guia de Uso — Comando `/mef-update`

Este guia descreve como usar o comando `/mef-update` para manter um projeto consumidor sincronizado com o núcleo do **MoTech Engineering Framework (MEF)**.

## Objetivo

O `/mef-update` compara a versão local do MEF com a versão mais recente do repositório central e aplica atualizações seguras nos arquivos padronizados do framework, preservando customizações locais e arquivos sensíveis.

## Onde executar

Execute o comando na raiz do projeto consumidor que já possui o MEF instalado.

## Comando

```text
/mef-update [--check|--apply] [opções]
```

Também é possível executar o script diretamente:

```bash
node .opencode/scripts/mef-update.mjs --check
node .opencode/scripts/mef-update.mjs --apply
```

## Modos

### `--check` (padrão)

- Não modifica arquivos.
- Compara `VERSION` local com a `VERSION` do núcleo remoto.
- Lista diferenças por categoria (SOBRESCREVER, PROTEGIDO, PROIBIDO).
- Indica se há atualização disponível.

### `--apply`

- Aplica apenas arquivos da categoria **SOBRESCREVER** (core do MEF).
- Solicita confirmação explícita antes de copiar arquivos (a menos que `--yes` seja informado).
- Atualiza o arquivo `VERSION` quando o núcleo estiver à frente.
- Não sobrescreve arquivos protegidos nem arquivos proibidos.

## Opções

| Opção | Descrição |
|---|---|
| `--check` | Modo diagnóstico (padrão). |
| `--apply` | Aplica atualização dos arquivos core após confirmação. |
| `--yes`, `-y` | Confirma automaticamente no modo `--apply`. |
| `--remote <url>` | URL do repositório Git central do MEF. |
| `--ref <branch>` | Branch/tag do repositório central (padrão: `main`). |
| `--core <dir>` | Usa clone local do núcleo MEF (sem rede). |
| `--project <dir>` | Raiz do projeto consumidor (padrão: diretório atual). |
| `--json` | Saída em JSON. |
| `--help`, `-h` | Exibe ajuda. |

## Classificação de arquivos (política de segurança)

### SOBRESCREVER (Core - Automático)
Atualizados automaticamente no modo `--apply`:

- `.opencode/agents/*`
- `.opencode/commands/*`
- `.opencode/scripts/*`
- `.opencode/schemas/*`

### PROTEGIDO (Manual - Reportar Diff)
Nunca sobrescritos automaticamente; o script apenas reporta diferenças para revisão manual:

- `AGENTS.md`
- `opencode.jsonc` (e `opencode.json`, se existir)
- `standards/*`
- `templates/*`
- `VERSION` (atualizado no `--apply` quando o núcleo está à frente, conforme fluxo de sincronização)

### PROIBIDO (Ignorar)
Nunca lidos para aplicação nem alterados:

- `docs/mef/PROJECT_PROFILE.md`
- `.git/`
- `.env*`
- Segredos/credenciais/chaves (`*.key`, `*.pem`, `*service-account*.json`, etc.)
- Qualquer arquivo fora do escopo do framework

## Fluxo recomendado

1. Faça backup/commit do estado atual do projeto.
2. Execute `node .opencode/scripts/mef-update.mjs --check`.
3. Revise o relatório:
   - arquivos Core a atualizar;
   - arquivos protegidos com diferença (merge manual, se necessário).
4. Execute `node .opencode/scripts/mef-update.mjs --apply`.
5. Confirme a aplicação quando solicitado.
6. Revise o resultado com `git status` e `git diff`.
7. Faça merge manual de arquivos protegidos (ex.: `AGENTS.md`, `opencode.jsonc`, `standards/*`) quando aplicável.

## Exemplos

### Diagnóstico padrão

```bash
node .opencode/scripts/mef-update.mjs --check
```

### Aplicar atualização com confirmação

```bash
node .opencode/scripts/mef-update.mjs --apply
```

### Aplicar sem prompt interativo (uso controlado)

```bash
node .opencode/scripts/mef-update.mjs --apply --yes
```

### Usar repositório/branch alternativo

```bash
node .opencode/scripts/mef-update.mjs --check --remote https://github.com/BlainyArck/MoTechEngineeringFramework.git --ref main
```

### Usar núcleo local (offline)

```bash
node .opencode/scripts/mef-update.mjs --check --core D:\caminho\para\MoTechEngineeringFramework
```

## Saída esperada

O relatório exibe:

- versão local e versão do núcleo;
- status (atualizado, atualização disponível, à frente);
- lista de arquivos SOBRESCREVER novos/modificados;
- lista de arquivos PROTEGIDO com diferenças (para revisão manual);
- aviso de proteção para arquivos PROIBIDO/fora de escopo.

## Erros comuns e resolução

### `Git não está instalado ou não foi encontrado no PATH`
- Instale o Git e confirme com `git --version`.
- Ou use `--core <dir>` apontando para um clone local do núcleo.

### Falha ao clonar repositório remoto
- Verifique conexão de rede e URL.
- Verifique se a branch (`--ref`) existe.
- Tente novamente com `--core` usando clone local.

### `VERSION não encontrado` / versão inválida
- Execute na raiz de um projeto que já possui MEF instalado.
- Confirme se o arquivo `VERSION` existe e está no formato semântico (ex.: `1.2.0`).

## Segurança e limites

- O script não faz `git push`, deploy, migração ou alteração de produção.
- Não altera `docs/mef/PROJECT_PROFILE.md`.
- Não altera `.env*`, segredos ou chaves.
- Não sobrescreve automaticamente arquivos protegidos.
- Sempre revise `git diff` após aplicar.

## Referências

- `docs/mef/specs/MEF-UPDATE-SPEC.md`
- `.opencode/commands/mef-update.md`
- `.opencode/scripts/mef-update.mjs`
