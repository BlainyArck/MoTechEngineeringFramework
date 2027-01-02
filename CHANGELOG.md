## 1.2.0
- **Comando /mef-update**: Automação segura de atualização do MEF a partir do repositório central GitHub. Novo comando /mef-update com modos --check e --apply, script .opencode/scripts/mef-update.mjs e política de allowlist/proteção de arquivos.
# Changelog — MEF

## 1.1.0
- **Core Governance & Security Center:** Implementação de camadas de governança central e centro de segurança no núcleo MEF.
- **Reliability:** Implementação de scripts de backup, restore, verify e prune com `umask 077` (segurança de permissões) e integração com `standards/BACKUP-RECOVERY-POLICY.md`.
- **Observability:** Introdução de *Decision Logs* para rastreabilidade de decisões técnicas (template `templates/DECISION-LOG.md`).
- **QA & Security:** Formalização das políticas `standards/SECURITY-POLICY.md` e `standards/QA-POLICY.md`.
- **Ferramentas:** Novos comandos dedicados (`/mef-audit-maturity`, `/mef-evolution-plan`, `/mef-test`) e endurecimento das configurações do `opencode.jsonc`.
- **Documentação:** Registro de ADR-001, ADR-002 e ADR-003.
- **Rastreabilidade:** Versão semântica sincronizada via `VERSION`.

## 1.0.0
- Estrutura híbrida inicial.
- Orquestrador e sete agentes especializados.
- Comandos MEF para OpenCode.
- Políticas de engenharia, risco e Definition of Done.
- Modelos de especificação, ADR, tarefa, QA e release.
- Perfis iniciais para Escola de Intercessão, MoTech Gestão de Serviços e ACS MultiControl.
- Instruções de instalação e reversão.
