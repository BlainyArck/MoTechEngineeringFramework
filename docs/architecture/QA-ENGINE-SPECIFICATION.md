# Arquitetura Técnica — Engine de Testes Automatizados do MEF (QA Engine)

- **Versão:** 1.0.0
- **Data:** 2026-12-30
- **Status:** Aprovado para Implementação
- **Risco:** R3 (Integridade / Governança)
- **Documento de Decisão (ADR):** `docs/decisions/ADR-005-TEST-ENGINE-ARCHITECTURE.md`
- **Especificação de Origem:** `docs/qa/FEATURE-SPEC-MEF-TEST-ENGINE.md` (Gap G1)

---

## 1. Arquitetura Atual Observada

Atualmente, o MEF possui:
1. **Definição Teórica de Testes:** A matriz T-001 a T-010 descrita em `.opencode/commands/mef-test.md`.
2. **Definição de Permissões:** O arquivo `opencode.jsonc` possui regras rígidas de `deny` para escrita/leitura em arquivos sensíveis e `ask` como fallback para shell.
3. **Agente QA:** O agente `qa-engineer` (`.opencode/agents/qa-engineer.md`) é responsável por execuções de testes e emissão de relatórios.
4. **Telemetria:** O script `.opencode/scripts/mef-emit.mjs` envia eventos UDP/HTTP de forma assíncrona ("fire-and-forget") para o MEF Pulse (`127.0.0.1:3333`).
5. **Lacuna (Gap G1):** Não existia um script automatizado que executasse T-001 a T-010 programmaticamente, dependendo de verificação manual.

---

## 2. Componentes Afetados e Estrutura de Arquivos

| Componente | Arquivo / Caminho | Papel na Arquitetura |
|---|---|---|
| **Test Engine Script** | `scripts/qa/test-engine.mjs` | Script Node.js (ESM) que executa as asserções T-001 a T-010 e compila o relatório. |
| **Comando OpenCode** | `.opencode/commands/mef-test.md` | Interface de invocation via CLI OpenCode (`/mef-test`). |
| **Schema Parser / Validator** | Suporte a JSONC em `test-engine.mjs` | Parser seguro para validar `opencode.jsonc` e schemas JSON (sem `eval`). |
| **Relatórios de Saída** | `reports/qa/framework-tests/YYYY-MM-DD_report.md` | Destino dos relatórios gerados a partir do template `templates/QA-REPORT.md`. |
| **Telemetria** | `.opencode/scripts/mef-emit.mjs` | Emite telemetria de início, erros e término da suíte de teste. |
| **Configuração OpenCode** | `opencode.jsonc` | Declaração de permissões de execução e regras deny/allow. |

---

## 3. Fluxos de Dados e Execução

### 3.1 Fluxo Sequencial de Execução

```
[ Usuário / Orquestrador ]
          │
          ▼
    /mef-test (mef-test.md)
          │
          ▼
   qa-engineer (Agente)
          │
          ├─► Emite mef-emit.mjs "qa-engineer" "processing" "TESTING"
          │
          ▼
node scripts/qa/test-engine.mjs
          │
          ├── 1. Carrega e Sanitiza Contexto
          ├── 2. Executa Suíte T-001 a T-010 (Validações estáticas e de schema)
          ├── 3. Avalia Critério de Conformidade (PASSOU vs FALHOU vs N.A.)
          ├── 4. Preenche Template (templates/QA-REPORT.md)
          ├── 5. Escreve Relatório em reports/qa/framework-tests/YYYY-MM-DD_report.md
          │
          ├─► Emite mef-emit.mjs "qa-engineer" "success/error" "TESTING"
          │
          ▼
[ Terminal Output: Resumo de Validação + Recomendação APROVAR/REPROVAR ]
```

---

## 4. Especificação dos Contratos (Matriz T-001 a T-010)

| ID | Descrição do Teste | Arquivos/Recursos Inspecionados | Regra de Asserção |
|---|---|---|---|
| **T-001** | Consistência de Versão | `VERSION`, `README.md`, `CHANGELOG.md` | `VERSION` deve existir e seu conteúdo exato deve constar no `README.md` e na entrada mais recente do `CHANGELOG.md`. |
| **T-002** | Validade de `opencode.jsonc` | `opencode.jsonc` | Deve ser sintaticamente válido (JSON/JSONC com comentários) e possuir a propriedade `"default_agent"` mapeada no objeto `"agents"`. |
| **T-003** | Instruções Globais | `instructions` em `opencode.jsonc` | Todos os arquivos listados no array `instructions` devem existir no sistema de arquivos e possuir tamanho > 0 bytes. |
| **T-004** | Existência de Agentes | `.opencode/agents/*.md` | Os 8 agentes obrigatórios (`mef-orchestrator`, `product-analyst`, `software-architect`, `engineering-planner`, `developer`, `qa-engineer`, `security-auditor`, `technical-reviewer`) devem existir e ser não-vazios. |
| **T-005** | Existência de Comandos | `.opencode/commands/*.md` | Todos os 12 comandos definidos na especificação devem existir e possuir cabeçalho YAML/Frontmatter válido. |
| **T-006** | Existência de Templates | `templates/*.md` | Os 6 templates padrão (`FEATURE-SPEC`, `ADR`, `TASK`, `QA-REPORT`, `RELEASE-CHECKLIST`, `DECISION-LOG`) devem existir. |
| **T-007** | Existência de Standards | `standards/*.md` | Os 7 standards obrigatórios (`ENGINEERING-POLICY`, `DEFINITION-OF-DONE`, `RISK-MATRIX`, `QA-POLICY`, `SECURITY-POLICY`, `BACKUP-RECOVERY-POLICY`, `TELEMETRY-SCHEMA.json`) devem existir e ser não-vazios. |
| **T-008** | Existência de ADRs | `docs/adr/*.md` | Deve conter ao menos os ADRs de baseline (ADR-001 a ADR-004) não-vazios. |
| **T-009** | Validação de Telemetria | `standards/TELEMETRY-SCHEMA.json` | Deve ser um JSON Schema Draft-07 válido, contendo as propriedades requeridas (`eventId`, `timestamp`, `agentId`, `state`, `workflowStage`). |
| **T-010** | Contrato Deny-by-Default | `opencode.jsonc` | Deve conter regras explícitas com `"effect": "deny"` para caminhos sensíveis (`**/.env`, `**/*.key`, `**/migrations/**`, etc.) e fallback final `"effect": "ask"`. |

### 4.1 Contrato do Objeto em Memória (Resultado do Script)

```typescript
interface TestResult {
  id: string; // ex: "T-001"
  name: string; // ex: "VERSION Check"
  status: "PASSOU" | "FALHOU" | "N.A.";
  evidence: string; // Detalhes da verificação ou mensagem de erro
  durationMs: number;
}

interface TestRunSummary {
  runId: string;
  timestamp: string;
  versionAudited: string;
  total: number;
  passed: number;
  failed: number;
  na: number;
  recommendation: "APROVAR" | "REPROVAR";
  results: TestResult[];
}
```

---

## 5. Análise de Segurança, Permissões e Conflitos com `opencode.jsonc`

### 5.1 Risco R3 (Integridade e Autenticação/Autorização)
A `QA-Engine` trata do núcleo do framework. A execução de scripts poderia representar um vetor de injeção ou modificação indevida de arquivos de produção.

### 5.2 Avaliação de Compatibilidade com `opencode.jsonc`
1. **Regra de Execução Shell:**
   - O comando de execução é `node scripts/qa/test-engine.mjs`.
   - Atualmente, no `opencode.jsonc`, comandos node genéricos caem na regra fallback:
     `{ "action": "shell", "resource": "*", "effect": "ask" }`.
   - Para permitir telemetria sem bloqueio, o `mef-emit.mjs` já está explicitamente liberado:
     `{ "action": "shell", "resource": "node .opencode/scripts/mef-emit.mjs *", "effect": "allow" }`.
2. **Proposta de Permissão Específica (Opcional/Futura):**
   - Recomendamos adicionar explicitamente no `opencode.jsonc` (se aprovado):
     `{ "action": "shell", "resource": "node scripts/qa/test-engine.mjs*", "effect": "allow" }`
   - **Nota de Segurança:** O script `test-engine.mjs` **não realiza escritas destrutivas** nem edita arquivos do repositório, restringindo-se à leitura do núcleo e escrita exclusiva em `reports/qa/framework-tests/`.

### 5.3 Sanitização e Privacidade
- Todos os caminhos impressos em relatórios ou logs de saída devem ser relativos à raiz do repositório (evitando vazar caminhos absolutos como `D:\MoTechProjetos\...` ou dados de usuário do sistema operacional).

---

## 6. Mecanismo de Geração de Relatórios

O relatório final é montado a partir de `templates/QA-REPORT.md` seguindo a estrutura:

1. **Cabeçalho:** Data, Tarefa (`Gap G1 - Core Framework Integrity`), Ambiente (`Node.js Runtime`), Responsável (`qa-engineer via test-engine.mjs`).
2. **Escopo:** Matriz T-001 a T-010.
3. **Tabela de Resultados:** Compilada iterativamente a partir do array `TestResult[]`.
4. **Limitações:** Indica limitações estáticas (ex: não executa testes dinâmicos de runtime dos produtos clientes).
5. **Recomendação Final:**
   - Se `failed > 0` ➔ `REPROVAR`.
   - Se `failed === 0` ➔ `APROVAR`.

### Local de Armazenamento:
- `reports/qa/framework-tests/YYYY-MM-DD_report.md` (criação automática do diretório se não existir).

---

## 7. Decisões Arquiteturais e Opções Consideradas

### Opção 1: Framework de Testes Externo (Jest/Vitest/Mocha)
- *Vantagens:* Rico em recursos de asserção.
- *Desvantagens:* Introduz dependências pesadas no `node_modules` do framework MEF, violando a premissa de portabilidade e dependência mínima.
- *Decisão:* **Rejeitado**.

### Opção 2: Script Nativo Node.js Sem Dependências Externas (ESM)
- *Vantagens:* Execução ultra-rápida, zero dependências externas (`npm install` desnecessário), total controle sobre parsing de JSONC e geração de Markdown, compatível com o runtime padrão do MEF.
- *Decisão:* **Adotado**.

---

## 8. Plano de Migração e Rollback

### Migração
1. Criar o diretório `scripts/qa/`.
2. Implementar `scripts/qa/test-engine.mjs`.
3. Criar o diretório `reports/qa/framework-tests/`.
4. Atualizar o arquivo de instrução do comando `.opencode/commands/mef-test.md` para instruir o agente a disparar `node scripts/qa/test-engine.mjs`.
5. Executar o primeiro teste de validação do núcleo.

### Rollback
- Caso o script apresente comportamento inesperado, remover o arquivo `scripts/qa/test-engine.mjs` e reverter a instrução em `.opencode/commands/mef-test.md`. Nenhuma alteração persistente no estado do Git ou no banco de dados é realizada pela engine.

---

## 9. Telemetria e Observabilidade MEF Pulse

Momentos de emissão via `.opencode/scripts/mef-emit.mjs`:
1. **Início da Execução:**
   `node .opencode/scripts/mef-emit.mjs qa-engineer processing TESTING "T-001-T-010" '{"riskLevel":"R3"}'`
2. **Fim com Sucesso:**
   `node .opencode/scripts/mef-emit.mjs qa-engineer success TESTING "T-001-T-010" '{"riskLevel":"R3"}'`
3. **Fim com Falha:**
   `node .opencode/scripts/mef-emit.mjs qa-engineer error TESTING "T-001-T-010" '{"riskLevel":"R3"}'`

---
*Documento preparado por `software-architect` para homologação e posterior implementação pela equipe de engenharia.*
