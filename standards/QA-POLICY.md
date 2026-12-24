# MEF — Política de QA

Esta política define as diretrizes para garantir a qualidade no ecossistema MEF, promovendo a separação entre implementação e validação, e assegurando que as entregas atendam aos critérios estabelecidos.

## 1. Princípios de Validação
- **Independência:** O QA atua de forma independente da implementação.
- **Evidência:** Toda execução de teste deve ser registrada, utilizando os estados: `PASSOU`, `FALHOU`, `NÃO EXECUTADO`, `BLOQUEADO` ou `NÃO APLICÁVEL`.
- **Risco:** O esforço de teste é proporcional à matriz de risco (`standards/RISK-MATRIX.md`).

## 2. Estratégia de Testes
Os projetos devem definir sua própria stack tecnológica de testes. A estratégia deve abordar:
- **Unitários:** Validação lógica de componentes isolados.
- **Integração:** Validação da comunicação entre módulos ou serviços.
- **E2E:** Validação de fluxos críticos de ponta a ponta.
- **Qualidade Estática:** Verificações de *lint*, *type-check* e *build* são pré-requisitos para qualquer validação funcional.

## 3. Critérios de Aceitação e Qualidade
- **Especificação:** Todo requisito deve ter critérios de aceitação testáveis (ver `templates/FEATURE-SPEC.md`).
- **Bloqueio:** Falhas em testes críticos (definidos por R2+ na Matriz de Risco) ou em fluxos de *build* impedem qualquer *merge* ou *deploy*.
- **Regressão:** Funcionalidades existentes não devem ser degradadas. Testes de regressão são obrigatórios para alterações de impacto R2 ou superior.

## 4. Governança e Relatórios
- **Relatórios:** Utilize `templates/QA-REPORT.md` para toda atividade de validação.
- **Releases:** A validação de release segue rigorosamente o `templates/RELEASE-CHECKLIST.md`.
- **Registro:** Evidências devem ser mantidas no repositório em `reports/qa/**` ou anexadas à issue/tarefa correspondente.

## 5. Validação do Núcleo MEF vs. Aplicação
- **Núcleo MEF:** Foca na integridade de agentes, comandos, templates e validade de arquivos JSONC.
- **Produtos:** Seguem esta política aplicada ao seu domínio de negócio, respeitando sua arquitetura e tecnologias específicas.

## 6. Definition of Done (DoD)
Nenhuma tarefa é considerada concluída sem a verificação dos critérios de aceitação e a execução dos testes pertinentes conforme definido em `standards/DEFINITION-OF-DONE.md`.
