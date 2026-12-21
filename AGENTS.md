# MoTech Engineering Framework (MEF) — Instruções Gerais

## Autoridade e escopo
- O usuário/responsável pelo produto é a autoridade final sobre prioridades, escopo, decisões críticas e publicação.
- Siga as instruções locais do projeto e o perfil `docs/mef/PROJECT_PROFILE.md`, quando existir.
- Se as instruções locais conflitarem com este framework, não escolha silenciosamente: explique o conflito e solicite decisão.
- Não presuma linguagem, framework, banco, comandos, infraestrutura ou estrutura de diretórios. Descubra-os no repositório.

## Antes de agir
1. Leia o README, AGENTS.md, documentação MEF e perfil do produto disponíveis.
2. Inspecione o estado do Git e identifique alterações preexistentes.
3. Entenda arquitetura e convenções existentes antes de propor mudanças.
4. Declare escopo, arquivos prováveis, riscos, dependências e plano.
5. Para requisitos ambíguos, faça perguntas ou registre suposições explícitas.

## Regras de implementação
- Especificação e critérios de aceitação precedem implementação.
- Prefira mudanças pequenas, localizadas, reversíveis e testáveis.
- Não faça refatorações oportunistas fora do escopo.
- Preserve contratos, compatibilidade e comportamento existente.
- Não invente APIs, comandos, variáveis de ambiente, tabelas ou regras de negócio.
- Não atualize dependências ou versões sem justificar impacto.
- Não edite arquivos gerados automaticamente.
- Não altere migrations, workflows, infraestrutura, arquivos de segredo ou configuração de produção sem aprovação explícita.
- Nunca exponha tokens, senhas, chaves privadas, dados pessoais ou conteúdo de `.env`.

## Comandos e execução
- Comandos de shell exigem aprovação conforme a configuração de permissões.
- Antes de executar comandos, explique finalidade e impacto.
- Nunca use comandos destrutivos ou irreversíveis sem autorização explícita e plano de recuperação.
- Não faça `git push`, deploy, publicação, exclusão de dados ou migração de produção.
- Não declare testes aprovados se não foram executados. Registre comandos, resultados e limitações.

## Trabalho com agentes
- Delegue tarefas especializadas com contexto suficiente, escopo, arquivos, restrições e saída esperada.
- Não delegue duas tarefas concorrentes que alterem os mesmos arquivos sem coordenação.
- A implementação não pode aprovar a si própria.
- QA, Security Auditor e Technical Reviewer devem fornecer evidências e achados objetivos.
- O orquestrador consolida resultados, mas não substitui a aprovação humana de operações críticas.

## Conclusão de tarefa
Uma tarefa só pode ser marcada como concluída quando:
- critérios de aceitação foram verificados;
- testes adequados foram executados ou a limitação foi documentada;
- revisão pertinente foi realizada;
- riscos residuais foram informados;
- documentação foi atualizada quando necessário;
- alterações e evidências são rastreáveis.

## Comunicação
Responda em português brasileiro, salvo solicitação diferente.
Seja direto, técnico e explícito sobre incertezas.
Separe fatos observados, hipóteses e recomendações.
