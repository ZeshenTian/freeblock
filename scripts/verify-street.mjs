import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { access, mkdir, writeFile, rename } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createStaticServer } from './dev.mjs';
import { chrome, capture, compare, save } from './qa-street.mjs';
import { walks } from './qa-street-walk.mjs';
import { weather } from './qa-street-weather.mjs';
import { doors } from './qa-street-doors.mjs';
import { controls } from './qa-street-controls.mjs';
import { cycles } from './qa-street-cycles.mjs';
import { stories, play } from './qa-street-stories.mjs';
import { journey } from './qa-street-journey.mjs';
import { packages } from './qa-street-packages.mjs';

process.chdir(resolve(import.meta.dirname, '..'));
const mode = process.argv.slice(2).join(' ');
if (!/^--(baseline|benchmark|all|functional|phase [1-4])$/.test(mode))
  throw Error('Use --baseline, --benchmark, --functional, --phase 1..4 or --all');
const baseline = mode === '--baseline';
const measure = baseline || mode === '--all' || mode === '--benchmark';
const reference = 'artifacts/street/baseline/metrics.json';
if (measure && !baseline) await access(reference);
const out = 'artifacts/street/' + (baseline ? 'baseline' : Date.now());
await mkdir('artifacts/street', { recursive: true });
await mkdir(out);
console.log(out);
const report = { mode, out, passed: [] };
const run = (cmd, argv) => execFileSync(cmd, argv, { stdio: 'inherit' });
async function check(name, work) {
  console.log('Checking', name);
  report.current = name;
  await save(out, 'report', report);
  await work();
  report.passed.push(name);
  delete report.current;
}
const lock = 'artifacts/street/benchmark.lock';
let locked = false,
  browser,
  server;
try {
  // Hold the lock before building. A failed contender must never release another run's lock.
  await writeFile(lock, out, { flag: 'wx' });
  locked = true;
  if (!baseline) {
    await check('tests', () => run(process.execPath, ['--test', 'scripts/test-*.mjs']));
    await check('build', () => run('npm', ['run', 'build']));
    await check('catalog', () => run(process.execPath, ['tools/shop-craft/check-shop-style.mjs', out]));
  }
  await check('pages', () => run('npm', ['run', 'build:pages']));
  server = createStaticServer(process.cwd());
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  browser = await chrome();
  const phase = (fn) => check(fn.name, () => fn(browser, base, out));
  if (measure || mode === '--phase 1' || mode === '--phase 2') {
    await check('views', async () => {
      const result = await capture(browser, base, out, measure, !baseline && mode !== '--phase 1');
      if (measure && !baseline) await compare(result, reference, out);
    });
  }
  await rename(lock, out + '/session.txt');
  locked = false;
  const full = mode === '--all' || mode === '--functional';
  if (baseline || full || mode === '--phase 1') await phase(walks);
  if (full || mode === '--phase 2') {
    await phase(doors);
    await phase(weather);
    await phase(cycles);
  }
  if (full || mode === '--phase 3') {
    await phase(journey);
    await phase(stories);
  }
  if (full || mode === '--phase 4') {
    await check('controls', async () => assert.equal((await controls(browser, base, out)).failed, 0));
    await check('packages', () =>
      packages(browser, out, async (page, meta, prefix) => {
        await page.locator('[data-id="sound"]').click();
        return play(page, meta, prefix, true);
      }),
    );
  }
  report.ok = true;
  console.log('Passed', report.passed.join(', '), out);
} catch (error) {
  report.error = error.message;
  throw error;
} finally {
  if (locked) await rename(lock, out + '/session.txt');
  await save(out, 'report', report);
  await browser?.close();
  server?.close();
}
