# MoTech Engineering Framework (MEF) 1.0

Framework híbrido de engenharia de software assistida por IA para os produtos MoTech.

**Arquitetura:** núcleo central + configuração local por produto  
**Agentes:** especializados, coordenados por um agente principal  
**Autonomia:** semiautônoma, com aprovação para comandos e operações sensíveis

## 1. O que este pacote contém

- `AGENTS.md`: política geral do framework.
- `opencode.jsonc`: configuração de projeto para OpenCode.
- `.opencode/agents/`: orquestrador e sete agentes especializados.
- `.opencode/commands/`: comandos de fluxo MEF.
- `standards/`: políticas e critérios de engenharia.
- `templates/`: modelos de especificação, ADR, tarefa, QA e release.
- `products/`: perfis iniciais para os três produtos MoTech.
- `INSTALL-WINDOWS.md`: instalação no Windows.
- `INSTALL-GENERIC.md`: instalação em outros ambientes.

## 2. Princípio de segurança

Este pacote não conhece ainda as tecnologias, comandos de build, estrutura de pastas ou infraestrutura real dos três produtos. Portanto, os perfis deixam esses dados como `A CONFIRMAR`.

**Não execute migrações, exclusões, alterações de produção ou deploys com base em suposições.** Primeiro faça o inventário do projeto e atualize seu perfil técnico.

## 3. Instalação recomendada

Comece instalando o MEF em apenas um produto-piloto: Escola de Intercessão Adonai Tzvaot.

1. Faça backup ou commit do estado atual do projeto.
2. Copie a pasta `.opencode/` para a raiz do projeto.
3. Copie `AGENTS.md` para a raiz somente se ainda não existir.
4. Se já existir `AGENTS.md`, integre as regras do MEF manualmente, sem sobrescrever as instruções existentes.
5. Mescle as propriedades de `opencode.jsonc` com o `opencode.json` ou `opencode.jsonc` existente. Não substitua uma configuração existente inteira.
6. Copie o perfil correspondente de `products/` para `docs/mef/PROJECT_PROFILE.md`.
7. Abra o projeto no OpenCode e confira se os agentes e comandos aparecem.
8. Execute primeiro `/mef-start` em modo de diagnóstico, sem alterações.


## 3.5. Atualização do MEF

O comando `/mef-update` permite manter o framework sincronizado com o núcleo central via GitHub, verificando versões e aplicando apenas os arquivos permitidos pela política de allowlist.

**Modos disponíveis:**

- `/mef-update --check` (padrão): diagnóstico somente leitura; compara a `VERSION` local com a remota e lista diferenças por categoria (SOBRESCREVER, PROTEGIDO, PROIBIDO). Não altera arquivos.
- `/mef-update --apply`: aplica apenas os arquivos Core permitidos (`.opencode/agents/*`, `.opencode/commands/*`, `.opencode/scripts/*`, `.opencode/schemas/*`), solicitando confirmação explícita antes de gravar. Use `--yes` apenas se o usuário autorizou expressamente.
- `/mef-update --apply --yes`: confirma automaticamente a aplicação (use com cautela).

**Fluxo recomendado:**

1. Execute `/mef-update --check` e revise o relatório apresentado.
2. Se houver arquivos listados como SOBRESCREVER, execute `/mef-update --apply`.
3. Após a aplicação, revise `git status` e `git diff --stat`.
4. Arquivos listados como PROTEGIDO (`AGENTS.md`, `opencode.jsonc`, `standards/*`, `templates/*`, `VERSION`) exigem merge manual, se necessário.

**Restrições:**

- Nunca altere `docs/mef/PROJECT_PROFILE.md`, `.env*`, segredos ou código do produto.
- Nunca execute `git push`, deploy, migração ou exclusão fora da pasta temporária.
- Consulte `docs/mef/MEF-UPDATE-GUIDE.md` para orientação detalhada.

Mescle `opencode.jsonc` e `AGENTS.md` manualmente quando já existirem no projeto de destino, preservando as regras locais.
## 4. Arquitetura híbrida

Este repositório é o núcleo de referência. Cada produto recebe uma cópia local versionada de:
- instruções gerais;
- agentes;
- comandos;
- perfil específico do produto.

Atualizações no núcleo não devem ser propagadas automaticamente para produtos em produção. Faça revisão de diferenças e atualize cada projeto por pull request/commit controlado.

## 5. Escritório 3D (Observabilidade Opcional)

O emissor `.opencode/scripts/mef-emit.mjs` é copiado junto com a pasta `.opencode/` na instalação descrita na seção 3; portanto, os agentes emitem telemetria mesmo em projetos consumidores sem o núcleo MEF por perto.

O MEF Pulse (`127.0.0.1:3333`) e a UI (`http://localhost:5173`) rodam **uma vez por estação de trabalho**, atendendo a qualquer projeto instalado. Sem o MEF Pulse rodando, a emissão falha silenciosamente e o fluxo MEF segue normalmente (RN02: sem simulação de estados).

Consulte `docs/mef/ESCRITORIO-3D-GUIA-DE-USO.md` para o passo a passo e `standards/TELEMETRY-SCHEMA.json` para o contrato dos eventos.

## 6. Agentes

| ID | Papel | Escrita |
|---|---|---|
| `mef-orchestrator` | Coordenação | Não altera código |
| `product-analyst` | Requisitos | Somente especificações |
| `software-architect` | Arquitetura | Somente docs de arquitetura e ADRs |
| `engineering-planner` | Planejamento | Somente tarefas |
| `developer` | Implementação | Código dentro do projeto; caminhos sensíveis pedem aprovação |
| `qa-engineer` | Testes | Relatórios QA; execução de comandos pede aprovação |
| `security-auditor` | Segurança | Relatórios de segurança |
| `technical-reviewer` | Revisão independente | Somente leitura |

As permissões do OpenCode são uma camada de controle, não uma garantia absoluta. Mantenha backups, controle de versão e revisão humana.

## 6. Fluxo padrão

`BACKLOG → SPECIFICATION → ARCHITECTURE → READY → IN PROGRESS → REVIEW → TESTING → HOMOLOGATION → DONE`

Para tarefas pequenas, etapas podem ser simplificadas, mas requisitos, validação e rastreabilidade não podem ser ignorados.

## 7. Primeiro uso

No projeto-piloto, execute:

- `/mef-start Escola de Intercessão Adonai Tzvaot: diagnóstico inicial, somente leitura`
- `/mef-spec [descrever uma funcionalidade específica]`
- `/mef-architecture [descrever o módulo]`
- `/mef-plan [identificador da especificação]`

Não peça ao agente que "melhore tudo" ou "refatore o projeto inteiro". Trabalhe por escopo pequeno, com critérios de aceitação.

## 8. Versão

MEF 1.1.0 — ver `VERSION` na raiz; ver `CHANGELOG.md` para histórico de versões.  
Este pacote não significa que o framework já esteja instalado nos projetos nem que os projetos tenham sido auditados.
