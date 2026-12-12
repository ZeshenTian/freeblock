// Usage: npm ci && node scripts/export-world-studio.mjs [--check] [--out directory]
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, constants, lstat, mkdir, mkdtemp, readFile, readdir, realpath, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { build } from 'esbuild';

const root = path.resolve(import.meta.dirname, '..');
const templates = path.join(import.meta.dirname, 'world-studio');
const { values } = parseArgs({ options: { check: { type: 'boolean' }, out: { type: 'string' } } });
const target = path.resolve(values.out ?? path.join(root, '../world-studio'));
const scratch = path.join(root, 'artifacts/day10');
if (target !== path.resolve(root, '../world-studio') && !target.startsWith(scratch + path.sep)) {
  throw Error('Use the sibling world-studio directory or a fixture under artifacts/day10');
}
const json = data => JSON.stringify(data, null, 2) + '\n';
const ignoredOutputs = new Set(['.git', 'node_modules', 'dist', 'dist-pages', 'artifacts']);
const forbidden = /(?:src\/main\.js|mod_base_street|god-director|town-cast|coffee-props|\.handoff|\/(?:Users|home|Volumes|Applications|opt\/homebrew|System\/Library)\/|(?:cdn\.jsdelivr\.net|unpkg\.com)|-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:gh[pousr]_[A-Za-z0-9]{30,}|sk-[A-Za-z0-9_-]{32,}))/i;

async function listFiles(dir, skipOutputs = false, prefix = '') {
  const files = [];
  for (const item of await readdir(dir, { withFileTypes: true })) {
    const name = prefix + item.name;
    if (skipOutputs && !prefix && ignoredOutputs.has(name) && item.isDirectory()) continue;
    if (item.isDirectory()) files.push(...await listFiles(path.join(dir, item.name), skipOutputs, name + '/'));
    else if (item.isFile()) files.push(name);
    else throw Error('Unexpected link or special file: ' + name);
  }
  return files.sort();
}

async function write(stage, file, content) {
  const dest = path.join(stage, file);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, content, { flag: 'wx' });
}

async function copy(from, stage, file, output = file) {
  const source = path.join(from, file);
  if (await realpath(source) !== source || !(await lstat(source)).isFile()) throw Error('Unexpected source: ' + file);
  await write(stage, output, await readFile(source));
}

async function assemble(stage) {
  // Resolve JS, JSON and transitive room/physics imports with the same bundler as the release.
  const graph = await build({ absWorkingDir: root, entryPoints: ['src/studio.js'], bundle: true,
    format: 'esm', write: false, metafile: true });
  const files = new Set(Object.keys(graph.metafile.inputs).filter(file => !file.startsWith('node_modules/')));
  const tracked = execFileSync('git', ['ls-files', '-z', '--', 'refs', 'tools/shop-craft', 'client/npc'], { cwd: root, encoding: 'utf8' }).split('\0');
  for (const file of tracked) {
    if (/^refs\/[\w-]+\/[\w-]+\.jpg$|^tools\/shop-craft\/[\w-]+\.(py|mjs|html)$|^client\/npc\/[\w/-]+\.js$/.test(file)) files.add(file);
  }
  for (const file of ['LICENSE', 'client/audio/town-sfx.js', 'client/director/room-interactions.js',
    'scripts/dev-world.mjs', 'scripts/dev.mjs', 'scripts/test-town-generator.mjs',
    'scripts/test-town-studio-systems.mjs', 'scripts/test-street-style.mjs', 'scripts/test-shop-events.mjs', 'scripts/test-vibe-world-studio.mjs',
    'public/worlds/assets/mercer/npc/office.glb', 'public/worlds/assets/mercer/npc/street-mocap.glb']) files.add(file);
  const rooms = JSON.parse(await readFile(path.join(root, 'public/worlds/room-catalog.json')));
  const shops = new Set(rooms.filter(room => room.url).map(room => room.url));
  if (shops.size !== 9) throw Error('Expected nine catalog models');
  for (const url of shops) {
    if (!/^\.\/worlds\/assets\/(shops|mercer)\/mod_\w+\.glb$/.test(url)) throw Error('Unexpected catalog path');
    files.add('public/' + url.slice(2));
  }
  for (const file of files) {
    if (file.startsWith('src/soul/')) {
      if (file === 'src/soul/visit.js') await write(stage,file,'export function createVisit() {}\n');
      continue;
    }
    if (file === 'LICENSE') {
      const license = await readFile(path.join(root, file), 'utf8');
      await write(stage, file, license.replace('FreeBlock Contributors', 'FreeBlock Contributors\nCopyright (c) 2026 World Studio Contributors'));
    } else if (/^(tools\/shop-craft\/|scripts\/dev\.mjs$)/.test(file)) {
      const source = await readFile(path.join(root, file), 'utf8');
      await write(stage, file, source.replace(/^.*soul-api\.mjs.*$/gm, '').replaceAll('FreeBlock World Studio', 'World Studio').replaceAll('FreeBlock', 'World Studio'));
    } else await copy(root, stage, file);
  }
  // Apply the reviewed standalone adaptations only inside a fresh staging directory.
  execFileSync('git', ['apply', '--no-index', '--whitespace=error', path.join(templates, 'standalone.patch')], {
    cwd: stage, env: { ...process.env, GIT_CEILING_DIRECTORIES: path.dirname(stage) },
  });
  for (const file of ['index.html', 'README.md', 'README.zh-CN.md', 'ASSETS.md', 'scripts/build.mjs',
    'scripts/build-pages.mjs', 'client/world/classic-street.js', 'scripts/test-standalone.mjs', 'skills/world-studio/SKILL.md']) await copy(templates, stage, file);
  await copy(templates, stage, 'gitignore', '.gitignore');
  await copy(root, stage, 'docs/media/day10-cover.jpg', 'docs/media/world-studio.jpg');

  const pkg = JSON.parse(await readFile(path.join(root, 'package.json')));
  Object.assign(pkg, { name: 'world-studio', version: '1.0.0', description: 'Browser 3D world editor with four seeded cities and nine walk-in shops' });
  pkg.scripts.test = 'node --test scripts/test-*.mjs';
  const lock = JSON.parse(await readFile(path.join(root, 'package-lock.json')));
  for (const entry of [lock, lock.packages['']]) Object.assign(entry, { name: pkg.name, version: pkg.version });
  await write(stage, 'package.json', json(pkg));
  await write(stage, 'package-lock.json', json(lock));

  const css = await readFile(path.join(root, 'style.css'), 'utf8');
  const section = (start, end) => {
    const a = css.indexOf(start), b = end ? css.indexOf(end, a) : css.length;
    if (a < 0 || b <= a) throw Error('Studio stylesheet section missing: ' + start);
    return css.slice(a, b).trim();
  };
  const icons = css.match(/^re-icon\[icon='(?:globe|sidebar|shuffle|chevron-down|upload|download)'\].*$/gm);
  if (icons?.length !== 6) throw Error('Studio icon definitions changed');
  const mask = section('.icon-box re-icon {\n  background:', 'body[data-mode="play"] #viewport');
  const studio = section('body[data-mode="studio"]');
  await write(stage, 'style.css', [section(':root {', '/* Unified Minimal Top Bar'), ...icons, mask, studio].join('\n\n') + '\n');

  for (const name of ['WORLD-GENERATOR', 'VIBE-WORLD-STUDIO']) {
    const file = 'docs/' + name + '.md';
    const source = await readFile(path.join(root, file), 'utf8');
    await write(stage, file, source.replace(/^# Day 9 .*$/m, '# World Studio 世界生成器')
      .replaceAll('/freeblock/', '/world-studio/').replaceAll('?mode=studio&', '?').replaceAll('?mode=studio#', '#')
      .replaceAll('window.__freeblockDebug', 'window.worldStudio').replaceAll('Mercer 原版街景', '旧版门位的程序化街景')
      .replaceAll('Mercer 原版街区', '兼容经典布局').replace('原有四项可继续使用。', ''));
  }
  const workflow = '.github/workflows/deploy-pages.yml';
  const source = await readFile(path.join(root, workflow), 'utf8');
  await write(stage, workflow, source.replace('FreeBlock Interactive Demo', 'World Studio')
    .replace('      - name: Build static', '      - run: npm test\n\n      - name: Build static'));
}

async function manifest(dir, skipOutputs = false) {
  const result = new Map();
  for (const name of await listFiles(dir, skipOutputs)) {
    const bytes = await readFile(path.join(dir, name));
    if (forbidden.test(name) || forbidden.test(bytes.toString('latin1'))) throw Error('Release hygiene check failed: ' + name);
    result.set(name, createHash('sha256').update(bytes).digest('hex'));
  }
  return result;
}

async function deliver(stage, expected) {
  if (await realpath(path.dirname(target)) !== path.dirname(target)) throw Error('Refusing a symlinked destination parent');
  const existing = await lstat(target).catch(error => { if (error.code !== 'ENOENT') throw error; });
  if (existing) {
    if (!existing.isDirectory()) throw Error('Destination must be a real directory');
    const entries = await readdir(target);
    if (entries.length || values.check) {
      const actual = await manifest(target, true);
      for (const file of new Set([...expected.keys(), ...actual.keys()])) {
        if (expected.get(file) !== actual.get(file)) throw Error('Destination differs, no files written: ' + file);
      }
      return 'Verified unchanged';
    }
  } else {
    if (values.check) throw Error('Destination does not exist');
    await mkdir(target);
  }
  for (const file of expected.keys()) {
    const dest = path.join(target, file);
    await mkdir(path.dirname(dest), { recursive: true });
    if (await realpath(path.dirname(dest)) !== path.dirname(dest)) throw Error('Unexpected destination symlink');
    await copyFile(path.join(stage, file), dest, constants.COPYFILE_EXCL);
  }
  return 'Exported';
}

await mkdir(scratch, { recursive: true });
const stage = await mkdtemp(path.join(scratch, 'export-'));
try {
  await assemble(stage);
  const files = await manifest(stage);
  const result = await deliver(stage, files);
  const digest = createHash('sha256').update(JSON.stringify([...files])).digest('hex');
  console.log(result + ' ' + files.size + ' files · SHA-256 ' + digest);
} finally {
  await rm(stage, { recursive: true, force: true });
}
