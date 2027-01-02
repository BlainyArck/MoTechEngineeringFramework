# Plano de Planejamento de Engenharia: Atualização do MEF (`/mef-update`)

## 1. Objetivo e Premissas
**Objetivo:** Decompor a implementação do novo comando `/mef-update` e do seu script subjacente em tarefas estruturadas, verificáveis e sequenciadas, visando garantir atualizações seguras e transparentes do núcleo MEF em projetos consumidores.

**Premissas:**
- Respeitar estritamente a especificação `docs/mef/specs/MEF-UPDATE-SPEC.md`.
- Preservar arquivos de configuração do produto consumidor, dados sensíveis, segredos, `.env*` e arquivos protegidos (`PROJECT_PROFILE.md`, `opencode.jsonc`, `AGENTS.md`).
- As permissões no `opencode.jsonc` devem ser atualizadas para permitir a execução sem prompts intrusivos para o comando `node .opencode/scripts/mef-update.mjs *`.
- Atualizar a versão global para `1.2.0` nos arquivos correspondentes.

---

## 2. Lista de Tarefas (Decomposição)

| ID | Tarefa | Complexidade | Arquivos Afetados | Dependências |
|---|---|---|---|---|
| **T01** | Validação/Ajuste do script de atualização (`mef-update.mjs`) | M | `.opencode/scripts/mef-update.mjs` | Nenhuma |
| **T02** | Criação da definição do comando `/mef-update` | P | `.opencode/commands/mef-update.md` | T01 |
| **T03** | Configuração de permissões no `opencode.jsonc` | P | `opencode.jsonc` | T01 |
| **T04** | Atualização da documentação e versão (1.2.0) | M | `README.md`, `INSTALL-WINDOWS.md`, `INSTALL-GENERIC.md`, `VERSION`, `CHANGELOG.md` | T01, T02, T03 |
| **T05** | Verificação, testes operacionais e validação de integridade | M | Suíte de testes / Execução CLI | T01, T02, T03, T04 |

---

## 3. Ordem de Execução e Dependências

```
  [T01: Script mef-update.mjs]
           │
           ├───────────────────────┬───────────────────────┐
           ▼                       ▼                       ▼
  [T02: Comando md]       [T03: opencode.jsonc]   [T04: Docs & VERSION]
           │                       │                       │
           └───────────────────────┼───────────────────────┘
                                   ▼
                       [T05: Testes e Validação]
```

*Nota: T02, T03 e T04 podem ser preparadas em paralelo após a finalização/estabilização do script T01.*

---

## 4. Detalhamento e Critérios de Aceitação por Tarefa

### T01 — Criação/Ajuste do script `.opencode/scripts/mef-update.mjs`
- **Descrição:** Garantir que o script Node.js trate corretamente os argumentos `--check`, `--apply`, `--remote`, `--ref`, `--core`, `--yes`, `--json`. Tratar verificação de dependência do `git`, clone em pasta temporária, comparação de versão, geração de inventário (SOBRESCREVER vs. PRESERVADO vs. PROIBIDO) e limpeza.
- **Arquivos:** `.opencode/scripts/mef-update.mjs`
- **Critérios de Aceitação:**
  - Exibe versão local e remota.
  - Não toca em arquivos PROIBIDOS (`PROJECT_PROFILE.md`, `.env*`, `.git/`, código do produto).
  - Executa `--check` de forma totalmente read-only.
  - Solicita confirmação explícita no `--apply` a menos que `--yes` seja fornecido.
  - Limpa pastas temporárias ao finalizar (mesmo em caso de erro).

### T02 — Criação do comando `.opencode/commands/mef-update.md`
- **Descrição:** Documentar o comando `/mef-update` para a interface OpenCode, fornecendo a descrição, instrução do sistema e exibindo como chamá-lo com as opções `--check` e `--apply`.
- **Arquivos:** `.opencode/commands/mef-update.md`
- **Critérios de Aceitação:**
  - O arquivo segue a convenção dos demais comandos em `.opencode/commands/`.
  - Explica os modos de operação (`--check` padrão e `--apply`).
  - Alerta sobre a política de integridade de arquivos protegidos.

### T03 — Atualização de `opencode.jsonc` para permissão sem prompt
- **Descrição:** Incluir regra na seção `permissions` do `opencode.jsonc` (global e no agente orquestrador se aplicável) concedendo `allow` para o recurso `node .opencode/scripts/mef-update.mjs *`.
- **Arquivos:** `opencode.jsonc`
- **Critérios de Aceitação:**
  - A permissão `{ "action": "shell", "resource": "node .opencode/scripts/mef-update.mjs *", "effect": "allow" }` está configurada adequadamente.
  - O OpenCode executa a checagem do script sem solicitar confirmação manual de permissão de shell a cada chamada.

### T04 — Atualização de documentação e versão (versão 1.2.0)
- **Descrição:** Atualizar todas as referências da versão do framework para `1.2.0` e documentar a inclusão do comando `/mef-update`.
- **Arquivos:** `VERSION`, `CHANGELOG.md`, `README.md`, `INSTALL-WINDOWS.md`, `INSTALL-GENERIC.md`
- **Critérios de Aceitação:**
  - O arquivo `VERSION` contém estritamente `1.2.0`.
  - `CHANGELOG.md` possui a seção `## 1.2.0` detalhando a funcionalidade do `/mef-update`.
  - `README.md`, `INSTALL-WINDOWS.md` e `INSTALL-GENERIC.md` mencionam a versão 1.2.0 e instruem como utilizar o `/mef-update`.

### T05 — Verificação / Testes (executar `--check` e validar integridade)
- **Descrição:** Realizar execuções de teste para validar o comportamento do script e a integridade do sistema MEF.
- **Arquivos:** Execução em ambiente de testes.
- **Critérios de Aceitação:**
  - O comando `node .opencode/scripts/mef-update.mjs --check` executa sem erros e gera o relatório esperado.
  - Nenhum arquivo local é corrompido ou inesperadamente alterado.
  - A verificação de sintaxe de todos os scripts e arquivos JSON/JSONC passa com sucesso.

---

## 5. Plano de Testes
1. **Sintaxe & Linter:** Validar sintaxe JS de `.opencode/scripts/mef-update.mjs` com `node --check`.
2. **Execução Diagnóstica (`--check`):** Executar `node .opencode/scripts/mef-update.mjs --check` no ambiente local e verificar se a saída exibe o inventário sem alterar nenhum arquivo.
3. **Modo JSON (`--json`):** Garantir que a flag `--json` produza uma estrutura JSON válida.
4. **Verificação de Permissões:** Testar a invocação via OpenCode ou simular a regra do `opencode.jsonc`.
5. **Teste de Proteção de Arquivos:** Confirmar que `PROJECT_PROFILE.md`, `AGENTS.md` e `opencode.jsonc` permanecem intactos.

---

## 6. Riscos e Bloqueios

| Risco | Impacto | Mitigação |
|---|---|---|
| Ausência do Git no ambiente de execução | Alto | O script deve verificar a presença do `git` no PATH e falhar graciosamente com uma mensagem amigável. |
| Perda de conexões de rede durante a busca remota | Médio | Suporte ao modo `--core <dir>` com clone local e tratamento de exceções de rede. |
| Alteração indevida de arquivos customizados pelo usuário | Alto | Manutenção estrita da allowlist `CORE_ASSETS` e bloqueio de `PROTECTED_FILES`. |

---
*Plano elaborado conforme as diretrizes do MoTech Engineering Framework.*
