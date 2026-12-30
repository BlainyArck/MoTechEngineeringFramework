# 03 — Permissões e Segurança

## 1. Princípios obrigatórios

- Deny by default: ausência de regra explícita significa negar.
- Least privilege: conceder somente o necessário.
- Separação de funções: solicitar, executar e aprovar são papéis distintos quando o risco exigir.
- Isolamento por projeto/tenant.
- Autorização no servidor/camada confiável, nunca apenas na interface.
- Revalidar autorização no momento da execução.
- Auditar decisões de permitir e negar, sem expor segredos.

## 2. Modelo de autorização

A decisão deve considerar, conforme aplicável:
- Principal: usuário, agente ou serviço.
- Ação: operação solicitada.
- Recurso: objeto ou serviço afetado.
- Escopo: projeto, tenant, ambiente e recurso.
- Contexto: estado, risco, expiração e aprovação.
- Política: regra vigente e versão.

Não confiar em papel declarado pelo agente no payload. Resolver identidade e claims a partir da fonte confiável.

## 3. Testes negativos obrigatórios

1. Usuário sem sessão.
2. Token inválido, expirado ou revogado.
3. Agente autenticado, mas sem permissão para a ação.
4. Permissão válida em projeto A usada no projeto B.
5. Papel de suporte tentando executar função exclusiva de administrador.
6. Requisição com recurso de outro usuário.
7. Tentativa de alterar claims ou identidade no cliente.
8. Ação crítica sem aprovação.
9. Reutilização de credencial de teste fora do ambiente permitido.

## 4. Aplicação na Escola de Intercessão Adonai Tzvaot

O relatório de encerramento registra RBAC com `student`, `support` e `admin` via Firebase Auth Custom Claims. Os testes da aplicação devem comprovar, no backend e nas regras de dados, a matriz real de permissões.

Exemplo de matriz inicial a confirmar com o código e as regras vigentes:

| Ação | student | support | admin |
|---|---:|---:|---:|
| Consultar conteúdo liberado | Sim | Conforme escopo | Sim |
| Gerenciar turma/frequência | Não | Conforme escopo | Sim |
| Gerenciar configurações administrativas | Não | Não | Sim |
| Alterar papel de usuário | Não | Não | Conforme política |

Esta tabela é uma hipótese de teste baseada nos papéis descritos no relatório, não substitui a política implementada. Confirmar permissões reais antes de codificar assertions.

## 5. Requisitos de implementação

- Centralizar decisões de autorização onde a arquitetura permitir.
- Não espalhar comparações de papel inconsistentes.
- Testar regras de Firestore e endpoints separadamente quando ambos controlarem acesso.
- Garantir que operações privilegiadas sejam verificadas no servidor.
- Adicionar testes de regressão para cada vulnerabilidade corrigida.
- Exigir revisão independente para mudanças em regras de segurança, webhooks e credenciais de produção.

## 6. Critério de aprovação

Nenhum teste de acesso indevido pode resultar em leitura, gravação, execução ou vazamento de informação protegida. Falha de autorização é bloqueadora de release.
