# MoTech Engineering Framework (MEF) — Política de Backup e Recuperação (Backup & Recovery Policy)

**Status:** APROVADO (vinculado ao `docs/adr/ADR-002-BACKUP-RECOVERY.md`)  
**Escopo:** Dados de aplicação, estados de infraestrutura e configurações críticas de produtos sob MEF.  
**Referências:** `standards/SECURITY-POLICY.md`, `standards/RISK-MATRIX.md`, `standards/ENGINEERING-POLICY.md`, `templates/scripts/backup-recovery.sh`.  
**Autoridade:** Software Architect / Security Auditor / Aprovação Humana Obrigatória.

---

## 1. Princípios Fundamentais

1. **Idempotência:** Toda rotina de backup deve ser executável repetidamente com o mesmo identificador (`--id`) sem duplicar artefatos ou corromper dados. Se o artefato já existir e for íntegro, a execução é um *no-op* auditável (exit 0); se estiver corrompido, a execução falha (fail-closed) e exige substituição explícita (`--force`).
2. **Nomenclatura Timestamped:** Todo artefato deve carregar timestamp UTC em ISO-8601 nos metadados e, por padrão, no nome do diretório (`<tier>_<YYYYMMDDTHHMMSSZ>`). Quando `--id` for usado para agendamentos recorrentes, o identificador deve conter a data do ciclo.
3. **Integridade Verificável:** Todo artefato possui checksum SHA-256 gerado no momento da criação, armazenado em `checksum.sha256` e em `metadata.json`. A restauração **nunca** prossegue sem validação bem-sucedida de ambos.
4. **Escrita Atômica:** O backup é montado em diretório temporário e promovido ao destino final somente após geração e verificação do checksum. Falhas não deixam artefatos parciais no destino.
5. **Imutabilidade:** Backups validados devem ser protegidos contra modificação por permissões restritas (`umask 077`, `chmod 700/600`) e, em armazenamento de objetos, por políticas *write-once* / object lock.
6. **Independência de Segredos:** Backups não devem conter segredos em texto claro (senhas, tokens, chaves de API, service accounts). Credenciais de exportação (ex: `pg_dump`, `gcloud firestore export`) são injetadas exclusivamente por variáveis de ambiente ou gerenciador de segredos, nunca codificadas em script nem incluídas no dump.

---

## 2. Requisitos Técnicos dos Artefatos

Cada backup é um diretório autosuficiente contendo:

| Arquivo | Conteúdo |
| :--- | :--- |
| `data.tar.gz` (ou payload do adaptador) | Dump compactado da fonte. |
| `checksum.sha256` | SHA-256 em texto claro do payload. |
| `metadata.json` | Metadados obrigatórios abaixo. |

**Campos obrigatórios de `metadata.json`:** `id`, `timestamp` (ISO-8601 UTC), `source`, `checksum` (SHA-256 do payload), `version`, `environment` (`prod`, `staging`, `dev`), `tier` (`daily`, `weekly`, `monthly`), `script`.

**Adaptação por tecnologia:** O template `templates/scripts/backup-recovery.sh` implementa o fluxo completo sobre arquivos (`capture_payload`). Para bancos relacionais ou Firestore, o produto substitui apenas a função `capture_payload` por um adaptador (ex: `pg_dump | gzip`, `gcloud firestore export`), preservando idempotência, checksum, metadados, snapshot pré-restauração e controles de permissão. **A CONFIRMAR:** comandos exatos de exportação/importação por produto ejanela de consistência (snapshot transacional vs. exportação online).

---

## 3. Procedimento de Restauração (Rollback)

1. **Pré-requisito de aprovação (R4):** aprovação humana explícita, janela controlada e plano de rollback documentado antes de qualquer execução em produção.
2. **Verificação fail-closed:** validar `checksum.sha256` e a congruência com `metadata.json` antes de qualquer escrita no destino. Checksum divergente aborta a operação sem alterar o ambiente.
3. **Snapshot pré-restauração:** capturar backup do estado atual do alvo com o mesmo procedimento idempotente e verificar sua integridade. Se o snapshot falhar, a restauração é abortada.
4. **Confirmacao explícita:** a rotina de restauração exige flag de confirmação (`--yes`); subsequente sobrescrita de diretório não vazio exige `--replace-target` e move o estado anterior para `<target>.pre-restore.<timestamp>` antes de promover o novo conteúdo.
5. **Validação em Staging:** todo procedimento de restauração deve ser executado e validado em `staging` antes da primeira aplicação em `prod` e periodicamente (mínimo: trimestral, ou a cada mudança no adaptador de exportação). Evidências são registradas conforme `standards/QA-POLICY.md`.
6. **A CONFIRMAR:** restauração de `prod` para `staging` para fins de teste exige avaliação de anonimização de dados pessoais (`standards/SECURITY-POLICY.md`, seção 10) antes da cópia.

---

## 4. Retenção e Ciclo de Vida

| Tier | Periodicidade | Retenção |
| :--- | :--- | :--- |
| `daily` | Diária | 7 dias |
| `weekly` | Semanal | 4 semanas |
| `monthly` | Mensal | 12 meses |

1. **Descarte seguro:** ao atingir o fim da retenção, artefatos devem ser removidos permanentemente do armazenamento de backup (incluindo réplicas), minimizando a superfície de exposição de dados pessoais.
2. **Classificação do descarte:** exclusão de backups é operação **R4** (destrutiva/irreversível); exige aprovação humana ou job agendado previamente aprovado, com registro de execução e janela controlada. O template oferece `prune --dry-run` por padrão; a remoção efetiva requer `--apply --yes`.
3. **Exceção de retenção legal:** se houver obrigação de retenção superior (LGPD/GDPR/contratual), a política do produto prevalece e deve ser registrada em ADR específico. **A CONFIRMAR:** requisitos legais por produto.

---

## 5. Segurança e Menor Privilégio

1. **Conta dedicada:** apenas uma conta de serviço específica para backup possui permissão de leitura na fonte de dados e escrita no destino de backups. A restauração utiliza credenciais distintas, concedidas somente durante a janela aprovada.
2. **Isolamento de destino:** o destino de backups deve estar fora da árvore de trabalho Git e em volume/bucket isolado. O script bloqueia destinos dentro de repositório Git e cria artefatos com `umask 077`.
3. **Proibição de versionamento:** é estritamente proibido versionar dumps, payloads, `checksum.sha256` de produção ou segredos no repositório Git.
4. **Logs sem dados sensíveis:** logs registram identificador, timestamp, origem, destino, checksum e resultado (sucesso/falha); nunca conteúdo do payload nem credenciais.
5. **Conformidade com `SECURITY-POLICY.md`:** nenhum agente autônomo executa backup/restauração em produção sem aprovação humana; leitura de `.env`, `*.key`, `*.pem` e service accounts permanece bloqueada.

---

## 6. Conformidade com a Matriz de Risco

| Operação | Classificação | Controle mínimo |
| :--- | :--- | :--- |
| Backup em `dev`/`staging` (dados não sensíveis) | R2 | Teste funcional e revisão |
| Backup em `prod` / dados pessoais | R4 | Aprovação explícita, backup verificado, janela controlada |
| Restauração / rollback em qualquer ambiente | R4 | Snapshot prévio, verificação SHA-256, plano de rollback, aprovação humana |
| Exclusão por retenção (`prune --apply`) | R4 | Aprovação explícita ou job aprovado, registro de execução |

Conforme `standards/RISK-MATRIX.md`, eleva-se o risco quando houver dados pessoais, multi-tenancy, cobrança ou disponibilidade crítica.

---
*Documento proposto sob a governança do MoTech Engineering Framework (MEF); aplicação condicionada à aprovação do ADR-002.*
