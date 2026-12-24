---
description: Valida a integridade do núcleo MEF e a conformidade de QA de um produto, sem executar testes inventados.
agent: qa-engineer
---
Valide o alvo indicado em: $ARGUMENTS

## Escopo
1. **Núcleo MEF** (padrão, quando não informado --product):
   - VERSION presente e consistente com README.md e CHANGELOG.md.
   - opencode.jsonc sintaticamente válido (JSONC) e com default_agent declarado em agents.
   - Arquivos listados em instructions existem e não estão vazios.
   - Agentes (.opencode/agents/*.md), comandos (.opencode/commands/*.md), templates (templates/*.md), standards (standards/*.md) e ADRs (docs/adr/*.md) presentes e não vazios.
2. **Produto** (quando informado --product <caminho>):
   - Leia docs/mef/PROJECT_PROFILE.md do produto.
   - Execute SOMENTE comandos de teste/lint/type-check/build explicitamente declarados no perfil e sem A CONFIRMAR, e somente se autorizados pelo OpenCode.
   - Não invente comandos nem presuma stack.

## Regras
- Somente leitura no núcleo; não altere código de produção nem configure permissões.
- Registre cada verificação com: PASSOU / FALHOU / NÃO EXECUTADO / BLOQUEADO / NÃO APLICÁVEL, com evidência (caminho, comando e resultado observável).
- Critérios de bloqueio: JSONC inválido, inconsistência de versão, componente obrigatório ausente/vazio ou perfil de produto com A CONFIRMAR.
- Entregue o resultado no formato de templates/QA-REPORT.md e enquanto não houver evidência de execução não declare PASSOU.
- Limitação: A CONFIRMAR se o OpenCode executa scripts do comando ou apenas instrui o agente via prompt; comandos de produto dependem de autorização de shell.
