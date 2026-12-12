#!/usr/bin/env node
/**
 * Real Hardware Metal GPU 6-Camera Capture & Ref-vs-Render Comparison Sheet Generator.
 * Uses native Chrome CDP over Node 22 built-in WebSocket (zero external npm deps).
 * Hard-aborts FAIL if SwiftShader / Software / llvmpipe renderer is detected.
 *
 * Usage:
 *   node tools/shop-craft/capture-shop.mjs <slug> <glb_rel_path> <out_dir> [port]
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';

const [slug, glbArg, outDirArg, portArg] = process.argv.slice(2);
if (!slug || !glbArg || !outDirArg) {
  console.error('Usage: node tools/shop-craft/capture-shop.mjs <slug> <glb_path> <out_dir> [port]');
  process.exit(2);
}

const ROOT = process.cwd();
const PORT = Number(portArg || 5181);
const OUT_DIR = path.resolve(ROOT, outDirArg);
const GLB_ABS = path.resolve(ROOT, glbArg);
const GLB_REL = '/' + path.relative(ROOT, GLB_ABS).split(path.sep).join('/');
fs.mkdirSync(OUT_DIR, { recursive: true });

// 6 reference-matched cameras per shop (aligned with refs/<slug>/01..06.jpg)
const CAMERA_SETS = {
  corner_cafe: [
    { id: '01-exterior-front-3q', pos: [5.4, 1.9, 6.2], target: [-0.2, 1.6, -2.0], fov: 44 },
    { id: '02-interior-entrance-overview', pos: [0.2, 1.6, -0.55], target: [-0.3, 1.45, -5.8], fov: 56 },
    { id: '03-interior-reverse-to-street', pos: [-0.1, 1.6, -6.9], target: [0.0, 1.45, 2.0], fov: 56 },
    { id: '04-interior-secondary-zone', pos: [-1.1, 1.55, -5.6], target: [2.9, 1.15, -2.2], fov: 52 },
    { id: '05-interior-hero-detail', pos: [-0.55, 1.48, -1.9], target: [-2.8, 1.25, -4.1], fov: 42 },
    { id: '06-cutaway-isometric-floorplan', pos: [8.8, 9.6, 5.4], target: [0.0, 0.9, -4.0], fov: 36, cutaway: true, exposure: 1.18 },
  ],
  ramen_shop: [
    { id: '01-exterior-front-3q', pos: [-5.1, 1.85, 5.8], target: [0.2, 1.5, -1.8], fov: 44 },
    { id: '02-interior-entrance-overview', pos: [0.3, 1.6, -0.55], target: [-0.2, 1.4, -5.6], fov: 56 },
    { id: '03-interior-reverse-to-street', pos: [0.2, 1.6, -6.5], target: [0.0, 1.4, 2.0], fov: 56 },
    { id: '04-interior-secondary-zone', pos: [-0.8, 1.55, -1.6], target: [2.8, 1.25, -4.6], fov: 52 },
    { id: '05-interior-hero-detail', pos: [0.35, 1.45, -1.9], target: [-2.3, 1.18, -4.6], fov: 42 },
    { id: '06-cutaway-isometric-floorplan', pos: [8.4, 9.2, 5.2], target: [0.0, 0.85, -3.75], fov: 36, cutaway: true, exposure: 1.18 },
  ],
  retro_arcade: [
    { id: '01-exterior-front-3q', pos: [-5.6, 1.9, 6.4], target: [0.2, 1.6, -2.0], fov: 44 },
    { id: '02-interior-entrance-overview', pos: [0.0, 1.6, -0.55], target: [0.0, 1.45, -6.2], fov: 58 },
    { id: '03-interior-reverse-to-street', pos: [0.0, 1.6, -7.3], target: [0.0, 1.45, 2.0], fov: 58 },
    { id: '04-interior-secondary-zone', pos: [-1.4, 1.55, -1.6], target: [3.2, 1.35, -4.8], fov: 52 },
    { id: '05-interior-hero-detail', pos: [-1.2, 1.48, -1.5], target: [-3.8, 1.32, -4.5], fov: 44 },
    { id: '06-cutaway-isometric-floorplan', pos: [9.4, 9.8, 5.6], target: [0.0, 0.9, -4.25], fov: 36, cutaway: true, exposure: 1.22 },
  ],
  laundromat: [
    { id: '01-exterior-front-3q', pos: [-5.3, 1.85, 6.2], target: [0.2, 1.55, -2.0], fov: 44 },
    { id: '02-interior-entrance-overview', pos: [0.1, 1.6, -0.55], target: [0.0, 1.45, -6.0], fov: 58 },
    { id: '03-interior-reverse-to-street', pos: [0.0, 1.6, -6.9], target: [0.0, 1.45, 2.0], fov: 56 },
    { id: '04-interior-secondary-zone', pos: [-1.2, 1.55, -1.8], target: [2.9, 1.25, -5.2], fov: 52 },
    { id: '05-interior-hero-detail', pos: [-1.3, 1.28, -1.7], target: [-3.5, 1.05, -4.6], fov: 42 },
    { id: '06-cutaway-isometric-floorplan', pos: [8.8, 9.6, 5.4], target: [0.0, 0.9, -4.0], fov: 36, cutaway: true, exposure: 1.16 },
  ],
  barber_shop: [
    { id: '01-exterior-front-3q', pos: [-5.0, 1.85, 5.8], target: [0.2, 1.55, -1.8], fov: 44 },
    { id: '02-interior-entrance-overview', pos: [0.1, 1.6, -0.55], target: [0.0, 1.45, -5.6], fov: 56 },
    { id: '03-interior-reverse-to-street', pos: [0.0, 1.6, -6.5], target: [0.0, 1.45, 2.0], fov: 56 },
    { id: '04-interior-secondary-zone', pos: [-1.4, 1.55, -1.8], target: [2.8, 1.25, -4.4], fov: 52 },
    { id: '05-interior-hero-detail', pos: [-0.8, 1.42, -1.8], target: [-3.2, 1.25, -4.4], fov: 42 },
    { id: '06-cutaway-isometric-floorplan', pos: [8.4, 9.2, 5.2], target: [0.0, 0.9, -3.75], fov: 36, cutaway: true, exposure: 1.18 },
  ],
  antique_shop: [
    { id: '01-exterior-front-3q', pos: [-5.3, 1.9, 6.2], target: [0.2, 1.6, -2.0], fov: 44 },
    { id: '02-interior-entrance-overview', pos: [0.0, 1.65, -0.55], target: [0.0, 1.5, -6.2], fov: 56 },
    { id: '03-interior-reverse-to-street', pos: [0.0, 1.65, -7.2], target: [0.0, 1.5, 2.0], fov: 56 },
    { id: '04-interior-secondary-zone', pos: [-1.4, 1.58, -1.7], target: [2.8, 1.35, -5.0], fov: 52 },
    { id: '05-interior-hero-detail', pos: [0.65, 1.45, -2.2], target: [-1.8, 1.28, -5.2], fov: 42 },
    { id: '06-cutaway-isometric-floorplan', pos: [9.0, 9.8, 5.6], target: [0.0, 0.95, -4.25], fov: 36, cutaway: true, exposure: 1.18 },
  ],
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.wasm': 'application/wasm',
};

const server = http.createServer((req, res) => {
  let abs;
  try {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    abs = fs.realpathSync(path.resolve(ROOT, '.' + urlPath));
  } catch { /* Treat missing and malformed URLs alike. */ }
  const preview = path.join(ROOT, 'tools/shop-craft/shop-preview.html');
  const three = path.join(ROOT, 'node_modules/three') + path.sep;
  if (!abs || !(abs === preview || abs === GLB_ABS || abs.startsWith(three)) || !fs.statSync(abs).isFile()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(abs).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(abs).pipe(res);
});

async function startServer() {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(PORT, '127.0.0.1', resolve);
  });
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 0;
    this.pending = new Map();
  }
  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', ev => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() {
    this.ws?.close();
  }
}

async function waitForJson(url, timeoutMs = 15000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return await r.json();
    } catch {}
    await new Promise(r => setTimeout(r, 200));
  }
  throw new Error(`Timeout waiting for ${url}`);
}

const chromeBin = process.env.CHROME_BIN || 'google-chrome';
const cdpPort = PORT + 4000;
const profileDir = fs.mkdtempSync(path.join(OUT_DIR, 'chrome-profile-'));

await startServer();
const chrome = spawn(chromeBin, [
  '--headless=new',
  '--use-gl=angle',
  ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
  '--disable-software-rasterizer',
  '--enable-webgl',
  '--ignore-gpu-blocklist',
  '--no-first-run',
  '--no-default-browser-check',
  `--user-data-dir=${profileDir}`,
  `--remote-debugging-port=${cdpPort}`,
  '--window-size=1280,720',
  'about:blank',
], { stdio: 'ignore' });

try {
  const version = await waitForJson(`http://127.0.0.1:${cdpPort}/json/version`);
  const targets = await waitForJson(`http://127.0.0.1:${cdpPort}/json/list`);
  const pageTarget = targets.find(t => t.type === 'page') || targets[0];
  if (!pageTarget?.webSocketDebuggerUrl) throw new Error('No Chrome page target');

  const cdp = new CDPClient(pageTarget.webSocketDebuggerUrl);
  await cdp.connect();
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1280, height: 720, deviceScaleFactor: 1, mobile: false,
  });

  const previewUrl = `http://127.0.0.1:${PORT}/tools/shop-craft/shop-preview.html?shop=${encodeURIComponent(slug)}&glb=${encodeURIComponent(GLB_REL)}&hud=0`;
  await cdp.send('Page.navigate', { url: previewUrl });

  // Wait for __SHOP_PREVIEW__.ready
  const readyRes = await cdp.send('Runtime.evaluate', {
    expression: `(async () => {
      const t0 = Date.now();
      while (!window.__SHOP_PREVIEW__ && Date.now() - t0 < 15000) await new Promise(r => setTimeout(r, 100));
      if (!window.__SHOP_PREVIEW__) throw new Error('Preview harness did not boot');
      await window.__SHOP_PREVIEW__.ready;
      return window.__SHOP_PREVIEW__.getInfo();
    })()`,
    awaitPromise: true,
    returnByValue: true,
  });
  if (readyRes.exceptionDetails) {
    throw new Error(`Preview error: ${JSON.stringify(readyRes.exceptionDetails)}`);
  }
  const info = readyRes.result.value;

  // HARD HARDWARE GPU GATE — abort if SwiftShader / software renderer
  const badGpu = /SwiftShader|Software|llvmpipe|Basic Render/i.test(info.gpuRenderer || '');
  if (badGpu) {
    throw new Error(`REAL GPU GATE FAILED: detected software renderer "${info.gpuRenderer}"`);
  }
  if (info.errors?.length) {
    throw new Error(`Console errors during load: ${info.errors.join('; ')}`);
  }

  const shots = CAMERA_SETS[slug] || CAMERA_SETS.corner_cafe;
  const shotMetrics = [];
  for (const shot of shots) {
    await cdp.send('Runtime.evaluate', {
      expression: `window.__SHOP_PREVIEW__.setShot(${JSON.stringify(shot)})`,
      returnByValue: true,
    });
    await new Promise(r => setTimeout(r, 140));
    const snap = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
    const outFile = path.join(OUT_DIR, `${shot.id}.jpg`);
    fs.writeFileSync(outFile, Buffer.from(snap.data, 'base64'));
    const statRes = await cdp.send('Runtime.evaluate', {
      expression: `window.__SHOP_PREVIEW__.getInfo()`,
      returnByValue: true,
    });
    const m = statRes.result.value;
    shotMetrics.push({ id: shot.id, drawCalls: m.drawCalls, triangles: m.triangles, errors: m.errors.length });
  }

  cdp.close();

  // Stitch side-by-side Ref vs 3D Render comparison sheet
  const refDir = path.join(ROOT, 'refs', slug);
  const compPath = path.join(OUT_DIR, `${slug}-compare-sheet.jpg`);
  execFileSync(process.env.SHOP_PYTHON || 'python3', ['-c', `
import os, sys
from PIL import Image, ImageDraw, ImageFont
ref_dir, out_dir, comp_path, slug = sys.argv[1:5]
ids = [
  '01-exterior-front-3q',
  '02-interior-entrance-overview',
  '03-interior-reverse-to-street',
  '04-interior-secondary-zone',
  '05-interior-hero-detail',
  '06-cutaway-isometric-floorplan',
]
W, H, PAD, LH = 720, 405, 16, 30
cw = PAD * 3 + W * 2
ch = 64 + len(ids) * (H + LH + PAD) + PAD
canvas = Image.new('RGB', (cw, ch), (16, 18, 24))
draw = ImageDraw.Draw(canvas)
try:
  font = ImageFont.truetype(os.environ.get('SHOP_FONT', 'DejaVuSans-Bold.ttf'), 22)
except Exception:
  font = ImageFont.load_default()
draw.text((PAD, 18), f'{slug} — Reference (Left) vs Real Metal GPU 3D Render (Right)', fill=(242, 245, 250), font=font)
for idx, sid in enumerate(ids):
  y = 64 + idx * (H + LH + PAD)
  draw.text((PAD, y), f'REF  {sid}', fill=(168, 196, 235), font=font)
  draw.text((PAD * 2 + W, y), f'3D   {sid}', fill=(245, 198, 108), font=font)
  for col, base in enumerate((ref_dir, out_dir)):
    p = os.path.join(base, sid + '.jpg')
    if os.path.exists(p):
      with Image.open(p) as im:
        im = im.convert('RGB').resize((W, H), Image.Resampling.LANCZOS)
        canvas.paste(im, (PAD + col * (W + PAD), y + LH))
canvas.save(compPath := comp_path, 'JPEG', quality=90, optimize=True)
`, refDir, OUT_DIR, compPath, slug]);

  const summary = {
    slug,
    glb: GLB_REL,
    previewUrl: `http://127.0.0.1:${PORT}/tools/shop-craft/shop-preview.html?shop=${slug}&glb=${GLB_REL}`,
    gpuRenderer: info.gpuRenderer,
    gpuVendor: info.gpuVendor,
    hasRoofGroup: info.hasRoofGroup,
    shots: shotMetrics,
    compareSheet: path.relative(ROOT, compPath),
    pass: !badGpu && shotMetrics.every(s => s.errors === 0),
  };
  fs.writeFileSync(path.join(OUT_DIR, 'qa-report.json'), JSON.stringify(summary, null, 2));
  console.log(JSON.stringify(summary, null, 2));
} finally {
  chrome.kill('SIGKILL');
  server.close();
  fs.rmSync(profileDir, { recursive: true, force: true, maxRetries: 4 });
}
