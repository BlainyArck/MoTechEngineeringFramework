/**
 * Test script for MEF Office Daemon
 * Simulates 3 telemetry events.
 */

const DAEMON_URL = 'http://127.0.0.1:3333';

async function emit(event) {
  const response = await fetch(`${DAEMON_URL}/emit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(event)
  });
  return response.json();
}

async function runTest() {
  console.log('--- Starting MEF Office Daemon Test ---');

  try {
    // 1. Check health
    const health = await fetch(`${DAEMON_URL}/health`).then(r => r.json());
    console.log('[1] Health Check:', health);

    // 2. Initial state
    const initialState = await fetch(`${DAEMON_URL}/state`).then(r => r.json());
    console.log('[2] Initial State:', initialState.globalStage);

    // 3. Emit 1: Orchestrator starting SPECIFICATION
    console.log('[3] Emitting: Orchestrator starting SPECIFICATION...');
    const e1 = await emit({
      agentId: 'mef-orchestrator',
      state: 'processing',
      workflowStage: 'SPECIFICATION',
      currentTask: 'Defining initial requirements',
      metadata: { riskLevel: 'R1', requiresHumanApproval: false }
    });
    console.log('    Result:', e1.success ? 'OK' : 'FAILED');

    // 4. Emit 2: Product Analyst processing
    console.log('[4] Emitting: Product Analyst processing...');
    const e2 = await emit({
      agentId: 'product-analyst',
      state: 'processing',
      workflowStage: 'SPECIFICATION',
      currentTask: 'Breaking down features'
    });
    console.log('    Result:', e2.success ? 'OK' : 'FAILED');

    // 5. Emit 3: Developer idle
    console.log('[5] Emitting: Developer idle...');
    const e3 = await emit({
      agentId: 'developer',
      state: 'idle',
      workflowStage: 'SPECIFICATION',
      currentTask: null
    });
    console.log('    Result:', e3.success ? 'OK' : 'FAILED');

    // 6. Final state
    const finalState = await fetch(`${DAEMON_URL}/state`).then(r => r.json());
    console.log('[6] Final Global Stage:', finalState.globalStage);
    console.log('    Orchestrator state:', finalState.agents['mef-orchestrator'].state);

    console.log('--- Test Finished Successfully ---');
  } catch (error) {
    console.error('--- Test Failed ---');
    console.error(error.message);
    process.exit(1);
  }
}

runTest();
