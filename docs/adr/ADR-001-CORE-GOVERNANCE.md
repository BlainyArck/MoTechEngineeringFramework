# ADR-001 — Core Governance e Versionamento do Núcleo MEF

- Status: PROPOSTA (aguarda aprovação humana para aplicação)
- Data: 23/12/2026
- Responsável: mef-orchestrator (desenho: software-architect; validação: security-auditor; decomposição: engineering-planner)
- Produto: Núcleo MoTech Engineering Framework (MEF)
- Versão alvo: 1.1.0 (`VERSION`)

## Contexto
A auditoria de maturidade (`docs/mef/MEF_MATURITY_AUDIT.md`) e o Plano de Evolução identificaram: ausência de versionamento semântico do núcleo; permissões baseadas em `ask` e wildcards sem `deny` explícito; e divergência semântica entre os comandos existentes `/mef-audit` (segurança) e `/mef-plan` (tarefas de feature) frente ao uso pretendido pelo Plano de Evolução (auditoria de maturidade e roadmap do framework).

## Problema
1. Não é possível determinar qual versão do núcleo está instalada em cada produto nem declarar compatibilidade.
2. A proteção de segredos, `git push`, migrations, workflows, infra, deploy e produção depende de instrução em linguagem natural e confirmação humana, não de barreira técnica explícita.
3. Reutilizar `/mef-audit` e `/mef-plan` para evolução do framework romperia o fluxo de features já documentado no `README.md`.

## Opções consideradas
### Opção A — Adaptar `/mef-audit` e `/mef-plan` existentes
- Prós: sem novos comandos.
- Contras: quebra de retrocompatibilidade e sobrecarga semântica; risco R3 sem ganho de segurança.

### Opção B — Preservar comandos atuais e criar comandos dedicados + whitelist explícita por agente (RECOMENDADA)
- Prós: retrocompatibilidade total; segregação de responsabilidades; regras de permissão específicas e não sobrepostas reduzem a dependência da precedência `deny`/`allow`, ainda não comprovada em runtime.
- Contras: dois comandos novos para documentar; manutenção da lista de allow/deny.

## Decisão
1. Adotar versionamento semântico com `VERSION` como fonte de verdade. **Não** adicionar campo customizado `mefVersion` a `opencode.jsonc`, para evitar incompatibilidade com `$schema: https://opencode.ai/config.json` (A CONFIRMAR validação do schema).
2. Manter os 9 comandos e os 8 agentes existentes **sem alteração**; criar `/mef-audit-maturity` e `/mef-evolution-plan` para o ciclo de evolução do núcleo.
3. Endurecer `opencode.jsonc` com `deny` explícito e específico para segredos, `git push`, migrations, workflows, infra, deploy e produção, além de `allow` mínimo para git read-only e `*.env.example`, mantendo `ask` como fallback.
4. Repetir as negações críticas no bloco de `mef-orchestrator` para não depender de herança global, caso a precedência agente > global seja substitutiva e não aditiva.
5. Incluir `standards/RISK-MATRIX.md` em `instructions`, coerente com `AGENTS.md` e `.opencode/agents/mef-orchestrator.md:17`.

## Justificativa
Regras específicas e não sobrepostas tornam o comportamento previsível mesmo sem confirmação da ordem de precedência: não há `allow` amplo que possa sobrescrever um `deny` estreito nem `deny` amplo que bloqueie o `allow` de `git status/diff/log`. A aprovação humana permanece obrigatória para operações críticas (R3/R4), agora apoiada por `deny` técnico nos caminhos sensíveis.

## Consequências positivas
- Barreira técnica explícita contra exfiltração de segredos e `git push` acidental.
- Compatibilidade retroativa com agentes, comandos e os três perfis de produto.
- Versionamento rastreável do núcleo e base para matriz de compatibilidade núcleo × produto.

## Consequências negativas e riscos
- **R3:** `opencode.jsonc` é configuração global; mudança mal calibrada pode bloquear `read` de `.env` legítimo em depuração ou restringir subagentes. Aplicar somente após revisão independente e backup verificado.
- **A CONFIRMAR:** precedência real `deny`/`allow` e herança global → agente no runtime do OpenCode; teste controlado T3.2 permanece obrigatório antes de promover a configuração em produção de uso do framework.
- **A CONFIRMAR:** validade do `$schema` para a inclusão de `standards/RISK-MATRIX.md` em `instructions` (arquivo existente e referenciado em `AGENTS.md`).

## Plano de migração/rollback
1. Backup verificado: `C:\Users\Alan\AppData\Local\Temp\opencode\opencode.jsonc.orig` (SHA256 `004AE5F174F164D412F76BDF2FBB944C5DAF7FE06EE37570B8FA9F69EFBAC64D`).
2. Aplicar `opencode.jsonc.proposed` → `opencode.jsonc`; criar os dois comandos; registrar ADR em `docs/adr/`.
3. Verificações: JSONC sintaticamente válido; `git status`/`git diff` operando; negação efetiva de `git push` e leitura de `.env`; agentes e comandos legados intactos.
4. Reversão: restaurar `opencode.jsonc.orig` e remover os dois comandos novos se qualquer verificação falhar.

## Aprovações
- [ ] Aprovação arquitetural do ADR-001
- [ ] Revisão independente de segurança do `opencode.jsonc` proposto (R3/R4)
- [ ] Aprovação de mudança em configuração global do OpenCode
