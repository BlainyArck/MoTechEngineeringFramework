---
description: Valida a integridade do nucleo MEF e a conformidade de QA de um produto, sem executar testes inventados.
agent: qa-engineer
---

## 1. Validacao Automatica do Nucleo MEF (Padrao)

Quando executado sem parametros --product, o comando realiza verificacoes automaticas de integridade do nucleo MEF. O resultado e gravado em um relatorio no formato templates/QA-REPORT.md.

### Verificacoes realizadas:

| ID | Cenario | Esperado | Status |
|---|---|---|---|
| T-001 | VERSION presente e consistente com README.md e CHANGELOG.md | Versao declarada existe e e consistente | PASS/FALHOU/N.A. |
| T-002 | opencode.jsonc sintaticamente valido (JSONC) e com default_agent declarado em agents | Arquivo JSONC valido e agente padrao definido | PASS/FALHOU/N.A. |
| T-003 | Arquivos de instrucao existirem e nao estarem vazios | instructions carrega corretamente os standards necessarios | PASS/FALHOU/N.A. |
| T-004 | Agentes (.opencode/agents/*.md) presentes e nao vazios | 8 agentes definidos | PASS/FALHOU/N.A. |
| T-005 | Comandos (.opencode/commands/*.md) presentes e nao vazios | 12 comandos definidos | PASS/FALHOU/N.A. |
| T-006 | Templates (templates/*.md) presentes e nao vazios | 6 templates definidos | PASS/FALHOU/N.A. |
| T-007 | Standards (standards/*.md) presentes e nao vazios | 7 standards definidos | PASS/FALHOU/N.A. |
| T-008 | ADRs (docs/adr/*.md) presentes e nao vazios | 3 ADRs definidos | PASS/FALHOU/N.A. |
| T-009 | Schema TELEMETRY-SCHEMA.json valido | Estrutura com agentId/state/workflowStage obrigatorios | PASS/FALHOU/N.A. |
| T-010 | Consistencia de permissoes deny-by-default | Regras deny explicitas para caminhos criticos presentes | PASS/FALHOU/N.A. |

### Modelo de resultado esperado:

# Relatorio de Validacao Automatica do Nucleo MEF
- **Data:** YYYY-MM-DD
- **Versao auditada:** 1.1.0 (VERSION, CHANGELOG.md)
- **Risco:** R0 (apenas leitura + geracao de relatorio)

## 1. Visao Geral
- Nucleo MEF validado automaticamente.
- Total de verificacoes: 10.

## 2. Resultados Detalhados
(Para cada T-00X: Resultado PASSOU/FALHOU/N.A., Evidencia caminho/observacao)

## 3. Conformidade e Limites
- **Modo:** Somente leitura; nao altere codigo de producao nem configure permissoes.
- **Aviso:** Caso algum campo permaneca como A CONFIRMAR nos perfis de produto, marcar N.A. e recomendar /mef-start.
- **Limite:** Se OpenCode nao suportar validacao automatica de schema JSON em runtime, registrar como N.A.

## 4. Proximo Passo
- Se todas PASSOU: nucleo valido para operacao.
- Se houver FALHOU: corrigir antes de novas features.
- Para perfis incompletos: executar /mef-start e atualizar products/*/PROJECT_PROFILE.md.
