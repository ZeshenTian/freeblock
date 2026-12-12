import { execFileSync } from 'node:child_process';
import { mkdir, writeFile, rename } from 'node:fs/promises';
import { createStaticServer } from './dev.mjs';
import { chrome, capture, compare } from './qa-street.mjs';
const args = process.argv.slice(2),
  baseline = args.includes('--baseline'),
  all = args.includes('--all');
const phase = Number(args[args.indexOf('--phase') + 1]);
if (!baseline && !all && ![1, 2, 3, 4].includes(phase)) throw Error('Use --baseline, --phase 1..4 or --all');
const out = 'artifacts/street/' + (baseline ? 'baseline' : Date.now());
await mkdir('artifacts/street', { recursive: true });
await mkdir(out);
console.log(out);
const run = (cmd, argv) => execFileSync(cmd, argv, { stdio: 'inherit' });
run('node', ['--test', 'scripts/test-*.mjs']);
run('npm', ['run', 'build:pages']);
const server = createStaticServer(process.cwd());
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port + '/';
const browser = await chrome();
try {
  if (baseline || all) await writeFile('artifacts/street/benchmark.lock', out, { flag: 'wx' });
  const result = await capture(browser, base, out, baseline || all, all || phase >= 2);
  if (all) await compare(result, 'artifacts/street/baseline/metrics.json', out);
} finally {
  await browser.close();
  server.close();
  if (baseline || all) await rename('artifacts/street/benchmark.lock', out + '/benchmark.txt');
}
