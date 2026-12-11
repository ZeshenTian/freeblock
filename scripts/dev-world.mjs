import { constants, watchFile, unwatchFile } from 'node:fs';
import { open } from 'node:fs/promises';
import path from 'node:path';
import { createWorldController, validatePatchOps } from '../client/world/world-controller.js';

const MAX_BYTES = 64 * 1024;
const MAX_STREAMS = 8;
const LOOPBACK = new Set(['127.0.0.1', '::ffff:127.0.0.1', '::1']);
const ROUTES = new Set(['/api/world-blueprint', '/api/world-patch', '/api/world-events']);
const devMeta = '<meta name="freeblock-live-api" content="/api/world-events">';

function loopbackRequest(req) {
  const port = req.socket.localPort;
  const hosts = [`127.0.0.1:${port}`, `localhost:${port}`, `[::1]:${port}`];
  const local = LOOPBACK.has(req.socket.remoteAddress) && LOOPBACK.has(req.socket.localAddress);
  return local && hosts.includes(req.headers.host);
}

function permitsApi(req) {
  return loopbackRequest(req) &&
    (!req.headers.origin || req.headers.origin === `http://${req.headers.host}`) &&
    req.headers['sec-fetch-site'] !== 'cross-site';
}

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(body));
}

async function readBody(req, res, limit) {
  if (!/^application\/json(?:\s*;.*)?$/iu.test(req.headers['content-type'] ?? '')) {
    json(res, 415, { error: 'Send an application/json request body.' });
    req.resume();
    return null;
  }
  if (Number(req.headers['content-length']) > limit) {
    json(res, 413, { error: `JSON exceeds the ${limit}-byte limit.` });
    req.resume();
    return null;
  }
  const chunks = [];
  let size = 0;
  try {
    // Continue consuming rejected chunked requests without retaining their entire body.
    for await (const chunk of req) {
      size += chunk.length;
      if (size <= limit) chunks.push(chunk);
      else if (!res.headersSent) json(res, 413, { error: `JSON exceeds the ${limit}-byte limit.` });
    }
    if (res.headersSent) return null;
    const data = JSON.parse(Buffer.concat(chunks, size).toString('utf8'));
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch {
    if (res.destroyed) return null;
  }
  if (!res.headersSent) json(res, 400, { error: 'Send a valid JSON object.' });
  return null;
}

function writeStream(stream, text) {
  if (stream.writableEnded || stream.destroyed) return;
  if (stream.writableLength > MAX_BYTES * 2) {
    stream.destroy();
    return;
  }
  stream.write(text);
}

export function createDevWorld(baseRoot) {
  const controller = createWorldController();
  const streams = new Set();
  const filename = path.join(baseRoot, 'public/worlds/live-blueprint.json');
  let event = { blueprint: controller.exportBlueprint(), warnings: [], revision: 0, source: 'default' };
  let readRevision = 0;
  let watchStarted = false;
  let lastWatchFingerprint;
  let heartbeat;
  let startup;

  function dispatch(receipt, source, clientId) {
    event = { blueprint: receipt.blueprint, warnings: receipt.warnings, revision: event.revision + 1, source, ...(clientId ? { clientId } : {}) };
    const data = `id: ${event.revision}\nevent: blueprint\ndata: ${JSON.stringify(event)}\n\n`;
    for (const stream of streams) writeStream(stream, data);
  }

  async function importLiveFile() {
    const read = ++readRevision;
    let file;
    try {
      file = await open(filename, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
      const info = await file.stat();
      if (!info.isFile() || info.size > MAX_BYTES) return;
      const fingerprint = `${info.ino}:${info.size}:${info.mtimeMs}`;
      if (fingerprint === lastWatchFingerprint) return;
      const buffer = Buffer.alloc(MAX_BYTES + 1);
      const { bytesRead } = await file.read(buffer, 0, buffer.length, 0);
      if (bytesRead > MAX_BYTES || read !== readRevision) return;
      const payload = JSON.parse(buffer.subarray(0, bytesRead).toString('utf8'));
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return;
      lastWatchFingerprint = fingerprint;
      const receipt = controller.importBlueprint(payload, { source: 'file' });
      if (receipt.applied || event.revision === 0) dispatch(receipt, 'file');
    } catch {
      // A missing or partially saved file remains editable through the API.
    } finally {
      await file?.close().catch(() => {});
    }
  }

  function onLiveFileChanged(current, previous) {
    if (current.mtimeMs !== previous.mtimeMs || current.size !== previous.size || current.ino !== previous.ino) void importLiveFile();
  }

  return {
    inject(req, html) { return loopbackRequest(req) ? html.replace(/<head(?:\s[^>]*)?>/iu, match => `${match}\n  ${devMeta}`) : null; },
    start() {
      if (watchStarted) return;
      watchStarted = true;
      watchFile(filename, { interval: 250, persistent: false }, onLiveFileChanged);
      startup = importLiveFile();
      heartbeat = setInterval(() => {
        for (const stream of streams) writeStream(stream, ': keep-alive\n\n');
      }, 12000);
      heartbeat.unref();
    },
    dispose() {
      if (watchStarted) unwatchFile(filename, onLiveFileChanged);
      if (heartbeat) clearInterval(heartbeat);
      for (const stream of streams) stream.end();
      streams.clear();
    },
    async handle(req, res, pathname) {
      if (!ROUTES.has(pathname)) return false;
      if (!permitsApi(req)) {
        json(res, 403, { error: 'The world API is available on the local preview origin.' });
        return true;
      }
      await startup;
      if (req.method === 'GET' && pathname === '/api/world-events') {
        if (streams.size >= MAX_STREAMS) {
          json(res, 429, { error: 'Too many open world event streams.' });
          return true;
        }
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store',
          Connection: 'keep-alive', 'X-Accel-Buffering': 'no', 'X-Content-Type-Options': 'nosniff',
        });
        streams.add(res);
        res.on('close', () => streams.delete(res));
        writeStream(res, 'retry: 1000\n\n');
        if (event.revision > 0) writeStream(res, `id: ${event.revision}\nevent: blueprint\ndata: ${JSON.stringify(event)}\n\n`);
        return true;
      }
      if (req.method === 'GET' && pathname === '/api/world-blueprint') {
        json(res, 200, event);
        return true;
      }
      if (req.method !== 'POST' || pathname === '/api/world-events') {
        json(res, 405, { error: 'Method not allowed.' });
        return true;
      }
      const input = await readBody(req, res, pathname === '/api/world-blueprint' ? 24 * 1024 * 1024 : MAX_BYTES);
      if (!input || res.destroyed) return true;
      const isSnapshot = pathname === '/api/world-blueprint';
      const { expectedRevision, clientId } = input;
      if ((isSnapshot || expectedRevision != null) && (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0)) {
        json(res, 400, { error: 'expectedRevision must be a nonnegative integer.' });
        return true;
      }
      if (clientId != null && (typeof clientId !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/u.test(clientId))) {
        json(res, 400, { error: 'Invalid client ID.' });
        return true;
      }
      if (expectedRevision != null && expectedRevision !== event.revision) {
        json(res, 409, event);
        return true;
      }
      if (isSnapshot && (!input.blueprint || typeof input.blueprint !== 'object' || Array.isArray(input.blueprint))) {
        json(res, 400, { error: 'blueprint must be a JSON object.' });
        return true;
      }
      const errors = isSnapshot ? [] : validatePatchOps(input.ops);
      if (errors.length) {
        json(res, 400, { error: 'Invalid world patch.', warnings: errors });
        return true;
      }
      const result = isSnapshot ? controller.importBlueprint(input.blueprint) : controller.applyPatch(input.ops);
      if (result.applied || event.revision === 0) dispatch(result, isSnapshot ? 'browser' : 'patch', clientId);
      const response = { ...event, applied: result.applied, warnings: result.warnings };
      json(res, 200, response);
      return true;
    },
  };
}
