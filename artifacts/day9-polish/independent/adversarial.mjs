import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.FREEBLOCK_PLAYWRIGHT || 'playwright');
const out = import.meta.dirname;
const prefix = process.env.FREEBLOCK_QA_PREFIX || '';
const evidencePath = join(out, prefix + 'adversarial.json');
const base = 'http://127.0.0.1:4173/';
const audit = await readFile(join(process.env.HOME, '.codex/skills/minimal-ui-baseline/scripts/audit_page.js'), 'utf8');
const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--disable-software-rasterizer'],
});
const selectedSection = process.env.FREEBLOCK_QA_SECTION;
const log = selectedSection
  ? JSON.parse(await readFile(evidencePath, 'utf8'))
  : {};
async function servedBuild() {
  const paths = ['', 'style.css', 'dist/studio.js', 'dist/app.js', 'worlds/scene-presets.json',
    'worlds/room-catalog.json', 'worlds/assets/mercer/mod_base_street.glb'];
  return Promise.all(paths.map(async path => {
    const response = await fetch(base + path);
    const digest = createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex');
    return [path || '/', response.status, digest];
  }));
}
if (!selectedSection) log.servedBefore = await servedBuild();
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const shot = (page, name) => page.screenshot({ path: join(out, prefix + name + '.jpg'), type: 'jpeg', quality: 90 });
const button = (p, id) => p.locator('[data-id="' + id + '"]');
const state = p => p.evaluate(() => window.__freeblockDebug.getStudioState());
async function run(name, viewport, mode, fn) {
  if (selectedSection && selectedSection !== name) return;
  const page = await browser.newPage({ viewport });
  const row = log[name] = { errors: [] };
  page.on('pageerror', error => row.errors.push(error.message));
  page.on('requestfailed', req => row.errors.push(req.url() + ' ' + req.failure()?.errorText));
  page.on('console', msg => { if (msg.type() === 'error') row.errors.push(msg.text()); });
  try {
    await page.goto(base + mode, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__freeblockDebug?.getStudioState?.()?.stats ||
      window.__freeblockDebug?.getPlayState?.()?.active, undefined, { timeout: 40000 });
    await fn(page, row);
    console.log('Collected', name);
  } catch (error) {
    row.error = error.stack;
    console.log('Error', name, error.message.split('\n')[0]);
  } finally {
    await page.close();
    await writeFile(evidencePath, JSON.stringify(log, null, 2) + '\n');
  }
}
async function dockState(page) {
  return {
    ...await page.evaluate(() => {
      const dock = document.querySelector('#studio-dock');
      return { viewport: [innerWidth, innerHeight], height: dock.clientHeight, scrollHeight: dock.scrollHeight,
        dockBottom: dock.getBoundingClientRect().bottom, mode: getComputedStyle(dock).overflowY,
        documentHeight: document.documentElement.scrollHeight,
        controls: [...dock.querySelectorAll('button,select')].filter(el => el.checkVisibility()).map(el => {
          const r = el.getBoundingClientRect();
          return { id: el.dataset.id, text: el.textContent.trim().slice(0, 80), bottom: r.bottom,
            visibleHeight: Math.max(0, Math.min(innerHeight, r.bottom) - Math.max(0, r.top)),
            height: r.height, hit: el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)) };
        }),
      };
    }),
    audit: await page.evaluate(audit),
  };
}
try {
  for (const [width, height] of [[390,568], [844,390], [667,375], [568,320], [320,568]]) {
    await run('short-' + width + 'x' + height, { width, height }, '?mode=studio&lang=en', async (p, r) => {
      for (const [step, id] of [
        ['en-entry'], ['zh-switch','lang'], ['zh-folded','fold'], ['en-folded','lang'],
        ['en-reopened','reopen'], ['play','view'], ['build','view'], ['en-refolded','fold'],
        ['en-unfolded','reopen'], ['rooms','rooms'],
      ]) {
        try {
          if (id) await button(p,id).click({ timeout: 4000 });
        } catch (error) {
          r.failedClick = { step, id, message: error.message.split('\n')[0], before: await dockState(p) };
          await shot(p, 'short-' + width + 'x' + height + '-blocked-' + id);
          break;
        }
        r[step] = await dockState(p);
        if (['build','rooms'].includes(step)) await shot(p, 'short-' + width + 'x' + height + '-' + step);
      }
    });
  }
  await run('room-rebuild-and-shuffle', { width: 1280, height: 720 }, '?mode=studio&lang=zh', async (p, r) => {
    await button(p, 'rooms').click();
    const catalog = await (await p.request.get(base + 'worlds/room-catalog.json')).json();
    r.models = [];
    for (const { id, defaultSlot, url, label } of catalog.filter(x => x.url && x.defaultSlot)) {
      await button(p,'slot').selectOption(defaultSlot);
      await button(p,'catalog').selectOption('');
      await p.evaluate(() => window.beforeRoomCompile = window.__freeblockDebug.getStudioState().stats);
      const response = p.waitForResponse(res => res.url() === new URL(url, base).href);
      await button(p,'catalog').selectOption(id);
      const http = await response;
      await p.waitForFunction(() => window.beforeRoomCompile !== window.__freeblockDebug.getStudioState().stats,
        undefined, { timeout: 12000 });
      const after = await state(p);
      r.models.push({ label: label.zh, url, status: http.status(), selected: await button(p,'catalog').inputValue(),
        loaded: after.loadedRooms.find(room => room.id === defaultSlot),
        output: await p.locator('#studio output').textContent() });
    }
    r.shuffle = { before: (await state(p)).blueprint.meta.seed };
    await button(p,'seed').click();
    await p.waitForFunction(seed => window.__freeblockDebug.getStudioState().blueprint.meta.seed !== seed,
      r.shuffle.before, { timeout: 12000 });
    r.shuffle.after = (await state(p)).blueprint.meta.seed;
  });
  await run('legacy-drive', { width: 1280, height: 720 }, '?mode=play', async (p,r) => {
    const read = () => p.evaluate(() => {
      const d = window.__freeblockDebug, s = d.getPlayState();
      return { active: s.active, cameraView: s.cameraView, position: s.position.toArray(), yaw: s.yaw,
        driving: s.driving, speed: s.speed, player: s.player, camera: d.getCameraPosition() };
    });
    await p.keyboard.press('v');
    r.start = await read();
    await p.keyboard.press('e');
    r.afterInitialE = await read();
    if (!r.afterInitialE.driving) {
      r.positionSetup = await p.evaluate(() => {
        const d = window.__freeblockDebug, s = d.getPlayState();
        const [x,y,z] = s.position.toArray();
        return d.setWalkPose({ x: x + Math.cos(s.yaw) * 2, y, z: z - Math.sin(s.yaw) * 2, yaw: 0, pitch: 0 });
      });
      await p.keyboard.press('e');
    }
    await p.waitForFunction(() => window.__freeblockDebug.getPlayState().driving, undefined, { timeout: 5000 });
    r.boarded = await read();
    await p.mouse.move(630, 350);
    await p.mouse.down();
    await p.mouse.move(795, 412, { steps: 10 });
    await p.mouse.up();
    await sleep(300);
    r.afterMouseDrag = await read();
    await p.mouse.click(630, 350);
    await p.mouse.move(800, 415, { steps: 8 });
    await sleep(300);
    r.afterMouseMove = await read();
    r.pointerLock = await p.evaluate(() => document.pointerLockElement?.id || null);
    await shot(p, 'legacy-driving-look');
    r.turns = [];
    await p.keyboard.down('w');
    for (const key of ['a','d','ArrowLeft','ArrowRight']) {
      const before = await read();
      await p.keyboard.down(key);
      await sleep(300);
      await p.keyboard.up(key);
      r.turns.push({ key, before, after: await read() });
    }
    await p.keyboard.up('w');
  });
  await run('legacy-room-selectors', { width: 1280, height: 720 }, '?mode=play', async (p, r) => {
    r.playAudit = await p.evaluate(audit);
    await p.locator('#lang-btn').click();
    await p.locator('#town-bench').click();
    await p.locator('#mode-slots-btn').click();
    await p.locator('#slots-workbench').waitFor({ state: 'visible' });
    const read = () => p.evaluate(() => {
      const panel = document.querySelector('#slots-workbench');
      return {
        lang: document.documentElement.lang,
        labels: [...panel.querySelectorAll('select')].filter(el => el.checkVisibility()).map(el => ({
          title: el.title, aria: el.getAttribute('aria-label'), options: [...el.options].map(opt => opt.text),
        })),
        panelText: panel.innerText,
        outsideTopControls: [...document.querySelectorAll('.hud-top button')].filter(el => el.checkVisibility())
          .map(el => el.innerText || el.title),
        scrollHeight: panel.scrollHeight, clientHeight: panel.clientHeight, overflowY: getComputedStyle(panel).overflowY,
      };
    });
    r.zh = await read();
    r.slotsAuditZh = await p.evaluate(audit);
    await shot(p, 'legacy-zh-room-selectors');
    await p.locator('#lang-btn').click();
    r.en = await read();
    await shot(p, 'legacy-en-room-selectors');
  });
  await run('legacy-signs', { width: 1280, height: 720 }, '?mode=play', async (p,r) => {
    r.locations = await p.evaluate(() => {
      const { loader } = window.__freeblockDebug;
      const scenes = [loader.baseStreetRoot, loader.rootGroup].filter(Boolean);
      const found = new Map();
      for (const root of scenes) root.traverse(node => {
        const mats = (Array.isArray(node.material) ? node.material : [node.material]).filter(Boolean);
        if (!node.isMesh || !mats.some(m => /sign_mercer_ave|sign_subway_albedo|sign_bank_frieze|newspaper_front/i.test(m.map?.name || ''))) return;
        node.updateWorldMatrix(true, false);
        for (const material of mats.filter(m => /sign_mercer_ave|sign_subway_albedo|sign_bank_frieze|newspaper_front/i.test(m.map?.name || ''))) {
          const vertices = node.geometry.attributes.position;
          const indices = node.geometry.index;
          const groups = node.geometry.groups.length ? node.geometry.groups : [{ start:0, count: indices?.count || vertices.count, materialIndex:0 }];
          for (const group of groups.filter(g => mats[g.materialIndex] === material)) {
            const points = [];
            for (let i = group.start; i < group.start + group.count; i++) {
              points.push(node.position.clone().fromBufferAttribute(vertices, indices ? indices.getX(i) : i).applyMatrix4(node.matrixWorld));
            }
            const bounds = [node.position.clone().set(Infinity,Infinity,Infinity), node.position.clone().set(-Infinity,-Infinity,-Infinity)];
            for (const xyz of points) { bounds[0].min(xyz); bounds[1].max(xyz); }
            const point = bounds[0].clone().lerp(bounds[1], .5);
            const normal = points[1].clone().sub(points[0]).cross(points[2].clone().sub(points[0])).normalize();
            const size = bounds[0].distanceTo(bounds[1]);
            const key = material.map.name;
            if (!found.has(key) || found.get(key).size < size) {
              found.set(key, { mesh: node.name, visible: node.visible, center: point.toArray(),
                normal: normal.toArray(), size, texture: [material.map.image.width,material.map.image.height] });
            }
          }
        }
      });
      return Object.fromEntries(found);
    });
    for (const [lang, code] of [['en',false], ['zh',true]]) {
      if (code) await p.locator('#lang-btn').click();
      await p.evaluate(() => window.__freeblockDebug.setManualClock(true));
      for (const [name, loc] of Object.entries(r.locations)) {
        for (const side of [1,-1]) {
          await p.evaluate(({ side, loc }) => {
            const pos = loc.center.map((v,i) => v + loc.normal[i] * side * Math.max(0.45, 1.1 * loc.size));
            window.__freeblock.setCameraPose(pos, loc.center, 50);
            window.__freeblock.renderOnce();
          }, { side, loc });
          await shot(p, 'legacy-' + lang + '-' + name + (side < 0 ? '-back' : ''));
        }
      }
      await p.evaluate(() => window.__freeblockDebug.setManualClock(false));
    }
  });
} finally {
  if (!selectedSection) {
    log.servedAfter = await servedBuild();
    log.stableDuringRun = JSON.stringify(log.servedBefore) === JSON.stringify(log.servedAfter);
    await writeFile(evidencePath, JSON.stringify(log, null, 2) + '\n');
  }
  await browser.close();
}
