# ADR-003 — Registro Obrigatório de Decisões Críticas (Decision Logging)

- Status: ACEITA
- Data: 2026-12-24
- Responsável: Software Architect / MEF Orchestrator
- Produto: MoTech Engineering Framework (MEF)

## Contexto
Durante o ciclo de vida de desenvolvimento e operação, decisões arquiteturais e técnicas de médio e alto risco (R2+) são tomadas frequentemente. Sem um registro padronizado, a rastreabilidade e o alinhamento entre equipe, auditorias de segurança e manutenções futuras ficam comprometidos.

## Problema
Falta de rastreabilidade formal e padronizada para decisões técnicas críticas do dia a dia que não justificam uma ADR completa, mas exigem transparência e registro estruturado.

## Opções consideradas
### Opção A: Registro apenas em ADRs
Adequado para mudanças arquiteturais maiores, mas burocrático e inadequado para decisões pontuais R2+.
### Opção B: Criação de Logs de Decisão dedicados (Decision Logs) apoiados por um diretório e template padrão
Permite registrar de forma rápida e padronizada decisões R2+, mantendo o histórico acessível e auditável.

## Decisão
Adotar o registro obrigatório de decisões críticas (R2+) em `docs/mef/decisions/` utilizando o template `templates/DECISION-LOG.md`, formalizado via protocolo do `mef-orchestrator`.

## Justificativa
Melhora a observabilidade, a governança e a capacidade de auditoria do framework sem impor o rigor excessivo de uma ADR completa para cada decisão pontual.

## Consequências positivas
- Maior clareza e transparência nas escolhas técnicas e operacionais.
- Facilidade de auditoria e alinhamento de conformidade.

## Consequências negativas e riscos
- Esforço adicional de documentação por parte da equipe durante decisões críticas.

## Plano de migração/rollback
- Rollback consiste na remoção do protocolo ou desativação do diretório de logs caso o fluxo se mostre excessivo.

## Aprovações
- Equipe de Arquitetura e Engenharia MEF
