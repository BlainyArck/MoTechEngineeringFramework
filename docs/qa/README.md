# MEF-QA — Documentação de Engenharia e Implantação

**Projeto:** MoTech Engineering Framework (MEF)  
**Iniciativa:** MEF Quality Assurance (MEF-QA)  
**Status:** Especificação para diagnóstico, implementação incremental e validação  
**Versão do documento:** 1.0

## Objetivo

Definir a arquitetura, os controles, os testes e os critérios de aceitação para que o MEF valide de forma reproduzível sua própria segurança, integridade, compatibilidade, resiliência e desempenho.

MEF-QA é uma capacidade de qualidade e governança do framework. Não deve ser confundido com os testes funcionais de cada aplicação construída com o MEF.

## Documentos

1. `01-ARCHITECTURE.md` — arquitetura, limites e integração.
2. `02-TEST-STRATEGY.md` — níveis, tipos e matriz de testes.
3. `03-PERMISSIONS-SECURITY.md` — autorização, isolamento e segurança.
4. `04-COMMAND-INTEGRITY.md` — contratos, validação e execução de comandos.
5. `05-CONFIGURATION.md` — esquema, precedência e conflitos de configuração.
6. `06-RESILIENCE-FAILURE-TESTS.md` — falhas, recuperação e testes controlados.
7. `07-RELEASE-GATE.md` — pipeline, critérios de bloqueio e evidências.
8. `08-IMPLEMENTATION-PLAN.md` — fases, ordem e condições de implantação.
9. `09-TEST-CASE-TEMPLATE.md` — modelo de caso de teste.
10. `10-ADR-MEF-QA.md` — decisões arquiteturais propostas.

## Regra de segurança para implantação

Esta documentação é uma especificação, não uma autorização para criar diretórios ou substituir arquivos imediatamente. Antes de implementar, o agente executor deve inspecionar o repositório real, identificar convenções existentes, mapear componentes equivalentes e propor um plano de alterações. Deve reutilizar o que existe e só criar novos componentes quando a ausência for comprovada.

Nenhuma mudança destrutiva, migração de dados, alteração de permissões de produção, rotação de credenciais ou execução de testes de falha em produção está autorizada por esta documentação.

## Premissas conhecidas

O relatório de encerramento da Escola de Intercessão Adonai Tzvaot registra Next.js 16 App Router, TypeScript, Firestore, Firebase Auth Custom Claims (`student`, `support`, `admin`), Jest e 22 testes unitários/de integração aprovados. Também registra `npm test`, `npm run type-check`, build de produção e recomendações pendentes.

Esses fatos descrevem a aplicação de referência, não necessariamente a implementação interna do MEF. Não presumir que o repositório do framework usa a mesma stack. Descobrir a stack real antes de escolher bibliotecas, scripts ou ferramentas.

## Definition of Ready

A implementação só começa depois que:
- O repositório e a branch-alvo foram identificados.
- A arquitetura atual foi mapeada.
- Os testes e scripts existentes foram inventariados.
- Os pontos de execução de comandos e autorização foram localizados.
- Os ambientes e dados de teste foram identificados.
- Os riscos e arquivos afetados foram documentados.
- Um plano incremental foi aprovado.

## Definition of Done

Uma capacidade MEF-QA só é considerada implantada quando possui código integrado, testes automatizados, evidências reproduzíveis, documentação atualizada, observabilidade mínima, tratamento de falhas e critérios de rollback quando aplicável. Código criado sem testes e evidências não constitui conclusão.
