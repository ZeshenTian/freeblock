import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chrome } from './qa-street.mjs';

const origin = 'http://127.0.0.1:' + (process.env.CHARACTER_PORT || 4173);
const out = 'artifacts/character-review';
const browser = await chrome();
const errors = [];
await mkdir(out, { recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 920 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(25000);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
  });
  await page.route('**/*', (route) => {
    const request = route.request(),
      url = new URL(request.url());
    if (request.method() === 'GET' && (url.origin === origin || ['blob:', 'data:'].includes(url.protocol)))
      return route.continue();
    errors.push('blocked ' + request.method() + ' ' + url.href);
    return route.abort();
  });
  await page.goto(origin + '/character.html');
  await page.waitForFunction(() => document.body.dataset.ready === '1');
  const tab = (name) => page.locator('#tabs').getByRole('button', { name, exact: true }).click();
  const shot = async (name) => {
    await page.waitForTimeout(450);
    await page.locator('#stage').screenshot({ path: out + '/' + name + '.png' });
  };
  const angle = (n) => page.locator('[data-angle="' + n + '"]').click();
  const choice = async (selector, value) => {
    await page.locator(selector).selectOption(value);
    await page.waitForFunction(() => !document.querySelector('#editor').inert);
  };
  const values = async (settings) => {
    for (const [id, value] of Object.entries(settings)) {
      const range = page.locator('#' + id);
      await range.fill(String(value));
      assert.equal(await range.inputValue(), String(value));
    }
    await page.locator('#panel h2').click();
  };
  const save = async (path) => {
    const download = page.waitForEvent('download');
    await page.locator('#save').click();
    await (await download).saveAs(path);
    return JSON.parse(await readFile(path, 'utf8'));
  };
  await shot('01-face-baseline');
  await page.click('[data-zoom="2"]');
  await angle(180);
  await shot('14-skirt-waist-back');
  await angle(0);
  await page.click('[data-zoom="0"]');
  await values({ faceWidth: 65, jawWidth: 55, chinDepth: 65, cheekbone: 50 });
  await tab('眉眼');
  await values({ eyeSize: 70, eyeSpacing: -58, eyeTilt: 58, eyeOpen: -35 });
  await tab('鼻唇');
  await values({ noseWidth: 55, lipFull: 62, smile: 50 });
  await angle(45);
  await shot('02-face-edit-quarter');
  await angle(90);
  await shot('03-face-edit-profile');

  await tab('体型');
  await values({
    weight: 85,
    shoulderWidth: 85,
    waistRatio: 55,
    hip: 80,
    torso: 75,
    depth: 65,
    thigh: 80,
    arm: 75,
    leg: 60,
  });
  await tab('穿搭');
  await choice('#top', 'shop-apron');
  await choice('#bottom', 'cargo');
  await choice('#shoes', 'white-sneakers');
  await choice('#hair', 'silk-up');
  await page.locator('[data-slot=top] input[type=color]').fill('#d42151');
  await angle(0);
  await shot('04-body-front');
  await angle(90);
  await shot('05-body-profile');
  await angle(180);
  await shot('06-body-back');
  await choice('#pose', '展开双臂');
  await angle(45);
  await shot('07-body-open-arms');

  await page.locator('#name').fill('独立验收 · 江桥');
  await tab('角色卡');
  await page.locator('#description').fill('住在河边的修伞匠。');
  await page.locator('#personality').fill('先听完再回答。');
  await page.locator('#goal').fill('修好邻居的黄伞。');
  const original = await save(out + '/roundtrip.json');
  await page.locator('#presets button').last().click();
  await page.waitForFunction(() => !document.querySelector('#editor').inert);
  assert.notEqual(await page.locator('#name').inputValue(), original.data.name);
  await page.locator('#file').setInputFiles(out + '/roundtrip.json');
  await page.waitForFunction(
    (name) => !document.querySelector('#editor').inert && document.querySelector('#name').value === name,
    original.data.name
  );
  const restored = await save(out + '/roundtrip-restored.json');
  assert.deepEqual(restored, original);
  await page.locator('#undo').click();
  await page.waitForFunction(
    () => !document.querySelector('#editor').inert && document.querySelector('#name').value === '里奥'
  );
  await page.locator('#redo').click();
  await page.waitForFunction(
    () => !document.querySelector('#editor').inert && document.querySelector('#name').value === '独立验收 · 江桥'
  );
  await tab('穿搭');
  await shot('08-import-restored');
  await page.screenshot({ path: out + '/09-full-workbench.png' });
  await page.locator('#presets button').nth(2).click();
  await page.waitForFunction(
    () => !document.querySelector('#editor').inert && document.querySelector('#name').value === '露琪娅'
  );
  await choice('#pose', '放松');
  await angle(45);
  await shot('10-apron-preset-relaxed');
  await page.locator('[data-slot=top] input[type=color]').fill('#d42151');
  await choice('#pose', '展开双臂');
  await shot('11-apron-preset-dyed-open-arms');
  await page.locator('#presets button').last().click();
  await page.waitForFunction(
    () => !document.querySelector('#editor').inert && document.querySelector('#name').value === '里奥'
  );
  await tab('体型');
  await values({ shoulderWidth: 62, arm: 65, weight: -35, leg: 50 });
  await angle(45);
  await shot('12-male-blazer-open-arms');
  await angle(180);
  await shot('13-male-blazer-back');
  await page.locator('#file').setInputFiles({
    name: 'invalid-review.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"data":42}'),
  });
  await page.locator('#status').filter({ hasText: '无法读取' }).waitFor();
  assert.equal(await page.locator('#name').inputValue(), '里奥');
  console.log('Normal workbench controls, JSON reimport and export, undo/redo all passed.');
  assert.deepEqual(errors, []);
} finally {
  await writeFile(out + '/browser-errors.json', JSON.stringify(errors, null, 2) + '\n');
  await browser.close();
}
