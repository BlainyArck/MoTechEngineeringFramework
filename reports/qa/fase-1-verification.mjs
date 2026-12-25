/**
 * QA additional verification harness — Fase 1 (Telemetry Daemon)
 * Executa verificações de borda, validação individual de campos e SSE.
 * Uso: node reports/qa/fase-1-verification.mjs (com daemon em 127.0.0.1:3333)
 */
const BASE = 'http://127.0.0.1:3333';
const results = [];
const check = (id, cond, detail) => {
  results.push({ id, status: cond ? 'PASSOU' : 'FALHOU', detail });
  console.log(`${cond ? 'PASSOU' : 'FALHOU'} | ${id} | ${detail}`);
};

const post = async (body, headers = { 'Content-Type': 'application/json' }) => {
  const res = await fetch(`${BASE}/emit`, { method: 'POST', headers, body });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = text; }
  return { status: res.status, json };
};

const valid = { agentId: 'qa-engineer', state: 'processing', workflowStage: 'TESTING' };

// 1. GET /health
const health = await fetch(`${BASE}/health`).then(r => r.json());
check('QA-01', health.status === 'ok' && typeof health.uptime === 'number' && typeof health.timestamp === 'string',
  `/health -> status=${health.status}, uptime=${health.uptime}`);

// 2. GET /state inicial (8 agentes, BACKLOG por padrão em processo novo)
const initial = await fetch(`${BASE}/state`).then(r => r.json());
check('QA-02', initial.globalStage === 'BACKLOG' && Object.keys(initial.agents).length === 8 &&
  Object.values(initial.agents).every(a => a.state === 'idle' && a.workflowStage === 'BACKLOG'),
  `/state inicial -> globalStage=${initial.globalStage}, agentes=${Object.keys(initial.agents).length}`);

// 3. OPTIONS CORS preflight
const opt = await fetch(`${BASE}/emit`, { method: 'OPTIONS' });
check('QA-03', opt.status === 204, `OPTIONS /emit -> ${opt.status}`);

// 4. Validação individual dos 3 campos obrigatórios
for (const field of ['agentId', 'state', 'workflowStage']) {
  const payload = { ...valid };
  delete payload[field];
  const r = await post(JSON.stringify(payload));
  check(`QA-04-${field}`, r.status === 400 && /Missing required fields/.test(r.json.error ?? ''),
    `sem ${field} -> ${r.status} (${r.json.error})`);
}

// 5. Corpo vazio e JSON malformado
const empty = await post('');
check('QA-05', empty.status === 400 && empty.json.error === 'Empty body', `body vazio -> ${empty.status}`);

const malformed = await post('{"agentId": ');
check('QA-06', malformed.status === 400, `JSON malformado -> ${malformed.status}`);

// 6. Estado inválido (enum)
const badState = await post(JSON.stringify({ ...valid, state: 'success' }));
check('QA-07', badState.status === 400 && /Invalid state/.test(badState.json.error ?? ''),
  `state='success' -> ${badState.status} (${badState.json.error})`);

// 7. WorkflowStage fora do enum aceito (sem validação de enum no código)
const badStage = await post(JSON.stringify({ ...valid, workflowStage: 'ESTAGIO_ARBITRARIO' }));
check('QA-08-OBS', badStage.status === 200,
  `workflowStage arbitrário -> ${badStage.status} (sem validação de enum; registrado como observação)`);

// 8. Dois clientes SSE recebendo broadcast do mesmo evento
const openStream = async () => {
  const controller = new AbortController();
  const res = await fetch(`${BASE}/stream`, { signal: controller.signal });
  const reader = res.body.getReader();
  let buf = '';
  const next = async () => {
    while (true) {
      const i = buf.indexOf('\n\n');
      if (i !== -1) {
        const chunk = buf.slice(0, i);
        buf = buf.slice(i + 2);
        const event = chunk.split('\n').find(l => l.startsWith('event: '))?.slice(7);
        const data = JSON.parse(chunk.split('\n').find(l => l.startsWith('data: '))?.slice(6));
        return { event, data };
      }
      const { value, done } = await reader.read();
      if (done) throw new Error('stream encerrado');
      buf += new TextDecoder().decode(value, { stream: true });
    }
  };
  return { controller, next, headers: Object.fromEntries(res.headers) };
};

const c1 = await openStream();
const c2 = await openStream();
const s1 = await c1.next();
const s2 = await c2.next();
check('QA-09', s1.event === 'snapshot' && s2.event === 'snapshot', '2 clientes SSE receberam snapshot inicial');

const emitted = await post(JSON.stringify(valid));
const t1 = await c1.next();
const t2 = await c2.next();
check('QA-10', emitted.status === 200 && t1.event === 'telemetry' && t2.event === 'telemetry' &&
  t1.data.eventId === emitted.json.eventId && t2.data.eventId === emitted.json.eventId,
  `broadcast para 2 clientes com eventId=${emitted.json.eventId}`);

const stateAfter = await fetch(`${BASE}/state`).then(r => r.json());
check('QA-11', stateAfter.agents['qa-engineer'].state === 'processing' &&
  stateAfter.agents['qa-engineer'].workflowStage === 'TESTING' &&
  stateAfter.globalStage === 'TESTING',
  `/state pós-emissão -> qa-engineer=processing, globalStage=${stateAfter.globalStage}`);

c1.controller.abort();
c2.controller.abort();

const failed = results.filter(r => r.status === 'FALHOU' && r.id !== 'QA-08-OBS');
console.log(`\nResumo: ${results.length} verificações | ${failed.length} falhas`);
if (failed.length) process.exit(1);
