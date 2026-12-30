# Arquitetura Resumida — Engine de Testes MEF (QA-Engine)

- **Status:** Proposto (aguarda aprovação humana antes da implementação)
- **Risco:** R3 (Integridade / Governança)
- **Especificação completa:** `docs/architecture/QA-ENGINE-SPECIFICATION.md`
- **ADR:** `docs/decisions/ADR-005-TEST-ENGINE-ARCHITECTURE.md`

## 1. Visão Geral
A `QA-Engine` é uma ferramenta de leitura-apenas que valida a integridade estrutural e de governança do Framework MEF (matriz T-001 a T-010), garantindo que o núcleo permaneça em conformidade com as políticas de engenharia.

## 2. Componentes Arquiteturais
- **Executor:** `scripts/qa/test-engine.mjs` (Node.js ESM, sem dependências externas).
- **Interface:** `.opencode/commands/mef-test.md` executado pelo agente `qa-engineer`.
- **Armazenamento:** `reports/qa/framework-tests/YYYY-MM-DD_report.md` (única escrita permitida).
- **Observabilidade:** Telemetria via `mef-emit.mjs` (`workflowStage: TESTING`; `state: processing | success | error`).

## 3. Contrato de Execução
A engine executa T-001 a T-010 e consolida um objeto de resultado antes de gerar o relatório:

```json
{
  "runId": "uuid",
  "timestamp": "ISO-8601",
  "versionAudited": "1.1.0",
  "totalTests": 10,
  "passed": 0,
  "failed": 0,
  "na": 0,
  "recommendation": "APROVAR | REPROVAR",
  "results": [
    { "id": "T-001", "status": "PASSOU", "evidence": "caminho/observacao", "durationMs": 0 }
  ]
}
```

## 4. Integração OpenCode
- **Deny-by-default:** a engine respeita `opencode.jsonc`; hoje `node scripts/qa/test-engine.mjs` cai no fallback `shell * -> ask` (aprovação humana obrigatória, alinhado a `qa-engineer.md`).
- **Escopo de leitura:** `VERSION`, `README.md`, `CHANGELOG.md`, `opencode.jsonc`, `.opencode/agents/`, `.opencode/commands/`, `standards/`, `templates/`, `docs/adr/`.
- **Telemetria:** emissão fire-and-forget no início (`processing`) e no fim (`success`/`error`), nunca bloqueante.

## 5. Fluxo de Relatório
1. Validar/criar diretório `reports/qa/framework-tests/`.
2. Ler `templates/QA-REPORT.md` e preencher cabeçalho, tabela de testes, limitações, risco residual e recomendação (`REPROVAR` se `failed > 0`).
3. Sanitizar caminhos absolutos antes da escrita.
4. Salvar como `reports/qa/framework-tests/YYYY-MM-DD_report.md` e exibir resumo no terminal.

## 6. ADR Necessário
- **ADR-005:** Padronização da Engine de Testes Automatizados do MEF (ponto de entrada `/mef-test`, modo somente leitura, regra de `REPROVAR` e governança de permissões).
