# Relatório de Auditoria de Maturidade do MEF (MEF Maturity Audit)

**Data:** 23 de dezembro de 2026  
**Framework:** MoTech Engineering Framework (MEF) — núcleo de referência, versão declarada 1.0 (`README.md:1`)  
**Projeto de referência:** Escola de Intercessão Adonai Tzvaot  
**Origem:** Etapa 1 do *Plano de Evolução do MEF — Comandos de auditoria, implementação e validação no OpenCode* (v1.0, 23/12/2026)  
**Modalidade:** Auditoria somente leitura, com dois avaliadores independentes (`security-auditor` e `technical-reviewer`) e consolidação pelo `mef-orchestrator`  
**Veredito consolidado:** **APROVAR COM RESSALVAS** — base conceitual sólida; lacunas críticas em barreiras técnicas e evidências verificáveis  

---

## 1. Sumário Executivo

O núcleo do MEF possui uma estrutura coerente de instruções, 8 agentes especializados, 9 comandos, 5 templates e 3 standards. Essa base é adequada como quadro de governança. Contudo, a auditoria evidencia um descompasso entre **controles documentados** e **controles efetivamente aplicados pelo OpenCode**:

- As restrições de segurança apoiam-se predominantemente em `ask` e em instruções em linguagem natural, não em `deny` técnico verificável.
- Não há versionamento semântico do núcleo nem mecanismo de compatibilidade com perfis de produto.
- Não há automação de validação (testes do próprio framework, lint, type-check, verificação de integridade de agentes/comandos).
- Os comandos `/mef-audit` e `/mef-plan`, pressupostos pelo Plano de Evolução, **existem como arquivos**, mas têm semântica e roteamento diferentes dos uso pretendidos no plano.
- O repositório auditado é o **núcleo de referência do framework**, não o repositório da aplicação da Escola. Por isso, afirmações do `MEF_CLOSURE_REPORT.md` sobre stack, 22 testes, type-check e build **não são verificáveis aqui** e não devem ser tratadas como evidência do núcleo MEF.

Conforme o princípio do Plano de Evolução (seção 2): *documentação, isoladamente, não comprova que um controle esteja ativo*.

---

## 2. Estado Observado do Repositório (Evidência Base)

| Item | Evidência observável |
| :--- | :--- |
| Estado Git | `main`, commits `7667e9c` (MEF v1.0) e `aeddf67` (initial). Arquivos não rastreados: `MEF_CLOSURE_REPORT.md`, `Plano_Evolucao_MEF_Comandos_OpenCode.docx`. |
| Estrutura | `AGENTS.md`, `README.md`, `CHANGELOG.md`, `INSTALL-WINDOWS.md`, `INSTALL-GENERIC.md`, `opencode.jsonc`, `.opencode/agents/` (8), `.opencode/commands/` (9), `standards/` (3), `templates/` (5), `products/` (3 perfis). |
| Diretório `docs/` | **Ausente antes desta auditoria**; criado `docs/mef/` mediante autorização do usuário para registro deste relatório. `docs/mef/PROJECT_PROFILE.md` **não existe**. |
| Perfil da Escola | `products/escola-adonai-tzvaot/PROJECT_PROFILE.md:6-9`: Stack, Banco, Hospedagem e Comandos de teste/build = `A CONFIRMAR`. |
| Instruções ativas | `opencode.jsonc:4-7` carrega `standards/ENGINEERING-POLICY.md` e `standards/DEFINITION-OF-DONE.md`. `standards/RISK-MATRIX.md` **não está incluída** em `instructions`, embora seja referenciada por `AGENTS.md` e pelo orchestrator. |
| Comandos do Plano | `/mef-audit`, `/mef-plan` e `/mef-implement` existem em `.opencode/commands/`, mas com definições divergentes do Plano (ver §4.1). |

---

## 3. Matriz de Conformidade por Pilar

Legenda de classificação (obrigatória conforme Plano de Evolução, seções 3 e 8):
**IV** = Implementado e verificado · **INV** = Implementado, mas não verificado · **PI** = Parcialmente implementado · **AD** = Apenas documentado · **AUS** = Não implementado

| Pilar | IV | INV | PI | AD | AUS | Status Consolidado |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Core Governance** | Estrutura de diretórios, 8 agentes, 9 comandos, 5 templates, 3 perfis | Compatibilidade do `opencode.jsonc` com a instalação OpenCode corrente | Separação núcleo/produto (`README.md:40-48`); ausência de versionamento semântico | Processo de atualização controlada; migração de perfis | `VERSION`/schema de núcleo; verificação automatizada de integridade | **Parcial** |
| **Security Center** | Regras declaradas em `opencode.jsonc:11-32` e proibições de texto nos agentes | Aplicação recursiva das permissões a subagentes e precedência entre regras | Proteção de `.env`/segredos por `ask`, não por `deny` | Aprovação humana, menor privilégio, separação de papéis, defesa contra prompt injection | Política de `deny-all` + whitelist; política dedicada `standards/SECURITY-POLICY.md` | **Frágil / Parcial** |
| **Quality Assurance** | Templates `QA-REPORT.md`, `RELEASE-CHECKLIST.md`, `TASK.md`, `DEFINITION-OF-DONE.md` | Execução real de lint/type-check/testes nos produtos | Comando `/mef-qa` (prompt, sem execução de comandos) | Política de testes, bloqueio, regressão e critérios de release | Comando/scripts de validação automática do framework; `standards/QA-POLICY.md` | **Apenas documentado** |
| **Reliability & Recovery** | `ENGINEERING-POLICY.md:6-7` (separação de ambientes, backup com restauração testada, rollback) | Existência/execução de `npm run firestore:backup` citada no relatório da Escola | Checklist de backup/rollback em `RELEASE-CHECKLIST.md:8,11` | RPO/RTO, frequência, retenção, procedimentos de restauração | Scripts/procedimentos executáveis no núcleo; `standards/RELIABILITY-POLICY.md` | **Apenas documentado** |
| **Observability** | Templates e agentes de revisão/QA produzem relatórios rastreáveis | Histórico de auditorias e apuração de evidências nesta Etapa 1 | Rastreabilidade manual de decisões e aprovações | Registro estruturado de execuções, indicadores, retenção de logs | Log centralizado de eventos do orquestrador; `standards/OBSERVABILITY-POLICY.md` | **Parcial** |

---

## 4. Achados Detalhados com Evidências

### 4.1 Core Governance — Comandos do Plano divergem dos comandos existentes

| Comando no Plano | Arquivo real | Roteamento real | Divergência |
| :--- | :--- | :--- | :--- |
| `/mef-audit` (Etapas 1 e 8: auditoria de maturidade dos 5 pilares, gera `docs/mef/MEF_MATURITY_AUDIT.md` e `MEF_POST_IMPLEMENTATION_AUDIT.md`) | `.opencode/commands/mef-audit.md:1-7` | `agent: security-auditor`, descrição: *"Executa auditoria de segurança não destrutiva"* | **Semântica e agente incompatíveis**: o comando atual cobre segurança de um alvo `$ARGUMENTS`, não maturidade do framework nos 5 pilares, e não prevê escrita de relatório. |
| `/mef-plan` (Etapa 2: plano técnico de evolução nos 5 pilares, gera `docs/mef/MEF_EVOLUTION_ROADMAP.md`) | `.opencode/commands/mef-plan.md:1-7` | `agent: engineering-planner`, descrição: *"Decompõe uma especificação em tarefas executáveis"* | **Escopo incompatível**: planejamento de tarefas de feature, não roadmap arquitetural do próprio framework. |
| `/mef-implement` (Etapas 3–7) | `.opencode/commands/mef-implement.md:1-7` | `agent: developer` | **Compatível** com a intenção do plano. |

**Impacto:** executar o prompt do Plano colado em `/mef-audit` acionará `security-auditor` com instruções de auditoria de segurança, podendo produzir escopo e entregável diferentes dos especificados. **Recomendação:** criar comandos dedicados (ex.: `/mef-audit-maturity`, `/mef-evolution-plan`) ou revisar explicitamente os existentes com aprovação, sem remover ou enfraquecer os atuais.

### 4.2 Core Governance — Versionamento e perfis desatualizados
- `README.md:82-85`: declara "MEF 1.0" e ressalta que o pacote *não significa que o framework já esteja instalado nos projetos nem que os projetos tenham sido auditados*.Não há arquivo `VERSION`, schema de compatibilidade ou registro de versão em `opencode.jsonc`.
- `products/escola-adonai-tzvaot/PROJECT_PROFILE.md:6-9` mantém `A CONFIRMAR` para stack, banco, hospedagem e comandos de teste/build, enquanto `MEF_CLOSURE_REPORT.md:15-16,43-45,56` afirma Next.js 16, Firestore, `npm test`, `npm run type-check` e `npm run firestore:backup`.
- **Fato observado:** `MEF_CLOSURE_REPORT.md:39` cita `docs/mef/PROJECT_PROFILE.md` como evidência de objetivo/escopo; **o arquivo não existe neste repositório**. Isso é uma lacuna de rastreabilidade, não necessariamente um erro na aplicação — o relatório pode ter sido gerado no repositório do produto. **A CONFIRMAR:** qual repositório contém o perfil e as evidências de execução dos 22 testes.
- `standards/RISK-MATRIX.md` não consta em `opencode.jsonc:4-7`, embora `AGENTS.md` e `.opencode/agents/mef-orchestrator.md:17` o exijam na classificação de risco.

### 4.3 Security Center — Achados do `security-auditor` (com validação do orquestrador)

| # | Severidade | Evidência | Impacto | Recomendação |
| :--- | :--- | :--- | :--- | :--- |
| S1 | **Alta** | `opencode.jsonc:12` — `{ "action": "shell", "resource": "*", "effect": "ask" }` global | Qualquer agente pode requerer comando arbitrário; a única barreira é a confirmação humana, suscetível a fadiga ou prompt injection. | Substituir por allow-list mínima + `deny` explícito para comandos destrutivos e `git push`. |
| S2 | **Alta** | `opencode.jsonc:34-51` — `deny` de `edit` e `subagent` declarados apenas em `mef-orchestrator` | Não há garantia verificável de que subagentes (`developer`, `qa-engineer`, etc.) herdem restrições equivalentes; ausência de `deny` explícito de `git push`/segredos por agente. | Declarar permissões por agente com `deny` explícito; **validar precedência real no OpenCode antes de alterar** (ver §6). |
| S3 | **Média** | `opencode.jsonc:19-31` — proteção de `.env`, segredos, migrations, workflows, infra, deploy e produção via `ask` | Contorno possível por leitura via shell ou por caminhos não cobertos pelo glob (ex.: `*.key`, `*.pem`, `firebase-service-account.json`). | `deny` explícito para padrões de segredos e caminhos sensíveis, complementado por `.gitignore`/scan de segredos. |
| S4 | **Média** | `opencode.jsonc:42` vs `:43-49` — `subagent * deny` seguido de `allow` por agente | **A CONFIRMAR:** ordem de precedência das regras no OpenCode. O auditor classificou como "conflito"; o orquestrador registra como **precedência não comprovada**, não como defeito confirmado. | Testar em runtime controlado e documentar o comportamento efetivo antes de ajustar. |
| S5 | **Média** | `standards/ENGINEERING-POLICY.md:5`, `AGENTS.md` — tratamento de conteúdo externo como não confiável | Regra processual sem mecanismo de aplicação ou checklist de verificação. | Definir checklist de prompt injection em `standards/SECURITY-POLICY.md` e exigir citação de evidência em relatórios. |
| S6 | **Baixa** | Ausência de `standards/SECURITY-POLICY.md` | Pilares de segurança dispersos entre `AGENTS.md`, `ENGINEERING-POLICY.md` e `opencode.jsonc`. | Consolidar em política única, sem duplicação de regras. |

**Limitação importante (Plano de Evolução, seção 10):** uma instrução em linguagem natural dizendo "não execute" não é barreira técnica. As permissões efetivas e os controles da infraestrutura devem ser configurados e testados separadamente.

### 4.4 Quality Assurance
- **IV:** `templates/QA-REPORT.md` (status `PASSOU / FALHOU / NÃO EXECUTADO`, evidências, regressões, limitações, risco residual e veredito) e `templates/RELEASE-CHECKLIST.md` são utilizáveis.
- **AD/PI:** `standards/DEFINITION-OF-DONE.md` exige "Testes relevantes executados" e estados de resultado, mas **não há ferramenta no núcleo que verifique a execução**; `/mef-qa.md` é um prompt que delega a `qa-engineer`, sem invocação de comandos de teste.
- **AUS:** comando `/mef-test` ou script de validação de integridade do próprio framework (agentes, comandos, templates, JSONC válido).
- **Divergência de evidência:** `MEF_CLOSURE_REPORT.md:43-45` registra 22 testes, `npm run type-check` e build aprovados; nenhum desses artefatos/scripts está neste repositório. **Não é possível confirmar nem refutar** a execução a partir do núcleo MEF — deve ser verificado no repositório da aplicação.

### 4.5 Reliability & Recovery
- **AD:** `ENGINEERING-POLICY.md:6-7` (ambientes separados, versão, evidência, responsável, rollback; backup com restauração testada) e `RELEASE-CHECKLIST.md:8,11` (backup, plano de rollback).
- **AUS:** políticas de frequência/retenção/RPO/RTO, idempotência, retentativas e procedimentos de restauração em `standards/RELIABILITY-POLICY.md`; nenhum script executável no núcleo.
- **A CONFIRMAR:** se `npm run firestore:backup` (citado em `MEF_CLOSURE_REPORT.md:56`) existe e se houve teste de restauração — documentação não comprova restauração testada.

### 4.6 Observability
- **PI:** rastreabilidade manual por meio de relatórios de QA, revisão e auditoria;Esta própria auditoria produz evidência verificável de execução (agentes acionados, caminhos inspecionados).
- **AUS:** registro estruturado de início/fim de execuções, agente responsável, decisões e aprovações humanas, associação `spec → task → diff → teste`, indicadores e retenção/controle de acesso de logs.
- **Restrição verificada:** não presumir APIs ou eventos do OpenCode não comprovados (Plano, seção 7, requisito 3).

---

## 5. Separação Framework × Escola (Escopo da Evolução)

| Origem | Itens |
| :--- | :--- |
| **Problemas do núcleo MEF (escopo desta evolução)** | Versionamento, permissões/deny, comandos divergentes, ausência de `SECURITY-POLICY.md`, `QA-POLICY.md`, `RELIABILITY-POLICY.md`, `OBSERVABILITY-POLICY.md`, ausência de validação automatizada e de rastreabilidade estruturada. |
| **Afirmações específicas da Escola (fora do escopo; exigem verificação no repo do produto)** | Next.js 16 + TypeScript + Tailwind 4, Stripe/PicPay/PayPal/PagBank, RBAC `student/support/admin`, 22 testes Jest, `tsc --noEmit`, build, `webhook_signature_audit.md`, `SISTEMA_DE_ESTORNO.md`, `/privacidade`, `/termos`, `firestore.rules`, App Check e MFA. |
| **Riscos residuais R1–R4 do relatório da Escola** | R1 dependências externas/backups; R2 webhooks em staging; R3 App Check/chaves; R4 MFA para `admin`/`support` — pertencem ao produto, não ao núcleo, e **seu status de ativação não foi verificado aqui**. |

---

## 6. Riscos da Auditoria e Limitações Verificáveis

| Risco | Nível (RISK-MATRIX.md) | Justificativa |
| :--- | :---: | :--- |
| Execução arbitrária de shell por subagente com aprovação por distração | **R3** | Segurança/permissões; requer revisão independente e aprovação humana |
| Alteração inadvertida de segredos, `firestore.rules`, workflows ou produção | **R4** | Caminhos sensíveis e produção; exige backup verificado, plano de rollback e janela controlada |
| Mudança de `opencode.jsonc` que interrompa agentes/comandos existentes | **R3** | Configuração global do OpenCode; exige teste de precedência e aprovação |
| Evolução do núcleo sem compatibilidade com os 3 perfis de produto | **R2** | Impacto em múltiplos produtos; exige testes funcionais e revisão |

**Limitações:**
1. Não foi possível verificar em runtime a precedência entre regras `deny`/`allow` em `opencode.jsonc` nem a herança de permissões por subagentes.
2. Não foi verificado se `/mef-audit`, `/mef-plan` e `/mef-implement` são comandos nativos interpretados pelo OpenCode ou apenas prompts de texto — a existência dos arquivos não prova o mecanismo de execução.
3. O repositório da aplicação da Escola não está neste diretório de trabalho; evidências de testes, build, webhooks e configuração de produção não puderam ser conferidas.
4. Auditoria somente leitura: nenhuma permissão, agente ou comando foi alterado. A única escrita autorizada foi este relatório em `docs/mef/`.

---

## 7. Recomendações Priorizadas (Entrada para a Etapa 2)

| Prioridade | Pilar | Recomendação | Aprovação humana |
| :--- | :--- | :--- | :---: |
| **P0 — Obrigatória** | Security Center | Mapear precedência real de permissões no OpenCode; migrar `opencode.jsonc` para `deny-all` + allow-list mínima, com `deny` explícito de segredos, `git push`, migrations, workflows, infra e produção para **todos** os agentes. | **Sim (R3/R4)** |
| **P0 — Obrigatória** | Core Governance | Resolver a divergência de `/mef-audit` e `/mef-plan` frente ao Plano de Evolução (novos comandos dedicados ou revisão controlada, sem remover os existentes); introduzir `VERSION` e matriz de compatibilidade núcleo × perfil. | **Sim (decisão arquitetural)** |
| **P1 — Alta** | Quality Assurance | Criar validação automatizada do núcleo (JSONC válido, presença/integridade de agentes, comandos, templates e standards) e padrões de evidência de execução de testes por produto, sem impor stack única. | Não para docs; Sim se alterar permissões |
| **P1 — Alta** | Security Center | Consolidar `standards/SECURITY-POLICY.md` (menor privilégio, segredos, prompt injection, aprovação humana, auditoria de dependências). | Não (R2, revisão independente) |
| **P2 — Média** | Reliability & Recovery | Criar `standards/RELIABILITY-POLICY.md` com RPO/RTO, frequência/retenção, integridade, restauração testada em ambiente seguro, rollback e idempotência/retentativas. | **Sim antes de qualquer simulação com dados reais** |
| **P2 — Média** | Observability | Definir `standards/OBSERVABILITY-POLICY.md` e template de registro de execuções (Agente, Decisão, Aprovação, Evidência, Spec/Tarefa/Diff/Teste), sem logar segredos ou dados pessoais e sem presumir APIs do OpenCode. | Não (R2) |
| **P3 — Futuro** | Core Governance | Atualizar `products/*/PROJECT_PROFILE.md` com inventário verificado e incluir `standards/RISK-MATRIX.md` em `opencode.jsonc:4-7`; registrar ADRs das decisões de evolução. | Sim para alterações em config global |

---

## 8. Critérios de Aceitação da Etapa 1 — Verificação

| Critério do Plano | Resultado | Evidência |
| :--- | :---: | :--- |
| Não modificar arquivos de aplicação nem operações destrutivas | **PASSOU** | Nenhum arquivo de código/configuração alterado; apenas `docs/mef/` criado e este relatório gravado |
| Não considerar documentação como evidência de implementação | **PASSOU** | Divergências entre `MEF_CLOSURE_REPORT.md` e o repositório explicitadas (§2, §4.2, §4.4) |
| Verificar arquivos, agentes, comandos e configurações reais | **PASSOU** | Inventário completo em §2 e citações `caminho:linha` em §4 |
| Classificação em 5 estados | **PASSOU** | Matriz por pilar em §3 com legenda IV/INV/PI/AD/AUS |
| Identificar limitações do OpenCode e de permissões | **PASSOU** | §4.3, §6 (itens 1–2) |
| Separar problemas do framework de problemas da Escola | **PASSOU** | §5 |
| Registrar evidências concretas | **PASSOU** | Caminhos, linhas, estado Git e resultados dos dois auditores |
| **Não implementar melhorias nesta etapa** | **PASSOU** | Nenhuma melhoria implementada |

---

*Relatório gerado em conformidade com o Plano de Evolução do MEF (Etapa 1) e com `standards/DEFINITION-OF-DONE.md`.*
