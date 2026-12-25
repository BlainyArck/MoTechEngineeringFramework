# Escritório 3D do MEF — Guia de Uso

## Visão geral
Visualização em tempo real das atividades dos 8 agentes do MEF, baseada em telemetria local (SSE) e interface Web 3D (Three.js / React Three Fiber). Fidelidade ao estado real (RN02: sem simulação), tráfego restrito a 127.0.0.1, emissão fire-and-forget (o fluxo MEF não trava se o daemon estiver offline).

## Pré-requisitos
- Node.js 18 ou superior.

## Passo 1: Iniciar o Daemon de Telemetria (Backend)
- `cd products/mef-office-daemon`
- `npm install` (se ainda não instalou)
- `npm start`
- Servidor escuta em `http://127.0.0.1:3333`; endpoints `/health`, `/state`, `/stream` (SSE), `/emit`.

## Passo 2: Iniciar a Interface do Escritório 3D (Frontend)
- Em outro terminal: `cd products/mef-office-ui`
- `npm install`
- `npm run dev`
- Abrir no navegador o endereço exibido (geralmente `http://localhost:5173`).

## Passo 3: Testar a Emissão de Eventos
- Em terceiro terminal: `node products/mef-office-daemon/scripts/test-emit.js`
- Observar as estações mudando de estado em tempo real (< 500ms) e o painel com o workflowStage do orquestrador.

## Componentes e arquivos de referência
- Contrato oficial: `standards/TELEMETRY-SCHEMA.json`
- Daemon de Telemetria: `products/mef-office-daemon/`
- Helper de emissão: `.opencode/scripts/mef-emit.mjs`
- Instrumentação: `.opencode/agents/` (todos os 8 agentes)
- Frontend 3D: `products/mef-office-ui/`
- Registro de decisão: `docs/mef/decisions/LOG-20261225-3D-OFFICE-PORTABILIDADE.md`
- Relatórios: `reports/qa/FASE-1-TELEMETRY-DAEMON-QA.md` e `reports/security/FASE-1-TELEMETRY-DAEMON-AUDIT.md`

## Uso em outros projetos
1. Iniciar o Daemon e a Interface 3D uma única vez em sua estação de trabalho (passos 1 e 2).
2. Instalar o MEF no projeto-alvo conforme `README.md` (seção 3). O script `.opencode/scripts/mef-emit.mjs` é incluído automaticamente.
3. Ao realizar a mesclagem do `opencode.jsonc`, garanta que a regra `allow` para `node .opencode/scripts/mef-emit.mjs *` seja adicionada ao bloco de permissões globais e do orquestrador.
4. Execute suas demandas normalmente: os 8 agentes instrumentados emitirão telemetria de transição de estado automaticamente.
5. Se o daemon estiver offline, o `mef-emit.mjs` falhará silenciosamente, garantindo que o fluxo de trabalho do desenvolvedor não seja bloqueado (RN02).

## Estados e cores
- `idle` (cinza), `processing` (azul), `waiting` (amarelo), `error` (vermelho), `success` (verde).

## Limitações conhecidas
- Estado em memória (perdido ao reiniciar o daemon).
- Sem autenticação em `POST /emit` (escopo local MVP, restrito a 127.0.0.1).
- Campos de texto livre (`currentTask`, `currentActivity`) não devem conter segredos ou dados pessoais.
- Instrumentação completa implementada para todos os 8 agentes do framework.
