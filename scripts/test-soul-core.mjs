import assert from 'node:assert/strict';
import { once } from 'node:events';
import http from 'node:http';
import test from 'node:test';
import { backup, importCard, preview, publicCard, systemPrompt } from '../client/soul-core/index.js';
import { handleSoul } from './soul-api.mjs';

const card = {
  spec: 'chara_card_v3', spec_version: '3.0', data: {
    name: '阿音', description: '给街区拍照的人', personality: '简短，喜欢具体细节',
    first_mes: '你好，{{user}}。我是{{char}}。',
    gtaPersonality: { temper: 32, bravery: 60, curiosity: 96, friendliness: 66, orderliness: 48 },
    extensions: {
      'ciw/memory': '私人记忆：老相机的故障。',
      'other/format': { id: 'format-v2', opaque: { text: '<script>throw 0</script>' }, memory: 'private' },
    },
    character_book: { scan_depth: 1, entries: [
      { content: '老店的霓虹灯每晚九点熄灭。', keys: ['霓虹灯'], position: 'before_char' },
      { content: 'disabled entry', keys: ['霓虹灯'], enabled: false },
      { content: 'regex entry', keys: ['/.+/'] },
    ] },
    assets: [{ type: 'icon', uri: 'https://invalid.invalid/no-download' }],
  },
};
const conversation = [
  { role: 'user', content: '你喜欢相机吗？' },
  { role: 'assistant', content: '喜欢。' },
];

test('imports V2/V3 and original Foundry draft, keeps nested identity and inertia', () => {
  const wrapped = { id: 'profile-a', name: 'Old outer name', card, body: { modelUrl: 'https://invalid.invalid/model.glb' } };
  const result = importCard(JSON.stringify(wrapped));
  assert.equal(result.legacy, false);
  assert.equal(result.card.spec, 'chara_card_v3');
  assert.equal(result.card.data.name, '阿音');
  assert.equal(result.card.data.extensions['freeblock/private-foundry-draft'].modelUrl, wrapped.body.modelUrl);
  assert.deepEqual(result.card.data.assets, card.data.assets);
  const v2 = importCard({ ...card, spec: 'chara_card_v2', spec_version: 2 });
  assert.equal(v2.card.spec_version, '2.0');
});

test('imports the old FreeBlock simple card without assigning unrelated traits', () => {
  const result = importCard({ version: 1, name: 'Old Card', calm: 9, playful: 88, appetite: 45 });
  assert.equal(result.legacy, true);
  assert.equal(result.card.data.name, 'Old Card');
  assert.deepEqual(result.card.data.gtaPersonality, { temper: 50, bravery: 50, curiosity: 50, friendliness: 50, orderliness: 50 });
  assert.deepEqual(result.card.data.extensions['freeblock/legacy-traits'], { calm: 9, playful: 88, appetite: 45 });
  assert.equal(importCard(publicCard(result.card)).legacy, true);
  assert.throws(() => importCard({ version: 1, name: 'Old Card', calm: 95, playful: 101, appetite: 45 }), { status: 400 });
});

test('keeps existing portable card formats and validates deep content', () => {
  const source = { name: '市民', persona: '勤劳', background: '曾在街区开店', greeting: '早上好' };
  const legacy = importCard(source);
  assert.equal(legacy.legacy, true);
  assert.equal(legacy.card.data.personality, source.persona);
  assert.equal(legacy.card.data.first_mes, source.greeting);
  const template = importCard({ format: 'marble-character-template', version: 1, profile: source });
  assert.equal(template.card.data.description, source.background);
  assert.equal(template.legacy, true);
  assert.throws(() => importCard({ ...card, spec: '__proto__' }), { status: 400 });
  assert.throws(() => importCard({ ...card, data: { name: 'Bad', character_book: { entries: [{ content: 8 }] } } }), { status: 400 });
  assert.throws(() => importCard({ ...card, data: { name: 'Bad', gtaPersonality: { temper: '90' } } }), { status: 400 });
  assert.throws(() => importCard({ ...card, data: { name: 'Bad', extensions: { 'ciw/memory': { invalid: true } } } }), { status: 400 });
  assert.throws(() => importCard('{ bad'), { status: 400 });
  assert.throws(() => importCard('大'.repeat(400_000)), { status: 400 });
});

test('public card removes session metadata while private backup restores it', () => {
  const other = structuredClone(card);
  other.data.extensions['other/format'].nested = { apiKey: 'secret', history: conversation, additional: 'keep' };
  const privateBackup = backup(other, conversation);
  assert.deepEqual(importCard(privateBackup).history, conversation);
  assert.deepEqual(importCard(privateBackup).card.data.extensions, other.data.extensions);
  const share = publicCard(privateBackup);
  assert.equal(share.history, undefined);
  assert.equal(share.data.extensions['ciw/memory'], undefined);
  assert.deepEqual(share.data.extensions['other/format'], {
    id: 'format-v2',
    opaque: { text: '<script>throw 0</script>' },
    nested: { additional: 'keep' },
  });
  assert.deepEqual(importCard(share).history, []);
  assert.equal(importCard(share).card.data.extensions['ciw/memory'], '');
  assert.equal(importCard(privateBackup).card.data.extensions['ciw/memory'], other.data.extensions['ciw/memory']);
});

test('same context exposes selected lore, memory, system override and isolated history', () => {
  const authored = structuredClone(card);
  authored.data.system_prompt = '定制提示 {{char}}';
  authored.data.post_history_instructions = '回话前记得 {{user}} 的问题。';
  const first = preview(authored, conversation, '老店的霓虹灯几点熄灭？','zh');
  assert.deepEqual(first.lore, ['老店的霓虹灯每晚九点熄灭。']);
  assert.equal(first.memory, authored.data.extensions['ciw/memory']);
  assert.ok(first.messages[0].content.startsWith('定制提示 阿音'));
  assert.ok(!first.messages[0].content.includes('一位虚构的街区居民'));
  assert.ok(first.messages[0].content.includes(first.memory));
  assert.ok(first.messages[0].content.includes(first.lore[0]));
  assert.ok(first.messages[0].content.includes('"curiosity":96'));
  assert.equal(first.messages[1].content, '你好，用户。我是阿音。');
  assert.deepEqual(first.messages.slice(2, 4), conversation);
  assert.equal(first.messages.at(-2).content, '回话前记得 用户 的问题。');
  const second = preview(card, [], '天气怎么样？','zh');
  assert.deepEqual(second.lore, []);
  assert.ok(!JSON.stringify(second).includes(conversation[0].content));
  assert.ok(!JSON.stringify(second).includes(first.lore[0]));
  const other = preview({ ...card, data: { name: '小禾', system_prompt: systemPrompt.zh } }, [], 'Hello', 'en');
  assert.ok(other.messages[0].content.startsWith('You are 小禾'));
  assert.equal(other.memory, '');
  assert.ok(!JSON.stringify(other).includes(first.memory));
});

test('reserves the full current message and drops optional context under budget', () => {
  const large = structuredClone(card);
  large.data.description = '人'.repeat(4_000);
  large.data.personality = '直'.repeat(4_000);
  large.data.extensions['ciw/memory'] = '回忆'.repeat(6_000);
  const request = '问'.repeat(500);
  const output = preview(large, conversation, request, 'zh');
  assert.equal(output.messages.at(-1).content, request);
  assert.ok(output.memory.length < large.data.extensions['ciw/memory'].length);
  const byteLength = output.messages.reduce((sum, msg) => sum + Buffer.byteLength(msg.content) + 32, 0);
  assert.ok(byteLength <= 30_000);
  assert.throws(() => preview(large, [], '问'.repeat(8_000), 'zh'), { status: 413 });
});

test('local API handles provider success, failures, and sends exactly the preview', async t => {
  const previous = Object.fromEntries(['OPENCODE_API_KEY', 'OLLAMA_MODEL', 'OLLAMA_BASE_URL', 'FREEBLOCK_SOUL_MODEL'].map(key => [key, process.env[key]]));
  for (const key of Object.keys(previous)) delete process.env[key];
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  let requestBody;
  let failed = false;
  const model = http.createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    requestBody = JSON.parse(raw);
    res.writeHead(failed ? 502 : 200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(failed ? { error: 'private provider data' } : { choices: [{ message: { content: '九点熄灯。' } }] }));
  }).listen(0, '127.0.0.1');
  const api = http.createServer(async (req, res) => {
    if (!await handleSoul(req, res)) res.writeHead(404).end();
  }).listen(0, '127.0.0.1');
  t.after(() => {
    api.close();
    model.close();
  });
  await Promise.all([once(api, 'listening'), once(model, 'listening')]);
  const url = `http://127.0.0.1:${api.address().port}/api/studio/try-chat`;
  const input = { card, history: conversation, message: '老店的霓虹灯几点熄灭？', lang: 'zh' };
  const post = (data = input, headers = {}) => fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(data),
  });

  assert.deepEqual(await (await fetch(url)).json(), { available: false });
  const offline = await post();
  assert.equal(offline.status, 503);
  assert.equal((await offline.json()).text, undefined);
  assert.equal((await post(input, { Origin: 'https://foreign.invalid' })).status, 403);

  process.env.OLLAMA_MODEL = 'qwen2.5:0.5b';
  process.env.OLLAMA_BASE_URL = 'http://example.invalid/v1';
  assert.deepEqual(await (await fetch(url)).json(), { available: false });
  process.env.OLLAMA_BASE_URL = `http://127.0.0.1:${model.address().port}/v1`;
  assert.deepEqual(await (await fetch(url)).json(), { available: true, provider: 'Ollama' });
  assert.equal((await post({ ...input, message: '' })).status, 400);
  assert.equal((await post(input, { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await post({ ...input, ignored: 'x'.repeat(1_048_576) })).status, 413);
  assert.deepEqual(await (await post()).json(), { text: '九点熄灯。' });
  assert.deepEqual(requestBody.messages, preview(card, conversation, input.message, 'zh').messages);
  assert.equal(requestBody.model, 'qwen2.5:0.5b');
  failed = true;
  const unavailable = await post();
  assert.equal(unavailable.status, 502);
  assert.doesNotMatch(JSON.stringify(await unavailable.json()), /private provider data/);
});
