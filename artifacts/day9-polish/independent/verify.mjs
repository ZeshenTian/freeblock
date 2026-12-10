import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.FREEBLOCK_PLAYWRIGHT || 'playwright');
const base = 'http://127.0.0.1:4173/';
const out = import.meta.dirname;
const prefix = process.env.FREEBLOCK_QA_PREFIX || '';
const evidencePath = join(out, prefix + 'evidence.json');
const audit = await readFile(join(process.env.USERPROFILE || process.env.HOME,
  '.codex/skills/minimal-ui-baseline/scripts/audit_page.js'), 'utf8');
const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--disable-software-rasterizer'],
});
const infoSession = await browser.newBrowserCDPSession();
const gpu = (await infoSession.send('SystemInfo.getInfo')).gpu;
const selectedSection = process.env.FREEBLOCK_QA_SECTION;
const log = selectedSection
  ? JSON.parse(await readFile(evidencePath, 'utf8'))
  : { timestamp: new Date().toISOString(), browser: browser.version(), gpu, pages: {}, sections: {} };
async function servedBuild() {
  const paths = ['', 'style.css', 'dist/studio.js', 'dist/app.js', 'worlds/scene-presets.json',
    'worlds/room-catalog.json', 'worlds/assets/mercer/mod_base_street.glb'];
  const values = await Promise.all(paths.map(async path => {
    const response = await fetch(base + path);
    const digest = createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex');
    return [path || '/', response.status, digest];
  }));
  return values;
}
if (!selectedSection) log.servedBefore = await servedBuild();
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const loc = (page, id) => page.locator('[data-id="' + id + '"]');
const shot = (page, name) => page.screenshot({ path: join(out, prefix + name + '.jpg'), type: 'jpeg', quality: 88, timeout: 12000 });
const studio = page => page.evaluate(() => window.__freeblockDebug.getStudioState());
const vehicle = page => page.evaluate(() => window.__freeblockDebug.getVehicleState());
const ready = async (page, url, legacy = false) => {
  await page.goto(base + url, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(legacy
    ? () => window.__freeblockDebug?.getPlayState?.()?.active
    : () => window.__freeblockDebug?.getStudioState?.()?.stats, undefined, { timeout: 60000 });
};
async function pageFor(name, viewport = { width: 1280, height: 720 }) {
  const page = await browser.newPage({ viewport });
  const record = log.pages[name] = { console: [], failed: [], assets: [] };
  page.on('pageerror', e => record.console.push({ type: 'pageerror', message: e.message }));
  page.on('console', msg => {
    if (['error', 'warning'].includes(msg.type())) record.console.push({
      type: msg.type(), message: msg.text(), source: msg.location().url,
    });
  });
  page.on('requestfailed', req => record.failed.push({ url: req.url(), error: req.failure()?.errorText }));
  page.on('response', res => {
    if (/\.(glb|gltf)(\?|$)|\/worlds\/.*\.json/.test(res.url()) || res.status() >= 400) {
      record.assets.push({ url: res.url(), status: res.status(), bytes: res.headers()['content-length'] });
    }
  });
  await page.addInitScript(() => {
    const strings = new Set();
    for (const C of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D]) {
      if (!C) continue;
      for (const method of ['fillText', 'strokeText']) {
        const original = C.prototype[method];
        C.prototype[method] = function (value, ...args) {
          strings.add(String(value));
          return original.call(this, value, ...args);
        };
      }
    }
    window.readDrawnText = () => [...strings];
  });
  return page;
}
async function section(name, run) {
  if (selectedSection && selectedSection !== name) return;
  log.sections[name] = {};
  try {
    await run(log.sections[name]);
    console.log('Collected', name);
  } catch (e) {
    log.sections[name].error = e.stack;
    console.log('Error', name, e.message.split('\n')[0]);
  } finally {
    await writeFile(evidencePath, JSON.stringify(log, null, 2) + '\n');
  }
}
function renderedUI() {
  const visible = el => {
    if (!el?.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const pick = selector => document.querySelector(selector);
  const seed = pick('[data-id=seed]');
  const dock = pick('#studio-dock');
  const top = pick('.studio-topbar');
  const grid = pick('[data-id=preset]');
  const attr = el => ({
    text: el.textContent.trim(), title: el.title, aria: el.getAttribute('aria-label'),
    value: el.value, expanded: el.getAttribute('aria-expanded'), pressed: el.getAttribute('aria-pressed'),
  });
  const texts = [];
  const nodes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (nodes.nextNode()) {
    const node = nodes.currentNode;
    if (visible(node.parentElement) && node.textContent.trim()) texts.push(node.textContent.trim());
  }
  const labels = [...document.querySelectorAll('[title], [aria-label], option')].filter(el =>
    el.matches('option') ? visible(el.closest('select')) : visible(el)).map(attr);
  for (const el of document.querySelectorAll('input[type=button], input[type=submit]')) {
    if (visible(el)) texts.push(el.value);
  }
  const buttons = root => [...(root?.querySelectorAll('button, select, a') || [])].filter(visible).map(el => {
    const { x, y, width, height, right, bottom } = el.getBoundingClientRect();
    const topmost = document.elementFromPoint(x + width / 2, y + height / 2);
    return {
      id: el.dataset.id || el.id || el.tagName, ...attr(el), disabled: !!el.disabled,
      rect: { x, y, width, height }, inViewport: x >= 0 && y >= 0 && right <= innerWidth && bottom <= innerHeight,
      hit: Boolean(topmost && el.contains(topmost)), overflow: el.scrollWidth > el.clientWidth + 1,
    };
  });
  return {
    lang: document.documentElement.lang, title: document.title, texts, labels,
    blockedNameMatches: [document.title, ...texts,
      ...labels.flatMap(({ text, title, aria }) => [text, title, aria])].filter(s => /mercer|默瑟/i.test(s || '')),
    drawnText: window.readDrawnText(),
    dock: dock && {
      visible: visible(dock), hidden: dock.hidden, ariaHidden: dock.getAttribute('aria-hidden'),
      height: dock.clientHeight, scrollHeight: dock.scrollHeight, overflowY: getComputedStyle(dock).overflowY,
      bottom: dock.getBoundingClientRect().bottom,
      children: [...dock.children].filter(visible).map(el => ({ id: el.dataset.id, tag: el.tagName })),
    },
    top: buttons(top), dockControls: buttons(dock), reopen: buttons(pick('#studio')),
    hasVisibleSeed: visible(seed),
    grid: grid && {
      columns: getComputedStyle(grid).gridTemplateColumns, rows: getComputedStyle(grid).gridTemplateRows,
      items: [...grid.children].map(el => ({ ...attr(el), disabled: el.disabled, visible: visible(el),
        x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight })),
    },
    selects: [...document.querySelectorAll('select')].filter(visible)
      .map(el => ({ id: el.dataset.id || el.id, ...attr(el), options: [...el.options].map(opt => opt.text) })),
  };
}
const snapshot = page => page.evaluate(renderedUI);
async function uiPath(record, viewport, capture) {
  const name = viewport.width + 'x' + viewport.height;
  const page = await pageFor('studio-chain-' + name, viewport);
  try {
    await ready(page, '?mode=studio&lang=en');
    for (const [step, action] of [
      ['en-entry'], ['zh-switch', 'lang'], ['zh-folded', 'fold'], ['en-folded', 'lang'],
      ['en-reopened', 'reopen'], ['play', 'view'], ['build', 'view'], ['en-refolded', 'fold'],
      ['en-unfolded', 'reopen'], ['en-rooms', 'rooms'],
    ]) {
      if (action) await loc(page, action).click({ timeout: 4500 });
      record[step] = { ui: await snapshot(page), audit: await page.evaluate(audit) };
      if (capture.includes(step)) await shot(page, name + '-' + step);
    }
  } finally { await page.close(); }
}
try {
  await section('chain-desktop', r => uiPath(r, { width: 1280, height: 720 },
    ['zh-switch', 'zh-folded', 'en-folded', 'en-reopened', 'play', 'en-refolded', 'en-rooms']));
  await section('chain-mobile', r => uiPath(r, { width: 390, height: 844 },
    ['zh-switch', 'en-folded', 'play', 'en-rooms']));
  await section('studio-zh-models-and-worlds', async r => {
    const page = await pageFor('studio-zh');
    try {
      await ready(page, '?mode=studio&lang=zh');
      r.initial = { ui: await snapshot(page), state: await studio(page) };
      await loc(page, 'rooms').click();
      r.roomNames = (await snapshot(page)).selects;
      await shot(page, 'studio-zh-rooms');
      r.models = [];
      const catalog = await (await page.request.get(base + 'worlds/room-catalog.json')).json();
      for (const { id, defaultSlot, url, label } of catalog.filter(row => row.url && row.defaultSlot)) {
        await loc(page, 'slot').selectOption(defaultSlot);
        // Select the empty placeholder first so the real model selection always fires a change.
        await loc(page, 'catalog').selectOption('');
        const response = page.waitForResponse(res => res.url() === new URL(url, base).href, { timeout: 15000 })
          .catch(e => ({ status: () => 0, error: e.message.split('\n')[0] }));
        await loc(page, 'catalog').selectOption(id);
        const http = await response;
        await page.waitForFunction(({ slot, url }) => {
          const s = window.__freeblockDebug.getStudioState();
          return s.blueprint.roomSlots.some(x => x.id === slot && x.url === url);
        }, { slot: defaultSlot, url }, { timeout: 15000 }).catch(() => {});
        const state = await studio(page);
        r.models.push({ label, id, url, http: http.status(), responseError: http.error,
          selected: await loc(page, 'catalog').inputValue(),
          binding: state.blueprint.roomSlots.find(x => x.id === defaultSlot),
          loaded: state.loadedRooms.find(x => x.id === defaultSlot), output: await page.locator('#studio output').textContent(),
        });
      }
      r.presets = [];
      const grid = page.locator('[data-id=preset] button:enabled');
      for (let i = 0; i < await grid.count(); i++) {
        const button = grid.nth(i);
        const id = await button.getAttribute('value');
        await button.click();
        await page.waitForFunction(id => window.__freeblockDebug.getStudioState().blueprint.presetId === id,
          id, { timeout: 20000 });
        await sleep(180);
        const ui = await snapshot(page);
        r.presets.push({ id, pressed: await button.getAttribute('aria-pressed'), drawn: ui.drawnText,
          matches: ui.blockedNameMatches, output: await page.locator('#studio output').textContent() });
        await shot(page, 'world-' + id);
      }
    } finally { await page.close(); }
  });
  await section('fifth-config-entry', async r => {
    const page = await pageFor('fifth-world');
    try {
      await page.route('**/worlds/scene-presets.json', async route => {
        const res = await route.fetch();
        const entries = await res.json();
        const extra = structuredClone(entries[0]);
        extra.id = 'independent_fifth_world';
        extra.label = { en: 'Fifth World QA', zh: '第五世界验收' };
        extra.blueprint.meta.seed = 91827;
        r.servedConfig = { original: entries.map(entry => entry.id), extra };
        await route.fulfill({ response: res, json: [...entries, extra] });
      });
      await ready(page, '?mode=studio&lang=en');
      r.before = (await snapshot(page)).grid;
      const fifth = page.getByRole('button', { name: 'Fifth World QA', exact: true });
      r.enabled = await fifth.isEnabled();
      await fifth.click();
      await page.waitForFunction(() => window.__freeblockDebug.getStudioState().blueprint.presetId === 'independent_fifth_world');
      r.after = (await snapshot(page)).grid;
      r.blueprint = (await studio(page)).blueprint;
      await shot(page, 'fifth-config-entry');
    } finally { await page.close(); }
  });
  await section('studio-drive', async r => {
    const page = await pageFor('studio-drive');
    try {
      await ready(page, '?mode=studio&lang=en');
      await loc(page, 'view').click();
      r.before = await vehicle(page);
      await page.keyboard.press('e');
      await page.waitForFunction(() => window.__freeblockDebug.getVehicleState().driving);
      await sleep(200);
      r.boarded = await vehicle(page);
      await page.mouse.click(640, 360);
      await sleep(250);
      r.pointerLock = await page.evaluate(() => document.pointerLockElement?.id);
      if (r.pointerLock === 'viewport') await page.mouse.move(768, 390, { steps: 5 });
      else {
        await page.mouse.move(640, 360);
        await page.mouse.down();
        await page.mouse.move(768, 390, { steps: 5 });
        await page.mouse.up();
      }
      await sleep(280);
      r.afterMouse = await vehicle(page);
      await sleep(700);
      r.heldMouse = await vehicle(page);
      await shot(page, 'studio-driving-look');
      await page.keyboard.down('w');
      await sleep(260);
      r.movingBeforeMouse = await vehicle(page);
      if (r.pointerLock === 'viewport') await page.mouse.move(692, 374, { steps: 5 });
      else {
        await page.mouse.move(768, 390);
        await page.mouse.down();
        await page.mouse.move(692, 374, { steps: 5 });
        await page.mouse.up();
      }
      await sleep(245);
      r.movingAfterMouse = await vehicle(page);
      await sleep(500);
      r.movingHeldMouse = await vehicle(page);
      await page.keyboard.up('w');
      await page.keyboard.down('Space');
      await sleep(950);
      await page.keyboard.up('Space');
      await page.keyboard.press('e');
      await page.keyboard.press('Escape');
      r.escapeReleased = await page.evaluate(() => !document.pointerLockElement);
      if (!r.escapeReleased) {
        // Headless CDP may send Escape to the page without invoking Chrome's default unlock.
        await page.evaluate(() => document.exitPointerLock());
        await page.waitForFunction(() => !document.pointerLockElement);
      }
      r.steering = [];
      for (const [forward, turn] of [['w','a'], ['w','d'], ['ArrowUp','ArrowLeft'], ['ArrowUp','ArrowRight']]) {
        {
          await loc(page, 'view').click();
          // Re-select the default world to use fresh parking position and no steering carryover.
          await page.locator('[data-id=preset] button').first().click();
          await sleep(800);
          await page.waitForFunction(() => !document.querySelector('#studio output').textContent);
          await loc(page, 'view').click();
          await page.keyboard.press('e');
          await page.waitForFunction(() => window.__freeblockDebug.getVehicleState().driving);
        }
        const start = await vehicle(page);
        await page.keyboard.down(forward);
        await sleep(330);
        const straight = await vehicle(page);
        await page.keyboard.down(turn);
        const series = [];
        for (let i = 0; i < 6; i++) {
          await sleep(94);
          series.push(await vehicle(page));
        }
        await page.keyboard.up(turn);
        await page.keyboard.up(forward);
        await sleep(210);
        r.steering.push({ forward, turn, start, straight, series, released: await vehicle(page) });
      }
      await page.keyboard.down('Space');
      await sleep(950);
      await page.keyboard.up('Space');
      await page.keyboard.press('e');
      r.ended = await vehicle(page);
    } finally { await page.close(); }
  });
  for (const lang of ['en', 'zh']) await section('legacy-' + lang, async r => {
    const page = await pageFor('legacy-' + lang);
    try {
      await ready(page, '?mode=play', true);
      if (lang === 'zh') {
        await page.locator('#lang-btn').click();
        await page.waitForFunction(() => document.documentElement.lang === 'zh');
      }
      r.initial = await snapshot(page);
      r.state = await page.evaluate(() => {
        const d = window.__freeblockDebug, s = d.getPlayState();
        return { backend: d.backend, active: s.active, citizens: s.citizenCount, traffic: s.traffic.length,
          mode: d.getMode(), slots: d.getSlots(), townControls: [...document.querySelectorAll('#town-hud button')].map(b => b.id) };
      });
      await shot(page, 'legacy-' + lang + '-initial');
      if (process.env.FREEBLOCK_QA_TABLOID === 'direct') {
        await page.locator('#town-report').click();
      } else {
        // Let the real 30-second game timer drive the tabloid.
        await page.locator('#town-rush').click();
      }
      await page.locator('#town-tabloid').waitFor({ state: 'visible', timeout: 95000 });
      r.tabloid = await page.locator('#town-tabloid').innerText();
      r.afterRush = await snapshot(page);
      await shot(page, 'legacy-' + lang + '-tabloid');
    } finally { await page.close(); }
  });
} finally {
  if (!selectedSection) {
    log.servedAfter = await servedBuild();
    log.stableDuringRun = JSON.stringify(log.servedBefore) === JSON.stringify(log.servedAfter);
    await writeFile(evidencePath, JSON.stringify(log, null, 2) + '\n');
  }
  await browser.close();
}
