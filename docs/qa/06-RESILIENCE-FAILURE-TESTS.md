# 06 — Resiliência e Simulação de Falhas

## 1. Objetivo

Comprovar que o MEF detecta falhas, limita o impacto, preserva consistência e recupera serviços sem duplicar efeitos ou perder estado crítico.

## 2. Regras de segurança para fault injection

- Executar somente em ambiente explicitamente autorizado.
- Usar dados sintéticos e dependências sandbox.
- Definir escopo, duração, impacto esperado e condição de parada.
- Obter aprovação humana para testes de risco médio/alto.
- Não desligar recursos compartilhados ou infraestrutura de produção.
- Preparar rollback e observabilidade antes do teste.
- Interromper automaticamente se o impacto ultrapassar o limite.
- Registrar a autorização e os resultados.

## 3. Cenários mínimos

| ID | Injeção | Verificação |
|---|---|---|
| FAIL-001 | Encerrar agente de teste | Detecção e isolamento |
| FAIL-002 | Atrasar serviço dependente | Timeout e limite de espera |
| FAIL-003 | Tornar sandbox indisponível | Erro controlado e recuperação |
| FAIL-004 | Interromper comunicação entre agentes | Detecção de desconexão |
| FAIL-005 | Reiniciar worker durante tarefa | Estado recuperável |
| FAIL-006 | Entregar mensagem duplicada | Idempotência |
| FAIL-007 | Entregar mensagem malformada | Rejeição e quarentena |
| FAIL-008 | Falhar após efeito parcial | Compensação/reconciliação |
| FAIL-009 | Encher fila de teste | Backpressure e alerta |
| FAIL-010 | Configuração de dependência inválida | Falha segura |

## 4. Padrões de resiliência

Aplicar quando compatível com a arquitetura:
- Timeout explícito.
- Retry limitado com backoff e jitter.
- Circuit breaker.
- Bulkhead/isolamento de recursos.
- Health checks e readiness.
- Graceful shutdown.
- Checkpoint e retomada.
- Dead-letter queue para mensagens não processáveis.
- Idempotência e operações de compensação.

Retry não deve ser aplicado indiscriminadamente. Erros permanentes, autorização negada e validação inválida não devem ser repetidos como se fossem falhas transitórias.

## 5. Recuperação

Para cada operação crítica, documentar:
- Estado antes da falha.
- Efeitos já confirmados.
- Efeitos ainda pendentes.
- Estratégia de retomada ou compensação.
- Como evitar duplicidade.
- Como verificar consistência final.
- Quando exigir intervenção humana.

## 6. Critério de aprovação

O sistema deve detectar a falha dentro do limite definido, conter o impacto, manter dados consistentes e produzir resultado observável. “O processo reiniciou” não é prova suficiente de recuperação correta.
