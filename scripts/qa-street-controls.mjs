import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const timeout = 40_000;
const benchmarkLock = new URL('../artifacts/street/benchmark.lock', import.meta.url);
const viewport = { width: 1280, height: 720 };
const legacyPanels = {
  play: '#town-hud',
  walk: '#walk-workbench',
  autonav: '#autonav-workbench',
  lighting: '#lighting-workbench',
  slots: '#slots-workbench',
  inspector: '#inspector-toolbar',
};
const shopActions = {
  corner_cafe: 'cafe_espresso',
  ramen_shop: 'ramen_noren',
  retro_arcade: 'arcade_coin',
  laundromat: 'laundromat_drum',
  barber_shop: 'barber_clipper',
  antique_shop: 'antique_clock',
  convenience_store: 'shop_bell',
  bank_lobby: 'bank_alarm',
  afterglow_bar: 'bar_music',
};
const button = (page, id) => page.locator(`[data-id="${id}"]`);
const studioState = page => page.evaluate(() => window.__freeblockDebug.getStudioState());
const vehicleState = page => page.evaluate(() => window.__freeblockDebug.getVehicleState());
const wait = (page, predicate, arg, ms = timeout) => page.waitForFunction(predicate, arg, { timeout: ms });
const distance = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

function checkBenchmarkLock() {
  if (existsSync(benchmarkLock)) throw Error('Performance measurement lock is present: artifacts/street/benchmark.lock');
}

async function holdUntil(page, key, predicate, arg, ms = 6500) {
  await page.keyboard.down(key);
  try {
    await wait(page, predicate, arg, ms);
  } finally {
    await page.keyboard.up(key);
  }
}

async function screenshot(page, out, name) {
  await page.screenshot({ path: join(out, name + '.jpg'), type: 'jpeg', quality: 87, timeout });
}

async function probeGpu(browser, base) {
  const cdp = await browser.newBrowserCDPSession();
  const page = await browser.newPage();
  try {
    const { commandLine, gpu } = await cdp.send('SystemInfo.getInfo');
    const url = new URL('controls-gpu-probe', base).href;
    await page.route(url, route => route.fulfill({ contentType: 'text/html', body: '<title>GPU probe</title>' }));
    await page.goto(url);
    const probe = await page.evaluate(async () => {
      const gl = document.createElement('canvas').getContext('webgl2');
      const ext = gl?.getExtension('WEBGL_debug_renderer_info');
      const adapter = await navigator.gpu?.requestAdapter();
      return {
        webgl2: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
        webgpu: adapter?.info && {
          vendor: adapter.info.vendor,
          architecture: adapter.info.architecture,
          isFallbackAdapter: adapter.info.isFallbackAdapter,
        },
      };
    });
    return {
      ...probe,
      device: gpu.devices[0],
      chrome: browser.version(),
      headless: /--headless(?:=\S+)?(?:\s|$)/.test(commandLine),
    };
  } finally {
    await page.close();
    await cdp.detach();
  }
}

async function open(page, base, params, ready) {
  const url = new URL(base);
  url.search = new URLSearchParams(params);
  const response = await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout });
  assert.equal(response?.status(), 200, url.href);
  await wait(page, ready);
  return url.href;
}

async function checkDoor(page, room, row) {
  row.entry = room.entry;
  const placed = await page.evaluate(({ outside, inside }) => window.__freeblockDebug.setPlayerPose({
    x: outside.x,
    z: outside.z,
    yaw: Math.atan2(outside.x - inside.x, outside.z - inside.z),
  }), room.entry);
  assert.equal(placed, true, 'Walkable exterior staging point');
  row.start = (await studioState(page)).player;
  await holdUntil(page, 'w', ({ id, entry }) => {
    const debug = window.__freeblockDebug;
    const [x, , z] = debug.getStudioState().player;
    const dx = entry.inside.x - entry.outside.x;
    const dz = entry.inside.z - entry.outside.z;
    const crossed = (x - entry.position.x) * dx + (z - entry.position.z) * dz > 0.05 * Math.hypot(dx, dz);
    return crossed && debug.getSoundscapeState().zone === id;
  }, { id: room.id, entry: room.entry });
  row.inside = (await studioState(page)).player;
  assert.ok(distance(row.start, row.inside) > 0.3);

  await wait(page, () => document.querySelector('.studio-context')?.textContent.includes('[F]'), undefined, 3000);
  row.prompt = await page.locator('.studio-context').innerText();
  await page.keyboard.press('f');
  await wait(page, action => window.__freeblockDebug.getAmbientState().feedback?.type === action, row.expected, 3500);
  row.action = await page.evaluate(() => window.__freeblockDebug.getAmbientState().feedback);
  await holdUntil(page, 's', () => window.__freeblockDebug.getSoundscapeState().zone === 'street');
  row.exit = (await studioState(page)).player;
}

async function checkStudioDrive(page, row) {
  const original = await vehicleState(page);
  row.staging = await page.evaluate(({ position: [x, , z] }) => {
    const debug = window.__freeblockDebug;
    const points = [[2.05, 0], [-2.05, 0], [0, 2.05], [0, -2.05], [1.55, 1.55], [-1.55, -1.55]];
    return points.find(([dx, dz]) =>
      debug.setPlayerPose({ x: x + dx, z: z + dz, yaw: Math.atan2(dx, dz) }) &&
      debug.getVehicleState().canBoard);
  }, original);
  assert.ok(row.staging, 'Walkable position next to player car');
  await page.keyboard.press('e');
  await wait(page, () => window.__freeblockDebug.getVehicleState().driving, undefined, 2500);
  await page.keyboard.press('l');
  const lights = await vehicleState(page);
  assert.equal(lights.lights, !original.lights, 'L changes the headlights');
  row.lights = lights.lights;
  row.start = lights.position;
  await holdUntil(page, 'w', start => {
    const { position } = window.__freeblockDebug.getVehicleState();
    return Math.hypot(position[0] - start[0], position[2] - start[2]) > 1.0;
  }, row.start);
  row.driven = await vehicleState(page);
  await holdUntil(page, 'Space', () => Math.abs(window.__freeblockDebug.getVehicleState().speed) < 0.1);
  await page.keyboard.press('e');
  await wait(page, () => !window.__freeblockDebug.getVehicleState().driving, undefined, 2500);
  row.exit = await vehicleState(page);
}

async function checkStudioEdit(page, row) {
  await page.keyboard.press('Escape');
  assert.equal((await studioState(page)).view, 'build');
  const before = (await studioState(page)).blueprint;
  assert.equal(await button(page, 'lang').isVisible(), true);
  assert.equal(await page.locator('html').getAttribute('lang'), 'zh');
  await button(page, 'lang').click();
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  await button(page, 'rooms').click();
  assert.equal(await page.locator('#studio-rooms').isVisible(), true);
  await button(page, 'edit').click();
  assert.equal(await page.locator('#studio-rooms').isHidden(), true);
  assert.equal(await page.locator('#studio-tools').isVisible(), true);

  await page.locator('#studio-tools button[value="streetlight"]').click();
  const ground = await wait(page, () => {
    const canvas = document.querySelector('#viewport');
    for (let y = 270; y < 650; y += 28) {
      for (let x = 320; x < 1010; x += 35) {
        if (document.elementFromPoint(x, y) !== canvas) continue;
        const hit = window.__freeblockDebug.probeCanvas(x, y);
        if (hit?.valid) return { x, y, hit };
      }
    }
    return null;
  }, undefined, 5000);
  const point = await ground.jsonValue();
  await ground.dispose();
  await page.mouse.click(point.x, point.y);
  await wait(page, count => window.__freeblockDebug.getStudioState().blueprint.props.length === count,
    before.props.length + 1, 8000);
  const placedLamp = (await studioState(page)).blueprint.props.find(prop =>
    !before.props.some(previous => previous.id === prop.id));
  assert.equal(placedLamp?.type, 'streetlight');
  assert.ok(Math.hypot(placedLamp.x - point.hit.x, placedLamp.z - point.hit.z) < 0.08);
  await button(page, 'undo').click({ timeout: 8000 });
  await wait(page, count => window.__freeblockDebug.getStudioState().blueprint.props.length === count,
    before.props.length, 8000);
  await button(page, 'redo').click({ timeout: 8000 });
  await wait(page, id => window.__freeblockDebug.getStudioState().blueprint.props.some(prop => prop.id === id),
    placedLamp.id, 8000);
  await page.locator('#studio-tools button[value="view"]').click();
  row.lamp = placedLamp;

  const nextTime = before.timeOfDay === 'day' ? 'dusk' : 'day';
  const time = page.locator(`[data-id="time"] button[value="${nextTime}"]`);
  await time.click();
  await wait(page, value => window.__freeblockDebug.getStudioState().blueprint.timeOfDay === value, nextTime);
  await button(page, 'undo').click();
  await wait(page, value => window.__freeblockDebug.getStudioState().blueprint.timeOfDay === value, before.timeOfDay);
  await button(page, 'redo').click();
  await wait(page, value => window.__freeblockDebug.getStudioState().blueprint.timeOfDay === value, nextTime);
  assert.equal(await time.getAttribute('aria-pressed'), 'true');
  assert.ok((await studioState(page)).blueprint.props.some(prop => prop.id === placedLamp.id));

  await button(page, 'fold').click();
  assert.equal(await page.locator('#studio-dock').isHidden(), true);
  assert.equal(await button(page, 'reopen').isVisible(), true);
  await button(page, 'reopen').click();
  assert.equal(await button(page, 'fold').getAttribute('aria-expanded'), 'true');
  assert.equal(await page.locator('#studio-tools').isVisible(), true);
  await button(page, 'edit').click();
  assert.equal(await page.locator('#studio-tools').isHidden(), true);
  await button(page, 'lang').click();
  assert.equal(await page.locator('html').getAttribute('lang'), 'zh');

  const room = (await studioState(page)).loadedRooms[0];
  const placed = await page.evaluate(({ outside, inside }) => window.__freeblockDebug.setPlayerPose({
    x: outside.x,
    z: outside.z,
    yaw: Math.atan2(outside.x - inside.x, outside.z - inside.z),
  }), room.entry);
  assert.equal(placed, true);
  const start = (await studioState(page)).player;
  await holdUntil(page, 'w', start => {
    const state = window.__freeblockDebug.getStudioState();
    return state.view === 'play' && Math.hypot(state.player[0] - start[0], state.player[2] - start[2]) > 0.25;
  }, start, 3000);
  row.firstW = { start, end: (await studioState(page)).player };
  row.timeOfDay = { before: before.timeOfDay, after: (await studioState(page)).blueprint.timeOfDay };
  row.lang = await page.locator('html').getAttribute('lang');
}

async function checkBlur(page, row) {
  const room = (await studioState(page)).loadedRooms[0];
  const placed = await page.evaluate(({ outside, inside }) => window.__freeblockDebug.setPlayerPose({
    x: outside.x,
    z: outside.z,
    yaw: Math.atan2(outside.x - inside.x, outside.z - inside.z),
  }), room.entry);
  assert.equal(placed, true);
  const start = (await studioState(page)).player;
  await page.keyboard.down('w');
  try {
    await wait(page, start => {
      const p = window.__freeblockDebug.getStudioState().player;
      return Math.hypot(p[0] - start[0], p[2] - start[2]) > 0.12;
    }, start, 3000);
    // Keep the physical key down while injecting a window blur in the headless browser.
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    row.blur = 'synthetic-window-event';
    row.afterBlur = (await studioState(page)).player;
    await page.evaluate(() => new Promise(resolve => {
      const until = performance.now() + 330;
      function frame(now) {
        if (now >= until) resolve();
        else requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }));
    row.afterFrames = (await studioState(page)).player;
    assert.ok(distance(row.afterBlur, row.afterFrames) < 0.06, 'W must stop on blur without keyup');
  } finally {
    await page.keyboard.up('w');
  }
  await holdUntil(page, 'w', start => {
    const p = window.__freeblockDebug.getStudioState().player;
    return Math.hypot(p[0] - start[0], p[2] - start[2]) > 0.15;
  }, row.afterFrames, 3000);
  row.resumed = (await studioState(page)).player;
}

async function checkLegacyWalk(page, row) {
  const fixtures = await page.evaluate(() => window.__freeblockDebug.listFixtures());
  assert.equal(fixtures.length, 14, 'Legacy interactions remain registered');
  const fixture = fixtures.find(item => item.action === 'toggle_jukebox');
  assert.ok(fixture);
  const placed = await page.evaluate(action => window.__freeblockDebug.teleportToFixture(action), fixture.action);
  assert.equal(placed, true);
  await page.locator('#fixture-prompt').waitFor({ state: 'visible' });
  const count = await page.evaluate(() => window.__freeblockDebug.getInteractionReceipts().length);
  await page.keyboard.down('f');
  try {
    await page.keyboard.down('f');
    await page.keyboard.down('f');
  } finally {
    await page.keyboard.up('f');
  }
  row.receipts = await page.evaluate(count => window.__freeblockDebug.getInteractionReceipts().slice(count), count);
  assert.deepEqual(row.receipts.map(receipt => receipt.type), [fixture.action]);

  await page.locator('#walk-collapse-btn').click();
  assert.equal(await page.locator(legacyPanels.walk).isHidden(), true);
  const pose = await page.evaluate(() => {
    const debug = window.__freeblockDebug;
    debug.resetWalkSpawn();
    return debug.getWalkTelemetry();
  });
  await holdUntil(page, 'w', start => {
    const p = window.__freeblockDebug.getWalkTelemetry().walkPose;
    return Math.hypot(p.x - start.x, p.z - start.z) > 0.16;
  }, pose.walkPose, 3000);
  row.firstW = await page.evaluate(() => window.__freeblockDebug.getWalkTelemetry());
  await page.locator('#dock-reopen-btn').click();
  assert.equal(await page.locator(legacyPanels.walk).isVisible(), true);
}

async function checkLegacyPlay(page, row) {
  row.before = await page.evaluate(() => {
    const { cameraView, citizenCount, traffic } = window.__freeblockDebug.getPlayState();
    return { cameraView, citizens: citizenCount, cars: traffic.length };
  });
  assert.equal(row.before.cameraView, 'street');
  assert.equal(row.before.citizens, 10);
  assert.equal(row.before.cars, 6);
  await page.keyboard.press('v');
  await wait(page, () => window.__freeblockDebug.getPlayState().cameraView === 'god');
  await page.locator('#town-view').click();
  await wait(page, () => window.__freeblockDebug.getPlayState().cameraView === 'street');
  await page.locator('#lang-btn').click();
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  row.after = await page.evaluate(() => window.__freeblockDebug.getPlayState().cameraView);
}

async function trackedPage(browser, base) {
  const page = await browser.newPage({ viewport, serviceWorkers: 'block' });
  page.setDefaultTimeout(8000);
  const traffic = { pageErrors: [], consoleErrors: [], failed: [], httpErrors: [], blockedExternal: [] };
  const origin = new URL(base).origin;
  page.on('pageerror', error => traffic.pageErrors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') traffic.consoleErrors.push(message.text());
  });
  page.on('response', response => {
    if (response.status() >= 400) traffic.httpErrors.push({ url: response.url(), status: response.status() });
  });
  page.on('requestfailed', request => {
    if (new URL(request.url()).origin === origin && request.failure()?.errorText !== 'net::ERR_ABORTED') {
      traffic.failed.push({ url: request.url(), error: request.failure()?.errorText });
    }
  });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (!['http:', 'https:'].includes(url.protocol) || url.origin === origin) return route.continue();
    traffic.blockedExternal.push(url.href);
    return route.abort();
  });
  return { page, traffic };
}

function cleanTraffic(traffic) {
  const { blockedExternal, ...errors } = traffic;
  assert.ok(Object.values(errors).every(items => !items.length), JSON.stringify(errors));
}

export async function controls(browser, base, out) {
  assert.ok(base.endsWith('/'), 'Base URL must end in a slash');
  checkBenchmarkLock();
  const report = { base, at: new Date().toISOString(), gpu: null, rows: [] };
  const save = () => writeFile(join(out, 'controls.json'), JSON.stringify(report, null, 2) + '\n');

  async function check(name, page, run) {
    const row = { name };
    report.rows.push(row);
    try {
      await run(row);
      row.status = 'passed';
    } catch (error) {
      row.status = 'failed';
      row.error = error.message;
      try {
        await screenshot(page, out, `controls-failed-${name}`);
        row.screenshot = `controls-failed-${name}.jpg`;
      } catch {}
    }
    await save();
    console.log(`[street-controls] ${name}: ${row.status}`);
    return row.status === 'passed';
  }

  try {
    report.gpu = await probeGpu(browser, base);
    assert.equal(report.gpu.headless, true, 'Chrome must be headless');
    assert.match(report.gpu.webgl2 || '', /Metal.*Apple/i, 'WebGL2 must use real Apple Metal');
    assert.doesNotMatch(report.gpu.webgl2 || '', /SwiftShader|software/i);
    assert.equal(report.gpu.webgpu?.vendor, 'apple', 'WebGPU must expose the hardware adapter');
    assert.equal(report.gpu.webgpu?.isFallbackAdapter, false, 'WebGPU must use the hardware adapter');
    const { page, traffic } = await trackedPage(browser, base);
    try {
      const ready = await check('studio-load', page, async row => {
        row.url = await open(page, base, {
          mode: 'studio', lang: 'zh', scale: 'town_3x3', seed: '42',
        }, () => window.__freeblockDebug?.getStudioState()?.loadedRooms?.length === 9);
        const initial = await studioState(page);
        row.modules = initial.loadedRooms.map(room => room.moduleId);
        row.view = initial.view;
        assert.equal(row.view, 'play');
        assert.deepEqual([...row.modules].sort(), Object.keys(shopActions).map(id => 'mod_' + id).sort());
      });
      if (ready) {
        for (const room of (await studioState(page)).loadedRooms) {
          await check(`door-${room.moduleId}`, page, async row => {
            row.slot = room.id;
            row.expected = shopActions[room.moduleId.replace(/^mod_/, '')];
            assert.ok(row.expected, room.moduleId);
            await checkDoor(page, room, row);
          });
        }
        await check('studio-drive', page, row => checkStudioDrive(page, row));
        await check('studio-edit-language-fold-first-w', page, row => checkStudioEdit(page, row));
        await check('studio-blur-held-w', page, row => checkBlur(page, row));
        await check('studio-browser-errors', page, row => {
          row.traffic = traffic;
          cleanTraffic(traffic);
        });
      }
    } finally {
      await page.close();
    }

    for (const backend of ['WebGPU', 'WebGL2']) {
      for (const [mode, panel] of Object.entries(legacyPanels)) {
        const { page, traffic } = await trackedPage(browser, base);
        try {
          await check(`legacy-${backend.toLowerCase()}-${mode}`, page, async row => {
            const params = { mode, lang: 'zh', ...(backend === 'WebGL2' && { backend: 'webgl2' }) };
            row.url = await open(page, base, params, () => window.__freeblockDebug &&
              window.__freeblock?.ready && document.querySelector('#loading-panel')?.hidden);
            row.state = await page.evaluate(({ panel }) => {
              const debug = window.__freeblockDebug;
              const canvas = document.querySelector('#viewport');
              return {
                mode: debug.getMode(),
                backend: debug.backend,
                panel: document.querySelector(panel)?.checkVisibility(),
                canvasSize: [canvas.width, canvas.height],
              };
            }, { panel });
            assert.equal(row.state.mode, mode);
            assert.equal(row.state.backend, backend);
            assert.equal(row.state.panel, true);
            assert.ok(row.state.canvasSize.every(n => n > 0));
            if (mode === 'walk') await checkLegacyWalk(page, row);
            if (mode === 'play') {
              await wait(page, () => window.__freeblockDebug.getPlayState().active);
              await checkLegacyPlay(page, row);
            }
            row.traffic = traffic;
            cleanTraffic(traffic);
          });
        } finally {
          await page.close();
        }
      }
    }
  } catch (error) {
    report.error = error.message;
    throw error;
  } finally {
    report.passed = report.rows.filter(row => row.status === 'passed').length;
    report.failed = report.rows.filter(row => row.status === 'failed').length;
    await save();
  }
  return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  checkBenchmarkLock();
  const require = createRequire(import.meta.url);
  const dependency = process.env.FREEBLOCK_PLAYWRIGHT || join(homedir(), 'Projects/active/ciw-sdk/node_modules/playwright');
  const { chromium } = require(dependency);
  const out = process.argv[3] || 'artifacts/street/independent';
  await mkdir(out, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.QA_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--enable-gpu', '--use-gl=angle', '--use-angle=metal', '--ignore-gpu-blocklist', '--disable-software-rasterizer'],
  });
  try {
    const report = await controls(browser, process.argv[2] || 'http://127.0.0.1:4173/', out);
    if (report.failed) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
