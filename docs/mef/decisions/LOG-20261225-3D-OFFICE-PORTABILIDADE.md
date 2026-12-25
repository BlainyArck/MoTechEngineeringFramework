# Log de Decisão: DEC-20261225-3D-OFFICE-PORTABILIDADE — Portabilidade da Telemetria MEF

- Data: 2026-12-25
- Responsável: MEF Developer
- Contexto da decisão: O emissor de telemetria estava acoplado ao `products/mef-office-daemon`, dificultando o reuso em projetos que utilizam o MEF.
- Opções avaliadas: (A) manter o caminho atual (rejeitada); (B) criar emissor independente em `.opencode/scripts/mef-emit.mjs` (escolhida).
- Decisão tomada: Padronizar emissor de telemetria em `.opencode/scripts/mef-emit.mjs` acessível via `node`, sem dependências de `package.json` de nível superior.
- Justificativa técnica: ESM em Node 18+, portabilidade, não intrusivo.
- Risco associado: R2 (alteração na forma de instrumentação; risco mitigado pela validação de esquema).
- Aprovação: APROVADO pelo Responsável do Produto em 2026-12-25