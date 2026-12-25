/**
 * Comprehensive SSE / validation test for MEF Office Daemon
 * Verifies /health, /state, /stream (snapshot + telemetry), /emit and error handling.
 */

const BASE = 'http://127.0.0.1:3333';
const assert = (cond, msg) => {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
  console.log(`  OK: ${msg}`);
};

async function waitForSSE() {
  const controller = new AbortController();
  const res = await fetch(`${BASE}/stream`, { signal: controller.signal });
  assert(res.ok, 'GET /stream status 200');
  assert(res.headers.get('content-type').includes('text/event-stream'), 'Content-Type text/event-stream');

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  const nextEvent = async () => {
    while (true) {
      const idx = buffer.indexOf('\n\n');
      if (idx !== -1) {
        const chunk = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 2);
        const lines = chunk.split('\n');
        const event = lines.find(l => l.startsWith('event: '))?.slice(7);
        const data = lines.find(l => l.startsWith('data: '))?.slice(6);
        return { event, data: JSON.parse(data) };
      }
      const { value, done } = await reader.read();
      if (done) throw new Error('SSE stream closed unexpectedly');
      buffer += decoder.decode(value, { stream: true });
    }
  };

  // Initial snapshot
  const snap = await nextEvent();
  assert(snap.event === 'snapshot', 'SSE initial event is snapshot');
  assert(snap.data.globalStage === 'BACKLOG', 'SSE snapshot has globalStage BACKLOG');
  assert(Object.keys(snap.data.agents).length === 8, 'SSE snapshot has 8 agents');

  // Emit an event and verify SSE telemetry broadcast
  const emitRes = await fetch(`${BASE}/emit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      agentId: 'mef-orchestrator',
      state: 'processing',
      workflowStage: 'SPECIFICATION',
      currentTask: 'SSE test',
      metadata: { riskLevel: 'R2' }
    })
  });
  const emitBody = await emitRes.json();
  assert(emitRes.status === 200 && emitBody.success === true && !!emitBody.eventId,
    'POST /emit returns success and eventId');

  const telemetry = await nextEvent();
  assert(telemetry.event === 'telemetry', 'SSE broadcast event is telemetry');
  assert(telemetry.data.eventId === emitBody.eventId, 'SSE telemetry eventId matches POST /emit');
  assert(telemetry.data.agentId === 'mef-orchestrator', 'SSE telemetry agentId matches');
  assert(telemetry.data.metadata?.riskLevel === 'R2', 'SSE telemetry carries metadata');

  // State reflects update
  const state = await fetch(`${BASE}/state`).then(r => r.json());
  assert(state.globalStage === 'SPECIFICATION', 'GET /state reflects new globalStage');
  assert(state.agents['mef-orchestrator'].state === 'processing', 'GET /state reflects agent state');
  assert(state.agents['mef-orchestrator'].metadata?.riskLevel === 'R2', 'GET /state stores metadata');

  // Schema-aligned states: waiting and success
  for (const validState of ['waiting', 'success']) {
    const ok = await fetch(`${BASE}/emit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agentId: 'developer', state: validState, workflowStage: 'REVIEW' })
    });
    assert(ok.status === 200, `POST /emit accepts schema state '${validState}'`);
    await nextEvent();
  }

  // Legacy states must be rejected
  for (const invalidState of ['waiting-approval', 'completed']) {
    const rejected = await fetch(`${BASE}/emit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agentId: 'developer', state: invalidState, workflowStage: 'REVIEW' })
    });
    assert(rejected.status === 400, `POST /emit rejects legacy state '${invalidState}' with 400`);
  }

  // Invalid metadata must be rejected
  const badMetadata = await fetch(`${BASE}/emit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ agentId: 'developer', state: 'idle', workflowStage: 'REVIEW', metadata: 'invalid' })
  });
  assert(badMetadata.status === 400, 'POST /emit rejects non-object metadata with 400');

  // Validation errors
  const bad = await fetch(`${BASE}/emit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ agentId: 'mef-orchestrator' })
  });
  assert(bad.status === 400, 'POST /emit rejects missing required fields with 400');

  const badAgent = await fetch(`${BASE}/emit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ agentId: 'unknown-agent', state: 'idle', workflowStage: 'BACKLOG' })
  });
  assert(badAgent.status === 400, 'POST /emit rejects unknown agentId with 400');

  const notFound = await fetch(`${BASE}/nonexistent`);
  assert(notFound.status === 404, 'Unknown route returns 404');

  controller.abort();
}

console.log('--- Running full daemon verification ---');
try {
  const health = await fetch(`${BASE}/health`).then(r => r.json());
  assert(health.status === 'ok' && typeof health.uptime === 'number', 'GET /health returns ok + uptime');
  await waitForSSE();
  console.log('--- ALL CHECKS PASSED ---');
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
