# 01 — Arquitetura do MEF-QA

## 1. Objetivo arquitetural

Adicionar ao MEF uma camada de garantia de qualidade independente dos agentes e dos componentes avaliados. O MEF-QA deve validar comportamento, aplicar políticas de teste e produzir evidências sem se tornar uma autoridade capaz de contornar os controles do MEF Core.

## 2. Capacidades lógicas

As capacidades abaixo são responsabilidades lógicas. Não exigem módulos ou diretórios separados se a arquitetura atual já oferecer componentes equivalentes.

| Capacidade | Responsabilidade |
|---|---|
| Test Orchestrator | Selecionar e coordenar suítes de teste |
| Test Registry | Catalogar testes, pré-condições, severidade e ambiente |
| Policy Validator | Validar políticas de execução e aprovação |
| Permission QA | Testar autorização, negação e isolamento |
| Command QA | Testar schema, integridade e ciclo de execução |
| Config QA | Validar schema, precedência e compatibilidade |
| Regression QA | Detectar alteração indesejada de comportamento |
| Failure QA | Simular falhas controladas e verificar recuperação |
| Performance QA | Medir carga, latência e recursos |
| Evidence & Report | Armazenar resultados, logs sanitizados e relatórios |

## 3. Fronteiras de confiança

- MEF Core continua sendo a autoridade de execução e autorização.
- Agentes não podem conceder permissões a si mesmos.
- Um agente não pode aprovar sua própria alteração crítica.
- MEF-QA não deve possuir credenciais de produção mais amplas que as estritamente necessárias.
- Testes devem operar com identidades e dados artificiais em ambiente isolado.
- Resultados e evidências devem ser protegidos contra alteração não autorizada.
- O mecanismo de aprovação deve ser separado do executor da mudança.

## 4. Fluxo de alto nível

1. Uma alteração ou evento solicita validação.
2. O orquestrador identifica os testes aplicáveis.
3. O ambiente e as pré-condições são verificados.
4. Os testes são executados com permissões mínimas.
5. Resultados, versões, logs e evidências são registrados.
6. A política de release avalia os resultados.
7. O resultado é aprovado, bloqueado ou encaminhado para revisão humana.

## 5. Integração com arquitetura híbrida e agentes especializados

A arquitetura híbrida pode manter coordenação central e execução especializada. A coordenação não deve significar confiança irrestrita: cada agente deve ser autenticado, autorizado e limitado por escopo.

Definir contratos explícitos para:
- Identidade do agente.
- Ação solicitada.
- Recurso-alvo.
- Escopo do projeto/tenant.
- Permissão necessária.
- Identificador de correlação.
- Prazo e limite de execução.
- Resultado e evidência.

## 6. Isolamento de execução

Separar, no mínimo:
- Desenvolvimento local.
- CI/testes automatizados.
- Homologação/staging.
- Produção.

Failure testing, testes de carga e testes com potencial de mutação devem ocorrer somente em ambientes controlados. Proibir por padrão execução de fault injection contra produção.

## 7. Observabilidade e auditoria

Cada execução de teste deve registrar:
- `run_id` único.
- Commit/revisão e versão do framework.
- Ambiente e configuração efetiva (sem segredos).
- Identidade do executor.
- Suíte e casos executados.
- Horários, duração e status.
- Evidências e logs sanitizados.
- Motivo de bloqueio ou aprovação.

Nunca registrar tokens, senhas, chaves privadas, payloads pessoais desnecessários ou segredos de ambiente.

## 8. Princípio de compatibilidade

A arquitetura final deve refletir o repositório existente. Antes de implementar qualquer capacidade, procurar serviços, interfaces, diretórios, políticas e testes equivalentes. Evitar duplicação e migração ampla sem necessidade.
