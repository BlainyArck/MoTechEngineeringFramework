import http from 'node:http';
import { StateStore } from './state-store.js';

const HOST = '127.0.0.1';
const PORT = 3333;
const startTime = Date.now();

const store = new StateStore();
const sseClients = new Set();

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(data));
}

function broadcastSSE(eventType, data) {
  const payload = `event: ${eventType}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const client of sseClients) {
    client.write(payload);
  }
}

const server = http.createServer((req, res) => {
  // CORS Preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url, `http://${req.headers.host || HOST}`);
  const pathname = parsedUrl.pathname;

  // GET /health
  if (req.method === 'GET' && pathname === '/health') {
    return sendJson(res, 200, {
      status: 'ok',
      uptime: Math.floor((Date.now() - startTime) / 1000),
      timestamp: new Date().toISOString()
    });
  }

  // GET /state
  if (req.method === 'GET' && pathname === '/state') {
    return sendJson(res, 200, store.getSnapshot());
  }

  // GET /stream
  if (req.method === 'GET' && pathname === '/stream') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*'
    });
    res.flushHeaders?.();

    // Send initial snapshot
    res.write(`event: snapshot\ndata: ${JSON.stringify(store.getSnapshot())}\n\n`);

    sseClients.add(res);

    res.on('error', () => sseClients.delete(res));
    req.on('close', () => {
      sseClients.delete(res);
    });
    return;
  }

  // POST /emit
  if (req.method === 'POST' && pathname === '/emit') {
    let body = '';
    req.setEncoding('utf8');

    req.on('data', chunk => {
      body += chunk;
      // Safeguard against large payloads (> 1MB)
      if (body.length > 1e6) {
        req.destroy();
      }
    });

    req.on('end', () => {
      try {
        if (!body) {
          return sendJson(res, 400, { error: 'Empty body' });
        }
        const parsed = JSON.parse(body);

        if (!parsed.agentId || !parsed.state || !parsed.workflowStage) {
          return sendJson(res, 400, {
            error: 'Missing required fields: agentId, state, workflowStage'
          });
        }

        const processedEvent = store.updateEvent(parsed);

        // Broadcast to SSE clients
        broadcastSSE('telemetry', processedEvent);

        return sendJson(res, 200, {
          success: true,
          eventId: processedEvent.eventId,
          event: processedEvent
        });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    });
    return;
  }

  // 404 for any other route
  sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, HOST, () => {
  console.log(`[mef-office-daemon] Listening on http://${HOST}:${PORT}`);
});

export { server, store };
