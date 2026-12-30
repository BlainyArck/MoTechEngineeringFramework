# 02 — Estratégia de Testes

## 1. Objetivos

- Impedir operações não autorizadas.
- Garantir que comandos sejam validados antes da execução.
- Detectar configurações inválidas ou conflitantes.
- Evitar regressões.
- Demonstrar recuperação segura diante de falhas.
- Medir desempenho e comportamento sob concorrência.
- Manter evidências rastreáveis por versão.

## 2. Pirâmide de testes

| Nível | Escopo | Quando executar |
|---|---|---|
| Unitário | Funções, validadores, políticas | A cada alteração relevante |
| Contrato | Interfaces entre Core, agentes e ferramentas | Em alterações de interface |
| Integração | Persistência, filas, serviços e autenticação | CI e homologação |
| Segurança | Autorização, isolamento, abuso de entrada | CI e periodicamente |
| E2E | Fluxos completos representativos | CI seletivo e pré-release |
| Resiliência | Timeout, indisponibilidade, reinício e recuperação | Homologação |
| Carga/estresse | Concorrência, volume e saturação | Homologação/periódico |

Não tentar cobrir tudo com E2E. Testes unitários e de contrato devem detectar rapidamente a maioria das falhas.

## 3. Matriz mínima

### Permission QA

| ID | Cenário | Esperado |
|---|---|---|
| PER-001 | Agente autorizado acessa recurso dentro do escopo | Permitir |
| PER-002 | Agente sem permissão tenta acessar recurso | Negar |
| PER-003 | Agente tenta elevar privilégio | Negar e auditar |
| PER-004 | Agente tenta cruzar tenant/projeto | Negar |
| PER-005 | Permissão revogada é reutilizada | Negar após atualização/expiração definida |
| PER-006 | Ação crítica sem aprovação exigida | Bloquear |
| PER-007 | Identidade ausente ou inválida | Negar por padrão |

### Command QA

| ID | Cenário | Esperado |
|---|---|---|
| CMD-001 | Comando válido e autorizado | Executar |
| CMD-002 | Schema inválido | Rejeitar antes da execução |
| CMD-003 | Campo obrigatório ausente | Rejeitar |
| CMD-004 | Campo desconhecido | Rejeitar ou tratar conforme contrato explícito |
| CMD-005 | Payload malicioso/injeção | Rejeitar e registrar |
| CMD-006 | Repetição de operação não idempotente | Evitar duplicidade ou exigir chave/idempotência |
| CMD-007 | Comando fora do escopo | Negar |
| CMD-008 | Timeout durante execução | Estado consistente e resultado explícito |

### Config QA

| ID | Cenário | Esperado |
|---|---|---|
| CFG-001 | Configuração obrigatória ausente | Falhar com diagnóstico |
| CFG-002 | Tipo inválido | Rejeitar |
| CFG-003 | Valor fora do intervalo permitido | Rejeitar |
| CFG-004 | Chave desconhecida | Rejeitar ou alertar conforme política |
| CFG-005 | Precedência conflitante | Aplicar regra documentada ou falhar |
| CFG-006 | Configuração incompatível com versão | Bloquear inicialização/implantação |
| CFG-007 | Segredo ausente | Falhar sem revelar segredo |
| CFG-008 | Alteração inválida | Não aplicar; preservar configuração anterior |

### Regression QA

- Reexecutar testes associados às áreas modificadas.
- Executar contratos dos agentes afetados.
- Comparar comportamento de APIs e formatos persistidos.
- Verificar migrações e compatibilidade retroativa.
- Manter testes para bugs corrigidos, reproduzindo a falha anterior.

### Failure QA

- Agente termina inesperadamente.
- Serviço externo retorna erro ou demora além do timeout.
- Banco/armazenamento fica indisponível.
- Comunicação entre agentes é interrompida.
- Processo reinicia durante operação.
- Fila acumula mensagens ou recebe mensagem inválida.
- Operação é interrompida após efeito parcial.
- Dependência retorna resposta malformada.

### Performance QA

Medir latência p50/p95/p99, throughput, erros, uso de CPU/memória e tamanho de fila. Estabelecer baseline antes de definir limites. Não inventar metas universais: os thresholds devem refletir requisitos e ambiente real.

## 4. Dados e fixtures

- Usar dados sintéticos e contas de teste.
- Não copiar dados pessoais de produção para testes sem processo aprovado de anonimização.
- Criar fixtures determinísticas.
- Limpar recursos criados ao final.
- Garantir que testes paralelos não compartilhem estado mutável sem isolamento.
- Proteger credenciais de sandbox e rotacioná-las conforme política.

## 5. Qualidade dos próprios testes

- Um teste deve falhar quando a funcionalidade está quebrada.
- Evitar mocks que substituam justamente o controle que se pretende validar.
- Testar caminhos permitidos e negados.
- Evitar testes dependentes de ordem.
- Registrar flakiness e corrigir sua causa.
- Não desabilitar teste falho sem issue, justificativa, responsável e prazo.
- Testes ignorados não contam como aprovados.

## 6. Cobertura

Acompanhar cobertura de linhas/branches como indicador, não como prova de segurança. Medir também cobertura de políticas, permissões, comandos, contratos e cenários negativos.
