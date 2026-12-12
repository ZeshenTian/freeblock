import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { mkdir, writeFile, stat, readdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { TOWN_THEME_IDS } from '../client/world/town-themes.js';

export const save = (out, name, data) => writeFile(join(out, name + '.json'), JSON.stringify(data, null, 2) + '\n');
export async function chrome() {
  const require = createRequire(import.meta.url);
  const path =
    process.env.FREEBLOCK_PLAYWRIGHT ??
    ['playwright', join(homedir(), 'Projects/active/ciw-sdk/node_modules/playwright')].find((p) => {
      try {
        require.resolve(p);
        return true;
      } catch {
        return false;
      }
    });
  assert(path, 'Install Playwright outside the release and set FREEBLOCK_PLAYWRIGHT to its absolute module path');
  return require(path).chromium.launch({
    headless: true,
    channel: 'chrome',
    args: [
      '--enable-gpu',
      '--ignore-gpu-blocklist',
      '--disable-software-rasterizer',
      ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
    ],
  });
}
export async function open(browser, base, theme, extra = '&hud=0', count = 9, video) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    serviceWorkers: 'block',
    recordVideo: video ? { dir: video, size: { width: 1280, height: 720 } } : undefined,
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
  });
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin === new URL(base).origin || ['blob:', 'data:'].includes(url.protocol)) return route.continue();
    errors.push(url.href);
    return route.abort();
  });
  await page.addInitScript(() => {
    window.draws = 0;
    const proto = WebGL2RenderingContext.prototype;
    for (const key of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      const draw = proto[key];
      proto[key] = function (...args) {
        window.draws++;
        return draw.apply(this, args);
      };
    }
    window.__THREE_DEVTOOLS__ = new EventTarget();
    window.__THREE_DEVTOOLS__.addEventListener('observe', ({ detail }) => {
      if (detail.isScene && !window.sceneQA) window.sceneQA = detail;
    });
  });
  await page.goto(
    base +
      '?mode=studio&view=play&lang=zh&scale=' +
      (count === 3 ? 'single_street' : 'town_3x3') +
      '&seed=42&theme=' +
      theme +
      '&time=day&weather=clear' +
      extra,
  );
  await page.waitForFunction((n) => window.__freeblockDebug?.getStudioState().loadedRooms?.length === n, count, {
    timeout: 90000,
  });
  const meta = await page.evaluate(() => {
    const gl = document.querySelector('canvas').getContext('webgl2');
    window.qa = window.__freeblockDebug;
    return {
      gpu: gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
      ready: performance.now(),
      dpr: devicePixelRatio,
      blueprint: qa.exportBlueprint(),
      rooms: qa.getStudioState().loadedRooms,
    };
  });
  assert.doesNotMatch(meta.gpu, /software|swiftshader|llvmpipe/i);
  return { page, meta, errors };
}
export function pose(room, d) {
  const { outside: a, inside: b } = room.entry,
    yaw = Math.atan2(a.x - b.x, a.z - b.z);
  return { x: a.x + d * Math.sin(yaw), z: a.z + d * Math.cos(yaw), yaw, pitch: d > 0 ? 0.08 : 0 };
}
export async function place(page, room, d) {
  const pos = pose(room, d);
  assert(await page.evaluate((p) => qa.setPlayerPose(p), pos), 'Blocked ' + room.moduleId + ' ' + d);
  await page.waitForTimeout(260);
  return pos;
}
async function measure(page, room) {
  const start = await place(page, room, 6);
  return page.evaluate(async (p) => {
    const frame = () => new Promise(requestAnimationFrame);
    const t0 = await frame(),
      times = [],
      calls = [];
    let last = t0,
      prev = draws;
    while (last - t0 < 25000) {
      const t = await frame();
      const d = 2.4 * (1 - Math.cos(((t - t0) * Math.PI) / 5000));
      qa.setPlayerPose({ ...p, x: p.x - d * Math.sin(p.yaw), z: p.z - d * Math.cos(p.yaw) });
      if (last - t0 >= 5000) {
        times.push(t - last);
        calls.push(draws - prev);
      }
      prev = draws;
      last = t;
    }
    const intervals = times.slice();
    times.sort((a, b) => a - b);
    return {
      p50: times[Math.floor(times.length * 0.5)],
      p95: times[Math.floor(times.length * 0.95)],
      peak: Math.max(...calls),
      frames: times.length,
      intervals,
      calls,
      textures: qa.getRenderStats().textures,
    };
  }, start);
}
export async function capture(browser, base, out, perf, all = false) {
  await mkdir(out, { recursive: true });
  const results = {
    commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    chrome: browser.version(),
    node: process.version,
    bytes: 0,
    cities: {},
  };
  for (const f of await readdir('dist-pages', { recursive: true, withFileTypes: true }))
    if (f.isFile()) results.bytes += (await stat(join(f.parentPath, f.name))).size;
  for (const theme of TOWN_THEME_IDS) {
    const row = (results.cities[theme] = { runs: [], shots: [] });
    for (let i = 0; i < (perf ? 3 : 1); i++) {
      const { page, meta, errors } = await open(browser, base, theme);
      try {
        if (perf)
          row.runs.push({
            ready: meta.ready,
            ...(await measure(
              page,
              meta.rooms.find((r) => r.moduleId === 'mod_corner_cafe'),
            )),
          });
        if (!i) {
          row.meta = meta;
          for (const night of [false, true]) {
            if (night)
              await page.evaluate(() => {
                qa.setTimeOfDay('night');
                qa.setWeatherKind('rain');
              });
            for (const room of meta.rooms) {
              const hero = ['mod_corner_cafe', 'mod_ramen_shop'].includes(room.moduleId);
              if (!hero && (!all || night)) continue;
              for (const d of hero ? [6, 2, -2] : [2, -2]) {
                const pos = await place(page, room, d);
                const name = [theme, room.moduleId, night ? 'night' : 'day', d].join('_') + '.jpg';
                await page.screenshot({ path: join(out, name), quality: 94 });
                row.shots.push({ name, pos });
              }
            }
          }
        }
        assert.deepEqual(errors, []);
      } finally {
        await page.close();
      }
      await save(out, 'metrics', results);
      console.log(
        theme,
        i,
        row.runs[i] ? (({ intervals, calls, ...summary }) => summary)(row.runs[i]) : row.shots.length,
      );
    }
  }
  return results;
}
export async function compare(results, file, out) {
  const baseline = JSON.parse(await readFile(file));
  const rows = [];
  const median = (runs, key) => runs.map((r) => r[key]).sort((a, b) => a - b)[1];
  for (const [city, r] of Object.entries(results.cities)) {
    assert.equal(r.meta.gpu, baseline.cities[city].meta.gpu);
    for (const [key, max] of Object.entries({ p95: 1.1, peak: 1.15, ready: 1.15 })) {
      const before = median(baseline.cities[city].runs, key),
        after = median(r.runs, key);
      rows.push({ city, key, before, after, max, ok: after <= before * max });
    }
  }
  rows.push({ key: 'bytes', before: baseline.bytes, after: results.bytes, ok: results.bytes <= baseline.bytes * 1.1 });
  await save(out, 'comparison', rows);
  assert.deepEqual(
    rows.filter((r) => !r.ok),
    [],
  );
}
