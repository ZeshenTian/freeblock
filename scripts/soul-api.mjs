// Adapted from Character in World SDK studio-routes.mjs, local-config.mjs and go-routing.mjs (MIT).
import { randomUUID } from 'node:crypto';
import { preview } from '../client/soul-core/index.js';

const route = '/api/studio/try-chat';
const goUrl = 'https://opencode.ai/inference/go/openai/v1/chat/completions';
const limit = 1024 * 1024;
const maxOutputTokens = 512;

const english = {
  forbidden: 'Use the local FreeBlock page to send a test message.',
  method: 'Only GET and POST are supported.',
  content: 'Send a JSON request.',
  body: 'The request must be valid JSON and smaller than 1 MiB.',
  message: 'Enter a message of 1 to 8000 characters.',
  offline: 'No local model is configured. Set up a local Ollama model or start the server with an OpenCode Go key.',
  upstream: 'The model did not reply. Check the model connection and try again.',
  quota: 'OpenCode Go has limited requests. Check your plan allowance or try again later.',
  timeout: 'The model took too long to reply. Try again.',
};
const chinese = {
  forbidden: '请从本机 FreeBlock 页面发送试聊。',
  method: '仅支持 GET 和 POST 请求。',
  content: '请发送 JSON 请求。',
  body: '请发送不超过 1 MiB 的有效 JSON。',
  message: '请输入 1 至 8000 字的消息。',
  offline: '没有配置本地模型。请配置本地 Ollama 模型，或使用 OpenCode Go 套餐密钥启动服务。',
  upstream: '模型没有返回回复，请检查模型连接后重试。',
  quota: 'OpenCode Go 限制了请求，请查看套餐额度或稍后重试。',
  timeout: '模型回复超时，请重试。',
};

function configured(env) {
  const key = env.OPENCODE_API_KEY?.trim();
  const model = env.OLLAMA_MODEL?.trim();
  const mode = env.FREEBLOCK_SOUL_MODEL?.trim();
  if (mode && !['ollama', 'opencode'].includes(mode)) return null;
  if (key && mode !== 'ollama') return { key, model: 'deepseek-v4.1-flash', url: goUrl, provider: 'OpenCode Go' };
  if (!model || mode === 'opencode' || /[-:]cloud(?:[-:]|$)/i.test(model)) return null;
  try {
    const base = new URL(env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434/v1');
    if (base.protocol !== 'http:' || !loopback(base.hostname) ||
        base.username || base.password || base.search || base.hash) return null;
    return { model, url: base.href.replace(/\/$/, '') + '/chat/completions', provider: 'Ollama' };
  } catch {
    return null;
  }
}

function loopback(host) {
  return ['localhost', '127.0.0.1', '[::1]'].includes(host);
}

function requestAllowed(req) {
  try {
    const host = new URL('http://' + req.headers.host);
    return ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) &&
      loopback(host.hostname) && req.headers['sec-fetch-site'] !== 'cross-site' &&
      (!req.headers.origin || req.headers.origin === host.origin);
  } catch {
    return false;
  }
}

function send(res, status, payload, headers = {}) {
  if (res.destroyed || res.writableEnded) return;
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  });
  res.end(JSON.stringify(payload));
}

function problem(status, key) {
  return Object.assign(new Error(key), { status, key });
}

async function readJson(req) {
  if (!/^application\/json\s*(?:;|$)/i.test(req.headers['content-type'] || '')) throw problem(415, 'content');
  if (Number(req.headers['content-length']) > limit) {
    req.resume();
    throw problem(413, 'body');
  }
  const chunks = [];
  let count = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    count += chunk.length;
    if (count > limit) {
      req.resume();
      throw problem(413, 'body');
    }
    chunks.push(chunk);
  }
  try {
    const raw = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks));
    const input = JSON.parse(raw);
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw problem(400, 'body');
    return input;
  } catch {
    throw problem(400, 'body');
  }
}

async function askModel(config, messages, signal) {
  const headers = { 'Content-Type': 'application/json' };
  if (config.key) {
    headers.Authorization = 'Bearer ' + config.key;
    headers['User-Agent'] = 'freeblock/0.4.5';
    headers['x-opencode-session'] = randomUUID();
  }
  const request = model => fetch(config.url, {
    method: 'POST', headers, signal, redirect: 'error',
    body: JSON.stringify({
      model, messages, stream: false, max_tokens: maxOutputTokens,
      ...(config.key && model.startsWith('deepseek') && { reasoning_effort: 'low' }),
    }),
  });
  let response = await request(config.model);
  if (config.key && response.status === 400 && /select global/i.test(await response.text())) {
    response = await request('qwen4-max');
  }
  if (!response.ok) {
    await response.body?.cancel().catch(() => {});
    throw problem(response.status === 429 ? 429 : 502, response.status === 429 && config.key ? 'quota' : 'upstream');
  }
  const result = await response.json();
  const text = result?.choices?.[0]?.message?.content;
  if (typeof text !== 'string' || !text.trim()) throw problem(502, 'upstream');
  return text.trim().slice(0, 8000);
}

export async function handleSoul(req, res) {
  if (req.url?.split('?')[0] !== route) return false;
  let language = english;
  let controller;
  let timeout;
  const abort = () => controller?.abort();
  try {
    if (!requestAllowed(req)) throw problem(403, 'forbidden');
    const config = configured(process.env);
    if (req.method === 'GET') {
      send(res, 200, { available: Boolean(config), ...(config && { provider: config.provider }) });
      return true;
    }
    if (req.method !== 'POST') {
      send(res, 405, { error: language.method }, { Allow: 'GET, POST' });
      return true;
    }
    const { card, history, message, lang } = await readJson(req);
    language = lang === 'zh' ? chinese : english;
    if (typeof message !== 'string' || !message.trim() || message.length > 8000) throw problem(400, 'message');
    const { messages } = preview(card, history, message, lang);
    if (!config) throw problem(503, 'offline');
    controller = new AbortController();
    res.once('close', abort);
    timeout = setTimeout(abort, 60000);
    const text = await askModel(config, messages, controller.signal);
    send(res, 200, { text });
  } catch (error) {
    const expired = controller?.signal.aborted;
    const status = expired ? 504 : error.status || 502;
    const validationError = !error.key && [400, 413].includes(status);
    const message = expired ? language.timeout
      : validationError ? error.message
      : language[error.key] || language.upstream;
    send(res, status, { error: message });
  } finally {
    clearTimeout(timeout);
    res.off('close', abort);
  }
  return true;
}
