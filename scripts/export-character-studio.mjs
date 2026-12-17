// Usage: npm ci && node scripts/export-character-studio.mjs --out artifacts/standalone/new-package
import { createHash } from 'node:crypto';
import { lstat, mkdir, mkdtemp, readFile, realpath, rename, rm, rmdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { build } from 'esbuild';

const root = path.resolve(import.meta.dirname, '..');
const templates = path.join(import.meta.dirname, 'character-standalone');
const scratch = path.join(root, 'artifacts/standalone');
const { values } = parseArgs({ options: { out: { type: 'string' } } });
const target = values.out && path.resolve(values.out);
if (!target || path.dirname(target) !== scratch || !/^[a-z0-9][a-z0-9._-]*$/i.test(path.basename(target))) {
  throw Error('Use --out artifacts/standalone/<fresh-folder>');
}

const entry = 'src/character/main.js';
const wardrobeSlots = new Set(['top', 'bottom', 'shoes']);
const sourcePattern =
  /^(?:src\/(?:character\/[\w-]+\.js|soul\/(?:catalog\.json|foundry-look\.js|foundry-runtime\/[\w-]+\.js))|client\/(?:world\/dispose-assets\.js|soul-core\/[\w-]+\.js))$/;
const privatePattern =
  /\.handoff\/|\/(?:Users|home|Volumes|Applications)\/|-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:gh[pousr]_[A-Za-z0-9]{30,}|sk-[A-Za-z0-9_-]{32,})/;
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const json = (value) => JSON.stringify(value, null, 2) + '\n';

async function regularFile(base, name) {
  const file = path.join(base, name);
  if ((await realpath(file)) !== file || !(await lstat(file)).isFile()) {
    throw Error('Expected a regular file: ' + name);
  }
  return readFile(file);
}

async function assemble(stage) {
  const files = new Map();
  async function copy(from, name, destination = name, approvedHash) {
    const bytes = await regularFile(from, name);
    if (approvedHash && hash(bytes) !== approvedHash) throw Error('Asset changed: ' + name);
    files.set(destination, bytes);
  }
  const source = (name) => copy(root, name);

  const graph = await build({
    absWorkingDir: root,
    entryPoints: [entry],
    format: 'esm',
    target: 'es2022',
    bundle: true,
    write: false,
    metafile: true,
  });
  for (const name of Object.keys(graph.metafile.inputs)) {
    if (name.startsWith('node_modules/three/')) continue;
    if (!sourcePattern.test(name)) throw Error('Unexpected source dependency: ' + name);
    await source(name);
  }
  for (const name of [
    'LICENSE',
    'docs/media/character-editor.jpg',
    'scripts/test-character-shape.mjs',
    'public/character.html',
    'public/character/studio.css',
    'public/character/0.webp',
    'public/character/1.webp',
    'public/character/2.webp',
    'public/character/3.webp',
    'public/soul/CIW-LICENSE.txt',
    'public/soul/GEIST-LICENSE.txt',
  ]) {
    await source(name);
  }

  const catalog = JSON.parse(files.get('src/soul/catalog.json'));
  const approved = JSON.parse(await regularFile(root, 'scripts/soul-assets.json'));
  const models = Object.values(catalog.bodies);
  for (const item of catalog.items) {
    if (wardrobeSlots.has(item.slot)) models.push(...Object.values(item.variants));
  }
  const assets = new Set(['public/soul/geist.woff2']);
  for (const { url } of models) {
    if (!/^\.\/soul\/modules\/(?:body-(?:female|male)|(?:female|male)\/[a-z0-9-]+)\.glb$/.test(url)) {
      throw Error('Unexpected model URL in the character catalog');
    }
    assets.add('public/' + url.slice(2));
  }
  if (graph.outputFiles[0].text.includes('./soul/environment/studio.hdr')) {
    assets.add('public/soul/environment/studio.hdr');
  }
  for (const asset of assets) {
    if (!Object.hasOwn(approved, asset) || !/^[0-9a-f]{64}$/.test(approved[asset])) {
      throw Error('Asset has no reviewed hash: ' + asset);
    }
    await copy(root, asset, asset, approved[asset]);
  }
  // The current renderer reads the embedded image fallbacks, without a Basis worker.
  if (graph.outputFiles[0].text.includes('./dist/basis/')) {
    throw Error('The editor now needs the Basis worker; update the standalone runtime and notices');
  }

  for (const name of ['README.md', 'README.zh-CN.md', 'ASSETS.md', 'scripts/build.mjs', 'licenses/MESHOPT-LICENSE.txt']) {
    await copy(templates, name);
  }
  const workflow = '.github/workflows/deploy-pages.yml';
  const pages = (await regularFile(root, workflow)).toString()
    .replace('FreeBlock Interactive Demo', 'Character Studio')
    .replace('      - name: Build static', '      - run: npm test\n\n      - name: Build static')
    .replace('npm run build:pages', 'npm run build')
    .replace('path: dist-pages', 'path: site');
  files.set(workflow, Buffer.from(pages));
  await copy(templates, 'gitignore', '.gitignore');

  const project = JSON.parse(await regularFile(root, 'package.json'));
  const projectLock = JSON.parse(await regularFile(root, 'package-lock.json'));
  const pkg = {
    name: 'freeblock-character-studio',
    version: '0.1.0',
    description: 'Standalone browser character sculpting and wardrobe editor',
    type: 'module',
    license: 'MIT',
    engines: project.engines,
    scripts: { test: 'node --test scripts/test-*.mjs', dev: 'node scripts/build.mjs --serve', build: 'node scripts/build.mjs' },
    dependencies: { three: project.dependencies.three },
    devDependencies: { esbuild: project.devDependencies.esbuild },
  };
  const { name, version, license, engines, dependencies, devDependencies } = pkg;
  const lockedPackages = Object.fromEntries(
    Object.entries(projectLock.packages).filter(([key]) =>
      /^node_modules\/(?:three|esbuild|@esbuild\/[\w-]+)$/.test(key)
    )
  );
  for (const [dependency, expected] of Object.entries({ ...dependencies, ...devDependencies })) {
    if (lockedPackages['node_modules/' + dependency]?.version !== expected) {
      throw Error('Dependency version is not locked: ' + dependency);
    }
  }
  files.set('package.json', Buffer.from(json(pkg)));
  files.set(
    'package-lock.json',
    Buffer.from(
      json({
        name,
        version,
        lockfileVersion: projectLock.lockfileVersion,
        requires: true,
        packages: { '': { name, version, license, engines, dependencies, devDependencies }, ...lockedPackages },
      })
    )
  );

  const manifest = [];
  for (const [name, bytes] of [...files].sort(([left], [right]) => left.localeCompare(right, 'en'))) {
    if (!/\.(?:glb|hdr|webp|jpg|woff2)$/.test(name) && privatePattern.test(bytes.toString('utf8'))) {
      throw Error('Private content found in source asset: ' + name);
    }
    const destination = path.join(stage, name);
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, bytes, { flag: 'wx' });
    manifest.push([name, hash(bytes)]);
  }
  return manifest;
}

await mkdir(scratch, { recursive: true });
if ((await realpath(scratch)) !== scratch) throw Error('Refusing a symlinked export path');
const stage = await mkdtemp(path.join(scratch, '.stage-'));
try {
  const manifest = await assemble(stage);
  // Reserve the fresh target so a repeated or concurrent export cannot overwrite a package.
  await mkdir(target);
  try {
    await rename(stage, target);
  } catch (error) {
    await rmdir(target);
    throw error;
  }
  console.log('Exported ' + manifest.length + ' files · SHA-256 ' + hash(json(manifest)));
  console.log(path.relative(root, target));
} finally {
  await rm(stage, { recursive: true, force: true });
}
