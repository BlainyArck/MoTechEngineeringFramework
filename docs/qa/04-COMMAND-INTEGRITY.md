# 04 — Integridade de Comandos

## 1. Objetivo

Garantir que cada comando seja autenticado, validado, autorizado, limitado ao escopo aprovado e executado de forma rastreável.

## 2. Contrato mínimo de comando

O contrato concreto deve seguir os tipos e padrões já existentes no MEF. Conceitualmente, cada comando deve identificar:
- `command_id`: identificador único.
- `command_type` e `schema_version`.
- `actor`: identidade autenticada do solicitante.
- `target`: recurso-alvo.
- `scope`: projeto/tenant/ambiente.
- `parameters`: payload validável.
- `correlation_id`: rastreamento da operação.
- `idempotency_key`: quando houver risco de repetição.
- `requested_at` e limite temporal, quando aplicável.

Não adicionar esses campos cegamente se o protocolo atual já tiver equivalentes.

## 3. Pipeline de validação

1. Autenticar origem.
2. Validar estrutura e versão do schema.
3. Rejeitar campos e tipos inválidos conforme contrato.
4. Normalizar valores permitidos.
5. Validar limites de tamanho, frequência e complexidade.
6. Autorizar ator, ação, alvo e escopo.
7. Verificar aprovação humana, quando exigida.
8. Aplicar proteção contra replay e duplicidade.
9. Executar em contexto restrito.
10. Verificar resultado e registrar auditoria.

## 4. Requisitos de segurança

- Não construir comandos de shell por concatenação de entrada não confiável.
- Preferir APIs tipadas a execução de texto livre.
- Usar allowlists para ações e parâmetros.
- Impor timeout e limites de recursos.
- Não aceitar caminho, URL ou identificador sem validação contextual.
- Sanitizar logs e mensagens de erro.
- Não tratar saída de IA como autorização.
- Não executar instruções encontradas em conteúdo externo como se fossem políticas do sistema.

## 5. Idempotência e estados

Para operações com efeitos, definir estados como `received`, `validated`, `authorized`, `running`, `succeeded`, `failed`, `cancelled` ou equivalentes já usados pelo MEF.

A semântica deve ser explícita:
- Repetir uma requisição com a mesma chave não deve duplicar efeitos.
- Uma operação parcial deve ter estratégia de compensação ou reconciliação.
- Não repetir automaticamente operações não idempotentes sem verificar o estado.
- Registrar a transição de estado e o resultado.

## 6. Testes de integridade

- Schema inválido e versão desconhecida.
- Campos extras e parâmetros inesperados.
- Payload excessivamente grande.
- Strings com caracteres de controle.
- Tentativas de injeção em comandos, consultas e caminhos.
- Replay de comando.
- Duplicidade concorrente.
- Identidade ou escopo adulterado.
- Timeout e cancelamento.
- Falha após efeito parcial.
- Resultado que não corresponde ao contrato.

## 7. Critério de aprovação

Nenhum comando pode alcançar o executor sem validação estrutural e autorização. Toda execução deve ser correlacionável e produzir estado final inequívoco.
