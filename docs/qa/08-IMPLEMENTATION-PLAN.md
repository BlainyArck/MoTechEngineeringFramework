# 08 — Plano de Implementação Incremental

## Fase 0 — Diagnóstico obrigatório

Entregáveis:
- Mapa da arquitetura real do MEF.
- Inventário de agentes, ferramentas, permissões e comandos.
- Inventário de configuração e segredos.
- Inventário de testes, scripts e CI existentes.
- Matriz de dependências e pontos de risco.
- Mapa de componentes reutilizáveis.
- Plano de alteração com arquivos previstos.

Gate: não prosseguir se não for possível identificar o ponto confiável de autorização e execução.

## Fase 1 — Fundamentos e segurança

Implementar ou reforçar:
- Identidade confiável dos agentes.
- Política deny-by-default.
- Testes de autorização positiva e negativa.
- Validação de schema de comandos.
- Auditoria sanitizada.
- Isolamento de fixtures.

Gate: todos os testes críticos de permissão e comando aprovados.

## Fase 2 — Configuração e contratos

Implementar:
- Validação de configuração.
- Documentação da precedência.
- Versionamento de schemas.
- Testes de contrato entre Core e agentes.
- Proteção de alterações de configuração.

Gate: configuração inválida não é aplicada e contratos incompatíveis são detectados.

## Fase 3 — Regressão e integração

Implementar:
- Suítes unitárias e de integração.
- Testes de regressão para bugs corrigidos.
- Testes de compatibilidade de dados e interfaces.
- Execução automatizada no pipeline existente.

Gate: baseline reproduzível e ausência de regressões críticas.

## Fase 4 — Resiliência

Implementar:
- Testes de timeout, reinício e indisponibilidade.
- Verificação de idempotência.
- Recuperação ou compensação.
- Testes controlados em homologação.

Gate: cenários críticos de falha demonstram consistência e recuperação.

## Fase 5 — Performance e governança

Implementar:
- Baseline de desempenho.
- Testes de carga representativos.
- Relatórios e histórico.
- Release Gate.
- Aprovação humana e exceções auditáveis.

Gate: limites acordados, relatórios rastreáveis e release gate funcional.

## Ordem de trabalho para o agente de desenvolvimento

Para cada fase:
1. Ler a documentação e inspecionar o código.
2. Apresentar o estado atual e lacunas.
3. Propor alterações pequenas e rastreáveis.
4. Aguardar aprovação quando houver impacto de segurança, dados ou produção.
5. Implementar sem refatorações fora do escopo.
6. Executar testes específicos.
7. Executar regressão relevante.
8. Revisar diff e arquivos gerados.
9. Atualizar documentação e ADR.
10. Entregar relatório com evidências, limitações e próximos passos.

## Regras de não regressão

- Não apagar ou substituir testes existentes sem justificativa aprovada.
- Não reduzir cobertura para fazer pipeline passar.
- Não desativar controles de segurança.
- Não alterar papéis RBAC da aplicação sem requisito explícito.
- Não usar credenciais de produção em testes.
- Não alterar dados reais durante testes.
- Não declarar teste concluído quando apenas o código foi escrito.
- Não introduzir dependência sem justificar manutenção, segurança e compatibilidade.

## Entregável final

Um relatório de implantação contendo: estado anterior, mudanças, arquivos alterados, decisões, testes executados, resultados, evidências, riscos residuais, comandos reproduzíveis e instruções de rollback.
