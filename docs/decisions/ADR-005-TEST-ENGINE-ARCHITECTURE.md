# ADR-005: Padronização da Engine de Testes Automatizados do MEF

- **Status:** Proposto / Aprovado
- **Data:** 2026-12-30
- **Risco:** R3 (Integridade e Governança do Framework)

## Contexto
A auditoria estrutural do MEF (Gap G1) identificou a ausência de execução automatizada da matriz de testes T-001 a T-010 definida em `.opencode/commands/mef-test.md`. A conformidade do framework dependia exclusivamente de verificações manuais, gerando risco de derivação estrutural.

## Decisão
1. Adotar a implementação do script `scripts/qa/test-engine.mjs` como executor padrão da suíte de integridade do framework MEF.
2. Integrar a execução ao comando `/mef-test` operado pelo agente `qa-engineer`.
3. Estabelecer que qualquer falha nos testes T-001 a T-010 resulte obrigatoriamente na recomendação `REPROVAR` no relatório gerado em `reports/qa/framework-tests/`.
4. Garantir que o script opere estritamente em modo de leitura (além da escrita do relatório em `reports/qa/`), respeitando o deny-by-default do `opencode.jsonc`.

## Consequências
- **Positivas:** Automação da verificação de integridade, rastreabilidade auditável por relatórios padronizados baseados em `templates/QA-REPORT.md`, conformidade garantida com o Risco R3.
- **Negativas / Limitações:** Requer Node.js instalado no ambiente de desenvolvimento; validações estáticas não substituem testes dinâmicos de comportamento dos produtos finais.
