# 05 — Validação e Conflitos de Configuração

## 1. Objetivo

Tornar a configuração previsível, tipada, validável e auditável em todos os ambientes e componentes do MEF.

## 2. Inventário

Identificar:
- Arquivos de configuração.
- Variáveis de ambiente.
- Defaults no código.
- Configuração por projeto/tenant.
- Configuração por agente.
- Segredos e referências a secret managers.
- Versões de schema.
- Precedência atualmente implementada.

Não assumir uma ordem de precedência antes de documentá-la a partir do código.

## 3. Regras

- Cada configuração deve possuir tipo e descrição.
- Definir obrigatoriedade, default e limites.
- Distinguir configuração pública de segredo.
- Validar no startup e antes de aplicar alterações dinâmicas.
- Rejeitar valores inválidos em vez de corrigir silenciosamente valores críticos.
- Registrar a origem e a versão da configuração efetiva, sem registrar segredos.
- Detectar chaves obsoletas e desconhecidas.
- Versionar schemas e documentar compatibilidade.

## 4. Conflitos a detectar

- Duas fontes definem valores incompatíveis.
- Agentes exigem versões incompatíveis de uma dependência.
- Configuração específica contradiz política global.
- Variável obrigatória ausente.
- Valor fora do intervalo.
- Feature flag habilita capacidade sem dependência necessária.
- Segredo referenciado não existe ou não pode ser acessado.
- Configuração não é compatível com a versão atual do módulo.

## 5. Alterações seguras

Para mudanças dinâmicas:
1. Validar proposta sem aplicar.
2. Calcular configuração efetiva.
3. Exibir diferenças sem revelar segredos.
4. Verificar dependências e políticas.
5. Aplicar de forma atômica, se suportado.
6. Executar health checks.
7. Confirmar ou reverter.
8. Registrar auditoria.

## 6. Testes

Cobrir valores ausentes, tipos errados, limites, precedência, chaves duplicadas, schema antigo, incompatibilidade, segredos inacessíveis e rollback após falha.

## 7. Critério de aprovação

Configuração inválida ou insegura não pode ser aplicada silenciosamente. Uma alteração rejeitada deve preservar o último estado válido.
