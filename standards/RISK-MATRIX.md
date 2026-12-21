# MEF — Matriz de Risco

| Nível | Exemplos | Controle mínimo |
|---|---|---|
| R0 | Texto, documentação, comentários | Diff e revisão |
| R1 | Ajuste visual isolado, cópia não crítica | Teste direcionado |
| R2 | Nova funcionalidade, integração comum | Testes funcionais e revisão |
| R3 | Autenticação, permissões, pagamentos, dados | Testes ampliados, revisão independente e aprovação humana |
| R4 | Produção, exclusão/migração irreversível, segredos | Aprovação explícita, backup verificado, plano de rollback e janela controlada |

Eleve o risco quando houver dados pessoais, multi-tenancy, cobrança, disponibilidade crítica ou impacto operacional relevante.
