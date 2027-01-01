import http from 'node:http';
import { open, readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { pathToFileURL } from 'node:url';
import { createDevWorld } from './dev-world.mjs';

const root = path.resolve(import.meta.dirname, '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
  '.hdr': 'application/octet-stream',
  '.woff2': 'font/woff2',
};

async function serveWithinBoundary(req, res, candidatePath, boundaryDir) {
  let resolved;
  let resolvedBoundary;
  try {
    resolvedBoundary = await realpath(boundaryDir);
    resolved = await realpath(candidatePath);
  } catch {
    return false;
  }
  if (resolved !== resolvedBoundary && !resolved.startsWith(resolvedBoundary + path.sep)) {
    return false;
  }
  let handle;
  try {
    handle = await open(resolved, 'r');
    const info = await handle.stat();
    if (!info.isFile()) return false;
    const ext = path.extname(resolved).toLowerCase();
    const etag = `"${info.size.toString(16)}-${Math.trunc(info.mtimeMs * 1000).toString(16)}"`;
    const headers = {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=0, must-revalidate',
      ETag: etag,
    };

    if (!req.headers.range && req.headers['if-none-match'] === etag) {
      res.writeHead(304, headers);
      res.end();
      return true;
    }

    let start = 0;
    let end = Math.max(0, info.size - 1);
    let status = 200;
    if (req.headers.range && info.size > 0) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
      if (match && (match[1] || match[2])) {
        start = match[1] ? Number(match[1]) : Math.max(0, info.size - Number(match[2]));
        end = match[2] ? Math.min(end, Number(match[2])) : end;
        if (start <= end && start < info.size) {
          status = 206;
          headers['Content-Range'] = `bytes ${start}-${end}/${info.size}`;
        }
      }
    }

    const length = info.size === 0 ? 0 : end - start + 1;
    headers['Content-Length'] = String(length);
    res.writeHead(status, headers);
    if (req.method === 'HEAD' || length === 0) {
      res.end();
      return true;
    }

    const stream = handle.createReadStream({ start, end, autoClose: false });
    await pipeline(stream, res);
    return true;
  } catch {
    if (!res.headersSent) return false;
    if (!res.writableEnded) res.end();
    return true;
  } finally {
    await handle?.close().catch(() => {});
  }
}

export function createStaticServer(baseRoot = root, { liveWorld = false } = {}) {
  const pubDir = path.join(baseRoot, 'public');
  const outDir = path.join(baseRoot, 'dist');
  const live = liveWorld ? createDevWorld(baseRoot) : null;
  const server = http.createServer(async (req, res) => {
    let pathname = '/';
    try {
      pathname = decodeURIComponent(new URL(req.url || '/', 'http://127.0.0.1').pathname);
    } catch {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad Request');
      return;
    }
    if (live && pathname === '/api/studio/try-chat' && await (await import('./soul-api.mjs')).handleSoul(req, res)) return;
    if (await live?.handle(req, res, pathname)) return;

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }

    if (pathname === '/favicon.ico') {
      res.writeHead(204);
      res.end();
      return;
    }

    if (pathname === '/' || pathname === '/index.html') {
      if (live) {
        const html = await readFile(path.join(baseRoot, 'index.html'), 'utf8').catch(() => null);
        const marked = html ? live.inject(req, html) : null;
        if (marked) {
          res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-store', 'Content-Length': Buffer.byteLength(marked) });
          res.end(req.method === 'HEAD' ? undefined : marked);
          return;
        }
      }
      if (await serveWithinBoundary(req, res, path.join(baseRoot, 'index.html'), baseRoot)) return;
    } else if (pathname === '/style.css') {
      if (await serveWithinBoundary(req, res, path.join(baseRoot, 'style.css'), baseRoot)) return;
    } else if (pathname === '/generations') {
      const search = new URL(req.url || '/', 'http://127.0.0.1').search;
      res.writeHead(302, { Location: `/generations/${search}` });
      res.end();
      return;
    } else if (pathname.startsWith('/generations/')) {
      const genDir = path.join(baseRoot, 'examples/generations');
      const rel = pathname === '/generations/' ? 'index.html' : pathname.slice('/generations/'.length);
      if (await serveWithinBoundary(req, res, path.join(genDir, rel), genDir)) return;
    } else if (pathname.startsWith('/dist/')) {
      const rel = pathname.slice('/dist/'.length);
      if (await serveWithinBoundary(req, res, path.join(outDir, rel), outDir)) return;
    } else {
      const rel = pathname.replace(/^\/+/, '');
      if (await serveWithinBoundary(req, res, path.join(pubDir, rel), pubDir)) return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  });
  if (live) {
    server.once('listening', () => live.start());
    server.once('close', () => live.dispose());
  }
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const requestedPort = Number(process.env.PORT ?? 4173);
  const host = process.env.HOST || '127.0.0.1';
  const server = createStaticServer(root, { liveWorld: host === '127.0.0.1' || host === '::1' });
  server.listen(requestedPort, host, () => {
    const addr = server.address();
    const port = typeof addr === 'object' && addr ? addr.port : requestedPort;
    console.log(`[FreeBlock] Local preview ready at http://${host}:${port}/`);
  });
}
