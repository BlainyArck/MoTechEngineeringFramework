# ADR-004 - Padronização de Contratos de Comandos MEF

- Status: PROPOSTA
- Data: 29/12/2026
- Responsável: mef-orchestrator (desenho: software-architect; validação: security-auditor; aprovação humana necessária)
- Produto: Núcleo MoTech Engineering Framework (MEF)
- Versão alvo: 1.2.0 (próima versão maior após aprovação)

## Contexto
A Fase 2 de implementação do MEF-QA (docs/qa/08-IMPLEMENTATION-PLAN.md:28-37) inspecionou a configuração e os contratos de comandos do núcleo. A análise estática dos 12 comandos em .opencode/commands/ revelou que nenhum deles possui os 9 campos mínimos exigidos pelo padrão 04-COMMAND-INTEGRITY.md:
- command_id: identificador único
- command_type: tipo do comando
- schema_version: versão do schema
- actor: identidade autenticada do solicitante
- target: recurso-alvo
- scope: projeto/tenant/ambiente
- parameters: payload validável
- correlation_id: rastreamento da operação
- idempotency_key: chave de idempotência

Além disso, a comparação entre a auditoria estrutural (docs/mef/AUDITORIA-ESTRUTURA-20261229.md) e a documentação QA (docs/qa/) identificou o gap G1 (ausência de testes automatizados do próprio framework) e o gap relacionado à integridade de comandos.

## Problema
Os comandos MEF atuais operam sem contratos formais de metadados. Isso limita a capacidade de:
1. Validar automaticamente a origem e o escopo de cada operação
2. Detectar comandos não autorizados ou fora do esperado
3. Garantir rastreabilidade across the lifecycle (spec -> task -> diff -> teste)
4. Implementar comandos com contrato mínimo em ambientes CI/CD
5. Suportar a expansão futura do /mef-test para validação automática completa

## Opções consideradas

### Opção A - Padronizar contratos de comandos (RECOMENDADA)
- **Prós:** 
  - Habilita validação automática de comandos (T-001 a T-010 no mef-test.md)
  - Melhora rastreabilidade e segurança do framework
  - Atende ao gate da Fase 3 (Resiliência) e requisitos do 04-COMMAND-INTEGRITY.md
  - Reduz risco R2/R3 em futuras implementações de fault injection
- **Contras:**
  - Requer atualização de todos os 12 arquivos de comando (mef-*.md)
  - Pode alterar a sintaxe esperada pelos prompts atuais do OpenCode
  - Necessita de aprovação humana para mudanças em configuração global (R3)
  - Pode quebrar retrocompatibilidade se os agentes esperam o formato atual

### Opção B - Manter contratos informais e documentar gap
- **Prós:**
  - Zero mudança de código nos comandos existentes
  - Mantém retrocompatibilidade total
  - Aprovação humana imediata dispensada (apenas documentação)
- **Contras:**
  - O gap G1 persiste; /mef-test limita-se a verificações de existência
  - Risco R1/R2 não mitigado para integridade de comandos
  - Não atende ao padrão de maturidade esperado para R2+ releases
  - Dificulta futura implementação de contratos formais (custo de migração maior depois)

### Opção C - Padronização gradual por categoria
- **Prós:**
  - Atualizações menores em cada fase, reduzindo risco de quebra
  - Permite testar cada comando individualmente
  - Menor impacto imediato nos agentes
- **Contras:**
  - Cronograma estendido (mínimo 3 fases/Fases doImplementation Plan)
  - Complexidade de manter dois estados (padronizados e informais)
  - Pode gerar confusão sobre quais comandos já foram atualizados

## Decisão
**Opção A - Prosseguir com a padronização de contratos de comandos.**

Os 9 campos mínimos serão adicionados a todos os comandos mef-*.md existentes, seguindo o modelo de metadados definido em 04-COMMAND-INTEGRITY.md:9-18. Como consequência:
1. O comando mef-test.md passará a validar esses campos automaticamente (T-001 a T-010).
2. Novos comandos criados no futuro deverão incluir esses campos por padrão.
3. Os comandos existentes serão atualizados sob aprovação humana, com registro em ADR e teste de retrocompatibilidade.
4. O risco R3 (mudança em configuração global) será mitigado por testes controlados em ambiente isolado antes de aplicar em estações de trabalho dos agentes.

## Justificativa
A padronização é necessária para que o MEF suporte suas próprias políticas de qualidade e segurança de forma automática. Sem contratos formais, qualquer validação depende de inspeção manual, o que contradiz o princípio de governança do framework. Além disso, a Fase 3 (Resiliência) e a Fase 4 (Performance e Governança) dependem dessa base para operar com riscos controlados.

## Consequências positivas
- Framework com contratos de comando definidos e validáveis automaticamente.
- Habilita a Fase 3 (Testes de resiliência/fault injection) com risco reduzido.
- Melhora a rastreabilidade de spec -> task -> diff -> teste.
- Atende ao critério de aceitação da Fase 2 e prepara o terreno para as fases seguintes.
- Documentação explícita do que cada comando representa e exige.

## Consequências negativas e riscos
- **R3:** Atualização de 12 arquivos de comando requer aprovação humana; risco de quebrar prompts ou fluxos existentes se não testados com cuidado.
- **R2:** Tempo de implementação e validação; o framework ficará temporariamente em estado metadados em transição.
- **A CONFIRMAR:** Como a precedência deny/allow se comporta quando os agentes recebem comandos com novos metadados; teste controlado T3.2 recomendado.
- **A CONFIRMAR:** Se o opencode.jsonc precisará de ajustes adicionais para reconhecer os novos campos; pode ser necessário atualizar instructions e permissions.

## Plano de migração/rollback
1. **Backup:** Criar cópia de segurança de todos os .md de comandos em .opencode/commands/ e registrar hash SHA-256.
2. **Implementação:** Adicionar os 9 campos de metadados a cada comando mef-*.md, seguindo o modelo definido em 04-COMMAND-INTEGRITY.md:9-18.
3. **Teste controlado:** Executar /mef-test --product <caminho> em ambiente isolado para validar que:
   - Nenhum comando quebra ao carregar com os novos metadados
   - As verificações T-001 a T-010 passam ou são esperadas
   - Os agentes ainda conseguem processar os comandos sem erro
4. **Rollback:** Caso qualquer verificação falhe, restaurar os arquivos originais a partir do backup e registrar o motivo da falha em novo ADR.
5. **Aprovação formal:** Solicitar aprovação humana (R3) após a etapa de teste controlado bem-sucedido.

## Aprovações
- [ ] Aprovação arquitetural do ADR-004 (software-architect)
- [ ] Revisão independente de segurança do novo contrato de comando (security-auditor) - R3
- [ ] Aprovação humana final para padronização de comandos (obrigatório para R3/R4)
- [ ] Teste controlado bem-sucedido em ambiente isolado antes de aplicar em estações de trabalho

## Referências
- 04-COMMAND-INTEGRITY.md: Contrato mínimo de comando
- mef-test.md: Validade automática do núcleo MEF
- 08-IMPLEMENTATION-PLAN.md: Fase 2 (Configuração e Contratos) e Fase 3 (Resiliência)
- standards/RISK-MATRIX.md: R1, R2, R3, R4 classification
- AUDITORIA-ESTRUTURA-20261229.md: Gap G1 e análise de maturidade


## R1 - Estratégia de Transição (Software Architect)
Para evitar quebra de retrocompatibilidade durante o período de transição, recomenda-se que o executor (/mef-test ou futuro command-dispatcher) suporte metadados opcionais até que todos os 12 comandos estejam migrados, ou implemente um mecanismo de *fallback* para comandos sem campos, com log de aviso para auditoria.

## R2 - Formalização via JSON-Schema (Software Architect)
Além da definição textual no ADR, o projeto deve formalizar o contrato em um JSON-Schema (.opencode/schemas/command-contract.json). Isso permitirá que a validação de T-001 a T-010 seja feita por ferramentas de linting ou validação programática, reduzindo a dependência de interpretação da IA.

## R3 - Gestão de Segredos e Idempotência (Software Architect)
O campo idempotency_key deve ser tratado com especial atenção. Recomenda-se garantir que essa chave seja gerada pelo orquestrador e não pelo usuário, evitando injeções ou colisões propositais.

## R4 - Revisão de Permissões pós-Implementação (Software Architect)
É obrigatório revisar as definições de permissões (permissions) em opencode.jsonc após a implementação para garantir que a nova estrutura de metadados não abra brechas de autorização inadvertidas.

## A CONFIRMAR - Resolução de Dependências Técnicas (Security Auditor)
1. **Teste T3.2:** Validar como a precedência deny/allow se comporta quando agentes recebem comandos com novos metadados. Este teste deve ser executado em ambiente isolado e os resultados documentados neste ADR antes da aprovação final.
2. **Ajustes em opencode.jsonc:** Confirmar se o arquivo de instruções e permissões do OpenCode precisará de alterações. Mudanças não planejadas nesses arquivos poderiam alterar inadvertidamente os níveis de acesso dos agentes.

## Plano de migração/rollback (Atualizado)
1. **Backup:** Criar cópia de segurança de todos os .md de comandos em .opencode/commands/ e registrar hash SHA-256.
2. **Implementação:** Adicionar os 9 campos de metadados a cada comando mef-*.md, seguindo o modelo definido em 04-COMMAND-INTEGRITY.md:9-18.
3. **Teste controlado:** Executar /mef-test --product <caminho> em ambiente isolado para validar que:
   - Nenhum comando quebra ao carregar com os novos metadados
   - As verificações T-001 a T-010 passam ou são esperadas
   - Os agentes ainda conseguem processar os comandos sem erro
4. **Rollback:** Caso qualquer verificação falhe, restaurar os arquivos originais a partir do backup e registrar o motivo do falha em novo ADR.
5. **Aprovação formal:** Solicitar aprovação humana (R3) após a etapa de teste controlado bem-sucedido.
6. **Passo adicional (post-implementação):** Revisar opencode.jsonc e JSON-Schema, validando que as permissões globais funcionam corretamente com a nova estrutura de metadados.

## Referências
- 04-COMMAND-INTEGRITY.md: Contrato mínimo de comando
- mef-test.md: Validade automática do núcleo MEF
- 08-IMPLEMENTATION-PLAN.md: Fase 2 (Configuração e Contratos) e Fase 3 (Resiliência)
- standards/RISK-MATRIX.md: R1, R2, R3, R4 classification
- AUDITORIA-ESTRUTURA-20261229.md: Gap G1 e análise de maturidade
- .opencode/schemas/command-contract.json (a ser criado)
