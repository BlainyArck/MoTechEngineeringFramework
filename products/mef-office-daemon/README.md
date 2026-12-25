# MEF Office Daemon

Daemon de telemetria em tempo real para o ecossistema de agentes MEF.

## Como rodar

1. Certifique-se de ter Node.js 18+ instalado.
2. No diretório `products/mef-office-daemon/`:
   ```bash
   node src/server.js
   ```
   O servidor iniciará em `http://127.0.0.1:3333`.

## Teste

Para validar a implementação com os eventos de exemplo:
```bash
node scripts/test-emit.js
```

## API

- `GET /health`: Verifica status.
- `GET /state`: Snapshot completo dos agentes.
- `GET /stream`: SSE (eventos `snapshot` e `telemetry`).
- `POST /emit`: Envia evento (JSON: `{ "agentId", "state", "workflowStage", "currentTask"?, "metadata"? }`).
  - `state`: `idle`, `processing`, `waiting`, `error`, `success` (`standards/TELEMETRY-SCHEMA.json`).
  - `workflowStage`: `BACKLOG`, `SPECIFICATION`, `ARCHITECTURE`, `READY`, `IN_PROGRESS`, `REVIEW`, `TESTING`, `HOMOLOGATION`, `DONE`.
  - `metadata`: objeto opcional (`riskLevel`, `requiresHumanApproval`, `toolName`, `targetFile`); não envie segredos ou dados pessoais.

## Helper de emissão (fire-and-forget)

Para agentes do runtime MEF, use `client/mef-emit.js` (não bloqueia se o daemon estiver offline):

```bash
node products/mef-office-daemon/client/mef-emit.js mef-orchestrator processing SPECIFICATION "Definindo escopo" '{"riskLevel":"R2"}'
```

Ou programaticamente:

```js
import { mefEmit } from './client/mef-emit.js';
void mefEmit('mef-orchestrator', 'processing', 'SPECIFICATION', 'Definindo escopo', { riskLevel: 'R2' });
```
