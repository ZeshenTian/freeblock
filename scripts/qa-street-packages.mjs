import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile } from 'node:fs/promises';
import { join, extname, resolve, sep } from 'node:path';
import assert from 'node:assert/strict';
import { open, save } from './qa-street.mjs';

const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.glb': 'model/gltf-binary',
  '.json': 'application/json',
};
export async function packages(browser, out, check) {
  await mkdir('artifacts/day10', { recursive: true });
  const target = await mkdtemp('artifacts/day10/astra-');
  for (const flags of [[], ['--check']])
    execFileSync('node', ['scripts/export-world-studio.mjs', '--out', target, ...flags], { stdio: 'inherit' });
  for (const args of [['ci'], ['test'], ['run', 'build:pages']])
    execFileSync('npm', args, { cwd: target, stdio: 'inherit' });
  const report = { target, sites: [] };
  for (const [prefix, dir] of [
    ['/freeblock/', 'dist-pages'],
    ['/world-studio/', join(target, 'dist-pages')],
  ]) {
    const server = createServer(async (req, res) => {
      const path = new URL(req.url, 'http://localhost').pathname;
      if (path === '/favicon.ico') {
        res.writeHead(204).end();
        return;
      }
      const file = resolve(dir, path.slice(prefix.length) || 'index.html');
      if (!path.startsWith(prefix) || !file.startsWith(resolve(dir) + sep)) {
        res.writeHead(404).end();
        return;
      }
      try {
        const data = await readFile(file);
        res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream' }).end(data);
      } catch {
        res.writeHead(404).end();
      }
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    try {
      const base = 'http://127.0.0.1:' + server.address().port + prefix;
      const { page, meta, errors } = await open(browser, base, 'tokyo_shibuya_rain', '');
      try {
        assert.equal(meta.rooms.length, 9);
        const story = await check(page, meta, join(out, prefix.slice(1, -1)));
        await page.goto(await page.evaluate(() => qa.toShareUrl()));
        await page.reload();
        await page.waitForFunction(() => window.__freeblockDebug?.getStudioState().loadedRooms?.length === 9);
        const result = await page.evaluate(() => {
          const api = window.__freeblockDebug;
          return {
            reset: api.getStoryState().completed,
            theme: api.exportBlueprint().theme,
            driving: api.boardVehicle(),
            url: location.href,
          };
        });
        assert.equal(result.theme, meta.blueprint.theme);
        assert.deepEqual(result.reset, []);
        assert.ok(result.driving && result.url.includes('#bp='));
        assert.deepEqual(errors, []);
        report.sites.push({ prefix, ...result, story, errors });
      } finally {
        await page.close();
      }
    } finally {
      server.close();
    }
  }
  await save(out, 'packages', report);
}
