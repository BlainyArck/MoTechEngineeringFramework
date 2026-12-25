/**
 * mef-emit.js - Helper assíncrono (fire-and-forget) para telemetria MEF.
 *
 * Nunca lança exceção nem bloqueia o agente se o daemon local estiver offline.
 * Contrato: standards/TELEMETRY-SCHEMA.json (agentId, state, workflowStage).
 *
 * Uso programático:
 *   import { mefEmit } from '.../client/mef-emit.js';
 *   void mefEmit('mef-orchestrator', 'processing', 'SPECIFICATION', 'Analisando requisitos', { riskLevel: 'R2' });
 *
 * Uso via CLI:
 *   node products/mef-office-daemon/client/mef-emit.js <agentId> <state> <workflowStage> [currentTask] [metadataJson]
 */

const DAEMON_URL = 'http://127.0.0.1:3333/emit';

export const AGENT_IDS = [
  'mef-orchestrator',
  'product-analyst',
  'software-architect',
  'engineering-planner',
  'developer',
  'qa-engineer',
  'security-auditor',
  'technical-reviewer'
];

export const STATES = ['idle', 'processing', 'waiting', 'error', 'success'];

export const WORKFLOW_STAGES = [
  'BACKLOG',
  'SPECIFICATION',
  'ARCHITECTURE',
  'READY',
  'IN_PROGRESS',
  'REVIEW',
  'TESTING',
  'HOMOLOGATION',
  'DONE'
];

export async function mefEmit(agentId, state, workflowStage, currentTask = null, metadata = {}) {
  try {
    await fetch(DAEMON_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agentId, state, workflowStage, currentTask, metadata })
    });
  } catch (err) {
    // Fail-safe: telemetria é opcional e não deve interromper o fluxo MEF.
  }
}

// CLI fire-and-forget: não aguarda resposta e nunca falha o processo chamador.
if (process.argv[1] && import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}`) {
  const [, , agentId, state, workflowStage, currentTask = null, metadataJson = '{}'] = process.argv;
  if (AGENT_IDS.includes(agentId) && STATES.includes(state) && WORKFLOW_STAGES.includes(workflowStage)) {
    let metadata = {};
    try {
      const parsed = JSON.parse(metadataJson);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        metadata = parsed;
      }
    } catch {
      // Ignora metadata malformada; mantém objeto vazio válido.
    }
    void mefEmit(agentId, state, workflowStage, currentTask, metadata);
  }
}
