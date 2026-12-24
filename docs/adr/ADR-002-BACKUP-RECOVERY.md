# ADR-002 — Padrão de Automação de Backup, Recuperação e Retenção (Fase 6 - Reliability)

- Status: APROVADO
- Data: 24/12/2026
- Responsável: mef-orchestrator (desenho: software-architect; validação: security-auditor)
- Produto: Núcleo MoTech Engineering Framework (MEF)
- Versão alvo: 1.1.0 (`VERSION`)

## Contexto
O Roadmap de Evolução do MEF estabelece em sua Fase 6 (Reliability) a necessidade de definir especificações arquiteturais, fluxos e padrões para automação de backups idempotentes, procedimentos de rollback/restauração e políticas de retenção e segurança de dados.

## Problema
1. Ausência de padronização nos procedimentos de backup e restauração entre os produtos geridos pelo MEF.
2. Risco de corrupção ou uso de artefatos adulterados devido à falta de verificação mandatória por checksum SHA-256 e metadados.
3. Risco de exposição de segredos em dumps ou inclusão acidental de backups no controle de versão (`git`).
4. Falta de diretrizes técnicas para garantir idempotência e reversibilidade (rollback) em operações críticas (R4).

## Opções consideradas
### Opção A — Manter scripts ad-hoc por projeto
- Prós: Flexibilidade imediata para cada equipe.
- Contras: Alta vulnerabilidade a falhas operacionais, ausência de idempotência garantida, falta de conformidade com a política de segurança (R4).

### Opção B — Estabelecer padrão unificado (Policy + Template idempotente + Metadados e Checksum) (RECOMENDADA)
- Prós: Previsibilidade, conformidade rigorosa com a Matriz de Risco e Política de Segurança, portabilidade entre projetos e reusabilidade do template de script.
- Contras: Exige adoção pelas equipes e adaptação dos scripts legados.

## Decisão
1. Criar `standards/BACKUP-RECOVERY-POLICY.md` definindo os pilares de idempotência, integridade criptográfica (SHA-256), metadados (JSON), retenção e menor privilégio.
2. Criar `templates/scripts/backup-recovery.sh` (POSIX sh) garantindo:
    - **Idempotência:** Verificação prévia e `force` opcional.
    - **Integridade:** Checksum SHA-256 obrigatório no `verify` e `restore`.
    - **Segurança:** Criação com `umask 077` e proibição de versionamento Git.
    - **Rollback:** Snapshot prévio obrigatório em operações `restore`.
3. Classificar operações produtivas como **R4** (Exige aprovação humana, plano de rollback e janela controlada).

## Justificativa
A confiabilidade operacional é um pilar indispensável do MEF. A adoção de um padrão auditável com verificação criptográfica assegura que os backups sejam fontes de verdade confiáveis e que o processo de rollback seja, ele próprio, previsível e testado.

## Consequências positivas
- Padronização técnica de backup/recuperação em todo o ecossistema MEF.
- Mitigação de riscos de corrupção e adulteração de dados.
- Alinhamento total com as políticas de segurança e matriz de risco vigentes.

## Consequências negativas e riscos
- Esforço de adaptação de rotinas existentes aos novos padrões.
- Necessidade de testes de restauração (ex: trimestral em `staging`).

## Plano de migração/rollback
1. Publicação das normas em `standards/` e `templates/`.
2. Revisão por pares (`Security Auditor` e `Software Architect`).
3. Rollback: Remoção dos arquivos publicados (`standards/BACKUP-RECOVERY-POLICY.md`, `templates/scripts/backup-recovery.sh`) se qualquer verificação falhar.

## Aprovações
- [x] Aprovação arquitetural do ADR-002
- [x] Revisão de conformidade de segurança (Security Auditor)
- [x] Aprovação humana final para adoção da Fase 6
