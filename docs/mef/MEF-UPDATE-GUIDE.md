# Guia — Comando de Atualização do MEF (`mef-update`)

O utilitário `.opencode/scripts/mef-update.mjs` permite verificar se há uma nova versão do núcleo do **MoTech Engineering Framework (MEF)** e sincronizar os ativos padronizados em um projeto consumidor, sem sobrescrever as configurações nem o perfil do produto.

Ele usa apenas o Node.js (módulos nativos) e o `git` CLI — **nenhuma dependência externa**.

## 1. Requisitos

- Node.js 18+ e `git` disponíveis no `PATH`.
- Executar a partir da **raiz do projeto consumidor** (ou informar `--project <dir>`).
- O projeto consumidor deve possuir `VERSION` na raiz.

## 2. Verificar atualizações (somente leitura)

```bash
node .opencode/scripts/mef-update.mjs
```

Por padrão o script roda em **modo `--check`**: não grava nenhum arquivo e exibe:

- versão local (`VERSION` do consumidor) e versão do núcleo;
- situação (`ATUALIZAÇÃO DISPONÍVEL`, `ATUALIZADO` ou `PROJETO À FRENTE DO NÚCLEO`);
- seção correspondente do `CHANGELOG.md` do núcleo;
- `git diff --stat` entre a tag `v<versão-local>` e `HEAD` do núcleo, quando disponível;
- inventário dos ativos do MEF classificados como `NOVO`, `MODIFICADO`, `IGUAL`, `PRESERVADO` ou `BLOQUEADO_SYMLINK`;
- lista de arquivos que exigem merge manual.

### Fonte do núcleo

Por padrão, o script consulta o repositório remoto do núcleo (`https://github.com/BlainyArck/MoTechEngineeringFramework.git`, branch `main`) em um diretório temporário que é removido ao final.

Para apontar outro remoto, branch ou um clone local:

```bash
# Outro remoto / branch
node .opencode/scripts/mef-update.mjs --remote <url-do-nucleo> --ref main

# Clone local do núcleo (sem acesso à rede; útil para homologação)
node .opencode/scripts/mef-update.mjs --core D:\caminho\MoTechEngineeringFramework

# Projeto consumidor em outro diretório
node .opencode/scripts/mef-update.mjs --project D:\caminho\projeto-produto --core D:\caminho\nucleo
```

## 3. Aplicar atualizações

```bash
node .opencode/scripts/mef-update.mjs --apply
```

O script exibe o relatório e pede confirmação antes de gravar. Para execução não interativa (CI/homologação), use `--yes`:

```bash
node .opencode/scripts/mef-update.mjs --apply --yes --core D:\caminho\nucleo
```

Para integração com outras ferramentas, `--json` retorna o resumo estruturado (sem saída de relatório em texto).

### O que é sincronizado (allowlist estrita)

Apenas estes caminhos do núcleo podem ser criados ou atualizados no consumidor:

- `.opencode/` (agents, commands, scripts)
- `standards/`
- `templates/`
- `AGENTS.md` *(somente se ainda não existir no consumidor)*
- `VERSION` *(somente quando a versão do núcleo for superior à local)*

**Nenhum arquivo local é removido** — arquivos personalizados dentro de `.opencode/` ou `standards/` do consumidor permanecem intactos.

### O que jamais é sobrescrito

| Caminho | Comportamento |
|---|---|
| `docs/mef/PROJECT_PROFILE.md` | Preservado sempre (fora da allowlist). |
| `opencode.jsonc` / `opencode.json` | Se existir, preservado e listado para merge manual. Se não existir, o baseline do núcleo é copiado. |
| `AGENTS.md` | Se existir, preservado conforme `README.md` (integração manual). |
| `.env`, `.env.*`, `*.key`, `*.pem`, `*service-account*.json`, `*secret*`, `*credential*` | Bloqueados por padrão em qualquer caminho. |
| Código do produto, `migrations/`, `.github/workflows/`, `infra/`, `deploy/`, `production/` | Fora da allowlist: nunca lidos nem alterados. |
| Symlinks no destino | Classificados como `BLOQUEADO_SYMLINK` e ignorados. |

## 4. Boas práticas e reversão

1. Antes de `--apply`, faça commit ou backup do projeto consumidor e execute `--check` para revisar o relatório.
2. Após aplicar, rode `git status` e `git diff` e valide os comandos MEF no OpenCode.
3. Se houver divergência em `opencode.jsonc` ou `AGENTS.md`, mescle manualmente as novas regras do núcleo sem descartar as configurações do produto.
4. Para reverter: `git restore .` (ou `git checkout -- .`) no projeto consumidor, ou restaurar o backup/comit anterior.

## 5. Solução de problemas

- **`VERSION não encontrado`**: o diretório atual não é a raiz de um projeto MEF; use `--project`.
- **`Falha ao consultar o núcleo`**: sem rede, credenciais ou branch incorreta; use `--core <clone-local>` e/ou `--ref`.
- **`VERSÃO LOCAL INVÁLIDA`**: o `VERSION` local não segue `MAJOR.MINOR.PATCH`; corrija manualmente antes de atualizar.

---
*Política relacionada: `README.md` (seção 4 — Arquitetura híbrida) e `standards/ENGINEERING-POLICY.md`.*
