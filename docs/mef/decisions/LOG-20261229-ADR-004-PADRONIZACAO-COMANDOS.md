# Log de Decisão: DEC-20261229-ADR-004-PADRONIZACAO-COMANDOS

- Data: 2026-12-29
- Responsável: MEF Orchestrator (coordenação)
- Contexto da decisão: Fase 2 do MEF-QA identificou que nenhum dos 12 comandos em .opencode/commands/ possui os 9 campos mínimos de contrato exigidos por 04-COMMAND-INTEGRITY.md. A Fase 2 foi concluída com gate aprovado (gap identificado).
- Opções avaliadas: (A) Padronizar contratos em todos os 12 comandos (recomendada); (B) Manter informais e documentar gap; (C) Padronização gradual por categoria.
- Decisão tomada: Opção A - Prosseguir com a padronização de contratos de comandos, conforme ADR-004.
- Justificativa técnica: Permite validação automática, rastreabilidade spec->task->diff->teste, atende gates das Fases 3/4 e reduz risco de integridade de comandos.
- Risco associado: R3 (mudança em 12 arquivos de comando e potencial impacto em prompts/agentes; requer aprovação humana e teste controlado antes de aplicar).
- Aprovação: APROVADO COM RESSALVAS - software-architect e security-auditor validaram com condições: (1) T3.2 de precedência deny/allow; (2) JSON-Schema (.opencode/schemas/command-contract.json); (3) gestão de idempotency_key centralizada; (4) revisão de opencode.jsonc. Implementação condicionada a esses itens.
