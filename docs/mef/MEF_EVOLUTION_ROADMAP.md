# Roadmap de Evolução do MEF (MEF Evolution Roadmap)

**Data:** 23 de Dezembro de 2026  
**Status:** Proposta de Plano (Rascunho)  
**Entrada:** `docs/mef/MEF_MATURITY_AUDIT.md`  

---

## 1. Visão Geral
Este roadmap prioriza a transformação das diretrizes conceituais do MEF em **barreiras técnicas e automatizações verificáveis**, conforme os achados da auditoria de maturidade (Etapa 1).

## 2. Pilares e Prioridades

### P0 — Obrigatória (Segurança e Governança)
*   **Problema:** Permissões permissivas (`*`), falta de `deny` explícito, divergência de comandos.
*   **Objetivo:** Estabelecer um ambiente de "default-deny".
*   **Ações:**
    1.  Refatorar `opencode.jsonc` para `deny-all` global, com `allow` explícito para recursos necessários.
    2.  Aplicar `deny` para `git push`, segredos e caminhos sensíveis em todos os subagentes.
    3.  Criar novos comandos dedicados: `/mef-audit-maturity` e `/mef-evolution-roadmap` para evitar confusão com os comandos atuais de fluxo de feature.
*   **Critério:** `opencode.jsonc` validado com restrições técnicas (não apenas `ask`).

### P1 — Alta (Qualidade e Segurança)
*   **Problema:** Validação de qualidade manual e ausência de política de segurança consolidada.
*   **Objetivo:** Automação de checks e centralização de políticas.
*   **Ações:**
    1.  Criar comando `/mef-test` (ou integrar ao workflow) para rodar `type-check` e testes.
    2.  Criar `standards/SECURITY-POLICY.md` e consolidar diretrizes dispersas.
*   **Critério:** Relatório de QA contendo resultado de execução automatizada.

### P2 — Média (Reliability e Observability)
*   **Problema:** Dependência de procedimentos manuais para backup/restauração e logs descentralizados.
*   **Objetivo:** Padronização e automação de rotinas críticas.
*   **Ações:**
    1.  Criar templates de scripts de backup (idempotentes).
    2.  Definir padrão de log para o `mef-orchestrator` (ID da tarefa, Agente, Decisão, Aprovação).
*   **Critério:** Procedimento de backup/rollback documentado e validado em ambiente de staging.

## 3. Matriz de Execução (Próximas Etapas)

| Etapa | Pilar | Ação Prioritária |
| :--- | :--- | :--- |
| 3 | Core Governance | Refatoração técnica do `opencode.jsonc` (P0) e criação de comandos dedicados. |
| 4 | Security Center | Implementação da `SECURITY-POLICY.md` e reforço das permissões (P0/P1). |
| 5 | Quality Assurance | Criação e integração do comando `/mef-test` e política de QA (P1). |
| 6 | Reliability | Automação e verificação de backups (P2). |
| 7 | Observability | Padronização de logs de decisão (P2). |

---
**Próxima ação:** Solicito aprovação do Roadmap para iniciar a **Etapa 3 (Core Governance)**, focando na refatoração do `opencode.jsonc` e na criação dos novos comandos de auditoria/planejamento.
