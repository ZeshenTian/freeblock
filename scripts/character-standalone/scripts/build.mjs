import { build, context } from 'esbuild';
import { copyFile, cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';

const root = path.resolve(import.meta.dirname, '..');
const site = path.join(root, 'site');
const { values: { serve } } = parseArgs({ options: { serve: { type: 'boolean' } } });

await mkdir(site, { recursive: true });
await cp(path.join(root, 'public'), site, { recursive: true });
await copyFile(path.join(site, 'character.html'), path.join(site, 'index.html'));
await copyFile(path.join(root, 'LICENSE'), path.join(site, 'LICENSE'));
const credits = await readFile(path.join(root, 'ASSETS.md'), 'utf8');
await writeFile(path.join(site, 'ASSETS.md'), credits.replaceAll('](public/', ']('));
await cp(path.join(root, 'licenses'), path.join(site, 'licenses'), { recursive: true });
await copyFile(path.join(root, 'node_modules/three/LICENSE'), path.join(site, 'licenses/THREE-LICENSE.txt'));

const options = {
  absWorkingDir: root,
  entryPoints: ['src/character/main.js'],
  outfile: path.join(site, 'dist/character.js'),
  format: 'esm',
  target: 'es2022',
  bundle: true,
  minify: !serve,
};

if (serve) {
  const app = await context(options);
  try {
    const host = '127.0.0.1';
    const { port } = await app.serve({ host, port: 0, servedir: site });
    console.log('Character Studio · http://' + host + ':' + port + '/');
  } catch (error) {
    await app.dispose();
    throw error;
  }
} else {
  await build(options);
  console.log('Built the static Character Studio in site/');
}
