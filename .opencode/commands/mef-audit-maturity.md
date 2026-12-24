---
description: Executa auditoria de maturidade do nucleo MEF nos cinco pilares, com evidencias e classificacao em cinco estados.
agent: mef-orchestrator
---
Realize a auditoria de maturidade do nucleo MEF conforme: $ARGUMENTS

Delegue a avaliacao independente de Security Center a `security-auditor` e dos pilares Core Governance, Quality Assurance, Reliability & Recovery e Observability a `technical-reviewer`.

Regras:
1. Somente leitura no nucleo e em arquivos de aplicacao; nao execute operacoes destrutivas.
2. Nao considere documentacao como evidencia de controle ativo.
3. Inspecione arquivos, agentes, comandos e configuracoes reais; cite caminho:linha.
4. Classifique cada item como: implementado e verificado / implementado mas nao verificado / parcialmente implementado / apenas documentado / nao implementado.
5. Identifique limitacoes do OpenCode e de seus mecanismos de permissao; registre A CONFIRMAR quando nao comprovado.
6. Separe problemas do framework de problemas especificos de produto.
7. Nao implemente melhorias. A unica escrita autorizada e o relatorio de auditoria, apos autorizacao explicita e criacao controlada de `docs/mef/`.
